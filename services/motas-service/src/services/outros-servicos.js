// Pedidos HTTP aos outros serviços. Leva o token do utilizador, para as permissões serem as mesmas.
async function pedir(url, { token, requestId }) {
  const resposta = await fetch(url, {
    headers: { authorization: token, "x-request-id": requestId },
    signal: AbortSignal.timeout(3000),
  });
  if (!resposta.ok) throw new Error(`${url} respondeu ${resposta.status}`);
  return resposta.json();
}

export const marcacoesDaMota = (motaId, ctx) =>
  pedir(`${process.env.MARCACOES_URL}/?motaId=${encodeURIComponent(motaId)}`, ctx);

export const orcamentosDaMota = (motaId, ctx) =>
  pedir(`${process.env.OFICINA_URL}/orcamentos?motaId=${encodeURIComponent(motaId)}`, ctx);
