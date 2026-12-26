import { ApolloServer } from "@apollo/server";
import { expressMiddleware } from "@as-integrations/express5";
import { resolvers } from "./resolvers.js";
import { typeDefs } from "./schema.js";

const apollo = new ApolloServer({ typeDefs, resolvers, introspection: true, includeStacktraceInErrorResponses: false });
await apollo.start();

export const graphql = expressMiddleware(apollo, {
  context: async ({ req }) => ({ user: req.user, token: req.headers.authorization, requestId: String(req.id) }),
});
