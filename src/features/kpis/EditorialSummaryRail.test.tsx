import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { withNuqsTestingAdapter, type OnUrlUpdateFunction } from 'nuqs/adapters/testing';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import type { DashboardKpisDTO, RecentCenterDTO } from '@/domain/schemas/dtos';

import { EditorialSummaryRail } from './EditorialSummaryRail';

const kpisFixture = (overrides: Partial<DashboardKpisDTO> = {}): DashboardKpisDTO => ({
  centers: {
    total: 120,
    publicTotal: 100,
    byLegalNature: { PUBLICO: 48, PRIVADO: 60, FILANTROPICO: 6, MISTO: 6 },
  },
  professionals: { total: 340, withLattesOrOrcid: 0 },
  equipment: { units: 215, distinctModels: 0 },
  coverage: { states: 14, totalStates: 27, cities: 32 },
  ...overrides,
});

const recentFixture: RecentCenterDTO[] = [
  {
    id: 'c1',
    name: 'Laboratório de Neuromodulação e Reabilitação',
    acronym: 'LANA',
    city: 'Recife',
    stateCode: 'PE',
    legalNature: 'PUBLICO',
    modalities: ['tDCS', 'rTMS'],
    updatedAt: '2026-12-15T12:00:00Z',
  },
  {
    id: 'c2',
    name: 'Clínica NeuroEstimular',
    city: 'Curitiba',
    stateCode: 'PR',
    legalNature: 'PRIVADO',
    modalities: ['rTMS'],
    updatedAt: '2026-12-14T12:00:00Z',
  },
];

function withUrl() {
  const onUrlUpdate = vi.fn<OnUrlUpdateFunction>();
  return {
    onUrlUpdate,
    wrapper: withNuqsTestingAdapter({ searchParams: '', onUrlUpdate, hasMemory: true }),
    lastParams: () => onUrlUpdate.mock.calls.at(-1)?.[0].searchParams,
  };
}

describe('EditorialSummaryRail', () => {
  it('exibe números tipográficos, cobertura e proporções público/privado sem nota técnica de LGPD', () => {
    const { wrapper } = withUrl();
    render(<EditorialSummaryRail kpis={kpisFixture()} recentCenters={recentFixture} />, {
      wrapper,
    });

    expect(screen.getByText('120')).toBeInTheDocument();
    expect(screen.getByText('Serviços cadastrados no Censo')).toBeInTheDocument();
    expect(screen.queryByText(/apenas agregados/i)).toBeNull();
    expect(screen.getByText('14')).toBeInTheDocument();
    expect(screen.getByText(/estados com atendimento mapeado · 32 municípios/i)).toBeInTheDocument();
    expect(screen.getByText(/45%/)).toBeInTheDocument();
    expect(screen.getByText(/55%/)).toBeInTheDocument();
    expect(screen.getByText('340 aplicadores · 215 equipamentos')).toBeInTheDocument();
  });

  it('lista os últimos cadastros validados em 2 linhas (máx. 4) e abre o drawer (?center=) ao clicar', async () => {
    const user = userEvent.setup();
    const { wrapper, onUrlUpdate, lastParams } = withUrl();
    const baseItem = recentFixture[0];
    if (!baseItem) throw new Error('missing recentFixture[0]');
    const fiveItems = [
      ...recentFixture,
      { ...baseItem, id: 'c3', name: 'Serviço 3', acronym: undefined },
      { ...baseItem, id: 'c4', name: 'Serviço 4', acronym: undefined },
      { ...baseItem, id: 'c5', name: 'Serviço 5', acronym: undefined },
    ];
    render(<EditorialSummaryRail kpis={kpisFixture()} recentCenters={fiveItems} />, {
      wrapper,
    });

    expect(
      screen.getByRole('heading', { level: 2, name: /últimos cadastros validados/i }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /serviço 5/i })).toBeNull();

    const first = screen.getByRole('button', {
      name: /laboratório de neuromodulação e reabilitação \(lana\)/i,
    });
    expect(first).toHaveTextContent('Recife, PE · Público · ETCC / tDCS, EMT / rTMS');
    expect(first).not.toHaveTextContent('15/12/2026');

    await user.click(first);
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(lastParams()?.get('center')).toBe('c1');
  });

  it('exibe estado vazio quando não há serviços listados para os filtros', () => {
    const { wrapper } = withUrl();
    render(<EditorialSummaryRail kpis={kpisFixture()} recentCenters={[]} />, { wrapper });
    expect(
      screen.getByText(/nenhum serviço listado corresponde aos filtros atuais/i),
    ).toBeInTheDocument();
  });

  it('não possui violações sérias ou críticas de acessibilidade (axe)', async () => {
    const { wrapper } = withUrl();
    const { container } = render(
      <EditorialSummaryRail kpis={kpisFixture()} recentCenters={recentFixture} />,
      { wrapper },
    );
    const results = await axe(container, {
      rules: { region: { enabled: false }, 'color-contrast': { enabled: false } },
    });
    const serious = results.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical',
    );
    expect(serious).toEqual([]);
  });
});
