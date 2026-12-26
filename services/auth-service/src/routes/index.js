import { Router } from "express";
import * as controller from "../controllers/utilizadores.controller.js";
import { autenticar, permitir } from "../middleware/auth.js";

const router = Router();

router.post("/registo", controller.registar);
router.post("/login", controller.login);
router.get("/perfil", autenticar, controller.verPerfil);
router.patch("/perfil", autenticar, controller.editarPerfil);

const admin = [autenticar, permitir("admin")];
router.get("/utilizadores", admin, controller.listar);
router.post("/utilizadores", admin, controller.criar);
router.get("/utilizadores/:id", admin, controller.obter);
router.patch("/utilizadores/:id", admin, controller.atualizar);
router.delete("/utilizadores/:id", admin, controller.eliminar);

export default router;
