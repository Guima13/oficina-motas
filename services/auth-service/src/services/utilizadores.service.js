import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { ErroApi } from "../middleware/erros.js";
import { Utilizador } from "../models/utilizador.model.js";

const VALIDADE_TOKEN = 2 * 60 * 60; // segundos

function cifrar(password) {
  if (typeof password !== "string" || password.length < 8 || Buffer.byteLength(password) > 72)
    throw new ErroApi(422, "PASSWORD_INVALIDA", "A password deve ter entre 8 e 72 caracteres");
  return bcrypt.hash(password, 10);
}

export async function criar({ nome, email, password, papel }) {
  const passwordHash = await cifrar(password);
  return Utilizador.create({ nome, email, passwordHash, papel });
}

export async function login({ email, password }) {
  const utilizador = await Utilizador.findOne({ email: String(email).toLowerCase().trim() }).select("+passwordHash");
  if (!utilizador || !(await bcrypt.compare(String(password), utilizador.passwordHash)))
    throw new ErroApi(401, "CREDENCIAIS_INVALIDAS", "Email ou password errados");
  const access_token = jwt.sign({ papel: utilizador.papel }, process.env.JWT_SECRET, {
    subject: utilizador.id,
    issuer: "oficina-motas",
    audience: "oficina-motas",
    expiresIn: VALIDADE_TOKEN,
  });
  return { access_token, token_type: "Bearer", expires_in: VALIDADE_TOKEN };
}

export const listar = () => Utilizador.find().sort("nome");

export async function obter(id) {
  const utilizador = await Utilizador.findById(id);
  if (!utilizador) throw new ErroApi(404, "NAO_ENCONTRADO", "Utilizador não encontrado");
  return utilizador;
}

export async function atualizar(id, { nome, email, password, papel }) {
  const utilizador = await obter(id);
  if (nome !== undefined) utilizador.nome = nome;
  if (email !== undefined) utilizador.email = email;
  if (papel !== undefined) utilizador.papel = papel;
  if (password !== undefined) utilizador.passwordHash = await cifrar(password);
  return utilizador.save();
}

export async function eliminar(id) {
  const { deletedCount } = await Utilizador.deleteOne({ _id: id });
  if (!deletedCount) throw new ErroApi(404, "NAO_ENCONTRADO", "Utilizador não encontrado");
}

// O registo público só cria clientes, por isso o primeiro administrador é criado no arranque
export async function criarAdminInicial() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD || (await Utilizador.exists({ papel: "admin" }))) return;
  try {
    await criar({ nome: "Administrador", email: ADMIN_EMAIL, password: ADMIN_PASSWORD, papel: "admin" });
  } catch (erro) {
    if (erro.code !== 11000) throw erro; // outra réplica já o criou
  }
}
