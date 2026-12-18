'use client';

import {
  createParser,
  parseAsArrayOf,
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
  useQueryStates,
  type Options,
} from 'nuqs';
import { useCallback, useMemo } from 'react';

import { countActiveFilters, parseFilters } from '@/domain/filters/parse';
import {
  AccessType,
  AgeGroup,
  CenterType,
  LegalNature,
  MacroRegion,
  Modality,
  Pillar,
  Profession,
  ServiceStatus,
  UF,
} from '@/domain/schemas/enums';
import {
  DashboardView,
  DirectoryTab,
  MapMetric,
  type DashboardFilters,
} from '@/domain/schemas/filters';
import { CONDITIONS } from '@/domain/taxonomy/conditions';

import { useUrlTransition } from './url-transition';

// Estado do dashboard na URL (SPEC §13). Os parsers são gerados dos MESMOS enums do domínio:
// valores fora do enum são descartados (`states=XX` → nenhum filtro). Params com o valor
// padrão são omitidos da URL (`clearOnDefault`).

type ListFacetKey =
  | 'regions'
  | 'states'
  | 'types'
  | 'natures'
  | 'pillars'
  | 'modalities'
  | 'conditions'
  | 'access'
  | 'professions'
  | 'ageGroups'
  | 'statuses';

/** Opções de cada faceta, na ordem canônica (a URL sai sempre ordenada, estável para compartilhar). */
const FACET_OPTIONS: Record<ListFacetKey, readonly string[]> = {
  regions: MacroRegion.options,
  states: UF.options,
  types: CenterType.options,
  natures: LegalNature.options,
  pillars: Pillar.options,
  modalities: Modality.options,
  conditions: CONDITIONS.map((c) => c.id),
  access: AccessType.options,
  professions: Profession.options,
  ageGroups: AgeGroup.options,
  statuses: ServiceStatus.options,
};

const list = (options: readonly string[]) => parseAsArrayOf(parseAsStringLiteral(options));

/** `verified=1` → `true`; qualquer outro valor é ignorado. */
const parseAsVerified = createParser<true>({
  parse: (value) => (value === '1' ? true : null),
  serialize: () => '1',
});

const FILTER_PARSERS = {
  q: parseAsString,
  regions: list(FACET_OPTIONS.regions),
  states: list(FACET_OPTIONS.states),
  types: list(FACET_OPTIONS.types),
  natures: list(FACET_OPTIONS.natures),
  pillars: list(FACET_OPTIONS.pillars),
  modalities: list(FACET_OPTIONS.modalities),
  conditions: list(FACET_OPTIONS.conditions),
  access: list(FACET_OPTIONS.access),
  professions: list(FACET_OPTIONS.professions),
  ageGroups: list(FACET_OPTIONS.ageGroups),
  statuses: list(FACET_OPTIONS.statuses),
  verified: parseAsVerified,
};

const PAGE_PARSER = parseAsInteger.withDefault(1);

const FILTER_KEYS = Object.keys(FILTER_PARSERS) as (keyof typeof FILTER_PARSERS)[];

/** Filtros e dados vêm do servidor: `shallow: false`; filtros e busca substituem o histórico. */
const BASE_OPTIONS: Options = { shallow: false, history: 'replace', clearOnDefault: true };

// ── filtros ───────────────────────────────────────────────────────────────────

type FilterValues = Partial<Record<keyof typeof FILTER_PARSERS, unknown>>;

/** Converte o estado do nuqs em `DashboardFilters`, reaproveitando o parse leniente do domínio. */
function toFilters(values: FilterValues): DashboardFilters {
  const raw: Record<string, string> = {};
  for (const key of FILTER_KEYS) {
    const value = values[key];
    if (Array.isArray(value) && value.length > 0) raw[key] = value.join(',');
    else if (typeof value === 'string') raw[key] = value;
    else if (value === true) raw[key] = '1';
  }
  return parseFilters(raw);
}

/** Valor "apagado" de cada filtro (`null` remove o param da URL). */
function toUrlValue(key: keyof DashboardFilters, value: unknown): unknown {
  if (key === 'q') {
    const text = typeof value === 'string' ? value.trim() : '';
    return text === '' ? null : text;
  }
  if (key === 'verified') return value === true ? true : null;
  return Array.isArray(value) && value.length > 0 ? value : null;
}

export interface DashboardFiltersApi {
  filters: DashboardFilters;
  activeCount: number;
  /** `true` enquanto o servidor recalcula os dados após uma mudança. */
  isPending: boolean;
  /** Liga/desliga um valor de uma faceta de múltipla escolha. Reinicia a página. */
  toggle: <K extends ListFacetKey>(
    facet: K,
    value: NonNullable<DashboardFilters[K]>[number],
  ) => void;
  /** Define a busca textual (vazio remove). Reinicia a página. */
  setQ: (q: string) => void;
  /** Aplica vários filtros de uma vez; arrays vazios removem a chave. Reinicia a página. */
  set: (patch: DashboardFilters) => void;
  /** Remove todos os filtros (preserva a aba e o indicador do mapa). */
  clear: () => void;
}

export function useDashboardFilters(): DashboardFiltersApi {
  const { isPending, startTransition } = useUrlTransition();
  const [values, setValues] = useQueryStates(
    { ...FILTER_PARSERS, page: PAGE_PARSER },
    { ...BASE_OPTIONS, startTransition },
  );

  const filters = useMemo(() => toFilters(values), [values]);

  const apply = useCallback(
    (update: Record<string, unknown>) => {
      // Qualquer mudança de filtro volta para a página 1 (SPEC §13).
      void setValues({ ...update, page: null } as Parameters<typeof setValues>[0]);
    },
    [setValues],
  );

  const toggle = useCallback<DashboardFiltersApi['toggle']>(
    (facet, value) => {
      const current = new Set<string>((values[facet] as readonly string[] | null) ?? []);
      if (current.has(value)) current.delete(value);
      else current.add(value);
      const next = FACET_OPTIONS[facet].filter((option) => current.has(option));
      apply({ [facet]: next.length > 0 ? next : null });
    },
    [values, apply],
  );

  const setQ = useCallback((q: string) => apply({ q: toUrlValue('q', q) }), [apply]);

  const set = useCallback(
    (patch: DashboardFilters) => {
      const update: Record<string, unknown> = {};
      for (const key of Object.keys(patch) as (keyof DashboardFilters)[]) {
        update[key] = toUrlValue(key, patch[key]);
      }
      apply(update);
    },
    [apply],
  );

  const clear = useCallback(() => {
    apply(Object.fromEntries(FILTER_KEYS.map((key) => [key, null])));
  }, [apply]);

  return { filters, activeCount: countActiveFilters(filters), isPending, toggle, setQ, set, clear };
}

// ── diretório ─────────────────────────────────────────────────────────────────

const DIRECTORY_PARSERS = {
  tab: parseAsStringLiteral(DirectoryTab.options).withDefault('centers'),
  page: PAGE_PARSER,
  pageSize: parseAsInteger.withDefault(20),
  sort: parseAsString,
};

export function useDirectoryState() {
  const { isPending, startTransition } = useUrlTransition();
  const [state, setState] = useQueryStates(DIRECTORY_PARSERS, { ...BASE_OPTIONS, startTransition });

  return {
    ...state,
    isPending,
    /** Trocar de aba reinicia a página e a ordenação (cada aba tem as suas). */
    setTab: (tab: DirectoryTab) => setState({ tab, page: null, sort: null }),
    setPage: (page: number) => setState({ page }),
    setPageSize: (pageSize: number) => setState({ pageSize, page: null }),
    setSort: (sort: string | null) => setState({ sort, page: null }),
  };
}

// ── drawer do centro ──────────────────────────────────────────────────────────

export function useCenterDrawer() {
  const { startTransition } = useUrlTransition();
  const [{ center }, setState] = useQueryStates(
    { center: parseAsString },
    { ...BASE_OPTIONS, startTransition },
  );

  return {
    centerId: center,
    /** `push`: o botão Voltar do navegador fecha o drawer. */
    open: (id: string) => setState({ center: id }, { history: 'push' }),
    close: () => setState({ center: null }, { history: 'replace' }),
  };
}

// ── mapa ──────────────────────────────────────────────────────────────────────

const MAP_PARSERS = {
  states: FILTER_PARSERS.states,
  page: PAGE_PARSER,
  mapMetric: parseAsStringLiteral(MapMetric.options).withDefault('centers'),
};

export type MapLevel = 'brazil' | 'state';

export function useMapState() {
  const { startTransition } = useUrlTransition();
  const [{ states, mapMetric }, setState] = useQueryStates(MAP_PARSERS, {
    ...BASE_OPTIONS,
    startTransition,
  });

  // O nível do mapa não tem param próprio: exatamente 1 UF em `states` = nível Estado.
  const focusedUf = states?.length === 1 ? (states[0] ?? null) : null;

  return {
    metric: mapMetric,
    /** UFs selecionadas nos filtros (o nível Brasil esmaece as demais quando há 2 ou mais). */
    states: (states ?? []) as readonly UF[],
    level: (focusedUf === null ? 'brazil' : 'state') as MapLevel,
    focusedUf,
    /** Só apresentação: não precisa de dados novos (`shallow`). */
    setMetric: (metric: MapMetric) => setState({ mapMetric: metric }, { shallow: true }),
    /** Zoom = filtro: entrar num estado aplica `states=[UF]` (push, para o Voltar sair do estado). */
    enterState: (uf: UF) => setState({ states: [uf], page: null }, { history: 'push' }),
    exitToBrazil: () => setState({ states: null, page: null }, { history: 'push' }),
  };
}

// ── navegação principal em abas (?view=) ─────────────────────────────────────

const VIEW_PARSERS = {
  view: parseAsStringLiteral(DashboardView.options).withDefault('mapa'),
};

export function useDashboardView() {
  const { isPending, startTransition } = useUrlTransition();
  const [{ view }, setState] = useQueryStates(VIEW_PARSERS, {
    shallow: false,
    history: 'push',
    clearOnDefault: true,
    startTransition,
  });

  return {
    view,
    isPending,
    setView: (next: DashboardView) => setState({ view: next }),
  };
}
