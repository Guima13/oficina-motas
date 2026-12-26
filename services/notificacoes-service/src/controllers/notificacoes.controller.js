import * as servico from "../services/notificacoes.service.js";

export async function listar(req, res) {
  res.json(await servico.listar(req.query, req.user));
}
export async function criar(req, res) {
  const notificacao = await servico.criar(req.body);
  res.status(201).location(`/api/notificacoes/${notificacao.id}`).json(notificacao);
}
export async function obter(req, res) {
  res.json(await servico.obter(req.params.id, req.user));
}
export async function atualizar(req, res) {
  res.json(await servico.atualizar(req.params.id, req.body, req.user));
}
export async function eliminar(req, res) {
  await servico.eliminar(req.params.id, req.user);
  res.status(204).end();
}
