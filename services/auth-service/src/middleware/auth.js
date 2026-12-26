import jwt from "jsonwebtoken";
import { ErroApi } from "./erros.js";

// Valida o token JWT enviado em Authorization: Bearer <token>
export function autenticar(req, res, next) {
  const [tipo, token] = (req.headers.authorization || "").split(" ");
  if (tipo !== "Bearer" || !token) throw new ErroApi(401, "SEM_TOKEN", "Token em falta");
  try {
    const dados = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"], issuer: "oficina-motas", audience: "oficina-motas" });
    req.user = { id: dados.sub, papel: dados.papel };
  } catch {
    throw new ErroApi(401, "TOKEN_INVALIDO", "Token inválido ou expirado");
  }
  next();
}

// Só deixa passar os papéis indicados: permitir("mecanico", "admin")
export const permitir = (...papeis) => (req, res, next) => {
  if (!papeis.includes(req.user.papel)) throw new ErroApi(403, "SEM_PERMISSAO", "Não tem permissão para esta operação");
  next();
};

export const ehStaff = (user) => ["mecanico", "admin"].includes(user.papel);
