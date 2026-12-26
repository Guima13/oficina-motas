import { readFileSync } from "node:fs";
import express from "express";
import swaggerUi from "swagger-ui-express";
import { parse } from "yaml";
import { baseDadosDisponivel } from "./db.js";
import { registarPedidos } from "./logger.js";
import { rotaNaoEncontrada, tratarErros } from "./middleware/erros.js";
import routes from "./routes/index.js";

export const app = express();
app.use(registarPedidos);
app.use(express.json());
app.use((req, res, next) => { req.body ??= {}; next(); });

// /live: o processo está vivo (usado pelo Docker). /health: o serviço e a base de dados estão a funcionar.
app.get("/live", (req, res) => res.json({ servico: "notificacoes-service", estado: "ok" }));
app.get("/health", async (req, res) => {
  const ok = await baseDadosDisponivel();
  res.status(ok ? 200 : 503).json({ servico: "notificacoes-service", estado: ok ? "ok" : "degradado", db: ok ? "up" : "down" });
});

const openapi = parse(readFileSync(new URL("../openapi.yaml", import.meta.url), "utf8"));
app.get("/openapi.json", (req, res) => res.json(openapi));
app.use("/docs", swaggerUi.serve, swaggerUi.setup(openapi));

app.use("/", routes);
app.use(rotaNaoEncontrada);
app.use(tratarErros);
