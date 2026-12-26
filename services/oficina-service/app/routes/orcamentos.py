from fastapi import APIRouter

from app.controllers import orcamentos as controller
from app.models.esquemas import Orcamento

router = APIRouter(prefix="/orcamentos", tags=["Orçamentos"])

router.get("", response_model=list[Orcamento], summary="Listar orçamentos")(controller.listar)
router.post("", response_model=Orcamento, status_code=201, summary="Criar orçamento (mecânico ou admin)")(controller.criar)
router.get("/{orcamento_id}", response_model=Orcamento, summary="Ver orçamento")(controller.obter)
router.put("/{orcamento_id}", response_model=Orcamento, summary="Substituir mão de obra e peças, enquanto está pendente")(controller.substituir)
router.patch("/{orcamento_id}", response_model=Orcamento, summary="Aceitar ou recusar (cliente). Ao aceitar, desconta o stock")(controller.mudar_estado)
router.delete("/{orcamento_id}", status_code=204, summary="Eliminar orçamento pendente")(controller.eliminar)
