import amqp from "amqplib";
import { logger } from "../logger.js";
import { MENSAGENS } from "./mensagens.js";
import { criarDeEvento } from "./notificacoes.service.js";

const EXCHANGE = "oficina";
const FILA = "notificacoes";
const FILA_ERROS = "notificacoes.erros";
const urls = (process.env.RABBITMQ_URLS || "").split(",").filter(Boolean);

async function tratar(canal, msg) {
  if (!msg) return canal.connection.close(); // a fila foi removida: volta a ligar e cria-a de novo
  let evento;
  try {
    evento = JSON.parse(msg.content.toString());
    if (!evento.id || !MENSAGENS[evento.tipo]) throw new Error("evento desconhecido");
  } catch (erro) {
    logger.error({ erro: erro.message }, "evento inválido, enviado para a fila de erros");
    return canal.nack(msg, false, false);
  }
  try {
    await criarDeEvento(evento);
    canal.ack(msg);
    logger.info({ request_id: evento.requestId, evento: evento.tipo, eventoId: evento.id }, "notificação criada");
  } catch (erro) {
    // Falha temporária (ex.: base de dados em baixo): espera e devolve o evento à fila
    logger.error({ erro: erro.message, eventoId: evento.id }, "falha ao tratar o evento, volta à fila");
    setTimeout(() => { try { canal.nack(msg); } catch { /* o canal já fechou e o RabbitMQ reenvia */ } }, 5000);
  }
}

export async function consumirEventos() {
  for (const url of urls) {
    try {
      const ligacao = await amqp.connect(url, { timeout: 5000 });
      ligacao.on("error", () => {});
      const canal = await ligacao.createChannel();
      canal.on("error", () => {});
      await canal.assertExchange(EXCHANGE, "topic", { durable: true });
      // As filas quorum guardam cópias das mensagens em vários nós do cluster
      const quorum = { "x-queue-type": "quorum" };
      await canal.assertQueue(FILA_ERROS, { durable: true, arguments: quorum });
      await canal.assertQueue(FILA, {
        durable: true,
        arguments: { ...quorum, "x-dead-letter-exchange": "", "x-dead-letter-routing-key": FILA_ERROS, "x-delivery-limit": 100 },
      });
      for (const tipo of Object.keys(MENSAGENS)) await canal.bindQueue(FILA, EXCHANGE, tipo);
      await canal.prefetch(10);
      await canal.consume(FILA, (msg) => tratar(canal, msg));
      ligacao.on("close", () => setTimeout(consumirEventos, 2000));
      logger.info("a consumir eventos do RabbitMQ");
      return;
    } catch (erro) {
      logger.warn({ erro: erro.message }, "nó do RabbitMQ indisponível");
    }
  }
  setTimeout(consumirEventos, 3000);
}
