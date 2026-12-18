import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { DashboardKpisDTO } from '@/domain/schemas/dtos';

import { KpiCard } from './KpiCard';
import { KpiRow } from './KpiRow';
import { KpiRowSkeleton } from './KpiRowSkeleton';

const kpis = (overrides: Partial<DashboardKpisDTO> = {}): DashboardKpisDTO => ({
  centers: {
    total: 120,
    publicTotal: 100,
    byLegalNature: { PUBLICO: 60, PRIVADO: 48, FILANTROPICO: 12, MISTO: 0 },
  },
  professionals: { total: 300, withLattesOrOrcid: 210 },
  equipment: { units: 1234, distinctModels: 87 },
  coverage: { states: 14, totalStates: 27, cities: 32 },
  ...overrides,
});

const card = (name: string) => screen.getByRole('article', { name });

describe('KpiRow', () => {
  it('KPI 1: total 120 e a divisão por natureza jurídica em percentuais', () => {
    render(<KpiRow kpis={kpis()} />);
    const c = card('Serviços');
    expect(within(c).getByText('120')).toBeInTheDocument();
    expect(c).toHaveTextContent('Públicos 50% · Privados 40% · Filantrópicos 10%');
  });

  it('KPI 1 com total 0: mostra "0" e "—" nos percentuais', () => {
    render(
      <KpiRow
        kpis={kpis({
          centers: {
            total: 0,
            publicTotal: 0,
            byLegalNature: { PUBLICO: 0, PRIVADO: 0, FILANTROPICO: 0, MISTO: 0 },
          },
        })}
      />,
    );
    const c = card('Serviços');
    expect(within(c).getByText('0')).toBeInTheDocument();
    expect(c).toHaveTextContent('Públicos — · Privados — · Filantrópicos —');
  });

  it('KPI 2: total de aplicadores e quantos têm Lattes/ORCID', () => {
    render(<KpiRow kpis={kpis()} />);
    const c = card('Aplicadores');
    expect(within(c).getByText('300')).toBeInTheDocument();
    expect(c).toHaveTextContent('210 com Lattes/ORCID');
  });

  it('KPI 3: unidades de equipamento e modelos distintos', () => {
    render(<KpiRow kpis={kpis()} />);
    const c = card('Equipamentos');
    expect(c).toHaveTextContent('1.234 unidades');
    expect(c).toHaveTextContent('87 modelos distintos');
  });

  it('KPI 3 usa o singular com 1 unidade e 1 modelo', () => {
    render(<KpiRow kpis={kpis({ equipment: { units: 1, distinctModels: 1 } })} />);
    const c = card('Equipamentos');
    expect(c).toHaveTextContent('1 unidade');
    expect(c).toHaveTextContent('1 modelo distinto');
  });

  it('KPI 4: cobertura "14 de 27 UFs" e "32 municípios"', () => {
    render(<KpiRow kpis={kpis()} />);
    const c = card('Cobertura');
    expect(c).toHaveTextContent('14 de 27 UFs');
    expect(c).toHaveTextContent('32 municípios');
  });

  it('renderiza os 4 cards numa seção rotulada, em grade 2×2 no mobile e 4 colunas em lg', () => {
    render(<KpiRow kpis={kpis()} />);
    const section = screen.getByRole('region', { name: 'Indicadores' });
    expect(within(section).getAllByRole('article')).toHaveLength(4);
    const grid = section.querySelector('div.grid');
    expect(grid?.className).toContain('grid-cols-2');
    expect(grid?.className).toContain('lg:grid-cols-4');
  });

  it('escopo vazio: tudo 0 sem quebrar', () => {
    render(
      <KpiRow
        kpis={{
          centers: {
            total: 0,
            publicTotal: 0,
            byLegalNature: { PUBLICO: 0, PRIVADO: 0, FILANTROPICO: 0, MISTO: 0 },
          },
          professionals: { total: 0, withLattesOrOrcid: 0 },
          equipment: { units: 0, distinctModels: 0 },
          coverage: { states: 0, totalStates: 27, cities: 0 },
        }}
      />,
    );
    expect(card('Cobertura')).toHaveTextContent('0 de 27 UFs');
    expect(card('Cobertura')).toHaveTextContent('0 municípios');
  });
});

describe('KpiCard', () => {
  it('mostra título, valor, unidade e detalhe', () => {
    render(
      <KpiCard
        title="Teste"
        value="42"
        unit="itens"
        detail="detalhe aqui"
        icon={<svg data-testid="icon" />}
      />,
    );
    const c = card('Teste');
    expect(c).toHaveTextContent('42 itens');
    expect(c).toHaveTextContent('detalhe aqui');
    expect(within(c).getByTestId('icon')).toBeInTheDocument();
  });
});

describe('KpiRowSkeleton', () => {
  it('tem aria-busy="true" e 4 blocos', () => {
    const { container } = render(<KpiRowSkeleton />);
    const root = screen.getByLabelText('Carregando indicadores');
    expect(root).toHaveAttribute('aria-busy', 'true');
    expect(container.querySelectorAll('[aria-hidden="true"]').length).toBeGreaterThanOrEqual(4);
  });
});
