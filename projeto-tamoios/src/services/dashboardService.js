import { getClasses, getEspecialidades } from "./classesService.js";
import { getMembros } from "./membrosService.js";
import { getEventos } from "./chamadasService.js";
import { normalizarEventos } from "../utils/eventos.js";

function valorOuNulo(resultado) {
  return resultado.status === "fulfilled" ? resultado.value : null;
}

export async function getDadosDashboard() {
  const [membros, especialidades, classes, eventos] = (
    await Promise.allSettled([
      getMembros(),
      getEspecialidades(),
      getClasses(),
      getEventos(),
    ])
  ).map(valorOuNulo);

  return {
    membros,
    totalEspecialidades: especialidades?.length ?? null,
    totalClasses: classes?.length ?? null,
    eventos: Array.isArray(eventos) ? normalizarEventos(eventos) : null,
  };
}
