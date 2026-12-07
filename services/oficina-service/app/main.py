# oficina-service — orçamentos, peças e stock (Python + FastAPI + PostgreSQL)
# O FastAPI gera a documentação OpenAPI/Swagger em /docs
import logging, os
from fastapi import FastAPI
from fastapi.responses import JSONResponse
from sqlalchemy import create_engine, text

logging.basicConfig(level=logging.INFO, format='{"servico":"oficina-service","nivel":"%(levelname)s","msg":"%(message)s"}')
engine = create_engine(os.environ["DATABASE_URL"], pool_pre_ping=True)
app = FastAPI(title="oficina-service", version="0.1.0")

@app.get("/health")
def health():
    try:
        with engine.connect() as c:
            c.execute(text("SELECT 1"))
        return {"servico": "oficina-service", "estado": "ok", "db": "up"}
    except Exception:
        return JSONResponse(status_code=503, content={"servico": "oficina-service", "estado": "degradado", "db": "down"})

# TODO: incluir os routers de app/routes (pecas, orcamentos)
