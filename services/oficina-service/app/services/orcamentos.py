from datetime import datetime, timezone

from pymongo import ReturnDocument

from app.auth import Utilizador
from app.db import bd, cliente, id_valido, para_json
from app.erros import ErroApi
from app.models.esquemas import LinhaDados, OrcamentoCriar, OrcamentoSubstituir
from app.services.eventos import publicar
from app.services.marcacoes_client import obter_marcacao


def listar(user: Utilizador, mota_id: str | None, marcacao_id: str | None):
    filtro = {} if user.staff else {"clienteId": user.id}
    if mota_id:
        filtro["motaId"] = mota_id
    if marcacao_id:
        filtro["marcacaoId"] = marcacao_id
    return [para_json(o) for o in bd.orcamentos.find(filtro).sort("criadoEm")]


def obter(orcamento_id: str, user: Utilizador):
    orcamento = bd.orcamentos.find_one({"_id": id_valido(orcamento_id)})
    if orcamento is None:
        raise ErroApi(404, "NAO_ENCONTRADO", "Orçamento não encontrado")
    if not user.staff and orcamento["clienteId"] != user.id:
        raise ErroApi(403, "SEM_PERMISSAO", "Este orçamento é de outro cliente")
    return para_json(orcamento)


def _valores(mao_de_obra: float, pedidas: list[LinhaDados]) -> dict:
    """Guarda uma cópia do nome e do preço: o orçamento não muda se a peça mudar depois."""
    if len({p.pecaId for p in pedidas}) != len(pedidas):
        raise ErroApi(422, "DADOS_INVALIDOS", "A mesma peça aparece mais do que uma vez")
    linhas = []
    for pedida in pedidas:
        peca = bd.pecas.find_one({"_id": id_valido(pedida.pecaId)})
        if peca is None:
            raise ErroApi(422, "PECA_INVALIDA", f"A peça {pedida.pecaId} não existe")
        linhas.append({"pecaId": pedida.pecaId, "nome": peca["nome"], "quantidade": pedida.quantidade, "precoUnitario": peca["preco"]})
    total = round(mao_de_obra + sum(l["precoUnitario"] * l["quantidade"] for l in linhas), 2)
    return {"maoDeObra": mao_de_obra, "linhas": linhas, "total": total}


def criar(dados: OrcamentoCriar, user: Utilizador):
    marcacao = obter_marcacao(dados.marcacaoId, user)
    if marcacao["estado"] in ("CANCELADA", "CONCLUIDA"):
        raise ErroApi(409, "ESTADO_INVALIDO", "A marcação já está fechada")
    orcamento = {
        "marcacaoId": marcacao["id"], "motaId": marcacao["motaId"], "clienteId": marcacao["clienteId"],
        **_valores(dados.maoDeObra, dados.pecas),
        "estado": "PENDENTE", "criadoEm": datetime.now(timezone.utc),
    }
    bd.orcamentos.insert_one(orcamento)
    orcamento = para_json(orcamento)
    publicar("orcamento.criado", {"orcamentoId": orcamento["id"], "clienteId": orcamento["clienteId"], "total": orcamento["total"]}, user.request_id)
    return orcamento


JA_FECHADO = ErroApi(409, "ESTADO_INVALIDO", "O orçamento já foi aceite ou recusado")


def substituir(orcamento_id: str, dados: OrcamentoSubstituir, user: Utilizador):
    obter(orcamento_id, user)
    orcamento = bd.orcamentos.find_one_and_update(
        {"_id": id_valido(orcamento_id), "estado": "PENDENTE"},
        {"$set": _valores(dados.maoDeObra, dados.pecas)},
        return_document=ReturnDocument.AFTER,
    )
    if orcamento is None:
        raise JA_FECHADO
    return para_json(orcamento)


def eliminar(orcamento_id: str, user: Utilizador):
    obter(orcamento_id, user)
    if bd.orcamentos.delete_one({"_id": id_valido(orcamento_id), "estado": "PENDENTE"}).deleted_count == 0:
        raise JA_FECHADO


def mudar_estado(orcamento_id: str, estado: str, user: Utilizador):
    """Ao aceitar, o estado e o stock mudam na mesma transação: ou fica tudo gravado ou nada."""
    obter(orcamento_id, user)

    def transacao(sessao):
        # Só muda se ainda estiver pendente, por isso dois pedidos iguais não descontam o stock duas vezes
        orcamento = bd.orcamentos.find_one_and_update(
            {"_id": id_valido(orcamento_id), "estado": "PENDENTE"}, {"$set": {"estado": estado}},
            return_document=ReturnDocument.AFTER, session=sessao,
        )
        if orcamento is None:
            raise JA_FECHADO
        pecas = []
        for linha in orcamento["linhas"] if estado == "ACEITE" else []:
            peca = bd.pecas.find_one_and_update(
                {"_id": id_valido(linha["pecaId"]), "stock": {"$gte": linha["quantidade"]}}, {"$inc": {"stock": -linha["quantidade"]}},
                return_document=ReturnDocument.AFTER, session=sessao,
            )
            if peca is None:
                raise SemStock(linha)
            pecas.append(peca)
        return orcamento, pecas

    try:
        with cliente.start_session() as sessao:
            orcamento, pecas = sessao.with_transaction(transacao)
    except SemStock as erro:
        _avisar_stock(bd.pecas.find({"_id": id_valido(erro.peca_id)}), user.request_id)
        raise
    _avisar_stock([p for p in pecas if p["stock"] <= p["stockMinimo"]], user.request_id)
    return para_json(orcamento)


class SemStock(ErroApi):
    def __init__(self, linha: dict):
        super().__init__(409, "SEM_STOCK", f"Não há stock suficiente de {linha['nome']}")
        self.peca_id = linha["pecaId"]


def _avisar_stock(pecas, request_id: str):
    for p in pecas:
        publicar("stock.baixo", {"pecaId": str(p["_id"]), **{k: p[k] for k in ("referencia", "nome", "stock", "stockMinimo")}}, request_id)
