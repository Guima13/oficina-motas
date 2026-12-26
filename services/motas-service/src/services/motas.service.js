import { ehStaff } from "../middleware/auth.js";
import { ErroApi } from "../middleware/erros.js";
import { Mota } from "../models/mota.model.js";

// O cliente só vê as suas motas; mecânicos e administradores veem todas
export const listar = (user) => Mota.find(ehStaff(user) ? {} : { clienteId: user.id }).sort("matricula");

export const listarDoCliente = (clienteId) => Mota.find({ clienteId }).sort("matricula");

export async function obter(id, user) {
  const mota = await Mota.findById(id);
  if (!mota) throw new ErroApi(404, "NAO_ENCONTRADO", "Mota não encontrada");
  if (!ehStaff(user) && mota.clienteId !== user.id) throw new ErroApi(403, "SEM_PERMISSAO", "Esta mota é de outro cliente");
  return mota;
}

export function criar({ matricula, marca, modelo, ano, quilometros, clienteId }, user) {
  // Na oficina, o mecânico pode registar a mota em nome de um cliente
  const dono = ehStaff(user) && clienteId ? clienteId : user.id;
  return Mota.create({ clienteId: dono, matricula, marca, modelo, ano, quilometros });
}

const CAMPOS = ["matricula", "marca", "modelo", "ano", "quilometros"];

// PUT: substitui todos os campos editáveis (os que faltarem ficam vazios)
export async function substituir(id, dados, user) {
  const mota = await obter(id, user);
  for (const campo of CAMPOS) mota[campo] = dados[campo];
  return mota.save();
}

// PATCH: altera só os campos enviados
export async function alterar(id, dados, user) {
  const mota = await obter(id, user);
  for (const campo of CAMPOS) if (campo in dados) mota[campo] = dados[campo];
  return mota.save();
}

export async function eliminar(id, user) {
  const mota = await obter(id, user);
  await mota.deleteOne();
}

export async function adicionarHistorico(id, { descricao, quilometros }, user) {
  const mota = await obter(id, user);
  mota.historico.push({ descricao, quilometros, mecanicoId: user.id });
  if (quilometros > mota.quilometros) mota.quilometros = quilometros;
  return mota.save();
}
