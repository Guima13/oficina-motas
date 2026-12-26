import * as servico from "../services/motas.service.js";

export async function listar(req, res) {
  res.json(await servico.listar(req.user));
}
export async function criar(req, res) {
  const mota = await servico.criar(req.body, req.user);
  res.status(201).location(`/api/motas/${mota.id}`).json(mota);
}
export async function obter(req, res) {
  res.json(await servico.obter(req.params.id, req.user));
}
export async function substituir(req, res) {
  res.json(await servico.substituir(req.params.id, req.body, req.user));
}
export async function alterar(req, res) {
  res.json(await servico.alterar(req.params.id, req.body, req.user));
}
export async function eliminar(req, res) {
  await servico.eliminar(req.params.id, req.user);
  res.status(204).end();
}
export async function adicionarHistorico(req, res) {
  res.status(201).json(await servico.adicionarHistorico(req.params.id, req.body, req.user));
}
