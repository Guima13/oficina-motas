from fastapi import Depends, Response

from app.auth import Utilizador, autenticar, permitir
from app.models.esquemas import OrcamentoCriar, OrcamentoEstado, OrcamentoSubstituir
from app.services import orcamentos as servico

staff = permitir("mecanico", "admin")
cliente = permitir("cliente")


def listar(motaId: str | None = None, marcacaoId: str | None = None, user: Utilizador = Depends(autenticar)):
    return servico.listar(user, motaId, marcacaoId)


def criar(dados: OrcamentoCriar, response: Response, user: Utilizador = Depends(staff)):
    orcamento = servico.criar(dados, user)
    response.headers["Location"] = f"/api/oficina/orcamentos/{orcamento['id']}"
    return orcamento


def obter(orcamento_id: str, user: Utilizador = Depends(autenticar)):
    return servico.obter(orcamento_id, user)


def substituir(orcamento_id: str, dados: OrcamentoSubstituir, user: Utilizador = Depends(staff)):
    return servico.substituir(orcamento_id, dados, user)


def mudar_estado(orcamento_id: str, dados: OrcamentoEstado, user: Utilizador = Depends(cliente)):
    return servico.mudar_estado(orcamento_id, dados.estado, user)


def eliminar(orcamento_id: str, user: Utilizador = Depends(staff)):
    servico.eliminar(orcamento_id, user)
