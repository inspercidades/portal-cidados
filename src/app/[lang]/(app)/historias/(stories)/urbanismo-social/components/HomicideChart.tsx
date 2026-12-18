"use client";

import {
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";

import type { UrbanismoSocialCopy } from "@/i18n/messages/stories/urbanismo-social";
import { useStoryCopy } from "@/i18n/story-copy";
import { useLocale } from "@/i18n/use-locale";

/**
 * Taxa de homicídios por 100 mil habitantes, 1991–2025, e a projeção de 2026.
 *
 * Medellín:
 * - 1991–2011: valores rotulados na figura 10 de Fajardo e Echeverri, "Ciudad
 *   sin muros" (EAFIT, 2024, p. 38–39), com base em Alcaldía de Medellín
 *   (2007) e Medellín Cómo Vamos (2018).
 * - 2012–2024: Medellín Cómo Vamos, Informe de Calidad de Vida 2025, gráfico
 *   65 (dados do SISC; taxa com as projeções de população pós-Covid do DANE,
 *   atualização 2025). Recalculada com a população nova, a série desta fonte
 *   fica um pouco acima da do livro nos anos em que as duas se sobrepõem.
 * - 2025: Medellín Cómo Vamos, Informe de Calidad de Vida 2026 (13,4).
 * - 2026: projeção linear do SISC com dados até 5 de novembro (El Tiempo,
 *   15/11/2026). Não é valor fechado: aparece tracejada e com ponto vazado.
 *
 * Colômbia e Brasil: UNODC, via Banco Mundial (indicador VC.IHR.PSRC.P5,
 * atualizado em 11/11/2026), arredondados a uma casa. A série vai até 2023.
 *
 * As bases são diferentes (registro municipal × estatística nacional da ONU):
 * servem para comparar a ordem de grandeza, não décimos.
 */
const ANOS = Array.from({ length: 36 }, (_, i) => 1991 + i);

type SerieId = "medellin" | "colombia" | "brasil";
type Serie = { id: SerieId; valores: (number | null)[] };

// A ordem é a das cores (slots da paleta categórica, validada contra o fundo
// branco do cartão). Medellín, a história, fica no slot 1.
const SERIES: Serie[] = [
  {
    id: "medellin",
    valores: [
      // 1991–2011 (Ciudad sin muros)
      381,
      352,
      311,
      266,
      224,
      163,
      203,
      154,
      167,
      160,
      174,
      184,
      98,
      57,
      35,
      31.5,
      26,
      47,
      90,
      77,
      64.2,
      // 2012–2024 (Medellín Cómo Vamos, SISC) e 2025
      55.7,
      40.8,
      28.7,
      21.4,
      23.1,
      24.4,
      26.2,
      24.2,
      14.8,
      16.2,
      15.5,
      15.0,
      13.0,
      13.4,
      // 2026: só a projeção (PROJECAO), desenhada à parte
      null,
    ],
  },
  {
    id: "colombia",
    valores: [
      85.9,
      83.5,
      82.6,
      77.1,
      62.3,
      64.0,
      62.5,
      61.1,
      63.3,
      67.9,
      70.1,
      70.4,
      57.5,
      48.6,
      43.0,
      40.9,
      39.8,
      36.9,
      35.7,
      34.5,
      35.6,
      36.0,
      33.4,
      28.7,
      27.2,
      26.1,
      25.6,
      23.8,
      23.4,
      22.6,
      25.6,
      24.9,
      24.9,
      null,
      null,
      null,
    ],
  },
  {
    id: "brasil",
    valores: [
      18.6,
      16.8,
      17.9,
      18.7,
      21.0,
      23.7,
      24.3,
      24.8,
      25.0,
      26.1,
      27.2,
      27.8,
      28.3,
      26.5,
      25.8,
      26.3,
      25.3,
      26.3,
      26.8,
      27.0,
      26.7,
      28.6,
      28.6,
      29.9,
      28.9,
      30.1,
      31.2,
      27.2,
      21.2,
      21.8,
      20.5,
      20.1,
      19.3,
      null,
      null,
      null,
    ],
  },
];

const Y_MAX = 400;
const Y_TICKS = [0, 100, 200, 300, 400];
const MARGEM = { top: 14, right: 34, bottom: 22, left: 30 };
const ALTURA = 210;

/** Índice do pico de Medellín (1991): anotado no gráfico e foco inicial do teclado. */
const PICO = 0;
const ULTIMO = ANOS.length - 1;

/** Último ano fechado de Medellín (2025), anotado no fim da linha. */
const FECHADO = ULTIMO - 1;
const VALOR_FECHADO = 13.4;

/** Projeção do SISC para 2026, com dados até 5 de novembro. */
const PROJECAO = 9;

/**
 * Gráfico de linhas do cartão sobre a violência. Desenhado em pixels reais
 * (a largura vem de um ResizeObserver), e não com viewBox: escalado, o texto
 * dos eixos ficava ilegível no celular.
 */
export function HomicideChart() {
  const copy = useStoryCopy<UrbanismoSocialCopy>();
  const locale = useLocale();
  const numero = (v: number) =>
    v.toLocaleString(locale === "en" ? "en-US" : "pt-BR");
  const wrapRef = useRef<HTMLDivElement>(null);
  const [largura, setLargura] = useState(0);
  const [ativo, setAtivo] = useState<number | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) =>
      setLargura(entry.contentRect.width),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const plotW = Math.max(largura - MARGEM.left - MARGEM.right, 0);
  const plotH = ALTURA - MARGEM.top - MARGEM.bottom;
  const x = (i: number) => MARGEM.left + (i / ULTIMO) * plotW;
  const y = (v: number) => MARGEM.top + (1 - v / Y_MAX) * plotH;

  const caminho = (valores: (number | null)[]) =>
    valores
      .map((v, i) =>
        v === null ? null : `${x(i).toFixed(1)},${y(v).toFixed(1)}`,
      )
      .filter(Boolean)
      .join(" L");

  // Eixo X a cada cinco anos (a cada dez no celular): com mais rótulos o
  // texto encosta. O passo de cinco termina exatamente em 2026.
  const passoDoEixo = plotW < 320 ? 10 : 5;
  const anosComRotulo = ANOS.map((ano, i) => ({ ano, i })).filter(
    ({ i }) => i % passoDoEixo === 0,
  );

  /* O crosshair acha o ano: basta o ponteiro estar na coluna, não sobre a linha. */
  const aoMover = (e: PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left - MARGEM.left;
    const i = Math.round((px / plotW) * ULTIMO);
    setAtivo(Math.min(Math.max(i, 0), ULTIMO));
  };

  const aoTeclar = (e: KeyboardEvent<SVGSVGElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const passo = e.key === "ArrowLeft" ? -1 : 1;
    setAtivo((i) => Math.min(Math.max((i ?? PICO) + passo, 0), ULTIMO));
  };

  /* Valor de uma série num ano; em 2026, Medellín só tem a projeção. */
  const valorEm = (s: Serie, i: number) =>
    s.id === "medellin" && i === ULTIMO ? PROJECAO : s.valores[i];

  // Tooltip: valor na frente, nome depois; linhas ordenadas do maior ao menor.
  const linhasTooltip =
    ativo === null
      ? []
      : SERIES.filter((s) => valorEm(s, ativo) !== null).sort(
          (a, b) => (valorEm(b, ativo) ?? 0) - (valorEm(a, ativo) ?? 0),
        );

  // Perto das bordas o tooltip ancora pelo lado, para não sair do cartão.
  const ancora =
    ativo === null
      ? "meio"
      : ativo <= 4
        ? "esquerda"
        : ativo >= ULTIMO - 4
          ? "direita"
          : "meio";

  return (
    <figure className="chart">
      <figcaption className="chart__title">{copy.chart.yLabel}</figcaption>

      <ul className="chart__legend">
        {SERIES.map((s) => (
          <li key={s.id}>
            <span
              className={`chart__key chart__key--${s.id}`}
              aria-hidden="true"
            />
            {copy.chart.series[s.id]}
          </li>
        ))}
      </ul>

      <div ref={wrapRef} className="chart__plot">
        {largura > 0 && (
          <svg
            width={largura}
            height={ALTURA}
            role="img"
            aria-label="Gráfico de linhas: taxa de homicídios por 100 mil habitantes de 1991 a 2025, em Medellín, na Colômbia e no Brasil. Medellín parte de 381 em 1991, ainda está em 184 em 2002, cai para 26 em 2007, volta a 90 em 2009, fica abaixo de 30 desde 2014 e chega a 13,4 em 2025; para 2026, a projeção é de 9. Em 2023, último ano das séries nacionais, a Colômbia tinha 24,9 e o Brasil, 19,3. Use as setas para percorrer os anos."
            // biome-ignore lint/a11y/noNoninteractiveTabindex: teclado percorre anos no gráfico
            tabIndex={0}
            onPointerMove={aoMover}
            onPointerLeave={() => setAtivo(null)}
            onFocus={() => setAtivo((i) => i ?? PICO)}
            onBlur={() => setAtivo(null)}
            onKeyDown={aoTeclar}
          >
            {Y_TICKS.map((t) => (
              <g key={t}>
                <line
                  className={t === 0 ? "chart__baseline" : "chart__grid"}
                  x1={MARGEM.left}
                  x2={MARGEM.left + plotW}
                  y1={y(t)}
                  y2={y(t)}
                />
                <text
                  className="chart__tick"
                  x={MARGEM.left - 6}
                  y={y(t)}
                  dy="0.32em"
                  textAnchor="end"
                >
                  {t}
                </text>
              </g>
            ))}

            {anosComRotulo.map(({ ano, i }) => (
              <text
                key={ano}
                className="chart__tick"
                x={x(i)}
                y={ALTURA - 6}
                textAnchor="middle"
              >
                {ano}
              </text>
            ))}

            {ativo !== null && (
              <line
                className="chart__crosshair"
                x1={x(ativo)}
                x2={x(ativo)}
                y1={MARGEM.top}
                y2={MARGEM.top + plotH}
              />
            )}

            {/* Medellín por último: fica por cima onde as linhas se cruzam. */}
            {[...SERIES].reverse().map((s) => (
              <path
                key={s.id}
                className={`chart__line chart__line--${s.id}`}
                d={`M${caminho(s.valores)}`}
              />
            ))}

            {/* 2026: projeção, tracejada, terminando num ponto vazado. */}
            <path
              className="chart__line chart__line--medellin chart__line--projecao"
              d={`M${x(FECHADO)},${y(VALOR_FECHADO)} L${x(ULTIMO)},${y(PROJECAO)}`}
            />
            {ativo !== ULTIMO && (
              <circle
                className="chart__dot chart__dot--oco"
                cx={x(ULTIMO)}
                cy={y(PROJECAO)}
                r={3.5}
              />
            )}

            {/* Rótulos só onde a história está: o pico e o fim de Medellín. */}
            {ativo === null && (
              <g className="chart__annotation">
                <circle
                  className="chart__dot chart__dot--medellin"
                  cx={x(PICO)}
                  cy={y(381)}
                  r={4}
                />
                {/* Um pouco acima do ponto: a linha desce logo à direita dele. */}
                <text x={x(PICO) + 8} y={y(381)} dy="-0.1em">
                  381 em 1991
                </text>
                {/* Acima do ponto e à esquerda: à direita fica a projeção. */}
                <circle
                  className="chart__dot chart__dot--medellin"
                  cx={x(FECHADO)}
                  cy={y(VALOR_FECHADO)}
                  r={4}
                />
                <text x={x(FECHADO)} y={y(VALOR_FECHADO) - 10} textAnchor="end">
                  13,4 em 2025
                </text>
              </g>
            )}

            {ativo !== null &&
              linhasTooltip.map((s) => (
                <circle
                  key={s.id}
                  className={`chart__dot ${
                    s.id === "medellin" && ativo === ULTIMO
                      ? "chart__dot--oco"
                      : `chart__dot--${s.id}`
                  }`}
                  cx={x(ativo)}
                  cy={y(valorEm(s, ativo) as number)}
                  r={4}
                />
              ))}
          </svg>
        )}

        {ativo !== null && (
          <div
            className={`chart__tooltip chart__tooltip--${ancora}`}
            style={{ left: x(ativo) }}
            aria-live="polite"
          >
            <p className="chart__tooltip-year">{ANOS[ativo]}</p>
            {linhasTooltip.map((s) => (
              <p key={s.id} className="chart__tooltip-row">
                <span
                  className={`chart__key chart__key--${s.id}`}
                  aria-hidden="true"
                />
                <strong>{numero(valorEm(s, ativo) as number)}</strong>
                <span>
                  {copy.chart.series[s.id]}
                  {s.id === "medellin" && ativo === ULTIMO
                    ? ` (${copy.chart.projection})`
                    : ""}
                </span>
              </p>
            ))}
          </div>
        )}
      </div>

      <p className="chart__nota">{copy.chart.note}</p>
    </figure>
  );
}
