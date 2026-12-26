import os
from dataclasses import dataclass

import jwt
from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.erros import ErroApi

esquema = HTTPBearer(auto_error=False)


@dataclass
class Utilizador:
    id: str
    papel: str
    token: str
    request_id: str

    @property
    def staff(self) -> bool:
        return self.papel in ("mecanico", "admin")


def autenticar(request: Request, credenciais: HTTPAuthorizationCredentials | None = Depends(esquema)) -> Utilizador:
    """Valida o token JWT criado pelo auth-service."""
    if credenciais is None:
        raise ErroApi(401, "SEM_TOKEN", "Token em falta")
    try:
        dados = jwt.decode(credenciais.credentials, os.environ["JWT_SECRET"], algorithms=["HS256"], issuer="oficina-motas", audience="oficina-motas")
        return Utilizador(dados["sub"], dados["papel"], f"Bearer {credenciais.credentials}", request.state.request_id)
    except (jwt.InvalidTokenError, KeyError):
        raise ErroApi(401, "TOKEN_INVALIDO", "Token inválido ou expirado")


def permitir(*papeis: str):
    def verificar(user: Utilizador = Depends(autenticar)) -> Utilizador:
        if user.papel not in papeis:
            raise ErroApi(403, "SEM_PERMISSAO", "Não tem permissão para esta operação")
        return user

    return verificar
