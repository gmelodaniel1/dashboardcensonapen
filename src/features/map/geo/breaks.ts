/** Faixa da legenda do mapa. `index` 0 é o "zero" neutro; 1..5 vão do ciano claro ao azul-marinho. */
export interface Band {
  index: 0 | 1 | 2 | 3 | 4 | 5;
  /**
   * Posição na paleta de 6 cores (0 = zero neutro). Com poucas faixas, elas se espalham pela
   * paleta inteira, para o maior valor sempre ficar na cor mais escura.
   */
  colorIndex: 0 | 1 | 2 | 3 | 4 | 5;
  min: number;
  max: number;
  label: string;
}

const MAX_POSITIVE_BANDS = 5;

type BandIndex = Band['index'];
const asIndex = (n: number): BandIndex => n as BandIndex;

/** Cor (1..5) da faixa `i` de `total`: 1 faixa → 4; 2 → 1 e 5; 3 → 1, 3, 5; 5 → 1..5. */
function spreadColor(i: number, total: number): number {
  return total === 1 ? 4 : 1 + Math.round((i * (MAX_POSITIVE_BANDS - 1)) / (total - 1));
}

/** Arredonda para cima até um número "redondo": inteiro até 10; depois múltiplos de 5, 50, 500… */
function niceCeil(value: number): number {
  if (value <= 10) return Math.ceil(value);
  const step = 10 ** (Math.floor(Math.log10(value)) - 1) * 5;
  return Math.ceil(value / step) * step;
}

/** Quantil (interpolação linear) de uma lista ordenada. */
function quantile(sorted: readonly number[], q: number): number {
  const position = (sorted.length - 1) * q;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  const a = sorted[lower] ?? 0;
  const b = sorted[upper] ?? a;
  return a + (b - a) * (position - lower);
}

/**
 * Divide os valores do nível atual em faixas para a legenda (SPEC §8.4, apresentação):
 * - o 0 tem faixa própria e neutra (só existe se algum valor for 0);
 * - os valores positivos viram até 5 faixas por quantis, com limites "redondos";
 * - valores todos iguais → 1 faixa; poucos valores distintos → no máximo uma faixa por valor.
 * Função pura e determinística (não depende da ordem de `values`).
 */
export function computeBands(values: readonly number[]): Band[] {
  const bands: Band[] = [];
  if (values.some((v) => v === 0))
    bands.push({ index: 0, colorIndex: 0, min: 0, max: 0, label: '0' });

  const positives = values.filter((v) => v > 0).sort((a, b) => a - b);
  const top = positives.at(-1);
  if (top === undefined) return bands;

  const distinct = new Set(positives).size;
  const count = Math.min(MAX_POSITIVE_BANDS, distinct);

  // Limites superiores: quantis arredondados, estritamente crescentes e abaixo do máximo real.
  const uppers: number[] = [];
  for (let i = 1; i < count; i++) {
    const upper = niceCeil(quantile(positives, i / count));
    const previous = uppers.at(-1) ?? 0;
    if (upper > previous && upper < top) uppers.push(upper);
  }
  uppers.push(top);

  let min = positives[0] ?? 1; // a 1ª faixa positiva começa no menor valor presente
  uppers.forEach((max, i) => {
    const isLast = i === uppers.length - 1;
    const label =
      isLast && uppers.length > 1 ? `${min}+` : min === max ? `${min}` : `${min}–${max}`;
    bands.push({
      index: asIndex(i + 1),
      colorIndex: asIndex(spreadColor(i, uppers.length)),
      min,
      max,
      label,
    });
    min = max + 1;
  });
  return bands;
}

/** A faixa que contém `value` (ou `undefined` se nenhuma). */
export function bandOf(value: number, bands: readonly Band[]): Band | undefined {
  return bands.find((band) => value >= band.min && value <= band.max);
}
