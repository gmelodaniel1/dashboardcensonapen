const NUMBER = new Intl.NumberFormat('pt-BR');
const PERCENT = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 0 });
// UTC: o mesmo instante gera o mesmo texto em qualquer fuso (servidor e navegador).
const DATE = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'UTC',
});

const DASH = '—';

/** `1234` → `1.234`. Valor inválido → `—`. */
export function formatNumber(value: number): string {
  return Number.isFinite(value) ? NUMBER.format(value) : DASH;
}

/** Fração → percentual sem casas (`0.333` → `33%`). `NaN`/infinito → `—`. */
export function formatPercent(fraction: number): string {
  return Number.isFinite(fraction) ? PERCENT.format(fraction) : DASH;
}

/** ISO 8601 → `dd/mm/aaaa`. Data inválida → `—`. */
export function formatDate(iso: string): string {
  const time = Date.parse(iso);
  return Number.isNaN(time) ? DASH : DATE.format(time);
}

/** `pluralize(12, 'centro')` → `12 centros`. Passe `plural` quando não bastar acrescentar "s". */
export function pluralize(count: number, singular: string, plural?: string): string {
  return `${formatNumber(count)} ${count === 1 ? singular : (plural ?? `${singular}s`)}`;
}

const pad2 = (n: number): string => String(n).padStart(2, '0');

/** ISO 8601 → `dd/mm hh:mm` (UTC, estável entre servidor e navegador). Inválido → `—`. */
export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return DASH;
  return `${pad2(date.getUTCDate())}/${pad2(date.getUTCMonth() + 1)} ${pad2(date.getUTCHours())}:${pad2(date.getUTCMinutes())}`;
}
