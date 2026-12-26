from fastapi import APIRouter, Depends

from app.auth import permitir
from app.controllers import pecas as controller
from app.models.esquemas import Peca

router = APIRouter(prefix="/pecas", tags=["Peças e stock"])
ver = [Depends(permitir("mecanico", "admin"))]
gerir = [Depends(permitir("admin"))]

router.get("", response_model=list[Peca], dependencies=ver, summary="Listar peças")(controller.listar)
router.post("", response_model=Peca, status_code=201, dependencies=gerir, summary="Criar peça")(controller.criar)
router.get("/{peca_id}", response_model=Peca, dependencies=ver, summary="Ver peça")(controller.obter)
router.put("/{peca_id}", response_model=Peca, dependencies=gerir, summary="Substituir os dados da peça")(controller.substituir)
router.delete("/{peca_id}", status_code=204, dependencies=gerir, summary="Eliminar peça")(controller.eliminar)
