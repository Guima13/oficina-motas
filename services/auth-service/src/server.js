import mongoose from "mongoose";
import { app } from "./app.js";
import { ligarBaseDados } from "./db.js";
import { logger } from "./logger.js";
import { criarAdminInicial } from "./services/utilizadores.service.js";

const port = process.env.PORT || 3001;
const server = app.listen(port, "0.0.0.0", () => logger.info(`auth-service a escutar na porta ${port}`));
ligarBaseDados(criarAdminInicial);

// O Swarm envia SIGTERM ao parar uma réplica: acaba os pedidos em curso antes de sair
process.on("SIGTERM", () => {
  server.close(async () => {
    await mongoose.disconnect();
    process.exit(0);
  });
});
