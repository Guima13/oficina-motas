import mongoose from "mongoose";

export const PAPEIS = ["cliente", "mecanico", "admin"];

const schema = new mongoose.Schema(
  {
    nome: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, match: /^\S+@\S+\.\S+$/ },
    passwordHash: { type: String, required: true, select: false },
    papel: { type: String, enum: PAPEIS, default: "cliente" },
  },
  {
    timestamps: { createdAt: "criadoEm", updatedAt: "atualizadoEm" },
    versionKey: false,
    toJSON: { transform: (doc, ret) => { ret.id = ret._id; delete ret._id; delete ret.passwordHash; } },
  }
);

export const Utilizador = mongoose.model("Utilizador", schema, "utilizadores");
