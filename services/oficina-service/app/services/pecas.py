from pymongo import ReturnDocument
from pymongo.errors import DuplicateKeyError

from app.db import bd, id_valido, para_json
from app.erros import ErroApi
from app.models.esquemas import PecaDados

DUPLICADA = ErroApi(409, "DUPLICADO", "Já existe uma peça com essa referência")
NAO_ENCONTRADA = ErroApi(404, "NAO_ENCONTRADO", "Peça não encontrada")


def listar():
    return [para_json(p) for p in bd.pecas.find().sort("nome")]


def obter(peca_id: str):
    peca = bd.pecas.find_one({"_id": id_valido(peca_id)})
    if peca is None:
        raise NAO_ENCONTRADA
    return para_json(peca)


def criar(dados: PecaDados):
    peca = dados.model_dump()
    try:
        bd.pecas.insert_one(peca)
    except DuplicateKeyError:
        raise DUPLICADA
    return para_json(peca)


def substituir(peca_id: str, dados: PecaDados):
    try:
        peca = bd.pecas.find_one_and_replace({"_id": id_valido(peca_id)}, dados.model_dump(), return_document=ReturnDocument.AFTER)
    except DuplicateKeyError:
        raise DUPLICADA
    if peca is None:
        raise NAO_ENCONTRADA
    return para_json(peca)


def eliminar(peca_id: str):
    if bd.orcamentos.find_one({"linhas.pecaId": peca_id, "estado": "PENDENTE"}):
        raise ErroApi(409, "PECA_EM_USO", "A peça está num orçamento pendente")
    if bd.pecas.delete_one({"_id": id_valido(peca_id)}).deleted_count == 0:
        raise NAO_ENCONTRADA
