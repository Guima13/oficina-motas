# oficina-service — orçamentos, peças e stock (Python + FastAPI + MongoDB)
# O FastAPI gera a documentação OpenAPI/Swagger em /docs
import threading
import time
import uuid
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pymongo.errors import ConnectionFailure

from app.db import base_dados_disponivel, criar_indices
from app.erros import ErroApi
from app.logger import log
from app.routes import orcamentos, pecas


@asynccontextmanager
async def arranque(app: FastAPI):
    threading.Thread(target=criar_indices, daemon=True).start()
    log("info", "oficina-service a escutar na porta 3004")
    yield


app = FastAPI(
    title="oficina-service", version="1.0.0", description="Orçamentos, peças e stock",
    root_path="/api/oficina", lifespan=arranque,
)


@app.middleware("http")
async def registar_pedidos(request: Request, call_next):
    request.state.request_id = request.headers.get("x-request-id") or str(uuid.uuid4())
    inicio = time.perf_counter()
    try:
        resposta = await call_next(request)
    except Exception:
        log("error", "erro inesperado", exc_info=True, request_id=request.state.request_id)
        resposta = JSONResponse({"code": "ERRO_INTERNO", "message": "Erro interno do servidor"}, 500)
    if request.url.path not in ("/live", "/health"):
        nivel = "error" if resposta.status_code >= 500 else "warn" if resposta.status_code >= 400 else "info"
        log(nivel, "Pedido concluído", request_id=request.state.request_id, metodo=request.method, caminho=request.scope["path"],
            estado_http=resposta.status_code, duracao_ms=round((time.perf_counter() - inicio) * 1000))
    return resposta


@app.exception_handler(ErroApi)
def tratar_erro(request: Request, erro: ErroApi):
    cabecalhos = {"WWW-Authenticate": "Bearer"} if erro.status == 401 else None
    return JSONResponse({"code": erro.code, "message": erro.message}, erro.status, cabecalhos)


@app.exception_handler(RequestValidationError)
def tratar_validacao(request: Request, erro: RequestValidationError):
    detalhes = "; ".join(f"{'.'.join(str(p) for p in e['loc'][1:])}: {e['msg']}" for e in erro.errors())
    # 400: o JSON está mal escrito. 422: o JSON é válido, mas os dados não.
    if any(e["type"] == "json_invalid" for e in erro.errors()):
        return JSONResponse({"code": "JSON_INVALIDO", "message": "O corpo do pedido não é JSON válido"}, 400)
    return JSONResponse({"code": "DADOS_INVALIDOS", "message": detalhes}, 422)


@app.exception_handler(ConnectionFailure)
def tratar_bd_indisponivel(request: Request, erro: ConnectionFailure):
    log("error", "base de dados indisponível", request_id=request.state.request_id, erro=str(erro)[:200])
    return JSONResponse({"code": "BD_INDISPONIVEL", "message": "Serviço temporariamente indisponível"}, 503)


# /live: o processo está vivo (usado pelo Docker). /health: o serviço e a base de dados estão a funcionar.
@app.get("/live", tags=["Estado"])
def live():
    return {"servico": "oficina-service", "estado": "ok"}


@app.get("/health", tags=["Estado"])
def health():
    ok = base_dados_disponivel()
    return JSONResponse({"servico": "oficina-service", "estado": "ok" if ok else "degradado", "db": "up" if ok else "down"}, 200 if ok else 503)


app.include_router(pecas.router)
app.include_router(orcamentos.router)
