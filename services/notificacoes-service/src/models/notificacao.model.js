import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    destinatario: { type: String, required: true, index: true }, // id do utilizador, ou "admin" para todos os administradores
    tipo: { type: String, required: true },
    mensagem: { type: String, required: true, trim: true },
    lida: { type: Boolean, default: false },
    eventoId: { type: String, unique: true, sparse: true }, // evita notificações repetidas se o evento chegar duas vezes
  },
  {
    timestamps: { createdAt: "criadoEm", updatedAt: false },
    versionKey: false,
    toJSON: { transform: (doc, ret) => { ret.id = ret._id; delete ret._id; delete ret.eventoId; } },
  }
);

export const Notificacao = mongoose.model("Notificacao", schema, "notificacoes");
