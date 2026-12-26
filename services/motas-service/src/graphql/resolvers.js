import { GraphQLError } from "graphql";
import { logger } from "../logger.js";
import * as motas from "../services/motas.service.js";
import { marcacoesDaMota, orcamentosDaMota } from "../services/outros-servicos.js";

async function buscar(nome, pedido, ctx) {
  try {
    return await pedido;
  } catch (erro) {
    logger.warn({ request_id: ctx.requestId, erro: erro.message }, `${nome} indisponível`);
    throw new GraphQLError(`${nome} indisponível`, { extensions: { code: "SERVICO_INDISPONIVEL" } });
  }
}

export const resolvers = {
  Query: {
    mota: async (_, { id }, ctx) => {
      try {
        return await motas.obter(id, ctx.user);
      } catch (erro) {
        if (erro.status === 404 || erro.name === "CastError") return null;
        if (erro.status === 403) throw new GraphQLError(erro.message, { extensions: { code: "FORBIDDEN" } });
        throw erro;
      }
    },
    minhasMotas: (_, __, ctx) => motas.listarDoCliente(ctx.user.id),
  },
  Mota: {
    marcacoes: (mota, _, ctx) => buscar("marcacoes-service", marcacoesDaMota(mota.id, ctx), ctx),
    orcamentos: (mota, _, ctx) => buscar("oficina-service", orcamentosDaMota(mota.id, ctx), ctx),
  },
  Historico: { data: (h) => h.data.toISOString() },
};
