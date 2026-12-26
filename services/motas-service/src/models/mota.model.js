import mongoose from "mongoose";

const limpar = (doc, ret) => { ret.id = ret._id; delete ret._id; };

const historicoSchema = new mongoose.Schema(
  {
    data: { type: Date, default: Date.now },
    descricao: { type: String, required: true, trim: true },
    quilometros: { type: Number, min: 0 },
    mecanicoId: String,
  },
  { toJSON: { transform: limpar } }
);

const motaSchema = new mongoose.Schema(
  {
    clienteId: { type: String, required: true, index: true },
    matricula: { type: String, required: true, unique: true, uppercase: true, trim: true, match: /^[A-Z0-9]{2}-[A-Z0-9]{2}-[A-Z0-9]{2}$/ },
    marca: { type: String, required: true, trim: true },
    modelo: { type: String, required: true, trim: true },
    ano: { type: Number, min: 1900, max: 2100 },
    quilometros: { type: Number, min: 0, default: 0 },
    historico: [historicoSchema],
  },
  { timestamps: { createdAt: "criadoEm", updatedAt: "atualizadoEm" }, versionKey: false, toJSON: { transform: limpar } }
);

export const Mota = mongoose.model("Mota", motaSchema, "motas");
