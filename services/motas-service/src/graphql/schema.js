// Esboço do schema GraphQL da ficha da mota (a implementar)
export const typeDefs = `#graphql
  enum EstadoMarcacao { PENDENTE CONFIRMADA EM_CURSO CONCLUIDA CANCELADA }
  type Marcacao { id: ID! data: String! tipo: String! estado: EstadoMarcacao! }
  type Orcamento { id: ID! total: Float! aprovado: Boolean! }
  type Mota { id: ID! matricula: String! marca: String! modelo: String! ano: Int quilometros: Int
              marcacoes: [Marcacao!]! orcamentos: [Orcamento!]! }
  type Query { mota(id: ID!): Mota  minhasMotas: [Mota!]! }
`;
