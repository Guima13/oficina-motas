import mongoose from "mongoose";
import { logger } from "./logger.js";

mongoose.set("autoIndex", false); // os índices são criados abaixo, depois de haver ligação
mongoose.set("bufferTimeoutMS", 5000);

// Tenta ligar até conseguir: no arranque a base de dados pode demorar mais do que o serviço
export async function ligarBaseDados(aoLigar = async () => {}) {
  while (true) {
    try {
      await mongoose.connect(process.env.MONGO_URL, { serverSelectionTimeoutMS: 5000 });
      for (const modelo of Object.values(mongoose.models)) await modelo.createIndexes();
      await aoLigar();
      logger.info("ligado ao MongoDB");
      return;
    } catch (erro) {
      logger.warn({ erro: erro.message }, "MongoDB indisponível, nova tentativa em 3s");
      await mongoose.disconnect();
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

export async function baseDadosDisponivel() {
  try {
    if (mongoose.connection.readyState !== 1) return false;
    await mongoose.connection.db.command({ ping: 1 });
    return true;
  } catch {
    return false;
  }
}
