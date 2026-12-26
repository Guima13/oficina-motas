import amqp from "amqplib";
import { logger } from "../logger.js";

const EXCHANGE = "oficina";
const urls = (process.env.RABBITMQ_URLS || "").split(",").filter(Boolean);
let canal = null;

// Liga ao primeiro nó do cluster que responder e volta a ligar se a ligação cair
export async function ligarEventos() {
  for (const url of urls) {
    try {
      const ligacao = await amqp.connect(url, { timeout: 5000 });
      ligacao.on("error", () => {});
      const novo = await ligacao.createConfirmChannel();
      novo.on("error", () => {});
      await novo.assertExchange(EXCHANGE, "topic", { durable: true });
      ligacao.on("close", () => { canal = null; setTimeout(ligarEventos, 2000); });
      canal = novo;
      logger.info("ligado ao RabbitMQ");
      return;
    } catch (erro) {
      logger.warn({ erro: erro.message }, "nó do RabbitMQ indisponível");
    }
  }
  setTimeout(ligarEventos, 3000);
}

// Se o RabbitMQ falhar, a marcação fica guardada na mesma e o erro vai para os logs
export async function publicar(tipo, dados, requestId) {
  const evento = { id: crypto.randomUUID(), tipo, data: new Date().toISOString(), requestId, dados };
  try {
    if (!canal) throw new Error("sem ligação ao RabbitMQ");
    await new Promise((ok, falhou) => {
      const limite = setTimeout(() => falhou(new Error("sem confirmação do RabbitMQ")), 3000);
      canal.publish(EXCHANGE, tipo, Buffer.from(JSON.stringify(evento)), { persistent: true, contentType: "application/json", messageId: evento.id },
        (erro) => { clearTimeout(limite); erro ? falhou(erro) : ok(); });
    });
    logger.info({ request_id: requestId, evento: tipo, eventoId: evento.id }, "evento publicado");
  } catch (erro) {
    logger.error({ request_id: requestId, evento: tipo, dados, erro: erro.message }, "evento não publicado");
  }
}
