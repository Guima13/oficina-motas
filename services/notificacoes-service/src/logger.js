import pino from "pino";

// Logs estruturados em JSON, com o nome do serviço em cada linha
export const logger = pino({
  base: { servico: "notificacoes-service" },
  timestamp: pino.stdTimeFunctions.isoTime,
  formatters: { level: (level) => ({ level }) },
  redact: ["password", "authorization"],
});

// Regista o fim de cada pedido. O request_id vem do gateway, para seguir o pedido entre serviços.
export function registarPedidos(req, res, next) {
  const inicio = performance.now();
  req.id = req.headers["x-request-id"] || crypto.randomUUID();
  if (["/live", "/health"].includes(req.path)) return next();
  res.once("finish", () => {
    const estado_http = res.statusCode;
    const nivel = estado_http >= 500 ? "error" : estado_http >= 400 ? "warn" : "info";
    logger[nivel](
      { request_id: req.id, metodo: req.method, caminho: req.originalUrl.split("?")[0], estado_http, duracao_ms: Math.round(performance.now() - inicio) },
      "Pedido concluído"
    );
  });
  next();
}
