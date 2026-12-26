const dataHora = (d) => new Date(d).toLocaleString("pt-PT", { timeZone: "Europe/Lisbon", dateStyle: "short", timeStyle: "short" });
const euros = (v) => `${Number(v).toFixed(2).replace(".", ",")} €`;

// Texto e destinatário da notificação de cada tipo de evento
export const MENSAGENS = {
  "marcacao.criada": (d) => [d.clienteId, `Recebemos a sua marcação para ${dataHora(d.data)}.`],
  "marcacao.confirmada": (d) => [d.clienteId, `A sua marcação de ${dataHora(d.data)} está confirmada.`],
  "marcacao.cancelada": (d) => [d.clienteId, `A marcação de ${dataHora(d.data)} foi cancelada.`],
  "marcacao.concluida": (d) => [d.clienteId, "A sua mota está pronta. Já a pode vir buscar."],
  "orcamento.criado": (d) => [d.clienteId, `Tem um novo orçamento de ${euros(d.total)} para aprovar.`],
  "stock.baixo": (d) => ["admin", `Stock baixo: ${d.nome} (${d.referencia}) tem ${d.stock} unidades, mínimo ${d.stockMinimo}.`],
};
