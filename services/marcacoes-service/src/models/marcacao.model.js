import mongoose from "mongoose";

export const ESTADOS = ["PENDENTE", "CONFIRMADA", "EM_CURSO", "CONCLUIDA", "CANCELADA"];

const schema = new mongoose.Schema(
  {
    clienteId: { type: String, required: true, index: true },
    motaId: { type: String, required: true, index: true },
    tipo: { type: String, enum: ["REVISAO", "REPARACAO"], required: true },
    data: { type: Date, required: true },
    descricao: { type: String, trim: true },
    estado: { type: String, enum: ESTADOS, default: "PENDENTE" },
    trabalhoRealizado: { type: String, trim: true },
    mecanicoId: String,
    ocupaVaga: { type: Boolean, default: true }, // passa a false quando é cancelada
  },
  {
    timestamps: { createdAt: "criadoEm", updatedAt: "atualizadoEm" },
    versionKey: false,
    toJSON: { transform: (doc, ret) => { ret.id = ret._id; delete ret._id; delete ret.ocupaVaga; } },
  }
);

// Uma mota por hora. É a base de dados que garante, mesmo com várias réplicas a gravar ao mesmo tempo.
schema.index({ data: 1 }, { unique: true, partialFilterExpression: { ocupaVaga: true } });

export const Marcacao = mongoose.model("Marcacao", schema, "marcacoes");
