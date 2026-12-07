import pino from "pino";
// Logs estruturados em JSON, com o nome do serviço em cada linha
export const logger = pino({ base: { servico: "notificacoes-service" }, level: process.env.LOG_LEVEL || "info" });
