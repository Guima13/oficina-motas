import { logger } from "../logger.js";

export class ErroApi extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function rotaNaoEncontrada(req, res) {
  res.status(404).json({ code: "ROTA_NAO_ENCONTRADA", message: "Rota não encontrada" });
}

// 400: o pedido está mal escrito. 422: o JSON é válido, mas os dados não.
// Transforma qualquer erro numa resposta JSON com o código de estado certo
export function tratarErros(err, req, res, next) {
  if (err.status === 401) res.set("WWW-Authenticate", "Bearer");
  if (err instanceof ErroApi) return res.status(err.status).json({ code: err.code, message: err.message });
  if (err.name === "ValidationError" || err.name === "CastError")
    return res.status(422).json({ code: "DADOS_INVALIDOS", message: err.message });
  if (err.code === 11000)
    return res.status(409).json({ code: "DUPLICADO", message: `Já existe um registo com o mesmo valor: ${Object.keys(err.keyPattern || {}).join(", ")}` });
  if (err.type === "entity.parse.failed") return res.status(400).json({ code: "JSON_INVALIDO", message: "O corpo do pedido não é JSON válido" });
  if (/ServerSelection|MongoNetwork|MongoNotConnected/.test(err.name) || /buffering timed out/.test(err.message)) {
    logger.error({ request_id: req.id, err }, "base de dados indisponível");
    return res.status(503).json({ code: "BD_INDISPONIVEL", message: "Serviço temporariamente indisponível" });
  }
  logger.error({ request_id: req.id, err }, "erro inesperado");
  res.status(500).json({ code: "ERRO_INTERNO", message: "Erro interno do servidor" });
}
