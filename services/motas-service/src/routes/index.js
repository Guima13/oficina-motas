import { Router } from "express";
import * as controller from "../controllers/motas.controller.js";
import { graphql } from "../graphql/index.js";
import { autenticar, permitir } from "../middleware/auth.js";

const router = Router();
router.use(autenticar);

router.use("/graphql", graphql);

router.get("/", controller.listar);
router.post("/", controller.criar);
router.get("/:id", controller.obter);
router.put("/:id", controller.substituir);
router.patch("/:id", controller.alterar);
router.delete("/:id", controller.eliminar);
router.post("/:id/historico", permitir("mecanico", "admin"), controller.adicionarHistorico);

export default router;
