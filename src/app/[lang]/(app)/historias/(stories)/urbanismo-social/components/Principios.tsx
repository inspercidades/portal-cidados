"use client";

import { useEffect, useRef, useState } from "react";
import {
  CIANO,
  CORES_ESCADA,
  CORES_FESTA,
  ESCALA_VULNERAVEL,
  MaqueteBairro,
  OURO,
  ROSA,
  ROSA_ANATOMIA,
  ROSA_ANATOMIA_FACE,
  ULTIMA_CENA,
  VERDE,
  VERDE_OK,
  VERMELHO,
} from "../maquete/bairro";

export type Principio = { nome: string; texto: string };

/**
 * Os dez princípios em tela dividida: o texto rola à esquerda e a maquete 3D
 * fica fixa à direita, mudando de cena conforme o princípio que está no meio
 * da tela. A legenda de cada cena fica logo abaixo do texto do princípio.
 *
 * O canvas da maquete ocupa a tela inteira, por trás do texto; uma janela
 * invisível na coluna da direita diz onde a cena fica enquadrada. Assim, o que
 * passa dessa janela continua visível (por baixo do texto), em vez de cortado.
 *
 * O marcador é `data-principio`, e não `data-chapter`: este último é lido pelo
 * useActiveChapter do mapa, e os princípios não mexem na câmera do mapa.
 */
export function Principios({ principios }: { principios: Principio[] }) {
  const [ativo, setAtivo] = useState(0);
  const listaRef = useRef<HTMLOListElement>(null);
  const janelaRef = useRef<HTMLDivElement>(null);

  // Princípio ativo: o que cruza a faixa fina no meio da tela.
  useEffect(() => {
    const nodes =
      listaRef.current?.querySelectorAll<HTMLElement>("[data-principio]");
    if (!nodes?.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting)
            setAtivo(Number(e.target.getAttribute("data-principio")));
        }
      },
      { rootMargin: "-45% 0px -45% 0px", threshold: 0 },
    );
    for (const n of nodes) observer.observe(n);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="principios">
      <ol ref={listaRef} className="principios__lista">
        {principios.map((p, i) => (
          <li
            key={p.nome}
            data-principio={i}
            className={`principio${i === ativo ? " principio--on" : ""}`}
          >
            <div className="principio__cartao">
              <span className="principio__numero">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="principio__nome">{p.nome}</h3>
              <p className="principio__texto">{p.texto}</p>
              <Legenda cena={Math.min(i, ULTIMA_CENA)} />
            </div>
          </li>
        ))}
      </ol>

      {/* Onde a maquete fica enquadrada (só mede; não desenha nada). */}
      <div className="principios__janela" aria-hidden="true">
        <div ref={janelaRef} />
      </div>

      <div className="principios__palco">
        <Maquete cena={ativo} janelaRef={janelaRef} />
      </div>
    </div>
  );
}

/** Legenda de cada cena, abaixo do texto do princípio. */
function Legenda({ cena }: { cena: number }) {
  if (cena === 0) {
    return (
      <p className="maquete__legenda">
        {/* Já no rosa final da tela: sem o filtro de tom das outras chaves. */}
        <span
          className="maquete__chave"
          style={{
            background: ROSA_ANATOMIA_FACE,
            boxShadow: `inset 0 0 0 1.5px ${ROSA_ANATOMIA}`,
            filter: "none",
          }}
          aria-hidden="true"
        />
        Lugares de encontro
        <span
          className="maquete__chave maquete__chave--linha"
          style={{
            background: `repeating-linear-gradient(90deg, ${ROSA_ANATOMIA} 0 4px, transparent 4px 7px)`,
            filter: "none",
          }}
          aria-hidden="true"
        />
        As redes do bairro
      </p>
    );
  }
  if (cena === 2) {
    return (
      <p className="maquete__legenda">
        <span className="maquete__item">
          <span
            className="maquete__chave"
            style={{ background: VERMELHO }}
            aria-hidden="true"
          />
          Fronteiras dos grupos armados
        </span>
        <span className="maquete__item">
          <span
            className="maquete__chave"
            style={{ background: CIANO }}
            aria-hidden="true"
          />
          Justiça e polícia comunitária
        </span>
      </p>
    );
  }
  if (cena === 4) {
    return (
      <p className="maquete__legenda">
        <span className="maquete__item">
          <span
            className="maquete__chave"
            style={{
              background: `linear-gradient(90deg, ${CORES_ESCADA.join(", ")})`,
            }}
            aria-hidden="true"
          />
          Curto prazo: escadas pintadas
        </span>
        <span className="maquete__item">
          <span
            className="maquete__chave maquete__chave--redonda"
            style={{ background: VERDE }}
            aria-hidden="true"
          />
          Médio prazo: parque linear
        </span>
        <span className="maquete__item">
          <span
            className="maquete__chave"
            style={{ background: ROSA }}
            aria-hidden="true"
          />
          Longo prazo: teleférico
        </span>
      </p>
    );
  }
  if (cena === 5) {
    return (
      <p className="maquete__legenda">
        <span className="maquete__item">
          <span
            className="maquete__chave maquete__chave--grade"
            aria-hidden="true"
          />
          Grades: acesso para poucos
        </span>
        <span className="maquete__item">
          <span
            className="maquete__chave maquete__chave--gente"
            aria-hidden="true"
          />
          Espaço público aberto a todos
        </span>
      </p>
    );
  }
  if (cena === 6) {
    return (
      <p className="maquete__legenda">
        <span className="maquete__item">
          <span
            className="maquete__chave maquete__chave--escala"
            style={{
              background: `linear-gradient(90deg, ${ESCALA_VULNERAVEL.join(", ")})`,
            }}
            aria-hidden="true"
          />
          Menos → mais vulnerável
        </span>
        <span className="maquete__item">
          <span
            className="maquete__chave"
            style={{ background: OURO }}
            aria-hidden="true"
          />
          Investimento (pilhas de moedas)
        </span>
        <span className="maquete__nota">Valores ilustrativos</span>
      </p>
    );
  }
  if (cena === 7) {
    return (
      <p className="maquete__legenda">
        <span className="maquete__item">
          <span
            className="maquete__chave maquete__chave--gente"
            aria-hidden="true"
          />
          Moradores em volta da maquete do bairro
        </span>
        <span className="maquete__item">
          <span
            className="maquete__chave maquete__chave--redonda"
            style={{ background: VERDE_OK }}
            aria-hidden="true"
          />
          Obras acompanhadas pela comunidade
        </span>
      </p>
    );
  }
  if (cena === 8) {
    return (
      <p className="maquete__legenda">
        <span className="maquete__item">
          <span
            className="maquete__chave maquete__chave--grade"
            aria-hidden="true"
          />
          Andaime: a tutela
        </span>
        <span className="maquete__item">
          <span
            className="maquete__chave maquete__chave--linha"
            aria-hidden="true"
          />
          Redes de apoio entre os lugares
        </span>
      </p>
    );
  }
  if (cena === 9) {
    return (
      <p className="maquete__legenda">
        <span className="maquete__item">
          <span
            className="maquete__chave maquete__chave--escala"
            style={{
              background: `linear-gradient(90deg, ${CORES_FESTA.slice(0, 6).join(", ")})`,
            }}
            aria-hidden="true"
          />
          As cores do lugar, espalhando-se pelo bairro
        </span>
      </p>
    );
  }
  if (cena === 3) {
    return (
      <p className="maquete__legenda">
        <span className="maquete__item">
          <span
            className="maquete__chave maquete__chave--redonda"
            aria-hidden="true"
          />
          Educação em cada espaço público
        </span>
        <span className="maquete__item">
          <span
            className="maquete__chave maquete__chave--balao"
            aria-hidden="true"
          />
          Placas e conversas com a comunidade
        </span>
      </p>
    );
  }
  return (
    <p className="maquete__legenda">
      <span className="maquete__item">
        <span
          className="maquete__chave maquete__chave--linha"
          style={{
            background:
              "repeating-linear-gradient(90deg, #3a3434 0 4px, transparent 4px 7px)",
            filter: "none",
          }}
          aria-hidden="true"
        />
        Antes · cada setor no seu canto
      </span>
      <span className="maquete__item">
        <span
          className="maquete__chave"
          style={{
            background: ROSA_ANATOMIA_FACE,
            boxShadow: `inset 0 0 0 1.5px ${ROSA_ANATOMIA}`,
            filter: "none",
          }}
          aria-hidden="true"
        />
        Depois · juntos no mesmo lugar
      </span>
    </p>
  );
}

const DESCRICOES = [
  "Maquete de um bairro de encosta. Os lugares de encontro (escola, praça, igreja, posto de saúde, biblioteca, mercado) aparecem em rosa, ligados às casas por linhas tracejadas rosa, em movimento: as redes do território.",
  "Quatro módulos, um por ator (governo, empresas, sociedade civil e universidades), aparecem cada um sobre um lugar diferente do bairro, e uma rota tracejada leva um morador de um a outro, num percurso longo. Depois os módulos deslizam até a praça e se juntam num só volume, rosa, e a rota encolhe para um trecho curto.",
  "Muros vermelhos sobem ao longo das escadarias e de uma rua, dividindo o bairro, e os lugares de encontro se apagam. Depois sobe uma casa de justiça ciano, os muros afundam, anéis ciano se espalham pelo chão a partir dela, marcando a sua área de atuação, e linhas tracejadas a ligam a cada lugar de encontro.",
  "A biblioteca e a escola se acendem em amarelo e um ícone de livro aparece sobre cada espaço público. Depois surgem placas de obra diante dos lugares e balões de conversa sobre as casas.",
  "Em vários pontos do bairro ao mesmo tempo, primeiro as escadarias e a rua são pintadas em cores (curto prazo); depois árvores crescem dos dois lados da escadaria central, formando um parque linear (médio prazo); por fim um teleférico rosa sobe o morro, com estações, torres e cabines (longo prazo).",
  "O campinho aparece cercado por grades, com poucas pessoas dentro. As grades afundam e dezenas de pessoas de idades e tons de pele diferentes entram por todos os lados e ocupam o espaço.",
  "Vista de frente, as casas ganham cor por zona, de clara (menos vulnerável) a escura (mais vulnerável), e grupos de pilhas de moedas, o investimento, sobem em cada zona: com mais colunas, mais altas e mais cedo onde a vulnerabilidade é maior. Os valores são ilustrativos.",
  "Os moradores voltam ao campinho e formam uma roda em volta de uma mesa com a maquete do próprio bairro. Depois, linhas saem da mesa até as obras do bairro (teleférico, parque, escadas, justiça, escola, biblioteca, posto) e um selo verde de visto aparece sobre cada uma.",
  "Um andaime cinza e um guindaste laranja cercam o centro comunitário. Eles afundam, o centro se acende em amarelo e linhas escuras ligam os lugares de encontro entre si, sem passar por um ponto central.",
  "As casas brancas ganham cores vivas, uma a uma, numa onda que nasce no centro comunitário e se espalha até as bordas do bairro. Bandeirinhas coloridas aparecem ao longo da rua quando a onda passa.",
];

function Maquete({
  cena,
  janelaRef,
}: {
  cena: number;
  janelaRef: React.RefObject<HTMLDivElement | null>;
}) {
  const palcoRef = useRef<HTMLDivElement>(null);
  const maqueteRef = useRef<MaqueteBairro | null>(null);

  useEffect(() => {
    const el = palcoRef.current;
    if (!el) return;
    const maquete = new MaqueteBairro(el);
    maqueteRef.current = maquete;

    // Só anima enquanto está na tela.
    const io = new IntersectionObserver(([e]) =>
      e.isIntersecting ? maquete.iniciar() : maquete.parar(),
    );
    io.observe(el);
    // A janela é medida em relação ao canvas: no celular ela some (display:
    // none) e o canvas inteiro vira a janela.
    const medir = () => {
      const j = janelaRef.current?.getBoundingClientRect();
      const c = el.getBoundingClientRect();
      maquete.definirJanela(
        j && j.width > 0
          ? {
              x: j.left - c.left,
              y: (c.height - j.height) / 2,
              w: j.width,
              h: j.height,
            }
          : null,
      );
    };
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    if (janelaRef.current) ro.observe(janelaRef.current);
    medir();

    return () => {
      io.disconnect();
      ro.disconnect();
      maquete.destruir();
      maqueteRef.current = null;
    };
  }, [janelaRef]);

  useEffect(() => {
    maqueteRef.current?.setCena(cena);
  }, [cena]);

  const cenaVisivel = Math.min(cena, ULTIMA_CENA);

  return (
    <figure className="maquete">
      <div
        ref={palcoRef}
        className="maquete__canvas"
        role="img"
        aria-label={DESCRICOES[cenaVisivel]}
      />
    </figure>
  );
}
