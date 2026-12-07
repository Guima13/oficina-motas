// notificacoes-service — Consome eventos do RabbitMQ e regista/envia notificações
import express from "express";
import mongoose from "mongoose";
import pinoHttp from "pino-http";
import { logger } from "./logger.js";
import routes from "./routes/index.js";

const app = express();
app.use(express.json());
app.use(pinoHttp({ logger }));

// Health check usado pelo Docker, pelo NGINX e pelo Swarm
app.get("/health", (req, res) => {
  const db = mongoose.connection.readyState === 1 ? "up" : "down";
  res.status(db === "up" ? 200 : 503).json({ servico: "notificacoes-service", estado: db === "up" ? "ok" : "degradado", db });
});

app.use("/", routes);

const port = process.env.PORT || 3005;
await mongoose.connect(process.env.MONGO_URL);
app.listen(port, "0.0.0.0", () => logger.info(`notificacoes-service a escutar na porta ${port}`));
