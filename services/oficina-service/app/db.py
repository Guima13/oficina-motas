import os
import time

from bson import ObjectId
from bson.errors import InvalidId
from pymongo import MongoClient

from app.erros import ErroApi
from app.logger import log

cliente = MongoClient(os.environ["MONGO_URL"], serverSelectionTimeoutMS=5000)
bd = cliente["oficina"]


def criar_indices():
    """Tenta até a base de dados responder: no arranque pode demorar mais do que o serviço."""
    while True:
        try:
            bd.pecas.create_index("referencia", unique=True)
            bd.orcamentos.create_index("motaId")
            bd.orcamentos.create_index("clienteId")
            log("info", "ligado ao MongoDB")
            return
        except Exception as erro:
            log("warn", "MongoDB indisponível, nova tentativa em 3s", erro=str(erro)[:200])
            time.sleep(3)


def base_dados_disponivel() -> bool:
    try:
        cliente.admin.command("ping")
        return True
    except Exception:
        return False


def id_valido(valor: str) -> ObjectId:
    try:
        return ObjectId(valor)
    except InvalidId:
        raise ErroApi(422, "DADOS_INVALIDOS", f"Id inválido: {valor}")


def para_json(documento: dict) -> dict:
    """O _id do MongoDB passa a chamar-se id e a ser texto."""
    return {"id": str(documento["_id"]), **{k: v for k, v in documento.items() if k != "_id"}}
