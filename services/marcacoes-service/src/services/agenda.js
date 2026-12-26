import { ErroApi } from "../middleware/erros.js";

// A oficina abre de segunda a sexta e recebe uma mota por hora, das 9h às 17h (hora de Lisboa)
const HORAS = [9, 10, 11, 12, 13, 14, 15, 16, 17];
const formato = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Lisbon", weekday: "short", hour: "2-digit", hourCycle: "h23" });

function partesLisboa(data) {
  const p = Object.fromEntries(formato.formatToParts(data).map(({ type, value }) => [type, value]));
  return { hora: Number(p.hour), fimDeSemana: ["Sat", "Sun"].includes(p.weekday) };
}

const dentroDoHorario = (data) => {
  const { hora, fimDeSemana } = partesLisboa(data);
  return !fimDeSemana && HORAS.includes(hora) && data.getTime() % 3_600_000 === 0;
};

export function validarData(valor) {
  const data = new Date(valor);
  if (!valor || Number.isNaN(data.getTime())) throw new ErroApi(422, "DATA_INVALIDA", "Data em falta ou inválida (usar ISO 8601)");
  if (data <= new Date()) throw new ErroApi(422, "DATA_INVALIDA", "A data tem de ser no futuro");
  if (!dentroDoHorario(data)) throw new ErroApi(422, "FORA_DO_HORARIO", "Só há marcações à hora certa, das 9h às 17h, de segunda a sexta");
  return data;
}

// Todas as horas de funcionamento de um dia (AAAA-MM-DD)
export function horasDoDia(dia) {
  const inicio = new Date(`${dia}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia) || Number.isNaN(inicio.getTime())) throw new ErroApi(422, "DIA_INVALIDO", "Indicar o dia como AAAA-MM-DD");
  return Array.from({ length: 24 }, (_, h) => new Date(inicio.getTime() + h * 3_600_000)).filter(dentroDoHorario);
}
