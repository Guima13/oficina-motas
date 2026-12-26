import mongoose from "mongoose";
import { app } from "./app.js";
import { ligarBaseDados } from "./db.js";
import { logger } from "./logger.js";
import { ligarEventos } from "./services/eventos.js";

const port = process.env.PORT || 3003;
const server = app.listen(port, "0.0.0.0", () => logger.info(`marcacoes-service a escutar na porta ${port}`));
ligarBaseDados();
ligarEventos();

// O Swarm envia SIGTERM ao parar uma réplica: acaba os pedidos em curso antes de sair
process.on("SIGTERM", () => {
  server.close(async () => {
    await mongoose.disconnect();
    process.exit(0);
  });
});
