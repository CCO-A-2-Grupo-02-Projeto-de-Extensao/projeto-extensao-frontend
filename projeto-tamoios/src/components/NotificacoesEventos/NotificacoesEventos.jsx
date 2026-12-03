import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import CloseIcon from "@mui/icons-material/Close";
import NotificationsIcon from "@mui/icons-material/Notifications";
import NotificationsNoneOutlinedIcon from "@mui/icons-material/NotificationsNoneOutlined";
import { Tooltip } from "@mui/material";

import { EventoDetalheModal } from "../EventoDetalheModal/EventoDetalheModal.jsx";
import { Esqueleto } from "../Esqueleto/Esqueleto.jsx";
import { getEventos } from "../../services/chamadasService.js";
import {
  EVENTO_AGENDA_ALTERADA,
  filtrarProximosEventos,
  horarioInicio,
  intervalo,
  normalizarEventos,
  paraData,
  resumoRepeticao,
  rotuloProximidade,
} from "../../utils/eventos.js";
import { lerUsuarioLogado } from "../../utils/sessao.js";
import styles from "../../styles/notificacoesEventos.module.css";

const DIAS_ANTECEDENCIA = 7;
const INTERVALO_ATUALIZACAO = 5 * 60 * 1000;

const formatoData = new Intl.DateTimeFormat("pt-BR", {
  weekday: "short",
  day: "numeric",
  month: "short",
});

// Os IDs já vistos ficam por usuário, para quem divide o navegador não
// "ler" as notificações do outro.
function chaveVistos() {
  const usuario = lerUsuarioLogado();
  const dono = usuario.idPessoa ?? usuario.email ?? "anonimo";
  return `notificacoesEventosVistos:${dono}`;
}

function lerVistos() {
  try {
    const salvos = JSON.parse(localStorage.getItem(chaveVistos()));
    return new Set(Array.isArray(salvos) ? salvos.map(String) : []);
  } catch {
    return new Set();
  }
}

function salvarVistos(ids) {
  try {
    localStorage.setItem(chaveVistos(), JSON.stringify([...ids]));
  } catch {
    // Sem localStorage (modo privado cheio etc.): o contador só não persiste.
  }
}

export function NotificacoesEventos() {
  const [aberto, setAberto] = useState(false);
  const [estado, setEstado] = useState(() => ({
    status: "carregando",
    eventos: [],
    hoje: new Date(),
  }));
  const [vistos, setVistos] = useState(lerVistos);
  const [eventoAberto, setEventoAberto] = useState(null);
  const area = useRef(null);
  const abertoRef = useRef(false);
  const ultimaBusca = useRef(0);

  const proximos = useMemo(
    () =>
      estado.status === "ok"
        ? filtrarProximosEventos(estado.eventos, {
            hoje: estado.hoje,
            dias: DIAS_ANTECEDENCIA,
          })
        : [],
    [estado]
  );
  const naoVistos = proximos.filter((evento) => !vistos.has(String(evento.id))).length;

  // Marca como vistos exatamente os eventos da janela atual: os que já
  // passaram saem da lista sozinhos, e o localStorage não cresce para sempre.
  const marcarVistos = useCallback((eventos) => {
    const ids = new Set(eventos.map((evento) => String(evento.id)));
    salvarVistos(ids);
    setVistos(ids);
  }, []);

  const carregar = useCallback(() => {
    const busca = ++ultimaBusca.current;
    return getEventos()
      .then((resposta) => {
        if (busca !== ultimaBusca.current) return;
        const eventos = Array.isArray(resposta) ? normalizarEventos(resposta) : [];
        const hoje = new Date();
        setEstado({ status: "ok", eventos, hoje });
        if (abertoRef.current) {
          marcarVistos(
            filtrarProximosEventos(eventos, { hoje, dias: DIAS_ANTECEDENCIA })
          );
        }
      })
      .catch(() => {
        if (busca !== ultimaBusca.current) return;
        setEstado((atual) => ({ ...atual, status: "erro" }));
      });
  }, [marcarVistos]);

  useEffect(() => {
    void carregar();
    const intervalo = window.setInterval(carregar, INTERVALO_ATUALIZACAO);
    window.addEventListener(EVENTO_AGENDA_ALTERADA, carregar);
    return () => {
      window.clearInterval(intervalo);
      window.removeEventListener(EVENTO_AGENDA_ALTERADA, carregar);
    };
  }, [carregar]);

  const alternar = useCallback(
    (abrir) => {
      abertoRef.current = abrir;
      setAberto(abrir);
      if (abrir && estado.status === "ok") marcarVistos(proximos);
    },
    [estado.status, marcarVistos, proximos]
  );

  useEffect(() => {
    if (!aberto) return;

    const aoTeclar = (evento) => {
      if (evento.key === "Escape") alternar(false);
    };
    const aoApontarFora = (evento) => {
      if (!area.current?.contains(evento.target)) alternar(false);
    };

    document.addEventListener("keydown", aoTeclar);
    document.addEventListener("mousedown", aoApontarFora);

    return () => {
      document.removeEventListener("keydown", aoTeclar);
      document.removeEventListener("mousedown", aoApontarFora);
    };
  }, [aberto, alternar]);

  const rotuloBotao =
    naoVistos > 0
      ? `Notificações: ${naoVistos} ${naoVistos === 1 ? "evento novo" : "eventos novos"}`
      : "Notificações";

  return (
    <div className={styles.area} ref={area}>
      <Tooltip arrow placement="bottom" title="Próximos eventos">
        <button
          type="button"
          className={styles.botao}
          onClick={() => alternar(!aberto)}
          aria-expanded={aberto}
          aria-haspopup="dialog"
          aria-label={rotuloBotao}
        >
          {naoVistos > 0 ? (
            <NotificationsIcon fontSize="small" />
          ) : (
            <NotificationsNoneOutlinedIcon fontSize="small" />
          )}
          {naoVistos > 0 && (
            <span className={styles.contador} aria-hidden="true">
              {naoVistos > 9 ? "9+" : naoVistos}
            </span>
          )}
        </button>
      </Tooltip>

      {aberto && (
        <div className={styles.painel} role="dialog" aria-label="Próximos eventos">
          <header className={styles.cabecalho}>
            <h2 className={styles.titulo}>Próximos eventos</h2>
            <button
              type="button"
              className={styles.botaoFechar}
              onClick={() => alternar(false)}
              title="Fechar"
              aria-label="Fechar notificações"
            >
              <CloseIcon fontSize="small" />
            </button>
          </header>

          {estado.status === "carregando" ? (
            <Esqueleto linhas={3} rotulo="Carregando próximos eventos" />
          ) : estado.status === "erro" ? (
            <p className={styles.erro} role="alert">
              Não foi possível carregar os eventos. Tente novamente mais tarde.
            </p>
          ) : proximos.length === 0 ? (
            <p className={styles.vazio}>Nenhum evento nos próximos 7 dias</p>
          ) : (
            <ul className={styles.lista}>
              {proximos.map((evento) => {
                const proximidade = rotuloProximidade(evento, estado.hoje);
                const detalhes = [
                  evento.tipo,
                  formatoData.format(paraData(evento.inicio)),
                  horarioInicio(evento) ?? "Dia inteiro",
                ].filter(Boolean);
                return (
                  <li key={evento.id}>
                    <button
                      type="button"
                      className={styles.item}
                      onClick={() => {
                        alternar(false);
                        setEventoAberto(evento);
                      }}
                    >
                      <span className={styles.itemTextos}>
                        <span className={styles.itemTitulo}>{evento.titulo}</span>
                        <span className={styles.itemDetalhe}>
                          {detalhes.join(" · ")}
                        </span>
                      </span>
                      {proximidade && (
                        <span
                          className={`${styles.tag} ${
                            proximidade === "Hoje" ? styles.tagHoje : styles.tagAmanha
                          }`}
                        >
                          {proximidade}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {/* Portal: a barra do topo usa backdrop-filter, que prenderia o
          overlay `position: fixed` do modal dentro dela. */}
      {eventoAberto &&
        createPortal(
          <EventoDetalheModal
            evento={eventoAberto}
            quando={intervalo(eventoAberto)}
            repeticao={resumoRepeticao(eventoAberto)}
            onFechar={() => setEventoAberto(null)}
          />,
          document.body
        )}
    </div>
  );
}

export default NotificacoesEventos;
