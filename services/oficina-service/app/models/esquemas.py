from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

ID = r"^[0-9a-f]{24}$"


class PecaDados(BaseModel):
    referencia: str = Field(min_length=1, max_length=50, examples=["OLEO-10W40"])
    nome: str = Field(min_length=1, max_length=120, examples=["Óleo 10W40 1L"])
    preco: float = Field(ge=0, le=100_000, examples=[12.5])
    stock: int = Field(ge=0, le=1_000_000)
    stockMinimo: int = Field(default=0, ge=0, le=1_000_000)


class Peca(PecaDados):
    id: str


class LinhaDados(BaseModel):
    pecaId: str = Field(pattern=ID)
    quantidade: int = Field(gt=0, le=10_000)


class OrcamentoSubstituir(BaseModel):
    maoDeObra: float = Field(ge=0, le=100_000, examples=[40])
    pecas: list[LinhaDados] = []


class OrcamentoCriar(OrcamentoSubstituir):
    marcacaoId: str = Field(pattern=ID)


class OrcamentoEstado(BaseModel):
    estado: Literal["ACEITE", "RECUSADO"]


class Linha(BaseModel):
    pecaId: str
    nome: str
    quantidade: int
    precoUnitario: float


class Orcamento(BaseModel):
    id: str
    marcacaoId: str
    motaId: str
    clienteId: str
    maoDeObra: float
    linhas: list[Linha]
    total: float
    estado: Literal["PENDENTE", "ACEITE", "RECUSADO"]
    criadoEm: datetime
