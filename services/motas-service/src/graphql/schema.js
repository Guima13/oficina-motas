// marcacoes e orcamentos podem ser null: se um serviço falhar, a ficha vem na mesma com o resto
export const typeDefs = `#graphql
  enum EstadoMarcacao { PENDENTE CONFIRMADA EM_CURSO CONCLUIDA CANCELADA }
  enum EstadoOrcamento { PENDENTE ACEITE RECUSADO }

  type Historico { id: ID! data: String! descricao: String! quilometros: Int }
  type Marcacao { id: ID! data: String! tipo: String! estado: EstadoMarcacao! descricao: String trabalhoRealizado: String }
  type Orcamento { id: ID! marcacaoId: ID! total: Float! estado: EstadoOrcamento! }

  type Mota {
    id: ID!
    matricula: String!
    marca: String!
    modelo: String!
    ano: Int
    quilometros: Int
    historico: [Historico!]!
    marcacoes: [Marcacao!]
    orcamentos: [Orcamento!]
  }

  type Query {
    mota(id: ID!): Mota
    minhasMotas: [Mota!]!
  }
`;
