import * as servico from "../services/marcacoes.service.js";

const contexto = (req) => ({ user: req.user, token: req.headers.authorization, requestId: String(req.id) });

export async function listar(req, res) {
  res.json(await servico.listar(req.query, req.user));
}
export async function disponibilidade(req, res) {
  res.json({ dia: req.query.dia, horas: await servico.disponibilidade(req.query.dia) });
}
export async function criar(req, res) {
  const marcacao = await servico.criar(req.body, contexto(req));
  res.status(201).location(`/api/marcacoes/${marcacao.id}`).json(marcacao);
}
export async function obter(req, res) {
  res.json(await servico.obter(req.params.id, req.user));
}
export async function substituir(req, res) {
  res.json(await servico.substituir(req.params.id, req.body, req.user));
}
export async function mudarEstado(req, res) {
  res.json(await servico.mudarEstado(req.params.id, req.body, contexto(req)));
}
export async function eliminar(req, res) {
  await servico.eliminar(req.params.id, req.user);
  res.status(204).end();
}
