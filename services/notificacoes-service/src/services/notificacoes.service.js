import { ErroApi } from "../middleware/erros.js";
import { Notificacao } from "../models/notificacao.model.js";
import { MENSAGENS } from "./mensagens.js";

const destinatarios = (user) => (user.papel === "admin" ? [user.id, "admin"] : [user.id]);

export function listar({ lida }, user) {
  const filtro = { destinatario: { $in: destinatarios(user) } };
  if (lida !== undefined) filtro.lida = lida === "true";
  return Notificacao.find(filtro).sort("-criadoEm").limit(100);
}

export async function obter(id, user) {
  const notificacao = await Notificacao.findById(id);
  if (!notificacao) throw new ErroApi(404, "NAO_ENCONTRADO", "Notificação não encontrada");
  if (!destinatarios(user).includes(notificacao.destinatario)) throw new ErroApi(403, "SEM_PERMISSAO", "Esta notificação é de outro utilizador");
  return notificacao;
}

export const criar = ({ destinatario, mensagem }) => Notificacao.create({ destinatario, mensagem, tipo: "manual" });

export async function atualizar(id, { lida }, user) {
  if (typeof lida !== "boolean") throw new ErroApi(422, "DADOS_INVALIDOS", "lida tem de ser true ou false");
  const notificacao = await obter(id, user);
  notificacao.lida = lida;
  return notificacao.save();
}

export async function eliminar(id, user) {
  const notificacao = await obter(id, user);
  await notificacao.deleteOne();
}

export async function criarDeEvento({ id, tipo, dados }) {
  const [destinatario, mensagem] = MENSAGENS[tipo](dados);
  try {
    await Notificacao.create({ destinatario, mensagem, tipo, eventoId: id });
  } catch (erro) {
    if (erro.code !== 11000) throw erro; // já tinha sido tratado
  }
}
