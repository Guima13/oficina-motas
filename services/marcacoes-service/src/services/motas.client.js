import { ErroApi } from "../middleware/erros.js";

// Confirma no motas-service que a mota existe e que o utilizador tem acesso a ela
export async function obterMota(motaId, { token, requestId }) {
  let resposta;
  try {
    resposta = await fetch(`${process.env.MOTAS_URL}/${encodeURIComponent(motaId)}`, {
      headers: { authorization: token, "x-request-id": requestId },
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    throw new ErroApi(503, "MOTAS_INDISPONIVEL", "Não foi possível confirmar a mota, tente mais tarde");
  }
  if (resposta.status === 403) throw new ErroApi(403, "SEM_PERMISSAO", "Esta mota é de outro cliente");
  if (resposta.status === 404 || resposta.status === 422) throw new ErroApi(422, "MOTA_INVALIDA", "A mota não existe");
  if (!resposta.ok) throw new ErroApi(503, "MOTAS_INDISPONIVEL", "Não foi possível confirmar a mota, tente mais tarde");
  return resposta.json();
}
