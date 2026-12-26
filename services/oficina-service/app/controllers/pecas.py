from fastapi import Response

from app.models.esquemas import PecaDados
from app.services import pecas as servico


def listar():
    return servico.listar()


def criar(dados: PecaDados, response: Response):
    peca = servico.criar(dados)
    response.headers["Location"] = f"/api/oficina/pecas/{peca['id']}"
    return peca


def obter(peca_id: str):
    return servico.obter(peca_id)


def substituir(peca_id: str, dados: PecaDados):
    return servico.substituir(peca_id, dados)


def eliminar(peca_id: str):
    servico.eliminar(peca_id)
