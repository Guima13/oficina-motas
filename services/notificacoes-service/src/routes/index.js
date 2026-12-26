import { Router } from "express";
import * as controller from "../controllers/notificacoes.controller.js";
import { autenticar, permitir } from "../middleware/auth.js";

const router = Router();
router.use(autenticar);

router.get("/", controller.listar);
router.post("/", permitir("mecanico", "admin"), controller.criar);
router.get("/:id", controller.obter);
router.patch("/:id", controller.atualizar);
router.delete("/:id", controller.eliminar);

export default router;
