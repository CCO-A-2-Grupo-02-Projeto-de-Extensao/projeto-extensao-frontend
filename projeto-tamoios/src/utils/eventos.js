import { paraChaveData } from "./datas.js";

// Formato dos eventos da agenda depois de normalizados (ver normalizarEvento):
// { id, titulo, tipo, inicio, fim, horaInicio, serie, repeticao, repetirAte,
// descricao }, com `inicio`/`fim` em "AAAA-MM-DD" e `horaInicio` em
// "HH:mm:ss" ou null (dia inteiro).

const formatoMes = new Intl.DateTimeFormat("pt-BR", { month: "long" });

const NOMES_REPETICAO = {
  SEMANAL: "toda semana",
  QUINZENAL: "a cada 2 semanas",
  MENSAL: "todo mês",
};

// Avisado quando a agenda muda numa tela, para quem mais mostra eventos
// (o sino da barra do topo) recarregar sem esperar a próxima atualização.
export const EVENTO_AGENDA_ALTERADA = "agendaAlterada";

export function avisarAgendaAlterada() {
  window.dispatchEvent(new Event(EVENTO_AGENDA_ALTERADA));
}

export function normalizarEvento(evento) {
  const inicio = evento.dataInicio ?? "";
  return {
    id: evento.idEvento,
    titulo: evento.nome ?? "Evento",
    tipo: evento.tipo ?? "",
    inicio,
    fim: evento.dataFim ?? inicio,
    horaInicio: evento.horaInicio ?? null,
    serie: evento.serie ?? null,
    repeticao: evento.repeticao ?? null,
    repetirAte: evento.repetirAte ?? null,
    descricao: evento.descricao ?? "",
  };
}

export function normalizarEventos(eventos) {
  return eventos.map(normalizarEvento).filter((evento) => evento.inicio);
}

// Lê só a parte da data, no fuso local: `new Date("AAAA-MM-DD")` seria UTC e
// cairia no dia anterior no Brasil.
export function paraData(texto) {
  const [ano, mes, dia] = texto.slice(0, 10).split("-").map(Number);
  return new Date(ano, mes - 1, dia);
}

function somarDias(data, dias) {
  const resultado = new Date(data.getFullYear(), data.getMonth(), data.getDate());
  resultado.setDate(resultado.getDate() + dias);
  return resultado;
}

/**
 * Próximos eventos em ordem cronológica, comparando por chave de dia
 * (paraChaveData) para não sofrer com fuso horário.
 *
 * - Sem `dias`: tudo o que ainda não terminou (inclui os que estão em curso).
 * - Com `dias`: só os que começam de hoje até `dias` dias à frente.
 */
export function filtrarProximosEventos(eventos, { hoje = new Date(), dias, limite } = {}) {
  const hojeChave = paraChaveData(hoje);
  const ateChave = dias == null ? null : paraChaveData(somarDias(hoje, dias));

  const proximos = eventos
    .filter((evento) => {
      const inicio = evento.inicio.slice(0, 10);
      if (ateChave === null) return evento.fim.slice(0, 10) >= hojeChave;
      return inicio >= hojeChave && inicio <= ateChave;
    })
    .sort(
      (a, b) =>
        a.inicio.localeCompare(b.inicio) ||
        (a.horaInicio ?? "").localeCompare(b.horaInicio ?? "")
    );

  return limite == null ? proximos : proximos.slice(0, limite);
}

// "Hoje", "Amanhã" ou null, comparando pelo dia de início do evento.
export function rotuloProximidade(evento, hoje = new Date()) {
  const inicio = evento.inicio.slice(0, 10);
  if (inicio === paraChaveData(hoje)) return "Hoje";
  if (inicio === paraChaveData(somarDias(hoje, 1))) return "Amanhã";
  return null;
}

// "19:00" quando o evento tem horário; null para eventos de dia inteiro.
export function horarioInicio(evento) {
  return evento.horaInicio?.slice(0, 5) || null;
}

export function intervalo(evento) {
  const inicio = paraData(evento.inicio);
  const fim = paraData(evento.fim);
  const diaEMes = (data) => `${data.getDate()} de ${formatoMes.format(data)}`;
  const hora = horarioInicio(evento);
  if (evento.inicio === evento.fim) {
    return hora ? `${diaEMes(inicio)}, às ${hora}` : diaEMes(inicio);
  }
  if (inicio.getMonth() === fim.getMonth()) {
    return `${inicio.getDate()} a ${diaEMes(fim)}`;
  }
  return `${diaEMes(inicio)} a ${diaEMes(fim)}`;
}

export function resumoRepeticao(evento) {
  if (!evento.repeticao) return evento.serie ? "Faz parte de uma série." : null;
  const regra = `Repete ${NOMES_REPETICAO[evento.repeticao]}`;
  if (!evento.repetirAte) return `${regra}, sem data final.`;
  const ate = paraData(evento.repetirAte);
  return `${regra} até ${ate.getDate()} de ${formatoMes.format(ate)} de ${ate.getFullYear()}.`;
}
