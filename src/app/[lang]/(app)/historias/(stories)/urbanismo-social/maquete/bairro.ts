import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * Maquete 3D de um bairro de encosta, no estilo de maquete branca de
 * arquitetura. Não é um lugar real: é "qualquer bairro", para ilustrar os
 * princípios do urbanismo social, que valem para qualquer território.
 *
 * Cada princípio é uma cena. A cena só define alvos (câmera, linhas, cores);
 * a transição entre elas é animada no tempo, como os voos do mapa.
 *   0 · Territorialidade: os lugares de encontro acesos e as redes do bairro
 *       (linhas das casas até esses lugares).
 *   1 · Intersetorialidade: quatro atores (governo, empresas, sociedade civil
 *       e universidades) chegam cada um a um lugar diferente; depois se juntam
 *       num mesmo ponto, a praça.
 *   2 · Segurança e Justiça: muros vermelhos (as fronteiras dos grupos
 *       armados) sobem e os lugares de encontro se apagam; depois sobe a casa
 *       de justiça, os muros afundam e ela se liga aos lugares.
 *   3 · Educação e comunicação: a biblioteca e a escola se acendem e um livro
 *       aparece sobre cada lugar público; depois surgem placas de obra e
 *       balões de conversa saindo das casas.
 *   4 · Gradualismo e simultaneidade: em vários pontos de uma vez, primeiro
 *       escadas e rua pintadas (curto prazo), depois um parque linear
 *       (médio) e por fim um teleférico subindo o morro (longo).
 *   5 · Atendimento universal: o campinho cercado por grades, com poucos
 *       dentro; as grades caem e gente de todas as idades entra.
 *   6 · Focalização social: vista de frente, casas coloridas por zona conforme
 *       a vulnerabilidade (ilustrativa) e grupos de pilhas de moedas (o investimento), maiores
 *       e mais cedo onde ela é maior.
 *   7 · Cogovernança: as pessoas voltam ao campinho e formam uma roda em
 *       volta de uma mesa com a maquete do bairro; depois, selos sobre as
 *       obras, ligados à mesa (a comunidade acompanha e fiscaliza).
 *   8 · Autonomia popular: andaime e guindaste em volta do centro
 *       comunitário (a tutela); saem, o centro se acende e os lugares se
 *       ligam entre si (as redes de apoio).
 *   9 · Saberes locais: as casas ganham cores vivas numa onda que nasce no
 *       centro comunitário e se espalha; bandeirinhas aparecem na rua.
 */

/* ------------------------------------------------------------- paleta ---- */

const FUNDO = "#ffffff";
const BRANCO = "#ffffff";
const TERRENO = "#f4f4f1";
const TINTA = "#3a3434";
// Cores de destaque em tons pastel, para combinar com a maquete cinza-clara.
const AMARELO = "#f7d88f";
export const VERMELHO = "#ee9da0"; // fronteiras dos grupos armados
export const CIANO = "#1fb5c9"; // casa de justiça e a sua área de atuação
const APAGADO = "#9e9e9e"; // lugar de encontro que deixou de funcionar
export const ROSA = "#f4a6c0"; // teleférico
export const VERDE = "#cdd8c6"; // parque linear
export const OURO = "#e2b85a"; // investimento (cena 7): pilhas de moedas
/** Escadarias pintadas (cena 5), alternando as cores de destaque. */
export const CORES_ESCADA = ["#f4a6c0", "#f7d88f", "#9dbfe8", "#98d4b9"];
const CORES_ROUPA = [
  "#f4a6c0",
  "#9dbfe8",
  "#98d4b9",
  "#f7d88f",
  "#b9a8e8",
  "#f4bd98",
  "#8f8a87",
  "#b8b4ae",
];
const CORES_PELE = ["#f1d3b3", "#d9a77f", "#a46b46", "#6e4429"];
/** Escala sequencial da vulnerabilidade (cena 7): clara = menos, escura = mais. */
export const ESCALA_VULNERAVEL = ["#fbf3e1", "#f3c6a2", "#d99aa4"];

/** Selo de obra acompanhada pela comunidade (cena 8). */
export const VERDE_OK = "#98d4b9";
const VERDE_ESCURO = "#2f6b52"; // o visto dentro do selo
const LARANJA = "#f4bd98"; // guindaste (cena 9)
/** Cores do lugar que se espalham pelo bairro (cena 10). */
export const CORES_FESTA = [
  "#f4a6c0",
  "#f7d88f",
  "#9dbfe8",
  "#98d4b9",
  "#b9a8e8",
  "#f4bd98",
  "#f6c3d5",
  "#a6dde6",
];

/** Tom geral da maquete, aplicado no passe final: saturação e exposição (1 é o original). */
const SATURACAO = 0.65;
const EXPOSICAO = 0.9;

/**
 * Cor que, depois do tom geral (menos saturação, menos exposição), chega à
 * tela como `hex`: para os rosas do método Anatomy saírem exatos.
 */
function compensado(hex: string) {
  const t = new THREE.Color(hex);
  const lum = (t.r * 0.2126 + t.g * 0.7152 + t.b * 0.0722) / EXPOSICAO;
  const f = (v: number) =>
    Math.min(
      1,
      Math.max(0, (v / EXPOSICAO - (1 - SATURACAO) * lum) / SATURACAO),
    );
  return new THREE.Color(f(t.r), f(t.g), f(t.b));
}

/** O rosa do método Anatomy (cena 1): o traço das redes e o lugar de encontro aceso. */
export const ROSA_ANATOMIA = "#d6336c";
export const ROSA_ANATOMIA_FACE = "#ff7aa6";
const ROSA_LUGAR = compensado(ROSA_ANATOMIA_FACE);
const ROSA_TRACO = compensado(ROSA_ANATOMIA);
/** O ciano da justiça (cena 3), já compensado para chegar exato à tela. */
const CIANO_TELA = compensado(CIANO);

/** Camada dos ícones (sprites): desenhados depois do contorno e do tom geral. */
const CAMADA_ICONES = 1;

/** Última cena pronta: as seguintes repetem esta. */
export const ULTIMA_CENA = 9;

/** Os atores da cena 2 (intersetorialidade), na ordem dos ícones. */
export const SECRETARIAS = [
  { nome: "Governo", cor: "#f4a6c0" },
  { nome: "Empresas", cor: "#f7d88f" },
  { nome: "Sociedade civil", cor: "#9dbfe8" },
  { nome: "Universidades", cor: "#98d4b9" },
] as const;

/* ------------------------------------------------------------ terreno ---- */

// A maquete ocupa x ∈ [-LX, LX] e z ∈ [-LZ, LZ]. A encosta sobe para o fundo
// (z negativo); uma escadaria desce pelo fundo do vale (o traçado de
// `corrego`); o campinho é um platô aplanado.
const LX = 18;
const LZ = 13;

// À direita da escadaria central, que desce pelo fundo do vale.
const CAMPINHO = { x: 8.5, z: 2.5, w: 5, d: 3.2 };

function corrego(z: number) {
  return 2.2 + Math.sin(z * 0.28) * 2.4;
}

function alturaBruta(x: number, z: number) {
  const encosta = (LZ - z) * 0.3; // 0 na frente, ~8 no fundo
  const ondas = 0.7 * Math.sin(x * 0.32) + 0.45 * Math.cos(z * 0.45 + x * 0.21);
  const dx = x - corrego(z);
  const vale = -1.3 * Math.exp(-(dx * dx) / 3);
  return encosta + ondas + vale;
}

const ALTURA_CAMPINHO = alturaBruta(CAMPINHO.x, CAMPINHO.z);

/** Altura do terreno, com o campinho aplanado. */
function altura(x: number, z: number) {
  const h = alturaBruta(x, z);
  const mx = Math.max(0, Math.abs(x - CAMPINHO.x) - CAMPINHO.w / 2) / 1.5;
  const mz = Math.max(0, Math.abs(z - CAMPINHO.z) - CAMPINHO.d / 2) / 1.5;
  const fora = Math.min(1, Math.hypot(mx, mz));
  const t = fora * fora * (3 - 2 * fora);
  return ALTURA_CAMPINHO + (h - ALTURA_CAMPINHO) * t;
}

/* ------------------------------------------------------------ aleatório ---- */

/** Gerador determinístico: a maquete é sempre a mesma a cada visita. */
function sementes(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------- lugares ---- */

type Lugar = {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
  andares: number;
  /** Só aparece a partir da sua cena (o terreno fica reservado desde o início). */
  oculto?: boolean;
};

/** Lugares de encontro do bairro: os "pontos" do território usado. */
const LUGARES: Lugar[] = [
  { id: "praca", x: -1.5, z: 0.5, w: 2.4, d: 2.4, andares: 1 }, // centro comunitário
  { id: "escola", x: -9, z: 3.5, w: 3.2, d: 2.2, andares: 2 },
  { id: "posto", x: 11, z: -1.6, w: 2.2, d: 1.8, andares: 2 },
  { id: "igreja", x: -6.6, z: -6, w: 1.8, d: 2.8, andares: 3 },
  { id: "biblioteca", x: -2, z: -10, w: 3.4, d: 2.6, andares: 3 },
  { id: "mercado", x: 6.6, z: 7.5, w: 2, d: 1.6, andares: 1 },
  // Cena 3: a casa de justiça (com a polícia comunitária) que chega ao bairro.
  { id: "justica", x: 3, z: -5.5, w: 2.2, d: 1.8, andares: 2, oculto: true },
];

const VISIVEIS = LUGARES.filter((l) => !l.oculto);
const JUSTICA = LUGARES.find((l) => l.id === "justica")!;

/** Rua que cruza a encosta de lado a lado (uma das fronteiras da cena 3). */
const rua = (x: number) => -3.6 + x * 0.03;
const escadaria1 = (z: number) => -4 + z * 0.15;
const escadaria2 = (z: number) => 14 - z * 0.1;

/**
 * Fronteiras invisíveis da cena 3: seguem os corredores livres do bairro (o
 * escadaria central, as duas escadarias laterais e a rua), que é por onde
 * elas costumam passar.
 * Cada uma é uma função de um parâmetro s, com o seu intervalo.
 */
type Corredor = {
  ponto: (s: number) => [number, number];
  de: number;
  ate: number;
};

/** Escadarias e rua: os caminhos pintados na cena 5. */
const CORREDORES: Corredor[] = [
  { ponto: (z) => [escadaria1(z), z], de: -LZ, ate: LZ },
  { ponto: (z) => [escadaria2(z), z], de: -LZ, ate: LZ },
  { ponto: (x) => [x, rua(x)], de: -LX, ate: LX },
];

/** Estações do teleférico da cena 5 (o terreno fica reservado, sem casas). */
const ESTACAO_BAIXO = { x: -13, z: 11, w: 1.9, d: 1.7 };
const ESTACAO_ALTO = { x: -10.5, z: -11, w: 1.9, d: 1.7 };
const RESERVAS = [ESTACAO_BAIXO, ESTACAO_ALTO];

/**
 * Ponto sobre alguma escada: a central (degraus de 1,15 de largura), as duas
 * escadarias laterais e a rua (pintadas na cena 5, com 0,72 de largura). A
 * distância é medida na perpendicular ao traçado, mais a folga pedida.
 */
function sobreEscada(x: number, z: number, folga = 0) {
  const inclinacao = 2.4 * 0.28 * Math.cos(z * 0.28);
  if (Math.abs(x - corrego(z)) < (0.575 + folga) * Math.hypot(1, inclinacao))
    return true;
  if (Math.abs(x - escadaria1(z)) < (0.36 + folga) * Math.hypot(1, 0.15))
    return true;
  if (Math.abs(x - escadaria2(z)) < (0.36 + folga) * Math.hypot(1, 0.1))
    return true;
  if (Math.abs(z - rua(x)) < (0.36 + folga) * Math.hypot(1, 0.03)) return true;
  return false;
}

/** Ponto dentro de um lugar de encontro ou do campinho. */
function dentroDeLugar(x: number, z: number, folga = 0.3) {
  return (
    LUGARES.some(
      (l) =>
        Math.abs(x - l.x) < l.w / 2 + folga &&
        Math.abs(z - l.z) < l.d / 2 + folga,
    ) ||
    RESERVAS.some(
      (r) =>
        Math.abs(x - r.x) < r.w / 2 + folga &&
        Math.abs(z - r.z) < r.d / 2 + folga,
    ) ||
    (Math.abs(x - CAMPINHO.x) < CAMPINHO.w / 2 &&
      Math.abs(z - CAMPINHO.z) < CAMPINHO.d / 2)
  );
}

const FRONTEIRAS: Corredor[] = [
  { ponto: (z) => [corrego(z) + 0.9, z], de: -7.5, ate: LZ },
  { ponto: (z) => [escadaria1(z), z], de: -LZ, ate: LZ },
  { ponto: (x) => [x, rua(x)], de: -LX, ate: LX },
  { ponto: (z) => [escadaria2(z), z], de: -LZ, ate: LZ },
];

/** Onde cada ator chega na primeira fase da cena 2 (cada um num canto). */
const DESTINO_SEPARADO = ["posto", "escola", "biblioteca", "mercado"];
const HUB = LUGARES[0];

const ANDAR = 0.42;

/* --------------------------------------------------------------- utils ---- */

const suave = (t: number) => t * t * (3 - 2 * t);
const aproxima = (atual: number, alvo: number, passo: number) =>
  atual < alvo ? Math.min(alvo, atual + passo) : Math.max(alvo, atual - passo);

function topoDoLugar(l: Lugar) {
  return altura(l.x, l.z) + l.andares * ANDAR + 0.15;
}

/** Sai do zero passando um pouco do ponto, como um "pop". */
const pop = (t: number) => {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const c = 1.7;
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
};

/* --------------------------------------------------------- ícones 2D ---- */

/** Livro aberto branco num círculo amarelo (cena 4). */
function texturaLivro() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = AMARELO;
  g.beginPath();
  g.arc(64, 64, 60, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#ffffff";
  g.strokeStyle = TINTA;
  g.lineWidth = 4;
  g.lineJoin = "round";
  // Duas páginas, com a lombada no meio.
  for (const lado of [-1, 1]) {
    g.beginPath();
    g.moveTo(64, 44);
    g.quadraticCurveTo(64 + lado * 18, 34, 64 + lado * 36, 40);
    g.lineTo(64 + lado * 36, 88);
    g.quadraticCurveTo(64 + lado * 18, 82, 64, 92);
    g.closePath();
    g.fill();
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Ícone de um ator (cena 2), na ordem de SECRETARIAS: governo (prédio com
 * colunas), empresas (maleta), sociedade civil (duas pessoas) e universidades
 * (capelo). Traço escuro sobre um círculo branco, como os outros ícones da
 * maquete.
 */
function texturaSecretaria(i: number) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#ffffff";
  g.strokeStyle = TINTA;
  g.lineWidth = 5;
  g.beginPath();
  g.arc(64, 64, 58, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.fillStyle = TINTA;
  g.lineJoin = "round";
  g.lineCap = "round";
  if (i === 0) {
    // Prédio público: frontão, três colunas e a base.
    g.beginPath();
    g.moveTo(30, 50);
    g.lineTo(64, 30);
    g.lineTo(98, 50);
    g.closePath();
    g.fill();
    for (const x of [38, 59, 80]) g.fillRect(x, 55, 10, 28);
    g.fillRect(30, 86, 68, 8);
  } else if (i === 1) {
    // Maleta: alça e corpo, com a faixa do fecho.
    g.lineWidth = 6;
    g.strokeRect(52, 34, 24, 14);
    g.beginPath();
    g.roundRect(30, 46, 68, 46, 6);
    g.fill();
    g.fillStyle = "#ffffff";
    g.fillRect(30, 64, 68, 5);
  } else if (i === 2) {
    // Duas pessoas lado a lado: cabeça e ombros colados, para não ler como rosto.
    for (const x of [46, 82]) {
      g.beginPath();
      g.arc(x, 50, 11, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.moveTo(x - 18, 92);
      g.quadraticCurveTo(x - 18, 64, x, 64);
      g.quadraticCurveTo(x + 18, 64, x + 18, 92);
      g.closePath();
      g.fill();
    }
  } else {
    // Capelo: o losango do topo, o corpo e a borla.
    g.beginPath();
    g.moveTo(64, 32);
    g.lineTo(104, 50);
    g.lineTo(64, 68);
    g.lineTo(24, 50);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(42, 60);
    g.lineTo(42, 80);
    g.quadraticCurveTo(64, 94, 86, 80);
    g.lineTo(86, 60);
    g.lineTo(64, 70);
    g.closePath();
    g.fill();
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(98, 53);
    g.lineTo(98, 78);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Duas listras (cheia e vazia), para o tracejado das linhas: repetida ao longo
 * do tubo como alphaMap, e o deslocamento dela anima o fluxo.
 */
function texturaListras() {
  const t = new THREE.DataTexture(
    new Uint8Array([255, 255, 255, 255, 0, 0, 0, 255]),
    2,
    1,
  );
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.wrapS = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
}

/**
 * Variações das árvores, como (largura, altura) sobre a forma de base:
 * redonda, alta e estreita, larga e baixa. O tipo e um leve ajuste de tamanho
 * são sorteados pela posição: a mesma árvore sempre igual.
 */
const VARIACOES_ARVORE: [number, number][] = [
  [1, 1],
  [0.72, 1.4],
  [1.3, 0.82],
];
function variacaoDaArvore(x: number, z: number): [number, number] {
  const v = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
  const sorte = v - Math.floor(v);
  const [l, a] = VARIACOES_ARVORE[Math.floor(sorte * VARIACOES_ARVORE.length)];
  const t = 0.88 + ((sorte * 7.3) % 1) * 0.24;
  return [l * t, a * t];
}

/**
 * Alambrado (cena 6): um painel com o poste numa ponta, o corrimão em cima, a
 * travessa embaixo e a tela em losangos no meio. É usado como alphaMap: o
 * branco é o que aparece.
 */
function texturaAlambrado() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#000000";
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = "#ffffff";
  // A tela: losangos finos.
  g.lineWidth = 2;
  g.beginPath();
  for (let k = -128; k < 256; k += 16) {
    g.moveTo(k, 120);
    g.lineTo(k + 112, 8);
    g.moveTo(k, 8);
    g.lineTo(k + 112, 120);
  }
  g.stroke();
  // Corrimão, travessa e o poste da ponta.
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, 128, 9);
  g.fillRect(0, 119, 128, 7);
  g.fillRect(0, 0, 8, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

/**
 * Lugares das pilhas num grupo (cena 7), em ordem de importância: (x, z,
 * fração da altura). As mais altas atrás e no centro; as baixas na frente e
 * nas pontas, como um monte de moedas.
 */
const PILHAS: [number, number, number][] = [
  [0, -0.45, 1],
  [0.78, -0.3, 0.72],
  [-0.78, -0.32, 0.6],
  [0.38, 0.38, 0.42],
  [-0.4, 0.42, 0.32],
  [1.25, 0.32, 0.2],
  [-1.2, 0.36, 0.15],
  [0.05, 1.0, 0.09],
];

/**
 * Grupo de pilhas de moedas de uma zona (cena 7), para v de 0 a 1 (a
 * vulnerabilidade): de 4 a 8 pilhas largas e baixas, de alturas bem
 * diferentes entre si, e algumas moedas soltas no chão, deitadas ou
 * inclinadas. O volume do grupo cresce bem mais que v, para a diferença entre
 * as zonas ficar evidente.
 */
function pilhasDeMoedas(v: number, semente: number) {
  const sorte = (n: number) => {
    const x = Math.sin((semente + 1) * 12.9898 + n * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
  const [espessura, folga, raio] = [0.09, 0.012, 0.36];
  const moeda = () => new THREE.CylinderGeometry(raio, raio, espessura, 20);
  const pilhas = 4 + Math.round(v * 4);
  const altoBase = 0.35 + v ** 1.5 * 3.6;
  const moedas: THREE.BufferGeometry[] = [];
  for (let c = 0; c < pilhas; c++) {
    const [x, z, fracao] = PILHAS[c];
    const alto = altoBase * fracao * (0.85 + sorte(c) * 0.3);
    const n = Math.max(1, Math.round(alto / (espessura + folga)));
    for (let k = 0; k < n; k++) {
      const disco = moeda();
      const d = (sorte(100 + c * 60 + k) - 0.5) * 0.05;
      disco.translate(
        x + d,
        k * (espessura + folga) + espessura / 2,
        z - d * 0.6,
      );
      moedas.push(disco);
    }
  }
  // Moedas soltas na frente do monte: deitadas no chão ou apoiadas, inclinadas.
  const soltas = 2 + Math.round(v * 3);
  for (let k = 0; k < soltas; k++) {
    const disco = moeda();
    const inclinada = sorte(300 + k) > 0.5;
    if (inclinada) disco.rotateX(0.55 + sorte(310 + k) * 0.4);
    disco.rotateY(sorte(320 + k) * Math.PI);
    const ang = -0.4 + (k / Math.max(1, soltas - 1)) * (Math.PI * 0.8 + 0.8);
    disco.translate(
      Math.cos(ang) * (1.45 + sorte(330 + k) * 0.3),
      inclinada ? raio * 0.5 : espessura / 2,
      0.55 + Math.sin(ang) * 0.6,
    );
    moedas.push(disco);
  }
  const grupo = mergeGeometries(moedas)!;
  moedas.forEach((m) => m.dispose());
  return grupo;
}

/**
 * Ícone do investimento (cena 7): um cifrão no círculo branco com traço
 * escuro, como os ícones das secretarias (cena 2).
 */
function texturaCifrao() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#ffffff";
  g.strokeStyle = TINTA;
  g.lineWidth = 5;
  g.beginPath();
  g.arc(64, 64, 58, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.fillStyle = TINTA;
  g.font = "bold 76px system-ui, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("$", 64, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Selo verde-claro com um "visto" verde-escuro: obra acompanhada pela comunidade (cena 8). */
function texturaSelo() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = VERDE_OK;
  g.beginPath();
  g.arc(64, 64, 58, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = VERDE_ESCURO;
  g.lineWidth = 14;
  g.lineCap = "round";
  g.lineJoin = "round";
  g.beginPath();
  g.moveTo(36, 66);
  g.lineTo(56, 86);
  g.lineTo(92, 46);
  g.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Balão de conversa branco com reticências (cena 4). */
function texturaBalao() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 112;
  const g = c.getContext("2d")!;
  g.fillStyle = "#ffffff";
  g.strokeStyle = TINTA;
  g.lineWidth = 5;
  g.lineJoin = "round";
  g.beginPath();
  g.roundRect(8, 8, 112, 70, 22);
  g.moveTo(40, 76);
  g.lineTo(32, 104);
  g.lineTo(62, 77);
  g.fill();
  g.stroke();
  // Apaga o traço entre o balão e o rabicho.
  g.fillRect(36, 70, 26, 10);
  g.fillStyle = TINTA;
  for (const x of [42, 64, 86]) {
    g.beginPath();
    g.arc(x, 43, 7, 0, Math.PI * 2);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ============================================================== classe ==== */

export class MaqueteBairro {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  /**
   * Câmera ortográfica, como nas figuras do método Anatomy: sem perspectiva.
   * Os alvos de cada cena continuam sendo posições; o quanto ela "vê" vem da
   * distância ao alvo e de um ângulo equivalente (ver enquadrar).
   */
  private camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 300);
  /** Ângulo vertical equivalente e proporção do canvas (calculados em redimensionar). */
  private fovEquivalente = 30;
  private aspecto = 1;
  private relogio = new THREE.Clock();
  private frame = 0;
  private rodando = false;
  private menosMovimento: boolean;

  private cena = 0;
  private tempoNaCena = 0;

  // Estado animado (0–1), sempre perseguindo o alvo da cena ativa.
  private redes = 0;
  private fios = 0;
  private tranca = 0;
  private muros = 0;
  private justica = 0;
  private educa = 0;
  private conversa = 0;

  private camPos = new THREE.Vector3();
  private camAlvo = new THREE.Vector3();

  private materiaisLugares = new Map<
    string,
    THREE.MeshStandardMaterial | THREE.MeshToonMaterial
  >();
  private linhasRede: THREE.Mesh[] = [];
  // Cena 2: os módulos das secretarias, a rota longa do morador e a curta.
  private modulos: {
    mesh: THREE.Mesh;
    icone: THREE.Sprite;
    de: THREE.Vector3;
    para: THREE.Vector3;
  }[] = [];
  private rotaLonga!: THREE.Mesh;
  private rotaCurta!: THREE.Mesh;
  private tracejadosRota: THREE.Texture[] = [];

  // Cena 3
  private murosMesh!: THREE.InstancedMesh;
  private murosDados: { x: number; z: number; y: number; ang: number }[] = [];
  private ultimoMuro = -1;
  private justicaMesh!: THREE.Mesh;
  private linhasJustica: THREE.Mesh[] = [];

  // Cena 4
  private livros: THREE.Sprite[] = [];
  private baloes: { sprite: THREE.Sprite; y: number; fase: number }[] = [];
  private placas: THREE.Group[] = [];

  // Cena 5: curto, médio e longo prazo
  private curto = 0;
  private medio = 0;
  private longo = 0;
  private escadas!: THREE.InstancedMesh;
  private escadasDados: {
    x: number;
    z: number;
    y: number;
    ang: number;
    atraso: number;
  }[] = [];
  private ultimoCurto = -1;
  private troncos!: THREE.InstancedMesh;
  private copas!: THREE.InstancedMesh;
  private arvoresDados: { x: number; z: number; y: number; ordem: number }[] =
    [];
  private ultimoMedio = -1;
  private estacoes: THREE.Mesh[] = [];
  private torres: { mesh: THREE.Mesh; ordem: number }[] = [];
  private cabos: THREE.Mesh[] = [];
  private cabines: {
    mesh: THREE.Mesh;
    curva: THREE.CatmullRomCurve3;
    fase: number;
    desce: boolean;
  }[] = [];

  // Cena 6: grades e gente
  private grades = 0;
  private poucos = 0;
  private gente = 0;
  private gradeMesh!: THREE.InstancedMesh;
  private gradeDados: {
    x: number;
    z: number;
    y: number;
    ang: number;
    largura: number;
  }[] = [];
  private ultimaGrade = -1;
  private corpos!: THREE.InstancedMesh;
  private cabecas!: THREE.InstancedMesh;
  private pessoas: {
    de: THREE.Vector3;
    para: THREE.Vector3;
    /** Lugar na roda em volta da mesa (cena 8). */
    naRoda: THREE.Vector3;
    escala: number;
    poucos: boolean;
    atraso: number;
    fase: number;
  }[] = [];

  // Cena 7: vulnerabilidade e investimento
  private foco = 0;
  private investe = 0;
  private casasMesh!: THREE.InstancedMesh;
  private casasCorBase: THREE.Color[] = [];
  private casasCorZona: THREE.Color[] = [];
  private ultimoFoco = -1;
  private colunas: {
    mesh: THREE.Mesh;
    ordem: number;
    icone: THREE.Sprite;
    topo: number;
  }[] = [];

  // Cena 8: a roda, a mesa e as obras acompanhadas
  private roda = 0;
  private mesa = 0;
  private fiscaliza = 0;
  private mesaGrupo!: THREE.Group;
  private selos: THREE.Sprite[] = [];
  private linhasFiscal: THREE.Mesh[] = [];
  /** O tracejado de cada linha da mesa às obras (cena 8). */
  private tracejadosFiscal: THREE.Texture[] = [];

  // Cena 9: tutela (andaime e guindaste) e autonomia (rede entre os lugares)
  private tutela = 0;
  private autonomia = 0;
  private andaime!: THREE.Group;
  private guindaste!: THREE.Group;
  private redeAutonomia: THREE.Mesh[] = [];

  // Cena 10: as cores do lugar se espalham
  private cultura = 0;
  private ultimaCultura = -1;
  private casasCorFesta: THREE.Color[] = [];
  private casasDistancia: number[] = [];
  private distanciaMax = 1;
  private bandeiras!: THREE.InstancedMesh;
  private bandeirasDados: {
    x: number;
    y: number;
    z: number;
    ang: number;
    d: number;
  }[] = [];

  private container: HTMLElement;

  constructor(container: HTMLElement) {
    this.container = container;
    this.menosMovimento = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    this.scene.background = new THREE.Color(FUNDO);

    this.luzes();
    this.terreno();
    this.casas();
    this.lugares();
    this.rede();
    this.secretarias();
    this.fronteiras();
    this.redeDaJustica();
    this.educacao();
    this.gradualismo();
    this.universal();
    this.focalizacao();
    this.cogovernanca();
    this.autonomiaPopular();
    this.saberesLocais();
    this.contorno = this.criarContorno();
    this.semContornoNasLinhas();
    // Ícones (sprites) numa camada própria, desenhada por cima da imagem final.
    this.scene.traverse(
      (o) => o instanceof THREE.Sprite && o.layers.set(CAMADA_ICONES),
    );
    this.chapar();
    this.refinarPessoasEArvores();

    const alvo = this.alvoDaCamera(0);
    this.camPos.copy(alvo.pos);
    this.camAlvo.copy(alvo.olha);

    this.redimensionar();
  }

  /* ----------------------------------------------------------- montagem -- */

  private luzes() {
    this.scene.add(new THREE.HemisphereLight("#ffffff", "#d4d4d0", 1.9));
    const sol = new THREE.DirectionalLight("#ffffff", 1.6);
    sol.position.set(-14, 26, 16);
    sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048);
    const s = sol.shadow.camera;
    s.left = -26;
    s.right = 26;
    s.top = 22;
    s.bottom = -22;
    s.near = 1;
    s.far = 80;
    sol.shadow.bias = -0.0006;
    sol.shadow.normalBias = 0.02;
    this.scene.add(sol);
  }

  private terreno() {
    const geo = new THREE.PlaneGeometry(LX * 2 + 6, LZ * 2 + 6, 120, 90);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    let minimo = Infinity;
    for (let i = 0; i < pos.count; i++) {
      const y = altura(pos.getX(i), pos.getZ(i));
      pos.setY(i, y);
      minimo = Math.min(minimo, y);
    }
    geo.computeVertexNormals();
    const chao = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ color: TERRENO, roughness: 1 }),
    );
    chao.receiveShadow = true;
    this.scene.add(chao);
    this.chaoMesh = chao;

    // Base da maquete: um bloco sob o terreno, como a peça de madeira.
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(LX * 2 + 6, 1.2, LZ * 2 + 6),
      new THREE.MeshStandardMaterial({ color: "#e4e4e0", roughness: 1 }),
    );
    // O topo da base fica abaixo do ponto mais baixo do relevo: se ficasse
    // acima, apareceria como uma faixa mais escura por cima do terreno.
    const topoBase = Math.min(-0.3, minimo - 0.3);
    base.position.y = topoBase - 0.6;
    this.scene.add(base);

    // Pés da base, como nas figuras do método Anatomy: um disco e a coluna.
    const matPe = new THREE.MeshStandardMaterial({
      color: "#d6d6d2",
      roughness: 1,
    });
    for (const [x, z] of [
      [-LX - 1, -LZ - 1],
      [LX + 1, -LZ - 1],
      [-LX - 1, LZ + 1],
      [LX + 1, LZ + 1],
    ]) {
      const coluna = new THREE.Mesh(
        new THREE.CylinderGeometry(0.75, 0.75, 1.0, 28),
        matPe,
      );
      coluna.position.set(x, topoBase - 1.2 - 0.5, z);
      const disco = new THREE.Mesh(
        new THREE.CylinderGeometry(1.0, 1.0, 0.3, 28),
        matPe,
      );
      disco.position.set(x, topoBase - 1.2 - 1.0 - 0.15, z);
      this.scene.add(coluna, disco);
    }

    // Laterais: ligam a borda do relevo ao topo da base, como se o terreno
    // fosse um bloco extrudado. O perfil de cima segue os mesmos pontos da
    // borda da folha do terreno, então não sobra fresta.
    const ex = LX + 3;
    const ez = LZ + 3;
    const lado = (pontos: [number, number][]) => {
      const pos: number[] = [];
      const idx: number[] = [];
      pontos.forEach(([x, z], i) => {
        pos.push(x, altura(x, z), z, x, topoBase, z);
        if (i > 0) {
          const a = (i - 1) * 2;
          idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    };
    const ao = (n: number, de: number, ate: number) =>
      Array.from({ length: n + 1 }, (_, i) => de + ((ate - de) * i) / n);
    const matLado = new THREE.MeshStandardMaterial({
      color: "#ecece8",
      roughness: 1,
      side: THREE.DoubleSide,
    });
    for (const g of [
      lado(ao(120, -ex, ex).map((x) => [x, ez])), // frente
      lado(ao(120, -ex, ex).map((x) => [x, -ez])), // fundo
      lado(ao(90, -ez, ez).map((z) => [ex, z])), // direita
      lado(ao(90, -ez, ez).map((z) => [-ex, z])), // esquerda
    ]) {
      const parede = new THREE.Mesh(g, matLado);
      parede.receiveShadow = true;
      this.scene.add(parede);
    }

    // Escadaria central: só os degraus, descendo o fundo do vale. Cada degrau
    // é plano, na altura do terreno no seu centro; como a encosta é
    // contínua, a sequência de pisos planos forma a escada.
    const degraus: { x: number; y: number; z: number; ang: number }[] = [];
    for (let z = -LZ - 2.6; z <= LZ + 2.6; z += 0.42) {
      const x = corrego(z);
      // Inclinação do traçado (dx/dz): o degrau fica atravessado nele.
      const dxdz = 2.4 * 0.28 * Math.cos(z * 0.28);
      degraus.push({ x, y: altura(x, z) + 0.07, z, ang: Math.atan2(dxdz, 1) });
    }
    const geoDegrau = new THREE.BoxGeometry(1, 1, 1);
    geoDegrau.translate(0, -0.5, 0);
    const escada = new THREE.InstancedMesh(
      geoDegrau,
      new THREE.MeshStandardMaterial({ color: "#d6d6d6", roughness: 0.9 }),
      degraus.length,
    );
    const mDegrau = new THREE.Matrix4();
    const qDegrau = new THREE.Quaternion();
    const eixo = new THREE.Vector3(0, 1, 0);
    degraus.forEach((d, i) => {
      qDegrau.setFromAxisAngle(eixo, d.ang);
      mDegrau.compose(
        new THREE.Vector3(d.x, d.y, d.z),
        qDegrau,
        new THREE.Vector3(1.15, 0.3, 0.4),
      );
      escada.setMatrixAt(i, mDegrau);
    });
    escada.castShadow = true;
    escada.receiveShadow = true;
    this.scene.add(escada);

    // Campinho: a quadra aplanada, com as linhas brancas.
    const campo = new THREE.Mesh(
      new THREE.PlaneGeometry(CAMPINHO.w, CAMPINHO.d),
      new THREE.MeshStandardMaterial({ color: "#cfd8c4", roughness: 1 }),
    );
    campo.rotateX(-Math.PI / 2);
    campo.position.set(CAMPINHO.x, ALTURA_CAMPINHO + 0.03, CAMPINHO.z);
    campo.receiveShadow = true;
    this.scene.add(campo);
    const linhas = new THREE.LineSegments(
      new THREE.EdgesGeometry(
        new THREE.PlaneGeometry(CAMPINHO.w - 0.4, CAMPINHO.d - 0.4),
      ),
      new THREE.LineBasicMaterial({ color: "#ffffff" }),
    );
    linhas.rotateX(-Math.PI / 2);
    linhas.position.set(CAMPINHO.x, ALTURA_CAMPINHO + 0.05, CAMPINHO.z);
    this.scene.add(linhas);
  }

  /** Casas autoconstruídas: centenas de blocos numa só malha instanciada. */
  private casas() {
    const rnd = sementes(7);
    const casas: {
      x: number;
      z: number;
      w: number;
      d: number;
      base: number;
      h: number;
      r: number;
    }[] = [];

    const livre = (x: number, z: number) => {
      if (
        Math.abs(x - CAMPINHO.x) < CAMPINHO.w / 2 + 0.6 &&
        Math.abs(z - CAMPINHO.z) < CAMPINHO.d / 2 + 0.6
      )
        return false;
      for (const l of LUGARES) {
        if (
          Math.abs(x - l.x) < l.w / 2 + 0.9 &&
          Math.abs(z - l.z) < l.d / 2 + 0.9
        )
          return false;
      }
      for (const r of RESERVAS) {
        if (
          Math.abs(x - r.x) < r.w / 2 + 0.7 &&
          Math.abs(z - r.z) < r.d / 2 + 0.7
        )
          return false;
      }
      return true;
    };
    // Nenhuma casa sobre as escadas: o centro e os quatro cantos, já girados,
    // ficam fora de todas elas.
    const foraDasEscadas = (
      x: number,
      z: number,
      w: number,
      d: number,
      r: number,
    ) => {
      const c = Math.cos(r);
      const sn = Math.sin(r);
      return [
        [0, 0],
        [-w / 2, -d / 2],
        [w / 2, -d / 2],
        [-w / 2, d / 2],
        [w / 2, d / 2],
      ].every(
        ([u, v]) => !sobreEscada(x + u * c + v * sn, z - u * sn + v * c, 0.08),
      );
    };

    for (let x = -LX + 0.8; x <= LX - 0.8; x += 1.15) {
      for (let z = -LZ + 0.8; z <= LZ - 0.8; z += 1.1) {
        const px = x + (rnd() - 0.5) * 0.35;
        const pz = z + (rnd() - 0.5) * 0.3;
        if (!livre(px, pz) || rnd() < 0.08) continue;
        const w = 0.72 + rnd() * 0.3;
        const d = 0.7 + rnd() * 0.3;
        const r = (rnd() - 0.5) * 0.16;
        if (!foraDasEscadas(px, pz, w, d, r)) continue;
        // Cantos: a casa começa no ponto mais baixo e sobe além do mais alto.
        const hs = [
          altura(px - w / 2, pz - d / 2),
          altura(px + w / 2, pz - d / 2),
          altura(px - w / 2, pz + d / 2),
          altura(px + w / 2, pz + d / 2),
        ];
        const min = Math.min(...hs);
        const max = Math.max(...hs);
        const andares = 1 + Math.floor(rnd() * rnd() * 4);
        casas.push({
          x: px,
          z: pz,
          w,
          d,
          base: min - 0.3,
          h: max - min + 0.3 + andares * ANDAR,
          r,
        });
      }
    }

    const geo = new THREE.BoxGeometry(1, 1, 1);
    geo.translate(0, 0.5, 0);
    const malha = new THREE.InstancedMesh(
      geo,
      new THREE.MeshStandardMaterial({ color: BRANCO, roughness: 0.85 }),
      casas.length,
    );
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const cor = new THREE.Color();
    casas.forEach((c, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), c.r);
      m.compose(
        new THREE.Vector3(c.x, c.base, c.z),
        q,
        new THREE.Vector3(c.w, c.h, c.d),
      );
      malha.setMatrixAt(i, m);
      // Variação leve de cinza, como papéis diferentes na maquete.
      const v = 0.95 + rnd() * 0.05;
      cor.setRGB(v, v, v);
      malha.setColorAt(i, cor);
      this.casasCorBase.push(cor.clone());
    });
    malha.castShadow = true;
    malha.receiveShadow = true;
    this.scene.add(malha);
    this.casasMesh = malha;
    this.casasPos = casas.map((c) => new THREE.Vector3(c.x, c.base + c.h, c.z));
  }

  private casasPos: THREE.Vector3[] = [];

  /** Lugares de encontro: volumes maiores, cada um com material próprio. */
  private lugares() {
    for (const l of LUGARES) {
      const mat = new THREE.MeshStandardMaterial({
        color: l.id === "justica" ? CIANO_TELA : BRANCO,
        roughness: 0.8,
      });
      this.materiaisLugares.set(l.id, mat);
      const base = Math.min(
        altura(l.x - l.w / 2, l.z - l.d / 2),
        altura(l.x + l.w / 2, l.z + l.d / 2),
        altura(l.x - l.w / 2, l.z + l.d / 2),
        altura(l.x + l.w / 2, l.z - l.d / 2),
      );
      const h = topoDoLugar(l) - 0.15 - base + 0.3;
      const geo = new THREE.BoxGeometry(l.w, h, l.d);
      // Origem na base: a casa de justiça "sobe do chão" escalando em y.
      geo.translate(0, h / 2, 0);
      const bloco = new THREE.Mesh(geo, mat);
      bloco.position.set(l.x, base - 0.3, l.z);
      bloco.castShadow = true;
      bloco.receiveShadow = true;
      this.scene.add(bloco);
      if (l.id === "justica") {
        bloco.scale.y = 0.001;
        bloco.visible = false;
        this.justicaMesh = bloco;
      }

      // A igreja ganha uma torre, para ser reconhecível.
      if (l.id === "igreja") {
        const torre = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.6, 0.7), mat);
        torre.position.set(l.x, base - 0.3 + h + 0.8, l.z - l.d / 2 + 0.35);
        torre.castShadow = true;
        this.scene.add(torre);
      }
    }
  }

  /**
   * Cena 1: linhas tracejadas no rosa do método Anatomy, das casas até os lugares de
   * encontro (as redes). O tracejado vem de uma textura de duas listras
   * repetida ao longo do tubo, na proporção do comprimento de cada linha,
   * para os traços terem o mesmo tamanho em todas; o deslocamento dela anda
   * em loop (ver atualizar), e o fluxo aponta para os lugares. Cada linha
   * termina na borda do lugar, não no centro, para não se embolarem.
   */
  private rede() {
    const rnd = sementes(21);
    const listras = texturaListras();
    const lugares = VISIVEIS.map((l) => ({
      topo: new THREE.Vector3(l.x, topoDoLugar(l), l.z),
      raio: Math.max(l.w, l.d) / 2 + 0.15,
    }));
    for (let i = 0; i < 70; i++) {
      const casa = this.casasPos[Math.floor(rnd() * this.casasPos.length)];
      // Cada casa se liga ao lugar de encontro mais próximo.
      let alvo = lugares[0];
      let dist = Infinity;
      for (const l of lugares) {
        const d = l.topo.distanceTo(casa);
        if (d < dist) {
          dist = d;
          alvo = l;
        }
      }
      if (dist > 9) continue;
      // O fim: na borda do lugar, do lado de onde a linha vem.
      const lado = casa.clone().sub(alvo.topo).setY(0).normalize();
      const fim = alvo.topo.clone().addScaledVector(lado, alvo.raio);
      const meio = casa.clone().lerp(fim, 0.5);
      meio.y += 0.5 + dist * 0.1;
      const curva = new THREE.QuadraticBezierCurve3(
        casa.clone().setY(casa.y + 0.05),
        meio,
        fim,
      );
      const mapa = listras.clone();
      mapa.repeat.set(curva.getLength() / 0.5, 1);
      mapa.needsUpdate = true;
      this.tracejados.push(mapa);
      const mat = new THREE.MeshBasicMaterial({
        color: ROSA_TRACO,
        alphaMap: mapa,
        alphaTest: 0.5,
      });
      const linha = new THREE.Mesh(
        new THREE.TubeGeometry(curva, 48, 0.04, 5),
        mat,
      );
      linha.geometry.setDrawRange(0, 0);
      this.linhasRede.push(linha);
      this.scene.add(linha);
    }
  }

  /** As texturas do tracejado de cada linha da rede: o deslocamento anima o fluxo. */
  private tracejados: THREE.Texture[] = [];

  /**
   * Cena 2: as quatro secretarias. Antes, cada uma é um módulo pequeno sobre
   * um lugar diferente (posto, escola, biblioteca, mercado), com o seu ícone,
   * e um morador percorre uma rota longa entre elas: é a população juntando
   * os serviços sozinha. Depois, os módulos deslizam até a praça e se
   * encaixam num só volume, aceso; a rota encolhe para um trecho curto, da
   * mesma casa até ali.
   */
  private secretarias() {
    const geo = new THREE.BoxGeometry(0.8, 0.5, 0.8);
    geo.translate(0, 0.25, 0);
    const mat = new THREE.MeshStandardMaterial({
      color: BRANCO,
      roughness: 0.8,
    });
    const tetoHub = topoDoLugar(HUB) - 0.15;
    const encaixe = [
      [-0.42, -0.42],
      [0.42, -0.42],
      [-0.42, 0.42],
      [0.42, 0.42],
    ];
    const tetos: THREE.Vector3[] = [];
    DESTINO_SEPARADO.forEach((id, i) => {
      const l = LUGARES.find((x) => x.id === id)!;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true;
      mesh.visible = false;
      const icone = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: texturaSecretaria(i),
          transparent: true,
          depthWrite: false,
        }),
      );
      icone.visible = false;
      this.scene.add(mesh, icone);
      const de = new THREE.Vector3(l.x, topoDoLugar(l) - 0.15, l.z);
      tetos.push(de.clone().setY(de.y + 0.6));
      this.modulos.push({
        mesh,
        icone,
        de,
        para: new THREE.Vector3(
          HUB.x + encaixe[i][0],
          tetoHub,
          HUB.z + encaixe[i][1],
        ),
      });
    });

    // O morador: a casa mais perto de um ponto entre a praça e o mercado.
    let casa = this.casasPos[0];
    for (const c of this.casasPos) {
      if (Math.hypot(c.x - 2, c.z - 4) < Math.hypot(casa.x - 2, casa.z - 4))
        casa = c;
    }
    const inicio = casa.clone().setY(casa.y + 0.05);
    /** Pontos de um arco de a até b, subindo no meio. */
    const arco = (a: THREE.Vector3, b: THREE.Vector3, n: number) => {
      const pts: THREE.Vector3[] = [];
      const alto = 0.8 + a.distanceTo(b) * 0.08;
      for (let k = 0; k <= n; k++) {
        const t = k / n;
        pts.push(
          a
            .clone()
            .lerp(b, t)
            .setY(a.y + (b.y - a.y) * t + Math.sin(Math.PI * t) * alto),
        );
      }
      return pts;
    };
    // A rota longa passa pelas quatro secretarias: mercado, posto, biblioteca, escola.
    const ordem = [3, 0, 2, 1];
    const paradas = [inicio, ...ordem.map((i) => tetos[i])];
    const pontos: THREE.Vector3[] = [];
    for (let k = 0; k < paradas.length - 1; k++)
      pontos.push(...arco(paradas[k], paradas[k + 1], 24).slice(k ? 1 : 0));
    const curto = arco(
      inicio,
      new THREE.Vector3(HUB.x, tetoHub + 0.6, HUB.z),
      24,
    );

    const listras = texturaListras();
    const rota = (
      pts: THREE.Vector3[],
      cor: THREE.Color | string,
      segmentos: number,
    ) => {
      const curva = new THREE.CatmullRomCurve3(pts);
      const mapa = listras.clone();
      mapa.repeat.set(curva.getLength() / 0.5, 1);
      mapa.needsUpdate = true;
      this.tracejadosRota.push(mapa);
      const mesh = new THREE.Mesh(
        new THREE.TubeGeometry(curva, segmentos, 0.05, 5),
        new THREE.MeshBasicMaterial({
          color: cor,
          alphaMap: mapa,
          alphaTest: 0.5,
        }),
      );
      mesh.geometry.setDrawRange(0, 0);
      mesh.visible = false;
      this.scene.add(mesh);
      return mesh;
    };
    // Antes, em cinza-escuro; depois, no rosa do destaque.
    this.rotaLonga = rota(pontos, TINTA, 400);
    this.rotaCurta = rota(curto, ROSA_TRACO, 60);
  }

  /** Cena 3: muros tracejados ao longo das fronteiras, que sobem do chão. */
  private fronteiras() {
    for (const f of FRONTEIRAS) {
      // Um traço a cada 0,8 de caminho, alinhado com a direção da fronteira.
      for (let s = f.de; s <= f.ate; s += 0.8) {
        const [x, z] = f.ponto(s);
        const [x2, z2] = f.ponto(s + 0.1);
        if (Math.abs(x) > LX || Math.abs(z) > LZ || dentroDeLugar(x, z))
          continue;
        this.murosDados.push({
          x,
          z,
          y: altura(x, z) - 0.05,
          ang: Math.atan2(-(z2 - z), x2 - x),
        });
      }
    }
    const geo = new THREE.BoxGeometry(1, 1, 1);
    geo.translate(0, 0.5, 0);
    this.murosMesh = new THREE.InstancedMesh(
      geo,
      new THREE.MeshStandardMaterial({
        color: VERMELHO,
        emissive: VERMELHO,
        emissiveIntensity: 0.25,
        roughness: 0.6,
      }),
      this.murosDados.length,
    );
    this.murosMesh.castShadow = true;
    this.murosMesh.visible = false;
    this.scene.add(this.murosMesh);
  }

  /** Altura dos muros (0 a 1): só refaz as matrizes quando ela muda. */
  private atualizarMuros(h: number) {
    if (Math.abs(h - this.ultimoMuro) < 0.002) return;
    this.ultimoMuro = h;
    this.murosMesh.visible = h > 0.002;
    if (!this.murosMesh.visible) return;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const eixo = new THREE.Vector3(0, 1, 0);
    this.murosDados.forEach((d, i) => {
      q.setFromAxisAngle(eixo, d.ang);
      m.compose(
        new THREE.Vector3(d.x, d.y, d.z),
        q,
        new THREE.Vector3(0.5, 0.95 * h, 0.1),
      );
      this.murosMesh.setMatrixAt(i, m);
    });
    this.murosMesh.instanceMatrix.needsUpdate = true;
  }

  /**
   * Cena 3: a casa de justiça ligada a cada lugar de encontro (política
   * social), no tracejado em movimento da cena 1: o fluxo sai da justiça e
   * termina na borda de cada lugar.
   */
  private redeDaJustica() {
    const listras = texturaListras();
    const de = new THREE.Vector3(JUSTICA.x, topoDoLugar(JUSTICA), JUSTICA.z);
    for (const l of VISIVEIS) {
      const topo = new THREE.Vector3(l.x, topoDoLugar(l), l.z);
      const lado = de.clone().sub(topo).setY(0).normalize();
      const para = topo.addScaledVector(lado, Math.max(l.w, l.d) / 2 + 0.15);
      const meio = de.clone().lerp(para, 0.5);
      meio.y += 1.5 + de.distanceTo(para) * 0.12;
      const curva = new THREE.QuadraticBezierCurve3(de, meio, para);
      const mapa = listras.clone();
      mapa.repeat.set(curva.getLength() / 0.5, 1);
      mapa.needsUpdate = true;
      this.tracejadosJustica.push(mapa);
      const linha = new THREE.Mesh(
        new THREE.TubeGeometry(curva, 60, 0.05, 5),
        new THREE.MeshBasicMaterial({
          color: CIANO_TELA,
          alphaMap: mapa,
          alphaTest: 0.5,
        }),
      );
      linha.visible = false;
      this.linhasJustica.push(linha);
      this.scene.add(linha);
    }
  }

  /** O tracejado de cada linha da justiça. */
  private tracejadosJustica: THREE.Texture[] = [];

  /** Cena 4: livros sobre os lugares públicos, placas de obra e balões de conversa. */
  private educacao() {
    const texLivro = texturaLivro();
    const texBalao = texturaBalao();

    // Um livro sobre cada lugar público, inclusive o campinho e a justiça.
    const pontos = LUGARES.map(
      (l) => new THREE.Vector3(l.x, topoDoLugar(l) + 1.6, l.z),
    );
    pontos.push(
      new THREE.Vector3(CAMPINHO.x, ALTURA_CAMPINHO + 1.7, CAMPINHO.z),
    );
    for (const p of pontos) {
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: texLivro,
          transparent: true,
          depthWrite: false,
        }),
      );
      s.position.copy(p);
      s.scale.setScalar(0.001);
      s.visible = false;
      this.livros.push(s);
      this.scene.add(s);
    }

    // Balões de conversa saindo de casas espalhadas: a voz da comunidade.
    const rnd = sementes(33);
    for (let i = 0; i < 16; i++) {
      const casa = this.casasPos[Math.floor(rnd() * this.casasPos.length)];
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: texBalao,
          transparent: true,
          depthWrite: false,
        }),
      );
      s.position.copy(casa);
      s.visible = false;
      this.baloes.push({
        sprite: s,
        y: casa.y + 1.1,
        fase: rnd() * Math.PI * 2,
      });
      this.scene.add(s);
    }

    // Placas de obra na frente de quatro lugares: explicam o que se faz e por quê.
    const matPoste = new THREE.MeshStandardMaterial({
      color: "#8a8a8a",
      roughness: 0.9,
    });
    const matPlaca = new THREE.MeshStandardMaterial({
      color: "#ffffff",
      roughness: 0.7,
    });
    const matFaixa = new THREE.MeshStandardMaterial({
      color: AMARELO,
      roughness: 0.7,
    });
    for (const id of ["praca", "escola", "posto", "mercado"]) {
      const l = LUGARES.find((x) => x.id === id)!;
      const x = l.x + l.w / 2 + 0.2;
      const z = l.z + l.d / 2 + 0.7;
      const g = new THREE.Group();
      const poste = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 1.3, 0.08),
        matPoste,
      );
      poste.position.y = 0.65;
      const placa = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.85, 0.06),
        matPlaca,
      );
      placa.position.y = 1.55;
      const faixa = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.18, 0.07),
        matFaixa,
      );
      faixa.position.y = 1.89;
      // Linhas de "texto" na placa: só traços, sem letras.
      for (let k = 0; k < 3; k++) {
        const traco = new THREE.Mesh(
          new THREE.BoxGeometry(1.1 - k * 0.25, 0.06, 0.07),
          matPoste,
        );
        traco.position.set(-0.12 + k * 0.12, 1.6 - k * 0.17, 0);
        g.add(traco);
      }
      [poste, placa, faixa].forEach((m) => {
        m.castShadow = true;
        g.add(m);
      });
      g.position.set(x, altura(x, z) - 0.05, z);
      g.scale.set(1, 0.001, 1);
      g.visible = false;
      this.placas.push(g);
      this.scene.add(g);
    }
  }

  /** Cena 5: escadas pintadas (curto), parque linear (médio), teleférico (longo). */
  private gradualismo() {
    const rnd = sementes(51);

    // Curto prazo: escadarias e rua pintadas, em todos os pontos de uma vez.
    for (const c of CORREDORES) {
      for (let s = c.de; s <= c.ate; s += 0.75) {
        const [x, z] = c.ponto(s);
        const [x2, z2] = c.ponto(s + 0.1);
        if (
          Math.abs(x) > LX - 0.3 ||
          Math.abs(z) > LZ - 0.3 ||
          dentroDeLugar(x, z)
        )
          continue;
        this.escadasDados.push({
          x,
          z,
          y: altura(x, z),
          ang: Math.atan2(-(z2 - z), x2 - x),
          atraso: rnd(),
        });
      }
    }
    const geoDegrau = new THREE.BoxGeometry(1, 1, 1);
    geoDegrau.translate(0, 0.5, 0);
    this.escadas = new THREE.InstancedMesh(
      geoDegrau,
      new THREE.MeshStandardMaterial({ roughness: 0.7 }),
      this.escadasDados.length,
    );
    const cor = new THREE.Color();
    this.escadasDados.forEach((_, i) =>
      this.escadas.setColorAt(i, cor.set(CORES_ESCADA[i % 4])),
    );
    this.escadas.receiveShadow = true;
    this.escadas.visible = false;
    this.scene.add(this.escadas);

    // Médio prazo: árvores dos dois lados da escadaria central, de baixo para cima.
    for (let z = -LZ + 0.6; z <= LZ - 0.6; z += 0.85) {
      for (const lado of [-1, 1]) {
        const x = corrego(z) + lado * (0.95 + rnd() * 0.15);
        if (dentroDeLugar(x, z, 0.4)) continue;
        this.arvoresDados.push({
          x,
          z,
          y: altura(x, z),
          ordem: (LZ - z) / (2 * LZ),
        });
      }
    }
    const geoTronco = new THREE.CylinderGeometry(0.05, 0.07, 0.4, 6);
    geoTronco.translate(0, 0.2, 0);
    const geoCopa = new THREE.SphereGeometry(0.34, 10, 8);
    geoCopa.translate(0, 0.6, 0);
    this.troncos = new THREE.InstancedMesh(
      geoTronco,
      new THREE.MeshStandardMaterial({ color: "#9b8a74", roughness: 1 }),
      this.arvoresDados.length,
    );
    this.copas = new THREE.InstancedMesh(
      geoCopa,
      new THREE.MeshStandardMaterial({ color: VERDE, roughness: 0.9 }),
      this.arvoresDados.length,
    );
    for (const m of [this.troncos, this.copas]) {
      m.castShadow = true;
      m.visible = false;
      this.scene.add(m);
    }

    // Longo prazo: o teleférico, da estação do vale à do alto do morro.
    const matRosa = new THREE.MeshStandardMaterial({
      color: ROSA,
      roughness: 0.6,
    });
    /** Ergue a estação (o bloco sobe do chão) e devolve a altura do seu topo. */
    const estacao = (e: typeof ESTACAO_BAIXO) => {
      const base = Math.min(
        altura(e.x - e.w / 2, e.z - e.d / 2),
        altura(e.x + e.w / 2, e.z + e.d / 2),
        altura(e.x - e.w / 2, e.z + e.d / 2),
        altura(e.x + e.w / 2, e.z - e.d / 2),
      );
      // 1,6 acima do chão no centro, mais o desnível do terreno sob ela.
      const h = 0.3 + (altura(e.x, e.z) - base) + 1.6;
      const geo = new THREE.BoxGeometry(e.w, h, e.d);
      geo.translate(0, h / 2, 0);
      const mesh = new THREE.Mesh(geo, matRosa);
      mesh.position.set(e.x, base - 0.3, e.z);
      mesh.scale.y = 0.001;
      mesh.visible = false;
      mesh.castShadow = true;
      this.estacoes.push(mesh);
      this.scene.add(mesh);
      return base - 0.3 + h;
    };
    // O cabo entra pela parte de cima de cada estação.
    const a = new THREE.Vector3(
      ESTACAO_BAIXO.x,
      estacao(ESTACAO_BAIXO) - 0.4,
      ESTACAO_BAIXO.z,
    );
    const b = new THREE.Vector3(
      ESTACAO_ALTO.x,
      estacao(ESTACAO_ALTO) - 0.4,
      ESTACAO_ALTO.z,
    );

    // Torres no meio do caminho: o cabo fica sempre acima dos telhados.
    const nTorres = 4;
    const apoios = [a];
    const matTorre = new THREE.MeshStandardMaterial({
      color: "#8a8a8a",
      roughness: 0.8,
    });
    for (let k = 1; k <= nTorres; k++) {
      const t = k / (nTorres + 1);
      const p = a.clone().lerp(b, t);
      const chao = altura(p.x, p.z);
      p.y = Math.max(p.y, chao + 4);
      apoios.push(p);
      const geo = new THREE.BoxGeometry(0.2, p.y - chao + 0.3, 0.2);
      geo.translate(0, (p.y - chao + 0.3) / 2, 0);
      const torre = new THREE.Mesh(geo, matTorre);
      torre.position.set(p.x, chao - 0.3, p.z);
      torre.scale.y = 0.001;
      torre.visible = false;
      torre.castShadow = true;
      this.torres.push({ mesh: torre, ordem: t });
      this.scene.add(torre);
      // Travessa no topo da torre, onde passam os dois cabos.
      const travessa = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 0.1, 0.12),
        matTorre,
      );
      travessa.position.y = p.y - chao + 0.3;
      torre.add(travessa);
    }
    apoios.push(b);

    // Dois cabos (subida e descida), com uma leve barriga entre os apoios.
    const dir = b.clone().sub(a).setY(0).normalize();
    const lateral = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(0.32);
    const matCabo = new THREE.MeshBasicMaterial({ color: TINTA });
    const matCabine = new THREE.MeshStandardMaterial({
      color: ROSA,
      roughness: 0.5,
    });
    [1, -1].forEach((ladoCabo) => {
      const pontos: THREE.Vector3[] = [];
      for (let k = 0; k < apoios.length - 1; k++) {
        for (let j = 0; j < 8; j++) {
          const u = j / 8;
          const p = apoios[k].clone().lerp(apoios[k + 1], u);
          p.y -= Math.sin(Math.PI * u) * 0.45;
          pontos.push(p.add(lateral.clone().multiplyScalar(ladoCabo)));
        }
      }
      pontos.push(b.clone().add(lateral.clone().multiplyScalar(ladoCabo)));
      const curva = new THREE.CatmullRomCurve3(pontos);
      const cabo = new THREE.Mesh(
        new THREE.TubeGeometry(curva, 160, 0.03, 4),
        matCabo,
      );
      cabo.visible = false;
      this.cabos.push(cabo);
      this.scene.add(cabo);
      for (let k = 0; k < 3; k++) {
        const cabine = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 0.36, 0.42),
          matCabine,
        );
        cabine.castShadow = true;
        cabine.visible = false;
        this.cabines.push({
          mesh: cabine,
          curva,
          fase: k / 3,
          desce: ladoCabo < 0,
        });
        this.scene.add(cabine);
      }
    });
  }

  /** Cena 6: o campinho cercado por grades, depois aberto a todo mundo. */
  private universal() {
    const rnd = sementes(66);
    const c = CAMPINHO;
    const y0 = ALTURA_CAMPINHO;

    // Grades em volta do campinho: painéis de alambrado, um a cada ~0,9 de
    // lado, alinhados com ele (ver texturaAlambrado).
    const mx = c.w / 2 + 0.35;
    const mz = c.d / 2 + 0.35;
    const lados: [number, number, number, number][] = [
      [-mx, -mz, mx, -mz],
      [mx, -mz, mx, mz],
      [mx, mz, -mx, mz],
      [-mx, mz, -mx, -mz],
    ];
    for (const [x1, z1, x2, z2] of lados) {
      const comprimento = Math.hypot(x2 - x1, z2 - z1);
      const n = Math.max(1, Math.round(comprimento / 0.9));
      const ang = Math.atan2(-(z2 - z1), x2 - x1);
      for (let k = 0; k < n; k++) {
        // O painel vai no meio do seu trecho, na altura do chão ali.
        const x = c.x + x1 + ((x2 - x1) * (k + 0.5)) / n;
        const z = c.z + z1 + ((z2 - z1) * (k + 0.5)) / n;
        this.gradeDados.push({
          x,
          z,
          y: altura(x, z) - 0.05,
          ang,
          largura: comprimento / n,
        });
      }
    }
    // Um plano de 1 × 1, com o desenho do alambrado recortado pela textura.
    const geoPainel = new THREE.PlaneGeometry(1, 1);
    geoPainel.translate(0, 0.5, 0);
    this.gradeMesh = new THREE.InstancedMesh(
      geoPainel,
      new THREE.MeshBasicMaterial({
        color: "#5e5e63",
        alphaMap: texturaAlambrado(),
        alphaTest: 0.5,
        side: THREE.DoubleSide,
      }),
      this.gradeDados.length,
    );
    // Sem sombra (sairia um retângulo cheio) e fora do contorno (riscaria o
    // plano inteiro): o desenho da textura já é o traço.
    this.gradeMesh.castShadow = false;
    this.semContorno.add(this.gradeMesh);
    this.gradeMesh.visible = false;
    this.scene.add(this.gradeMesh);

    // Pessoas: as poucas que já estão dentro e as muitas que chegam de fora.
    const total = 64;
    for (let i = 0; i < total; i++) {
      const poucos = i < 4;
      const para = poucos
        ? new THREE.Vector3(
            c.x + (rnd() - 0.5) * 1.2,
            y0,
            c.z + (rnd() - 0.5) * 0.9,
          )
        : new THREE.Vector3(
            c.x + (rnd() - 0.5) * (c.w - 0.6),
            y0,
            c.z + (rnd() - 0.5) * (c.d - 0.6),
          );
      // Chegam pelos quatro lados, de fora das grades.
      const lado = Math.floor(rnd() * 4);
      const de = para.clone();
      if (lado === 0) de.x = c.x - mx - 1.5 - rnd() * 2;
      if (lado === 1) de.x = c.x + mx + 1.5 + rnd() * 2;
      if (lado === 2) de.z = c.z - mz - 1.5 - rnd() * 2;
      if (lado === 3) de.z = c.z + mz + 1.5 + rnd() * 2;
      // Crianças, adultos e pessoas idosas: alturas diferentes.
      const escala = rnd() < 0.3 ? 0.62 + rnd() * 0.12 : 0.9 + rnd() * 0.22;
      // Cena 8: duas rodas elípticas em volta da mesa, no meio do campinho.
      const interna = i < 26;
      const k = interna ? i : i - 26;
      const n = interna ? 26 : total - 26;
      const ang = (k / n) * Math.PI * 2 + (interna ? 0 : 0.12);
      const naRoda = new THREE.Vector3(
        c.x + Math.cos(ang) * (interna ? 1.4 : 2.05),
        y0,
        c.z + Math.sin(ang) * (interna ? 0.92 : 1.36),
      );
      this.pessoas.push({
        de,
        para,
        naRoda,
        escala,
        poucos,
        atraso: rnd(),
        fase: rnd() * Math.PI * 2,
      });
    }
    const geoCorpo = new THREE.CylinderGeometry(0.075, 0.095, 0.36, 8);
    geoCorpo.translate(0, 0.18, 0);
    const geoCabeca = new THREE.SphereGeometry(0.078, 10, 8);
    geoCabeca.translate(0, 0.45, 0);
    this.corpos = new THREE.InstancedMesh(
      geoCorpo,
      new THREE.MeshStandardMaterial({ roughness: 0.8 }),
      total,
    );
    this.cabecas = new THREE.InstancedMesh(
      geoCabeca,
      new THREE.MeshStandardMaterial({ roughness: 0.8 }),
      total,
    );
    const cor = new THREE.Color();
    for (let i = 0; i < total; i++) {
      this.corpos.setColorAt(
        i,
        cor.set(CORES_ROUPA[Math.floor(rnd() * CORES_ROUPA.length)]),
      );
      this.cabecas.setColorAt(
        i,
        cor.set(CORES_PELE[Math.floor(rnd() * CORES_PELE.length)]),
      );
    }
    for (const m of [this.corpos, this.cabecas]) {
      m.castShadow = true;
      m.visible = false;
      m.frustumCulled = false;
      this.scene.add(m);
    }
  }

  /**
   * Cena 7: o bairro dividido em zonas, coloridas pela vulnerabilidade, e uma
   * coluna de investimento por zona. Os valores são ilustrativos: mais
   * vulnerável no alto do morro e perto do fundo do vale, com alguma variação.
   */
  private focalizacao() {
    const rnd = sementes(77);
    const nx = 4;
    const nz = 3;
    const lx = (2 * LX) / nx;
    const lz = (2 * LZ) / nz;
    const zonas: { cx: number; cz: number; v: number }[] = [];
    for (let iz = 0; iz < nz; iz++) {
      for (let ix = 0; ix < nx; ix++) {
        const cx = -LX + lx * (ix + 0.5);
        const cz = -LZ + lz * (iz + 0.5);
        const morro = (LZ - cz) / (2 * LZ);
        const dx = cx - corrego(cz);
        const v =
          0.15 +
          0.55 * morro +
          0.2 * Math.exp(-(dx * dx) / 30) +
          (rnd() - 0.5) * 0.25;
        zonas.push({ cx, cz, v });
      }
    }
    // Espalha os valores pela escala inteira: a zona menos vulnerável fica
    // clara e a mais vulnerável, escura. Sem isso, todas caem no meio.
    const vs = zonas.map((z) => z.v);
    const vmin = Math.min(...vs);
    const vmax = Math.max(...vs);
    zonas.forEach((z) => (z.v = 0.04 + (0.96 * (z.v - vmin)) / (vmax - vmin)));

    const escala = ESCALA_VULNERAVEL.map((h) => new THREE.Color(h));
    const corDe = (v: number) => {
      const t = v * 2;
      return t < 1
        ? escala[0].clone().lerp(escala[1], t)
        : escala[1].clone().lerp(escala[2], t - 1);
    };
    this.casasPos.forEach((p) => {
      const ix = Math.min(nx - 1, Math.max(0, Math.floor((p.x + LX) / lx)));
      const iz = Math.min(nz - 1, Math.max(0, Math.floor((p.z + LZ) / lz)));
      this.casasCorZona.push(corDe(zonas[iz * nx + ix].v));
    });

    // Investimento: um grupo de pilhas de moedas por zona; quanto mais
    // vulnerável, maior (mais colunas e mais altas) e mais cedo.
    const ordem = zonas
      .map((z, i) => ({ v: z.v, i }))
      .sort((a, b) => b.v - a.v);
    const mat = new THREE.MeshStandardMaterial({ color: OURO, roughness: 0.5 });
    const cifrao = texturaCifrao();
    ordem.forEach(({ v, i }, rank) => {
      const z = zonas[i];
      // Desvia a coluna para o lado, se ela cair sobre alguma escada.
      let cx = z.cx;
      for (
        let k = 1;
        k <= 20 &&
        [-0.5, 0.5].some((u) =>
          [-0.5, 0.5].some((v) => sobreEscada(cx + u, z.cz + v, 0.1)),
        );
        k++
      ) {
        cx = z.cx + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.35;
      }
      const chao = altura(cx, z.cz);
      const coluna = new THREE.Mesh(pilhasDeMoedas(v, rank), mat);
      coluna.position.set(cx, chao - 0.05, z.cz);
      coluna.scale.y = 0.001;
      coluna.visible = false;
      coluna.castShadow = true;
      // O cifrão sobre o monte, acima da pilha mais alta.
      coluna.geometry.computeBoundingBox();
      const topo = coluna.geometry.boundingBox!.max.y;
      const icone = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: cifrao,
          transparent: true,
          depthWrite: false,
        }),
      );
      icone.visible = false;
      this.colunas.push({ mesh: coluna, ordem: rank, icone, topo });
      this.scene.add(coluna, icone);
    });
  }

  /**
   * Cena 8: uma mesa com a maquete do próprio bairro no meio do campinho (a
   * roda de moradores se forma em volta dela) e selos sobre as obras, ligados
   * à mesa: a comunidade acompanha e fiscaliza o que é feito.
   */
  private cogovernanca() {
    const c = CAMPINHO;
    const y0 = ALTURA_CAMPINHO;
    const g = new THREE.Group();
    const matMesa = new THREE.MeshStandardMaterial({
      color: "#c9b79c",
      roughness: 0.8,
    });
    const tampo = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.06, 0.9),
      matMesa,
    );
    tampo.position.y = 0.34;
    tampo.castShadow = true;
    g.add(tampo);
    for (const [x, z] of [
      [-0.7, -0.38],
      [0.7, -0.38],
      [-0.7, 0.38],
      [0.7, 0.38],
    ]) {
      const perna = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.32, 0.05),
        matMesa,
      );
      perna.position.set(x, 0.16, z);
      g.add(perna);
    }
    // A maquete sobre a mesa: blocos pequenos, alguns já com as obras em cor.
    const rnd = sementes(88);
    const matBloco = new THREE.MeshStandardMaterial({
      color: BRANCO,
      roughness: 0.8,
    });
    const matObra = new THREE.MeshStandardMaterial({
      color: AMARELO,
      roughness: 0.6,
    });
    for (let i = 0; i < 18; i++) {
      const h = 0.04 + rnd() * 0.1;
      const bloco = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, h, 0.11),
        i % 6 === 0 ? matObra : matBloco,
      );
      bloco.position.set(
        -0.6 + (i % 6) * 0.24,
        0.37 + h / 2,
        -0.25 + Math.floor(i / 6) * 0.25,
      );
      g.add(bloco);
    }
    g.position.set(c.x, y0, c.z);
    g.scale.setScalar(0.001);
    g.visible = false;
    this.mesaGrupo = g;
    this.scene.add(g);

    // Selos de "obra acompanhada" sobre o que foi feito no bairro.
    const tex = texturaSelo();
    const obras = [
      new THREE.Vector3(
        ESTACAO_BAIXO.x,
        altura(ESTACAO_BAIXO.x, ESTACAO_BAIXO.z) + 3.2,
        ESTACAO_BAIXO.z,
      ),
      new THREE.Vector3(
        ESTACAO_ALTO.x,
        altura(ESTACAO_ALTO.x, ESTACAO_ALTO.z) + 3.2,
        ESTACAO_ALTO.z,
      ),
      new THREE.Vector3(corrego(-3) + 1, altura(corrego(-3) + 1, -3) + 1.9, -3),
      new THREE.Vector3(escadaria2(5), altura(escadaria2(5), 5) + 1.6, 5),
      new THREE.Vector3(JUSTICA.x, topoDoLugar(JUSTICA) + 1.5, JUSTICA.z),
      ...["escola", "biblioteca", "posto"].map((id) => {
        const l = LUGARES.find((x) => x.id === id)!;
        return new THREE.Vector3(l.x, topoDoLugar(l) + 1.5, l.z);
      }),
    ];
    const deMesa = new THREE.Vector3(c.x, y0 + 0.6, c.z);
    // As linhas da mesa às obras: o tracejado em movimento das cenas 1 e 3,
    // num verde mais escuro que o dos selos, para o traço ler sobre o branco.
    const listras = texturaListras();
    const verde = compensado("#3f9a72");
    for (const p of obras) {
      const selo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: tex,
          transparent: true,
          depthWrite: false,
        }),
      );
      selo.position.copy(p);
      selo.scale.setScalar(0.001);
      selo.visible = false;
      this.selos.push(selo);
      this.scene.add(selo);
      const meio = deMesa.clone().lerp(p, 0.5);
      meio.y += 2 + deMesa.distanceTo(p) * 0.12;
      const curva = new THREE.QuadraticBezierCurve3(
        deMesa,
        meio,
        p.clone().setY(p.y - 0.6),
      );
      const mapa = listras.clone();
      mapa.repeat.set(curva.getLength() / 0.5, 1);
      mapa.needsUpdate = true;
      this.tracejadosFiscal.push(mapa);
      const linha = new THREE.Mesh(
        new THREE.TubeGeometry(curva, 60, 0.05, 5),
        new THREE.MeshBasicMaterial({
          color: verde,
          alphaMap: mapa,
          alphaTest: 0.5,
        }),
      );
      linha.visible = false;
      this.linhasFiscal.push(linha);
      this.scene.add(linha);
    }
  }

  /**
   * Cena 9: andaime e guindaste em volta do centro comunitário (a tutela);
   * quando saem, o centro se acende e os lugares do bairro se ligam entre si,
   * sem passar por um ponto central (as redes de apoio).
   */
  private autonomiaPopular() {
    const l = HUB;
    const base = altura(l.x, l.z) - 0.3;
    const h = topoDoLugar(l) - base + 1.1;
    const mat = new THREE.MeshStandardMaterial({
      color: "#8a8a8a",
      roughness: 0.8,
    });

    // Andaime: postes nos cantos e no meio dos lados, travessas em três níveis.
    const a = new THREE.Group();
    const mx = l.w / 2 + 0.35;
    const mz = l.d / 2 + 0.35;
    for (const [x, z] of [
      [-mx, -mz],
      [0, -mz],
      [mx, -mz],
      [mx, 0],
      [mx, mz],
      [0, mz],
      [-mx, mz],
      [-mx, 0],
    ]) {
      const poste = new THREE.Mesh(new THREE.BoxGeometry(0.06, h, 0.06), mat);
      poste.position.set(x, h / 2, z);
      poste.castShadow = true;
      a.add(poste);
    }
    for (let k = 1; k <= 3; k++) {
      const y = (h * k) / 3.2;
      for (const [w, d, x, z] of [
        [2 * mx, 0.05, 0, -mz],
        [2 * mx, 0.05, 0, mz],
        [0.05, 2 * mz, -mx, 0],
        [0.05, 2 * mz, mx, 0],
      ]) {
        const travessa = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), mat);
        travessa.position.set(x, y, z);
        a.add(travessa);
      }
    }
    a.position.set(l.x, base, l.z);
    a.scale.set(1, 0.001, 1);
    a.visible = false;
    this.andaime = a;
    this.scene.add(a);

    // Guindaste ao lado, com a lança sobre o centro comunitário.
    const matG = new THREE.MeshStandardMaterial({
      color: LARANJA,
      roughness: 0.6,
    });
    const gx = l.x + 0.6;
    const gz = l.z - 2.5;
    const gBase = altura(gx, gz) - 0.3;
    const altMastro = topoDoLugar(l) - gBase + 3.5;
    const guindaste = new THREE.Group();
    const mastro = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, altMastro, 0.22),
      matG,
    );
    mastro.position.y = altMastro / 2;
    mastro.castShadow = true;
    const lanca = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.16, 0.16), matG);
    lanca.position.set(-0.2, altMastro, 1.7);
    lanca.rotation.y = -Math.PI / 2;
    lanca.castShadow = true;
    const contra = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.3, 0.3), mat);
    contra.position.set(0, altMastro, -0.9);
    const cabo = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 1.6, 0.02),
      new THREE.MeshBasicMaterial({ color: TINTA }),
    );
    cabo.position.set(-0.2, altMastro - 0.8, 3.4);
    guindaste.add(mastro, lanca, contra, cabo);
    guindaste.position.set(gx, gBase, gz);
    guindaste.scale.set(1, 0.001, 1);
    guindaste.visible = false;
    this.guindaste = guindaste;
    this.scene.add(guindaste);

    // Rede horizontal: cada lugar ligado aos dois mais próximos.
    const lugares = [...VISIVEIS, JUSTICA];
    const pontos = lugares.map(
      (x) => new THREE.Vector3(x.x, topoDoLugar(x), x.z),
    );
    const pares = new Set<string>();
    pontos.forEach((p, i) => {
      pontos
        .map((q, j) => ({ j, d: p.distanceTo(q) }))
        .filter((x) => x.j !== i)
        .sort((x, y) => x.d - y.d)
        .slice(0, 2)
        .forEach(({ j }) =>
          pares.add([Math.min(i, j), Math.max(i, j)].join("-")),
        );
    });
    const matRede = new THREE.MeshBasicMaterial({ color: TINTA });
    for (const par of pares) {
      const [i, j] = par.split("-").map(Number);
      const meio = pontos[i].clone().lerp(pontos[j], 0.5);
      meio.y += 1.2 + pontos[i].distanceTo(pontos[j]) * 0.1;
      const linha = new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.QuadraticBezierCurve3(pontos[i], meio, pontos[j]),
          40,
          0.055,
          5,
        ),
        matRede,
      );
      linha.visible = false;
      this.redeAutonomia.push(linha);
      this.scene.add(linha);
    }
  }

  /**
   * Cena 10: cada casa ganha uma cor viva, numa onda que nasce no centro
   * comunitário e se espalha; bandeirinhas de festa aparecem na rua.
   */
  private saberesLocais() {
    const rnd = sementes(99);
    this.casasPos.forEach((p) => {
      this.casasCorFesta.push(
        new THREE.Color(CORES_FESTA[Math.floor(rnd() * CORES_FESTA.length)]),
      );
      this.casasDistancia.push(Math.hypot(p.x - HUB.x, p.z - HUB.z));
    });
    this.distanciaMax = Math.max(...this.casasDistancia);

    // Bandeirinhas: cordões ao longo da rua, presos a cada 3,5 de distância.
    const triangulo = new THREE.BufferGeometry();
    triangulo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(
        [-0.13, 0, 0, 0.13, 0, 0, 0, -0.3, 0],
        3,
      ),
    );
    triangulo.computeVertexNormals();
    for (let x0 = -14; x0 < 14; x0 += 3.5) {
      for (let k = 0; k < 9; k++) {
        const u = k / 9;
        const x = x0 + u * 3.5;
        const z = rua(x);
        if (dentroDeLugar(x, z, 0.2)) continue;
        // O cordão faz uma barriga entre os dois pontos de apoio.
        const y = altura(x, z) + 2.4 - Math.sin(Math.PI * u) * 0.5;
        this.bandeirasDados.push({
          x,
          y,
          z,
          ang: Math.atan2(-(rua(x + 0.1) - z), 0.1),
          d: Math.hypot(x - HUB.x, z - HUB.z),
        });
      }
    }
    this.bandeiras = new THREE.InstancedMesh(
      triangulo,
      new THREE.MeshStandardMaterial({
        side: THREE.DoubleSide,
        roughness: 0.7,
      }),
      this.bandeirasDados.length,
    );
    const cor = new THREE.Color();
    this.bandeirasDados.forEach((_, i) =>
      this.bandeiras.setColorAt(
        i,
        cor.set(CORES_FESTA[i % CORES_FESTA.length]),
      ),
    );
    this.bandeiras.visible = false;
    this.bandeiras.frustumCulled = false;
    this.scene.add(this.bandeiras);
  }

  /** Cena 2: módulos aparecendo e deslizando até a praça; as duas rotas. */
  private atualizarSecretarias() {
    const junto = suave(this.tranca);
    const cor = new THREE.Color(BRANCO).lerp(ROSA_LUGAR, junto);
    this.modulos.forEach((m, i) => {
      // Aparecem um a um sobre o seu lugar; depois deslizam, em arco, até a praça.
      const pa = Math.min(1, Math.max(0, this.fios * 1.6 - i * 0.15));
      const pm = Math.min(1, Math.max(0, this.tranca * 1.4 - i * 0.1));
      const s = pop(pa);
      const pos = m.de.clone().lerp(m.para, suave(pm));
      pos.y += Math.sin(Math.PI * pm) * 2.5;
      m.mesh.visible = pa > 0;
      m.mesh.position.copy(pos);
      m.mesh.scale.set(1, s + 0.001, 1);
      (
        m.mesh.material as THREE.MeshStandardMaterial | THREE.MeshToonMaterial
      ).color.copy(cor);
      // Ícones grandes o bastante para a vista do bairro inteiro. Juntos na
      // praça, ficam um pouco menores e se abrem para fora do bloco, para
      // não se sobreporem.
      const pi = Math.min(1, Math.max(0, (pa - 0.5) / 0.5));
      const fora = suave(pm);
      m.icone.visible = pi > 0;
      m.icone.position.set(
        pos.x + (m.para.x - HUB.x) * 2.2 * fora,
        pos.y + 0.5 * s + 1.6,
        pos.z + (m.para.z - HUB.z) * 2.2 * fora,
      );
      m.icone.scale.setScalar((2.6 - 0.7 * fora) * pop(pi) + 0.001);
    });
    // A rota longa se desenha depois dos módulos e recolhe quando eles se juntam.
    const pl = Math.min(1, Math.max(0, (this.fios - 0.3) / 0.7)) * (1 - junto);
    this.rotaLonga.visible = pl > 0.002;
    this.rotaLonga.geometry.setDrawRange(
      0,
      Math.floor(suave(pl) * 400) * 5 * 6,
    );
    // A curta, quando o volume da praça está pronto.
    const pc = Math.min(1, Math.max(0, (this.tranca - 0.7) / 0.3));
    this.rotaCurta.visible = pc > 0.002;
    this.rotaCurta.geometry.setDrawRange(0, Math.floor(suave(pc) * 60) * 5 * 6);
    // O tracejado corre da casa para as secretarias (parado para quem pediu menos movimento).
    if (this.fios > 0 && !this.menosMovimento) {
      const desloca = -((this.relogio.elapsedTime * 1.2) % 1);
      this.tracejadosRota.forEach((t) => (t.offset.x = desloca));
    }
  }

  /* ---------------------------------------------- atualização por cena -- */

  private atualizarGradualismo() {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const eixo = new THREE.Vector3(0, 1, 0);
    const pos = new THREE.Vector3();
    const esc = new THREE.Vector3();

    // Escadas pintadas: todas quase juntas, com um pequeno sorteio de atraso.
    if (Math.abs(this.curto - this.ultimoCurto) > 0.002) {
      this.ultimoCurto = this.curto;
      this.escadas.visible = this.curto > 0;
      this.escadasDados.forEach((d, i) => {
        const p = Math.min(1, Math.max(0, this.curto * 1.6 - d.atraso * 0.6));
        q.setFromAxisAngle(eixo, d.ang);
        const s = pop(p);
        m.compose(
          pos.set(d.x, d.y - 0.02, d.z),
          q,
          esc.set(0.62 * s + 0.001, 0.09 * s + 0.001, 0.72 * s + 0.001),
        );
        this.escadas.setMatrixAt(i, m);
      });
      this.escadas.instanceMatrix.needsUpdate = true;
    }

    // Árvores: crescem do vale para o alto do morro.
    if (Math.abs(this.medio - this.ultimoMedio) > 0.002) {
      this.ultimoMedio = this.medio;
      const vis = this.medio > 0;
      this.troncos.visible = vis;
      this.copas.visible = vis;
      q.identity();
      this.arvoresDados.forEach((d, i) => {
        const p = Math.min(1, Math.max(0, this.medio * 1.7 - d.ordem * 0.7));
        const s = pop(p) + 0.001;
        const [vx, vy] = variacaoDaArvore(d.x, d.z);
        m.compose(
          pos.set(d.x, d.y - 0.05, d.z),
          q,
          esc.set(s * vx, s * vy, s * vx),
        );
        this.troncos.setMatrixAt(i, m);
        this.copas.setMatrixAt(i, m);
      });
      this.troncos.instanceMatrix.needsUpdate = true;
      this.copas.instanceMatrix.needsUpdate = true;
    }

    // Teleférico: estações, depois torres de baixo para cima, depois o cabo
    // e, pronto, as cabines andando.
    const pEst = Math.min(1, this.longo * 3);
    this.estacoes.forEach((e) => {
      e.visible = pEst > 0;
      e.scale.y = Math.max(0.001, pop(pEst));
    });
    this.torres.forEach(({ mesh, ordem }) => {
      const p = Math.min(
        1,
        Math.max(0, (this.longo - 0.2) * 2.4 - ordem * 0.6),
      );
      mesh.visible = p > 0;
      mesh.scale.y = Math.max(0.001, suave(p));
    });
    const pCabo = Math.min(1, Math.max(0, (this.longo - 0.55) / 0.35));
    this.cabos.forEach((c) => {
      const total = c.geometry.index ? c.geometry.index.count : 0;
      c.visible = pCabo > 0;
      c.geometry.setDrawRange(
        0,
        Math.min(total, Math.floor(pCabo * 160) * 4 * 6),
      );
    });
    const andando = this.longo > 0.97;
    const tempo = this.relogio.elapsedTime;
    this.cabines.forEach((c) => {
      c.mesh.visible = andando;
      if (!andando) return;
      let u = (tempo * 0.035 + c.fase) % 1;
      if (c.desce) u = 1 - u;
      c.mesh.position.copy(c.curva.getPointAt(u)).y -= 0.3;
    });
  }

  private atualizarUniversal() {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const pos = new THREE.Vector3();
    const esc = new THREE.Vector3();

    // Grades: sobem do chão e, quando o espaço se abre, afundam.
    const g = suave(this.grades);
    if (Math.abs(g - this.ultimaGrade) > 0.002) {
      this.ultimaGrade = g;
      this.gradeMesh.visible = g > 0.002;
      // Um giro só da grade: o q de fora fica sem giro, para as pessoas.
      const eixo = new THREE.Vector3(0, 1, 0);
      const giro = new THREE.Quaternion();
      this.gradeDados.forEach((d, i) => {
        giro.setFromAxisAngle(eixo, d.ang);
        m.compose(
          pos.set(d.x, d.y, d.z),
          giro,
          esc.set(d.largura, 1.05 * g + 0.001, 1),
        );
        this.gradeMesh.setMatrixAt(i, m);
      });
      this.gradeMesh.instanceMatrix.needsUpdate = true;
    }

    // Pessoas: as poucas aparecem dentro; as outras caminham até o campinho.
    const algum = this.poucos > 0 || this.gente > 0;
    this.corpos.visible = algum;
    this.cabecas.visible = algum;
    if (!algum) return;
    const tempo = this.relogio.elapsedTime;
    const roda = suave(this.roda);
    const destino = new THREE.Vector3();
    this.pessoas.forEach((p, i) => {
      let s: number;
      // Na cena 8, o destino de cada um é o seu lugar na roda.
      destino.copy(p.para).lerp(p.naRoda, roda);
      if (p.poucos) {
        s = pop(Math.min(1, this.poucos * 1.5));
        pos.copy(destino);
      } else {
        const t = Math.min(1, Math.max(0, this.gente * 1.8 - p.atraso * 0.8));
        s = Math.min(1, t * 6);
        pos.copy(p.de).lerp(destino, suave(t));
        pos.y = altura(pos.x, pos.z);
      }
      // Um balanço leve: gente parada também se mexe.
      pos.y += 0.025 * Math.sin(tempo * 3 + p.fase) * s;
      const e = p.escala * s + 0.001;
      m.compose(pos, q, esc.set(e, e, e));
      this.corpos.setMatrixAt(i, m);
      this.cabecas.setMatrixAt(i, m);
    });
    this.corpos.instanceMatrix.needsUpdate = true;
    this.cabecas.instanceMatrix.needsUpdate = true;
  }

  private atualizarFocalizacao() {
    // Casas: do branco da maquete para a cor da sua zona (cena 7) e, na cena
    // 10, para a cor do lugar, numa onda que sai do centro comunitário.
    const f = suave(this.foco);
    const mudouCultura = Math.abs(this.cultura - this.ultimaCultura) > 0.001;
    if (Math.abs(f - this.ultimoFoco) > 0.002 || mudouCultura) {
      this.ultimoFoco = f;
      this.ultimaCultura = this.cultura;
      const frente = this.cultura * (this.distanciaMax + 4);
      const cor = new THREE.Color();
      this.casasCorBase.forEach((base, i) => {
        const w = suave(
          Math.min(1, Math.max(0, (frente - this.casasDistancia[i]) / 4)),
        );
        cor
          .copy(base)
          .lerp(this.casasCorZona[i], f)
          .lerp(this.casasCorFesta[i], w);
        this.casasMesh.setColorAt(i, cor);
      });
      if (this.casasMesh.instanceColor)
        this.casasMesh.instanceColor.needsUpdate = true;

      // Bandeirinhas: aparecem quando a onda passa por elas.
      this.bandeiras.visible = this.cultura > 0;
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      const eixo = new THREE.Vector3(0, 1, 0);
      const pos = new THREE.Vector3();
      const esc = new THREE.Vector3();
      this.bandeirasDados.forEach((d, i) => {
        const s = pop(Math.min(1, Math.max(0, (frente - d.d) / 3))) + 0.001;
        q.setFromAxisAngle(eixo, d.ang);
        m.compose(pos.set(d.x, d.y, d.z), q, esc.set(s, s, s));
        this.bandeiras.setMatrixAt(i, m);
      });
      this.bandeiras.instanceMatrix.needsUpdate = true;
    }

    // Pilhas de moedas: a zona mais vulnerável primeiro; o grupo sobe do chão.
    this.colunas.forEach(({ mesh, ordem, icone, topo }) => {
      const p = Math.min(1, Math.max(0, this.investe * 2.2 - ordem * 0.1));
      mesh.visible = p > 0;
      mesh.scale.y = Math.max(0.001, pop(p));
      // O cifrão aparece quando o monte termina de subir, logo acima dele.
      const pi = Math.min(1, Math.max(0, (p - 0.75) / 0.25));
      icone.visible = pi > 0;
      icone.position.set(
        mesh.position.x,
        mesh.position.y + topo * mesh.scale.y + 0.95,
        mesh.position.z,
      );
      icone.scale.setScalar(1.6 * pop(pi) + 0.001);
    });
  }

  private atualizarCogovernanca() {
    const m = suave(this.mesa);
    this.mesaGrupo.visible = m > 0;
    this.mesaGrupo.scale.setScalar(pop(this.mesa) + 0.001);

    // Primeiro as linhas saem da mesa; os selos aparecem quando elas chegam.
    this.linhasFiscal.forEach((l, i) => {
      const total = l.geometry.index ? l.geometry.index.count : 0;
      const p = Math.min(1, Math.max(0, this.fiscaliza * 1.6 - i * 0.07));
      l.visible = p > 0;
      l.geometry.setDrawRange(
        0,
        Math.min(total, Math.floor(suave(p) * 60) * 5 * 6),
      );
      // O tracejado corre da mesa para a obra (parado para quem pediu menos movimento).
      if (l.visible && !this.menosMovimento)
        this.tracejadosFiscal[i].offset.x = -(
          (this.relogio.elapsedTime * 1.2) %
          1
        );
      const s = this.selos[i];
      const ps = Math.min(1, Math.max(0, (p - 0.85) / 0.15));
      s.visible = ps > 0;
      s.scale.setScalar(1.7 * pop(ps) + 0.001);
    });
  }

  private atualizarAutonomia() {
    const t = this.tutela;
    this.andaime.visible = t > 0;
    this.andaime.scale.y = Math.max(0.001, suave(t));
    this.guindaste.visible = t > 0;
    this.guindaste.scale.y = Math.max(0.001, suave(t));

    this.redeAutonomia.forEach((l, i) => {
      const total = l.geometry.index ? l.geometry.index.count : 0;
      const p = Math.min(1, Math.max(0, this.autonomia * 1.5 - (i % 6) * 0.08));
      l.visible = p > 0;
      l.geometry.setDrawRange(
        0,
        Math.min(total, Math.floor(suave(p) * 40) * 5 * 6),
      );
    });
  }

  /* -------------------------------------------------------------- cenas -- */

  private alvoDaCamera(cena: number) {
    if (cena === 0) {
      // O bairro inteiro, de frente e do alto.
      return {
        pos: new THREE.Vector3(7, 36, 50),
        olha: new THREE.Vector3(0, 2.5, -1),
      };
    }
    if (cena === 1) {
      // Mais aberta à esquerda, para ver os fios chegando da cidade.
      return {
        pos: new THREE.Vector3(-4, 40, 52),
        olha: new THREE.Vector3(-1, 3, 1),
      };
    }
    if (cena === 2) {
      // O bairro inteiro de novo, um pouco girado: todas as fronteiras à vista.
      return {
        pos: new THREE.Vector3(-9, 38, 47),
        olha: new THREE.Vector3(1, 2.5, -1),
      };
    }
    if (cena === 3) {
      // Pela direita e mais perto: da escola ao posto, com a biblioteca no alto.
      return {
        pos: new THREE.Vector3(9, 29, 35),
        olha: new THREE.Vector3(0.5, 4, -2),
      };
    }
    if (cena === 4) {
      // De lado, olhando para o leste: o teleférico atravessa a tela subindo
      // o morro (o vale à direita, o alto à esquerda), com escadas e parque.
      return {
        pos: new THREE.Vector3(-46, 31, 1),
        olha: new THREE.Vector3(-3, 3.5, -2.5),
      };
    }
    if (cena === 5) {
      // Perto do chão, no campinho: dá para ver as pessoas.
      const y = ALTURA_CAMPINHO;
      return {
        pos: new THREE.Vector3(CAMPINHO.x + 5.5, y + 6.5, CAMPINHO.z + 9.5),
        olha: new THREE.Vector3(CAMPINHO.x, y + 0.3, CAMPINHO.z),
      };
    }
    if (cena === 6) {
      // De frente e mais baixa que as outras: a altura dos maços se lê.
      return {
        pos: new THREE.Vector3(9, 26, 46),
        olha: new THREE.Vector3(0, 3, -1),
      };
    }
    if (cena === 7) {
      // Perto da roda em volta da mesa, um pouco mais alto que na cena 6.
      const y = ALTURA_CAMPINHO;
      return {
        pos: new THREE.Vector3(CAMPINHO.x + 4.5, y + 7.5, CAMPINHO.z + 7.5),
        olha: new THREE.Vector3(CAMPINHO.x, y + 0.3, CAMPINHO.z),
      };
    }
    if (cena === 8) {
      // O centro comunitário com o andaime e o guindaste.
      const y = topoDoLugar(HUB);
      return {
        pos: new THREE.Vector3(HUB.x + 8, y + 9, HUB.z + 13),
        olha: new THREE.Vector3(HUB.x - 0.5, y - 0.5, HUB.z - 0.5),
      };
    }
    // Final: o bairro inteiro, de frente e do alto, com as cores do lugar.
    return {
      pos: new THREE.Vector3(12, 36, 47),
      olha: new THREE.Vector3(0, 2.5, -1),
    };
  }

  /** Troca a cena ativa (índice do princípio). */
  setCena(indice: number) {
    const cena = Math.min(indice, ULTIMA_CENA);
    if (cena === this.cena) return;
    this.cena = cena;
    this.tempoNaCena = 0;
    if (!this.rodando) this.renderizar();
  }

  private atualizar(dt: number) {
    this.tempoNaCena += dt;
    const rapido = this.menosMovimento ? 100 : 1;

    // Cena 1: redes aparecem; nas outras, somem.
    this.redes = aproxima(
      this.redes,
      this.cena === 0 ? 1 : 0,
      dt * 0.7 * rapido,
    );
    // Cena 2: primeiro as secretarias aparecem, cada uma no seu lugar, e a
    // rota longa do morador; depois de um respiro, elas se juntam na praça.
    // Ao sair da cena, tudo recolhe ainda junto, e só então se separa.
    const alvoFios = this.cena === 1 ? 1 : 0;
    this.fios = aproxima(
      this.fios,
      alvoFios,
      dt * (alvoFios ? 0.45 : 0.9) * rapido,
    );
    if (this.cena === 1) {
      const podeTrancar = this.fios >= 1 && this.tempoNaCena > 4.8;
      this.tranca = aproxima(
        this.tranca,
        podeTrancar ? 1 : 0,
        dt * 0.38 * rapido,
      );
    } else if (this.fios === 0) {
      this.tranca = 0;
    }

    // Cena 3: os muros sobem; depois de um respiro, a casa de justiça sobe e
    // os muros afundam. A casa de justiça fica no bairro nas cenas seguintes.
    this.muros = aproxima(
      this.muros,
      this.cena === 2 ? 1 : 0,
      dt * 0.6 * rapido,
    );
    const chegaJustica =
      this.cena > 2 || (this.cena === 2 && this.tempoNaCena > 3.8);
    this.justica = aproxima(
      this.justica,
      chegaJustica ? 1 : 0,
      dt * 0.4 * rapido,
    );

    // Cena 4: primeiro a educação se espalha; depois, a comunicação. Livros,
    // placas e balões são só desta cena: saem quando a história segue.
    const t = this.tempoNaCena;
    this.educa = aproxima(
      this.educa,
      this.cena === 3 ? 1 : 0,
      dt * 0.5 * rapido,
    );
    const conversa = this.cena === 3 && t > 3.2;
    this.conversa = aproxima(
      this.conversa,
      conversa ? 1 : 0,
      dt * 0.5 * rapido,
    );

    // Cena 5: curto, médio e longo prazo, um depois do outro. As obras ficam
    // no bairro nas cenas seguintes.
    const depois5 = this.cena > 4;
    this.curto = aproxima(
      this.curto,
      this.cena >= 4 ? 1 : 0,
      dt * 0.8 * rapido,
    );
    this.medio = aproxima(
      this.medio,
      depois5 || (this.cena === 4 && t > 2.4) ? 1 : 0,
      dt * 0.5 * rapido,
    );
    this.longo = aproxima(
      this.longo,
      depois5 || (this.cena === 4 && t > 5) ? 1 : 0,
      dt * 0.32 * rapido,
    );

    // Cena 6: grades com poucos dentro; depois as grades caem e todos entram.
    this.grades = aproxima(
      this.grades,
      this.cena === 5 && t < 3.4 ? 1 : 0,
      dt * 0.9 * rapido,
    );
    // Na cena 8 as mesmas pessoas voltam ao campinho, agora para a roda.
    const naRoda = this.cena === 7;
    this.poucos = aproxima(
      this.poucos,
      this.cena === 5 || naRoda ? 1 : 0,
      dt * 1.2 * rapido,
    );
    const entram = (this.cena === 5 && t > 3.9) || (naRoda && t > 0.3);
    this.gente = aproxima(
      this.gente,
      entram ? 1 : 0,
      dt * (entram ? 0.32 : 0.9) * rapido,
    );
    this.roda = aproxima(this.roda, naRoda ? 1 : 0, dt * 1.2 * rapido);

    // Cena 8: a mesa no meio da roda; depois, os selos sobre as obras.
    this.mesa = aproxima(this.mesa, naRoda ? 1 : 0, dt * 0.9 * rapido);
    this.fiscaliza = aproxima(
      this.fiscaliza,
      naRoda && t > 4.2 ? 1 : 0,
      dt * 0.4 * rapido,
    );

    // Cena 9: andaime e guindaste sobem; depois saem e a rede se forma.
    this.tutela = aproxima(
      this.tutela,
      this.cena === 8 && t < 3.6 ? 1 : 0,
      dt * 0.8 * rapido,
    );
    this.autonomia = aproxima(
      this.autonomia,
      this.cena === 8 && t > 4.2 ? 1 : 0,
      dt * 0.4 * rapido,
    );

    // Cena 10: a onda de cores, devagar, do centro para as bordas.
    this.cultura = aproxima(
      this.cultura,
      this.cena === 9 ? 1 : 0,
      dt * (this.cena === 9 ? 0.17 : 0.6) * rapido,
    );

    // Cena 7: as zonas ganham cor; depois sobem as pilhas de moedas (o investimento).
    this.foco = aproxima(this.foco, this.cena === 6 ? 1 : 0, dt * 0.6 * rapido);
    const investe = this.cena === 6 && t > 2.6;
    this.investe = aproxima(this.investe, investe ? 1 : 0, dt * 0.35 * rapido);

    // Redes: cada linha é desenhada da casa até o lugar de encontro.
    this.linhasRede.forEach((l, i) => {
      const total = l.geometry.index ? l.geometry.index.count : 0;
      const p = Math.min(1, Math.max(0, this.redes * 1.6 - (i % 10) * 0.06));
      l.geometry.setDrawRange(0, Math.floor(suave(p) * 48) * 5 * 6);
      l.visible = p > 0 && total > 0;
      // O tracejado corre da casa para o lugar, em loop (parado para quem
      // pediu menos movimento).
      if (l.visible && !this.menosMovimento)
        this.tracejados[i].offset.x = -((this.relogio.elapsedTime * 1.2) % 1);
    });

    this.atualizarSecretarias();

    // Cena 3: muros (afundam enquanto a justiça sobe) e casa de justiça.
    const bloqueio = this.muros * (1 - this.justica);
    this.atualizarMuros(suave(bloqueio));
    this.justicaMesh.visible = this.justica > 0;
    this.justicaMesh.scale.y = Math.max(0.001, suave(this.justica));
    const pLinhas = Math.min(1, Math.max(0, (this.justica - 0.45) / 0.55));
    // A projeção radial: acende com a justiça e some quando a história segue.
    this.projecao = aproxima(
      this.projecao,
      this.cena === 2 && this.justica > 0.6 ? 1 : 0,
      dt * 0.6 * rapido,
    );
    this.radial.uForca.value = suave(this.projecao);
    if (!this.menosMovimento)
      this.radial.uTempo.value = this.relogio.elapsedTime;
    this.linhasJustica.forEach((l, i) => {
      const total = l.geometry.index ? l.geometry.index.count : 0;
      const p = Math.min(1, Math.max(0, pLinhas * 1.5 - i * 0.08));
      l.geometry.setDrawRange(
        0,
        Math.min(total, Math.floor(suave(p) * 60) * 5 * 6),
      );
      // As linhas são da cena 3: somem quando a história segue.
      l.visible = p > 0 && this.cena <= 2;
      // O tracejado corre da justiça para o lugar (parado para quem pediu menos movimento).
      if (l.visible && !this.menosMovimento)
        this.tracejadosJustica[i].offset.x = -(
          (this.relogio.elapsedTime * 1.2) %
          1
        );
    });

    // Cena 4: livros aparecem um a um; depois placas e balões.
    this.livros.forEach((s, i) => {
      const p = Math.min(1, Math.max(0, this.educa * 1.6 - i * 0.08));
      s.visible = p > 0;
      s.scale.setScalar(1.9 * pop(p) + 0.001);
    });
    this.placas.forEach((g, i) => {
      const p = Math.min(1, Math.max(0, this.conversa * 1.4 - i * 0.12));
      g.visible = p > 0;
      g.scale.set(1.35, Math.max(0.001, 1.35 * pop(p)), 1.35);
    });
    const tempo = this.relogio.elapsedTime;
    this.baloes.forEach((b, i) => {
      const p = Math.min(1, Math.max(0, this.conversa * 1.8 - (i % 8) * 0.1));
      b.sprite.visible = p > 0;
      b.sprite.scale.set(1.6 * pop(p) + 0.001, 1.4 * pop(p) + 0.001, 1);
      // Sobem da casa e ficam flutuando.
      b.sprite.position.y =
        b.y - 0.6 * (1 - p) + 0.18 * Math.sin(tempo * 1.3 + b.fase) * p;
    });

    this.atualizarGradualismo();
    this.atualizarUniversal();
    this.atualizarFocalizacao();
    this.atualizarCogovernanca();
    this.atualizarAutonomia();

    // Cores dos lugares: rosa na cena 1; na cena 3, apagados enquanto há
    // muros; na 4, biblioteca e escola acesas; na 9, a praça acesa.
    const branco = new THREE.Color(BRANCO);
    for (const l of VISIVEIS) {
      const mat = this.materiaisLugares.get(l.id)!;
      const alvo = branco.clone().lerp(ROSA_LUGAR, suave(this.redes));
      if (l.id === HUB.id) {
        mat.emissive.set("#ffe9b0");
        mat.emissiveIntensity = 0.55 * this.autonomia;
      }
      alvo.lerp(new THREE.Color(APAGADO), 0.85 * suave(bloqueio));
      // Cena 9: os lugares viram nós da rede; o centro comunitário, aceso.
      alvo.lerp(
        new THREE.Color(AMARELO),
        (l.id === HUB.id ? 1 : 0.65) * suave(this.autonomia),
      );
      if (l.id === "biblioteca" || l.id === "escola") {
        alvo.lerp(new THREE.Color(AMARELO), suave(this.educa));
      }
      mat.color.lerp(alvo, 1 - Math.exp(-dt * 6 * rapido));
    }

    // Câmera: persegue o alvo da cena, com um balanço lento em volta.
    const alvo = this.alvoDaCamera(this.cena);
    // Cenas 8 e 9: a câmera recua para ver o bairro inteiro (as obras com
    // selo; a rede entre os lugares).
    const recuo =
      this.cena === 7 ? this.fiscaliza : this.cena === 8 ? this.autonomia : 0;
    if (recuo > 0) {
      const t = suave(recuo);
      alvo.pos.lerp(new THREE.Vector3(6, 34, 42), t);
      alvo.olha.lerp(new THREE.Vector3(0, 3, -1.5), t);
    }
    const k = 1 - Math.exp(-dt * 1.4 * rapido);
    this.camPos.lerp(alvo.pos, k);
    this.camAlvo.lerp(alvo.olha, k);
    const balanco = this.menosMovimento
      ? 0
      : Math.sin(this.relogio.elapsedTime * 0.12) * 0.18;
    const rel = this.camPos.clone().sub(this.camAlvo);
    rel.applyAxisAngle(new THREE.Vector3(0, 1, 0), balanco);
    this.camera.position.copy(this.camAlvo).add(rel);
    this.camera.lookAt(this.camAlvo);
  }

  /* ------------------------------------------------------------- laço ---- */

  private renderizar = () => {
    const dt = Math.min(this.relogio.getDelta(), 0.05);
    this.atualizar(dt);
    this.enquadrar();
    this.desenhar();
    if (this.rodando) this.frame = requestAnimationFrame(this.renderizar);
  };

  /** Liga o laço de animação (só enquanto a maquete está na tela). */
  iniciar() {
    if (this.rodando) return;
    this.rodando = true;
    this.relogio.getDelta();
    this.frame = requestAnimationFrame(this.renderizar);
  }

  parar() {
    this.rodando = false;
    cancelAnimationFrame(this.frame);
  }

  /**
   * Janela da maquete dentro do canvas, em pixels. O canvas pode ser maior que
   * ela (a tela inteira, por trás do texto): a câmera enquadra a cena como se
   * o canvas fosse só a janela, e o que passa dela continua visível em volta,
   * em vez de ser cortado.
   */
  private janela: { x: number; y: number; w: number; h: number } | null = null;

  definirJanela(janela: { x: number; y: number; w: number; h: number } | null) {
    this.janela = janela;
    this.redimensionar();
  }

  redimensionar() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h);
    this.aspecto = w / h;
    const px = this.renderer.getPixelRatio();
    this.contorno.cor.setSize(w * px, h * px);
    this.contorno.normais.setSize(w * px, h * px);
    this.contorno.material.uniforms.passo.value.set(1 / (w * px), 1 / (h * px));
    const j =
      this.janela && this.janela.w > 0 && this.janela.h > 0
        ? this.janela
        : { x: 0, y: 0, w, h };
    // Janela estreita: abre um pouco o ângulo para a maquete caber de lado a lado.
    const fovJanela = j.w / j.h < 1 ? 42 : 30;
    // O mesmo enquadramento da janela, estendido até as bordas do canvas: o
    // ângulo vertical cresce na proporção das alturas, e o centro da projeção
    // vai para o centro da janela.
    const meio = THREE.MathUtils.degToRad(fovJanela / 2);
    this.fovEquivalente = THREE.MathUtils.radToDeg(
      2 * Math.atan((Math.tan(meio) * h) / j.h),
    );
    this.camera.setViewOffset(
      w,
      h,
      w / 2 - (j.x + j.w / 2),
      h / 2 - (j.y + j.h / 2),
      w,
      h,
    );
    this.enquadrar();
    if (!this.rodando) this.renderizar();
  }

  private chaoMesh!: THREE.Mesh;

  /** A projeção radial da justiça no chão (cena 3): centro, alcance, tempo, força e cor. */
  private radial = {
    uCentro: { value: new THREE.Vector2(JUSTICA.x, JUSTICA.z) },
    uAlcance: { value: 9 },
    uTempo: { value: 0 },
    uForca: { value: 0 },
    uCiano: { value: CIANO_TELA.clone() },
  };
  /** Força da projeção radial (0 a 1), perseguindo o alvo da cena 3. */
  private projecao = 0;

  /**
   * Pessoas e árvores no desenho de maquete de arquitetura. As pessoas são
   * bonecos de escala: corpo em cápsula e cabeça esférica, em cinza claro,
   * com o mesmo sombreamento e contorno do resto. As árvores ganham copa
   * facetada.
   */
  private refinarPessoasEArvores() {
    // Corpo: cápsula estreita, dos pés aos ombros (0,4 de altura).
    const corpo = new THREE.CapsuleGeometry(0.075, 0.25, 4, 10);
    corpo.translate(0, 0.2, 0);
    this.corpos.geometry.dispose();
    this.corpos.geometry = corpo;
    const cabeca = new THREE.SphereGeometry(0.07, 12, 8);
    cabeca.translate(0, 0.49, 0);
    this.cabecas.geometry.dispose();
    this.cabecas.geometry = cabeca;
    // Cinzas claros, um pouco diferentes entre si, para a multidão não virar mancha.
    const cor = new THREE.Color();
    for (let i = 0; i < this.corpos.count; i++) {
      const v = 0.78 + ((i * 37) % 11) / 70;
      cor.setRGB(v, v, v * 1.01);
      this.corpos.setColorAt(i, cor);
      this.cabecas.setColorAt(i, cor);
    }
    if (this.corpos.instanceColor) this.corpos.instanceColor.needsUpdate = true;
    if (this.cabecas.instanceColor)
      this.cabecas.instanceColor.needsUpdate = true;

    // Árvores: copa facetada clara e tronco fino, no mesmo tom das figuras.
    // Normais por face (sem índice): cada facete com um tom só. A forma de
    // cada árvore varia pela escala (ver VARIACOES_ARVORE).
    const copa = new THREE.IcosahedronGeometry(0.36, 1).toNonIndexed();
    copa.deleteAttribute("normal");
    copa.computeVertexNormals();
    copa.translate(0, 0.62, 0);
    this.copas.geometry.dispose();
    this.copas.geometry = copa;
    const tronco = new THREE.CylinderGeometry(0.035, 0.045, 0.45, 6);
    tronco.translate(0, 0.22, 0);
    this.troncos.geometry.dispose();
    this.troncos.geometry = tronco;
    (this.troncos.material as THREE.MeshToonMaterial).color.set("#8f9195");
  }

  /**
   * Faces chapadas, como nas figuras do método Anatomy: cada material com luz
   * vira um de sombreamento em degraus (quatro tons), com a mesma cor; as
   * sombras continuam, mais leves. O terreno ganha curvas de nível e as casas,
   * janelas, desenhadas pelo próprio material. Os materiais dos lugares são
   * atualizados no mapa, porque a animação muda a cor deles.
   */
  private chapar() {
    const degraus = new THREE.DataTexture(
      new Uint8Array([165, 195, 225, 255]),
      4,
      1,
      THREE.RedFormat,
    );
    degraus.minFilter = THREE.NearestFilter;
    degraus.magFilter = THREE.NearestFilter;
    degraus.needsUpdate = true;
    const trocas = new Map<THREE.Material, THREE.MeshToonMaterial>();
    const troca = (m: THREE.Material) => {
      if (!(m instanceof THREE.MeshStandardMaterial)) return m;
      let t = trocas.get(m);
      if (!t) {
        t = new THREE.MeshToonMaterial({
          color: m.color,
          emissive: m.emissive,
          emissiveIntensity: m.emissiveIntensity,
          gradientMap: degraus,
          transparent: m.transparent,
          opacity: m.opacity,
          side: m.side,
          map: m.map,
          vertexColors: m.vertexColors,
        });
        trocas.set(m, t);
        m.dispose();
      }
      return t;
    };
    this.scene.traverse((o) => {
      if (o instanceof THREE.Mesh)
        o.material = Array.isArray(o.material)
          ? o.material.map(troca)
          : troca(o.material);
    });
    for (const [id, m] of this.materiaisLugares)
      this.materiaisLugares.set(id, trocas.get(m) ?? m);

    // Posição e normal no mundo, para os desenhos dos materiais.
    const comMundo = (
      m: THREE.Material,
      desenho: string,
      uniforms: Record<string, THREE.IUniform> = {},
      declaracoes = "",
    ) => {
      m.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, uniforms);
        sh.vertexShader = sh.vertexShader
          .replace(
            "#include <common>",
            "#include <common>\nvarying vec3 vMundo;\nvarying vec3 vNormalMundo;",
          )
          .replace(
            "#include <project_vertex>",
            `#include <project_vertex>
            #ifdef USE_INSTANCING
              vMundo = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
              vNormalMundo = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal);
            #else
              vMundo = (modelMatrix * vec4(transformed, 1.0)).xyz;
              vNormalMundo = normalize(mat3(modelMatrix) * objectNormal);
            #endif`,
          );
        sh.fragmentShader = sh.fragmentShader
          .replace(
            "#include <common>",
            `#include <common>\nvarying vec3 vMundo;\nvarying vec3 vNormalMundo;\n${declaracoes}`,
          )
          .replace(
            "#include <color_fragment>",
            `#include <color_fragment>\n${desenho}`,
          );
      };
      m.needsUpdate = true;
    };

    // Curvas de nível: um traço a cada 0,32 de altura, de espessura constante na tela.
    comMundo(
      this.chaoMesh.material as THREE.Material,
      `float nivel = vMundo.y / 0.32;
      float fio = abs(fract(nivel - 0.5) - 0.5) / max(fwidth(nivel), 1e-4);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.72, 0.72, 0.74), (1.0 - min(fio, 1.0)) * 0.7);
      // Cena 3: a área de atuação da casa de justiça, projetada no chão: uma
      // mancha clara e anéis que se afastam do centro, em loop.
      float dj = length(vMundo.xz - uCentro);
      float dentro = 1.0 - smoothstep(uAlcance * 0.55, uAlcance, dj);
      float onda = fract(dj / 1.8 - uTempo * 0.45);
      float anel = smoothstep(0.0, 0.1, onda) * (1.0 - smoothstep(0.1, 0.28, onda));
      diffuseColor.rgb = mix(diffuseColor.rgb, uCiano, (0.16 + 0.6 * anel) * dentro * uForca);`,
      this.radial,
      "uniform vec2 uCentro; uniform float uAlcance; uniform float uTempo; uniform float uForca; uniform vec3 uCiano;",
    );

    // Janelas: nas faces de pé, uma por andar, espaçadas ao longo da parede.
    comMundo(
      this.casasMesh.material as THREE.Material,
      `if (abs(vNormalMundo.y) < 0.5) {
        vec2 lado = normalize(vec2(-vNormalMundo.z, vNormalMundo.x));
        float jy = fract(vMundo.y / ${ANDAR.toFixed(2)});
        float jx = fract(dot(vMundo.xz, lado) / 0.3);
        float janela = step(0.4, jy) * step(jy, 0.72) * step(0.34, jx) * step(jx, 0.66);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.78, janela);
      }`,
    );
  }

  /**
   * O frustum da câmera ortográfica: a altura que uma câmera em perspectiva,
   * com o ângulo equivalente, veria na distância do alvo. Assim as
   * aproximações das cenas (campinho, praça) continuam funcionando.
   */
  private enquadrar() {
    const d = this.camera.position.distanceTo(this.camAlvo) || 60;
    const meia =
      d * Math.tan(THREE.MathUtils.degToRad(this.fovEquivalente / 2));
    this.camera.top = meia;
    this.camera.bottom = -meia;
    this.camera.left = -meia * this.aspecto;
    this.camera.right = meia * this.aspecto;
    this.camera.updateProjectionMatrix();
  }

  /**
   * Passe de contorno: a cena é desenhada numa textura e, à parte, só as
   * normais e a profundidade; um quadro de tela cheia escurece os pixels onde
   * a normal ou a profundidade mudam de repente (as arestas), num traço fino.
   */
  private contorno!: {
    cor: THREE.WebGLRenderTarget;
    normais: THREE.WebGLRenderTarget;
    material: THREE.ShaderMaterial;
    cenaQuadro: THREE.Scene;
    camQuadro: THREE.OrthographicCamera;
    normal: THREE.MeshNormalMaterial;
  };

  /** As linhas (tubos finos) não entram no contorno: ficariam com traço duplo. */
  private semContornoNasLinhas() {
    [
      ...this.linhasRede,
      this.rotaLonga,
      this.rotaCurta,
      ...this.linhasJustica,
      ...this.linhasFiscal,
      ...this.redeAutonomia,
      ...this.cabos,
    ].forEach((o) => this.semContorno.add(o));
  }

  /** Malhas que ficam fora do passe de normais (as linhas). */
  private semContorno = new Set<THREE.Object3D>();

  private criarContorno() {
    const cor = new THREE.WebGLRenderTarget(1, 1, {
      samples: 4,
      type: THREE.HalfFloatType,
    });
    const normais = new THREE.WebGLRenderTarget(1, 1, {
      depthTexture: new THREE.DepthTexture(1, 1),
    });
    const material = new THREE.ShaderMaterial({
      uniforms: {
        tCor: { value: cor.texture },
        tNormal: { value: normais.texture },
        tProf: { value: normais.depthTexture },
        passo: { value: new THREE.Vector2(1, 1) },
        alcance: { value: 300 },
        tinta: { value: new THREE.Color("#5e5e63") },
        // Ajuste do tom geral: 1 é o original.
        saturacao: { value: SATURACAO },
        exposicao: { value: EXPOSICAO },
      },
      vertexShader:
        "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `
        uniform sampler2D tCor; uniform sampler2D tNormal; uniform sampler2D tProf;
        uniform vec2 passo; uniform float alcance; uniform vec3 tinta;
        uniform float saturacao; uniform float exposicao;
        varying vec2 vUv;
        // Na câmera ortográfica a profundidade já é linear: vira distância em unidades.
        float prof(vec2 uv) { return texture2D(tProf, uv).r * alcance; }
        vec3 nor(vec2 uv) { return texture2D(tNormal, uv).rgb * 2.0 - 1.0; }
        void main() {
          vec4 base = texture2D(tCor, vUv);
          float d = prof(vUv);
          vec3 n = nor(vUv);
          float aresta = 0.0;
          vec2 vizinhos[4];
          vizinhos[0] = vec2(passo.x, 0.0);
          vizinhos[1] = vec2(-passo.x, 0.0);
          vizinhos[2] = vec2(0.0, passo.y);
          vizinhos[3] = vec2(0.0, -passo.y);
          for (int i = 0; i < 4; i++) {
            vec2 uv = vUv + vizinhos[i];
            // Degrau de profundidade: a borda de uma peça na frente de outra.
            aresta = max(aresta, smoothstep(0.35, 0.7, prof(uv) - d));
            // Dobra: duas faces de orientações diferentes. Só um lado da
            // aresta (os vizinhos 0 e 2) marca, para o traço ter um pixel.
            if (i == 0 || i == 2) aresta = max(aresta, smoothstep(0.12, 0.3, 1.0 - dot(n, nor(uv))));
          }
          // Tom geral da maquete: menos saturada e um pouco mais escura. O
          // fundo (profundidade máxima) fica como está, branco como a página.
          vec3 cor = base.rgb;
          if (d < alcance * 0.999) {
            float lum = dot(cor, vec3(0.2126, 0.7152, 0.0722));
            cor = mix(vec3(lum), cor, saturacao) * exposicao;
          }
          gl_FragColor = vec4(mix(cor, tinta, aresta * 0.85), 1.0);
          #include <colorspace_fragment>
        }`,
      depthTest: false,
      depthWrite: false,
    });
    const quadro = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    quadro.frustumCulled = false;
    const cenaQuadro = new THREE.Scene();
    cenaQuadro.add(quadro);
    return {
      cor,
      normais,
      material,
      cenaQuadro,
      camQuadro: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
      normal: new THREE.MeshNormalMaterial(),
    };
  }

  /** Desenha a cena com o contorno das arestas. */
  private desenhar() {
    const c = this.contorno;
    const r = this.renderer;
    c.material.uniforms.alcance.value = this.camera.far - this.camera.near;
    r.setRenderTarget(c.cor);
    r.render(this.scene, this.camera);
    // Normais: sem os ícones (sprites), sem as linhas, que não têm aresta, e
    // sem o que está transparente (o que está sumindo).
    const escondidos: THREE.Object3D[] = [];
    const quaseInvisivel = (o: THREE.Object3D) =>
      o instanceof THREE.Mesh &&
      !Array.isArray(o.material) &&
      o.material.transparent &&
      o.material.opacity < 0.3;
    this.scene.traverse((o) => {
      if (
        o.visible &&
        (o instanceof THREE.Sprite ||
          o instanceof THREE.LineSegments ||
          quaseInvisivel(o) ||
          this.semContorno.has(o))
      ) {
        o.visible = false;
        escondidos.push(o);
      }
    });
    const fundo = this.scene.background;
    this.scene.background = null;
    // Cada malha troca o material pelo de normais só durante este passe.
    const originais = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
    this.scene.traverse((o) => {
      if (o instanceof THREE.Mesh && o.visible) {
        originais.set(o, o.material);
        o.material = c.normal;
      }
    });
    r.setRenderTarget(c.normais);
    r.setClearColor(0x8080ff, 1);
    r.clear();
    // O mapa de sombras já foi feito no primeiro passe: não refaz.
    r.shadowMap.autoUpdate = false;
    r.render(this.scene, this.camera);
    r.shadowMap.autoUpdate = true;
    originais.forEach((m, o) => (o.material = m));
    this.scene.background = fundo;
    escondidos.forEach((o) => (o.visible = true));
    r.setRenderTarget(null);
    r.render(c.cenaQuadro, c.camQuadro);
    // Os ícones por último, por cima de tudo: fora do contorno (que riscaria
    // arestas por cima deles) e do tom geral (o fundo branco fica branco).
    const autoClear = r.autoClear;
    r.autoClear = false;
    this.scene.background = null;
    this.camera.layers.set(CAMADA_ICONES);
    r.render(this.scene, this.camera);
    this.camera.layers.set(0);
    this.scene.background = fundo;
    r.autoClear = autoClear;
  }

  destruir() {
    this.parar();
    this.scene.traverse((o) => {
      if (o instanceof THREE.Sprite) {
        o.material.map?.dispose();
        o.material.dispose();
      } else if (o instanceof THREE.Mesh || o instanceof THREE.LineSegments) {
        o.geometry.dispose();
        const m = o.material;
        (Array.isArray(m) ? m : [m]).forEach((x) => x.dispose());
      }
    });
    this.contorno.cor.dispose();
    this.contorno.normais.dispose();
    this.contorno.material.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
