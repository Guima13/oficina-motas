import { Router } from "express";
import * as controller from "../controllers/marcacoes.controller.js";
import { autenticar } from "../middleware/auth.js";

const router = Router();
router.use(autenticar);

router.get("/", controller.listar);
router.post("/", controller.criar);
router.get("/disponibilidade", controller.disponibilidade);
router.get("/:id", controller.obter);
router.put("/:id", controller.substituir);
router.patch("/:id", controller.mudarEstado);
router.delete("/:id", controller.eliminar);

export default router;
