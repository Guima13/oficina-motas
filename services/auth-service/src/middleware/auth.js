import jwt from "jsonwebtoken";
// Valida o token JWT enviado em Authorization: Bearer <token>
export function autenticar(req, res, next) {
  const [tipo, token] = (req.headers.authorization || "").split(" ");
  if (tipo !== "Bearer" || !token) return res.status(401).json({ code: "SEM_TOKEN", message: "Token em falta" });
  try { req.user = jwt.verify(token, process.env.JWT_SECRET); next(); }
  catch { res.status(401).json({ code: "TOKEN_INVALIDO", message: "Token inválido ou expirado" }); }
}
