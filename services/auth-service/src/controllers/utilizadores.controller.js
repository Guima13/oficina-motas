import * as servico from "../services/utilizadores.service.js";

// Autenticação e perfil do próprio utilizador
export async function registar(req, res) {
  const { nome, email, password } = req.body; // o papel nunca vem do registo público
  res.status(201).json(await servico.criar({ nome, email, password }));
}
export async function login(req, res) {
  res.json(await servico.login(req.body));
}
export async function verPerfil(req, res) {
  res.json(await servico.obter(req.user.id));
}
export async function editarPerfil(req, res) {
  const { nome, email, password } = req.body;
  res.json(await servico.atualizar(req.user.id, { nome, email, password }));
}

// Gestão de utilizadores (administrador)
export async function listar(req, res) {
  res.json(await servico.listar());
}
export async function criar(req, res) {
  const utilizador = await servico.criar(req.body);
  res.status(201).location(`/api/auth/utilizadores/${utilizador.id}`).json(utilizador);
}
export async function obter(req, res) {
  res.json(await servico.obter(req.params.id));
}
export async function atualizar(req, res) {
  res.json(await servico.atualizar(req.params.id, req.body));
}
export async function eliminar(req, res) {
  await servico.eliminar(req.params.id);
  res.status(204).end();
}
