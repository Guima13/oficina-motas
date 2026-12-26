import { ehStaff } from "../middleware/auth.js";
import { ErroApi } from "../middleware/erros.js";
import { ESTADOS, Marcacao } from "../models/marcacao.model.js";
import { horasDoDia, validarData } from "./agenda.js";
import { publicar } from "./eventos.js";
import { obterMota } from "./motas.client.js";

// Para que estados pode passar cada marcação
const TRANSICOES = {
  PENDENTE: ["CONFIRMADA", "CANCELADA"],
  CONFIRMADA: ["EM_CURSO", "CANCELADA"],
  EM_CURSO: ["CONCLUIDA"],
  CONCLUIDA: [],
  CANCELADA: [],
};

const EVENTOS = { CONFIRMADA: "marcacao.confirmada", CONCLUIDA: "marcacao.concluida", CANCELADA: "marcacao.cancelada" };

const resumo = (m) => ({ marcacaoId: m.id, clienteId: m.clienteId, motaId: m.motaId, tipo: m.tipo, data: m.data });

const comVagaLivre = (gravar) =>
  gravar.catch((erro) => {
    if (erro.code === 11000) throw new ErroApi(409, "HORA_OCUPADA", "Essa hora já está ocupada");
    throw erro;
  });

export function listar({ motaId, estado }, user) {
  const filtro = ehStaff(user) ? {} : { clienteId: user.id };
  if (motaId) filtro.motaId = String(motaId);
  if (estado) filtro.estado = String(estado);
  return Marcacao.find(filtro).sort("data");
}

export async function disponibilidade(dia) {
  const horas = horasDoDia(String(dia));
  const ocupadas = await Marcacao.find({ data: { $in: horas }, ocupaVaga: true }).distinct("data");
  const ocupado = new Set(ocupadas.map((d) => d.getTime()));
  return horas.filter((h) => h > new Date() && !ocupado.has(h.getTime()));
}

export async function obter(id, user) {
  const marcacao = await Marcacao.findById(id);
  if (!marcacao) throw new ErroApi(404, "NAO_ENCONTRADO", "Marcação não encontrada");
  if (!ehStaff(user) && marcacao.clienteId !== user.id) throw new ErroApi(403, "SEM_PERMISSAO", "Esta marcação é de outro cliente");
  return marcacao;
}

export async function criar({ motaId, tipo, data, descricao }, ctx) {
  if (!motaId) throw new ErroApi(422, "DADOS_INVALIDOS", "motaId é obrigatório");
  const dataValida = validarData(data);
  const mota = await obterMota(motaId, ctx);
  const marcacao = await comVagaLivre(Marcacao.create({ clienteId: mota.clienteId, motaId: mota.id, tipo, data: dataValida, descricao }));
  await publicar("marcacao.criada", resumo(marcacao), ctx.requestId);
  return marcacao;
}

// PUT: substitui os dados da marcação, enquanto está pendente
export async function substituir(id, { tipo, data, descricao }, user) {
  const marcacao = await obter(id, user);
  if (marcacao.estado !== "PENDENTE") throw new ErroApi(409, "ESTADO_INVALIDO", "Só se pode editar uma marcação pendente");
  marcacao.tipo = tipo;
  marcacao.data = validarData(data);
  marcacao.descricao = descricao;
  return comVagaLivre(marcacao.save());
}

// PATCH: muda só o estado
export async function mudarEstado(id, { estado, trabalhoRealizado }, { user, requestId }) {
  if (!ESTADOS.includes(estado)) throw new ErroApi(422, "DADOS_INVALIDOS", `Estado inválido. Valores: ${ESTADOS.join(", ")}`);
  const marcacao = await obter(id, user);
  if (!ehStaff(user) && estado !== "CANCELADA") throw new ErroApi(403, "SEM_PERMISSAO", "O cliente só pode cancelar a marcação");
  if (!TRANSICOES[marcacao.estado].includes(estado))
    throw new ErroApi(409, "ESTADO_INVALIDO", `Não é possível passar de ${marcacao.estado} para ${estado}`);
  if (estado === "CONCLUIDA" && !trabalhoRealizado) throw new ErroApi(422, "DADOS_INVALIDOS", "Indicar o trabalho realizado");

  const alteracoes = { estado, ocupaVaga: estado !== "CANCELADA" };
  if (ehStaff(user)) alteracoes.mecanicoId = user.id;
  if (estado === "CONCLUIDA") alteracoes.trabalhoRealizado = trabalhoRealizado;
  // O estado antigo faz parte do filtro: se outro pedido o mudou entretanto, este não grava por cima
  const atualizada = await Marcacao.findOneAndUpdate({ _id: id, estado: marcacao.estado }, alteracoes, { returnDocument: "after", runValidators: true });
  if (!atualizada) throw new ErroApi(409, "ESTADO_INVALIDO", "A marcação foi alterada por outro pedido");

  if (EVENTOS[estado]) await publicar(EVENTOS[estado], resumo(atualizada), requestId);
  return atualizada;
}

export async function eliminar(id, user) {
  const marcacao = await obter(id, user);
  if (!["PENDENTE", "CANCELADA"].includes(marcacao.estado)) throw new ErroApi(409, "ESTADO_INVALIDO", "Só se pode eliminar uma marcação pendente ou cancelada");
  await marcacao.deleteOne();
}
