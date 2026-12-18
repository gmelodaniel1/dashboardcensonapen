import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { withNuqsTestingAdapter, type OnUrlUpdateFunction } from 'nuqs/adapters/testing';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import type { FacetsDTO } from '@/domain/schemas/dtos';
import {
  AccessType,
  AgeGroup,
  CenterType,
  ConditionGroupId,
  LegalNature,
  MacroRegion,
  Modality,
  Pillar,
  Profession,
  ServiceStatus,
  UF,
} from '@/domain/schemas/enums';
import { CONDITIONS } from '@/domain/taxonomy/conditions';
import { MODALITY_LABELS, UF_LABELS } from '@/domain/taxonomy/labels';

import { FilterBar } from './FilterBar';

function facetsFixture(selectedStates: readonly string[] = []): FacetsDTO {
  const make = (values: readonly string[], selected: readonly string[] = []) =>
    values.map((value) => ({ value, count: 3, selected: selected.includes(value) }));
  return {
    regions: make(MacroRegion.options),
    states: make(UF.options, selectedStates),
    types: make(CenterType.options),
    natures: make(LegalNature.options),
    pillars: make(Pillar.options),
    modalities: make(Modality.options),
    conditions: CONDITIONS.map((c) => ({ value: c.id, group: c.group, count: 3, selected: false })),
    conditionGroups: ConditionGroupId.options.map((group) => ({ group, count: 3 })),
    access: make(AccessType.options),
    professions: make(Profession.options),
    ageGroups: make(AgeGroup.options),
    statuses: make(ServiceStatus.options),
    verified: { count: 5, selected: false },
  };
}

function withUrl(search = '') {
  const onUrlUpdate = vi.fn<OnUrlUpdateFunction>();
  return {
    onUrlUpdate,
    wrapper: withNuqsTestingAdapter({ searchParams: search, onUrlUpdate, hasMemory: true }),
    lastParams: () => onUrlUpdate.mock.calls.at(-1)?.[0].searchParams,
  };
}

describe('FilterBar', () => {
  it('renderiza "Filtrar por:", as 4 pílulas principais, "Mais filtros" e a busca inline', () => {
    const { wrapper } = withUrl();
    render(<FilterBar facets={facetsFixture()} />, { wrapper });

    expect(screen.getByText('Filtrar por:')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Todos os Estados' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^técnicas$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^natureza$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^atendimento$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /mais filtros/i })).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Buscar cidade ou instituição…')).toBeInTheDocument();
  });

  it('abre "Todos os Estados", busca "pernamb", seleciona PE e limpa pelo botão interno', async () => {
    const user = userEvent.setup();
    const { wrapper, onUrlUpdate, lastParams } = withUrl();
    const { rerender } = render(<FilterBar facets={facetsFixture()} />, { wrapper });

    await user.click(screen.getByRole('button', { name: 'Todos os Estados' }));
    const panel = screen.getByRole('region', { name: 'Filtrar por estado ou região' });

    await user.type(within(panel).getByRole('searchbox', { name: 'Buscar estado' }), 'pernamb');
    await user.click(
      within(panel).getByRole('checkbox', { name: `${UF_LABELS.PE}, 3 centros` }),
    );
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(lastParams()?.get('states')).toBe('PE');

    // Simula o re-render do servidor com PE selecionado e limpa pelo botão "Todos os Estados"
    rerender(<FilterBar facets={facetsFixture(['PE'])} />);
    expect(screen.getByRole('button', { name: 'PE' })).toBeInTheDocument();
    await user.click(within(panel).getByRole('button', { name: 'Todos os Estados' }));
    await waitFor(() => expect(lastParams()?.has('states')).toBe(false));
  });

  it('abre apenas um popover por vez, alterna técnicas e fecha com Escape', async () => {
    const user = userEvent.setup();
    const { wrapper, onUrlUpdate, lastParams } = withUrl();
    render(<FilterBar facets={facetsFixture()} />, { wrapper });

    await user.click(screen.getByRole('button', { name: 'Todos os Estados' }));
    expect(screen.getByRole('region', { name: 'Filtrar por estado ou região' })).toBeInTheDocument();

    const techTrigger = screen.getByRole('button', { name: /^técnicas$/i });
    await user.click(techTrigger);
    expect(screen.queryByRole('region', { name: 'Filtrar por estado ou região' })).toBeNull();
    const techPanel = screen.getByRole('region', { name: 'Filtrar por técnicas' });

    await user.click(
      within(techPanel).getByRole('checkbox', { name: `${MODALITY_LABELS.rTMS}, 3 centros` }),
    );
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(lastParams()?.get('modalities')).toBe('rTMS');

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('region', { name: 'Filtrar por técnicas' })).toBeNull();
    expect(techTrigger).toHaveFocus();
  });

  it('abre "Natureza" e marca "Somente membros da Rede NAPeN" gravando verified=1', async () => {
    const user = userEvent.setup();
    const { wrapper, onUrlUpdate, lastParams } = withUrl();
    render(<FilterBar facets={facetsFixture()} />, { wrapper });

    await user.click(screen.getByRole('button', { name: /^natureza$/i }));
    const panel = screen.getByRole('region', { name: 'Filtrar por natureza e vínculo' });
    await user.click(
      within(panel).getByRole('checkbox', { name: 'Somente membros da Rede NAPeN, 5 centros' }),
    );
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(lastParams()?.get('verified')).toBe('1');
  });

  it('abre "Mais filtros" em Sheet e alterna filtros secundários (Faixas etárias)', async () => {
    const user = userEvent.setup();
    const { wrapper, onUrlUpdate, lastParams } = withUrl();
    render(<FilterBar facets={facetsFixture()} />, { wrapper });

    await user.click(screen.getByRole('button', { name: /mais filtros/i }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('button', { name: 'Condição clínica' })).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Faixas etárias' })).toBeInTheDocument();

    await user.click(
      within(dialog).getByRole('checkbox', { name: 'Adultos (18 a 59 anos), 3 centros' }),
    );
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(lastParams()?.get('ageGroups')).toBe('ADULTOS');
  });

  it('não possui violações sérias ou críticas de acessibilidade (axe)', async () => {
    const { wrapper } = withUrl();
    const { container } = render(<FilterBar facets={facetsFixture()} />, { wrapper });
    const results = await axe(container, {
      rules: { region: { enabled: false }, 'color-contrast': { enabled: false } },
    });
    const serious = results.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical',
    );
    expect(serious).toEqual([]);
  });
});
