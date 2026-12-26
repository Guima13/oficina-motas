import os

import httpx

from app.auth import Utilizador
from app.erros import ErroApi


def obter_marcacao(marcacao_id: str, user: Utilizador) -> dict:
    """Confirma no marcacoes-service que a marcação existe."""
    try:
        resposta = httpx.get(
            f"{os.environ['MARCACOES_URL']}/{marcacao_id}",
            headers={"authorization": user.token, "x-request-id": user.request_id},
            timeout=3,
        )
    except httpx.HTTPError:
        raise ErroApi(503, "MARCACOES_INDISPONIVEL", "Não foi possível confirmar a marcação, tente mais tarde")
    if resposta.status_code in (404, 422):
        raise ErroApi(422, "MARCACAO_INVALIDA", "A marcação não existe")
    if resposta.status_code != 200:
        raise ErroApi(503, "MARCACOES_INDISPONIVEL", "Não foi possível confirmar a marcação, tente mais tarde")
    return resposta.json()
