import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { withNuqsTestingAdapter, type OnUrlUpdateFunction } from 'nuqs/adapters/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';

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
import { UF_LABELS } from '@/domain/taxonomy/labels';

import { ActiveFiltersBar } from './ActiveFiltersBar';
import { ConditionFacet } from './ConditionFacet';
import { FacetGroup } from './FacetGroup';
import { FilterSidebar } from './FilterSidebar';
import { SearchBar } from './SearchBar';

afterEach(() => {
  vi.useRealTimers();
});

const opt = (value: string, label: string, count: number, selected = false) => ({
  value,
  label,
  count,
  selected,
});

describe('SearchBar', () => {
  it('digitar "ufpe" chama onSearch("ufpe") UMA vez após 300 ms (debounce)', () => {
    vi.useFakeTimers();
    const onSearch = vi.fn();
    render(<SearchBar value="" onSearch={onSearch} />);
    const box = screen.getByRole('searchbox');

    // teclas em sequência rápida: cada uma reinicia o relógio do debounce
    for (const text of ['u', 'uf', 'ufp', 'ufpe']) {
      fireEvent.change(box, { target: { value: text } });
      act(() => {
        vi.advanceTimersByTime(100);
      });
    }
    expect(onSearch).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(199);
    });
    expect(onSearch).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onSearch).toHaveBeenCalledTimes(1);
    expect(onSearch).toHaveBeenCalledWith('ufpe');
  });

  it('Esc limpa o texto e avisa na hora (sem esperar o debounce)', async () => {
    const onSearch = vi.fn();
    const user = userEvent.setup();
    render(<SearchBar value="ufpe" onSearch={onSearch} />);
    const box = screen.getByRole('searchbox');
    expect(box).toHaveValue('ufpe');
    await user.click(box);
    await user.keyboard('{Escape}');
    expect(box).toHaveValue('');
    expect(onSearch).toHaveBeenCalledWith('');
  });

  it('o botão × limpa; só aparece quando há texto', async () => {
    const onSearch = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(<SearchBar value="" onSearch={onSearch} />);
    expect(screen.queryByRole('button', { name: /limpar busca/i })).toBeNull();
    rerender(<SearchBar value="lana" onSearch={onSearch} />);
    await user.click(screen.getByRole('button', { name: /limpar busca/i }));
    expect(screen.getByRole('searchbox')).toHaveValue('');
    expect(onSearch).toHaveBeenCalledWith('');
  });

  it('acompanha mudanças externas do valor (ex.: "Limpar filtros")', () => {
    const { rerender } = render(<SearchBar value="abc" onSearch={() => {}} />);
    rerender(<SearchBar value="" onSearch={() => {}} />);
    expect(screen.getByRole('searchbox')).toHaveValue('');
  });
});

describe('FacetGroup', () => {
  it('clicar na opção chama onToggle com o valor', async () => {
    const onToggle = vi.fn();
    const user = userEvent.setup();
    render(
      <FacetGroup
        title="Tipo"
        options={[opt('A', 'Alfa', 3), opt('B', 'Beta', 2)]}
        onToggle={onToggle}
      />,
    );
    await user.click(screen.getByRole('checkbox', { name: 'Beta, 2 centros' }));
    expect(onToggle).toHaveBeenCalledWith('B');
  });

  it('o count é lido no aria-label ("Pernambuco, 12 centros"; singular para 1)', () => {
    render(
      <FacetGroup
        title="UF"
        options={[opt('PE', 'Pernambuco', 12), opt('SP', 'São Paulo', 1)]}
        onToggle={() => {}}
      />,
    );
    expect(screen.getByRole('checkbox', { name: 'Pernambuco, 12 centros' })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'São Paulo, 1 centro' })).toBeInTheDocument();
  });

  it('opção com count 0 fica desabilitada; selecionada com count 0 fica habilitada', () => {
    render(
      <FacetGroup
        title="Tipo"
        options={[opt('A', 'Alfa', 0), opt('B', 'Beta', 0, true), opt('C', 'Gama', 4)]}
        onToggle={() => {}}
      />,
    );
    expect(screen.getByRole('checkbox', { name: 'Alfa, 0 centros' })).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: 'Beta, 0 centros' })).toBeEnabled();
    expect(screen.getByRole('checkbox', { name: 'Beta, 0 centros' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Gama, 4 centros' })).toBeEnabled();
  });

  it('"Ver mais" aparece acima de 8 itens e expande; "Ver menos" recolhe', async () => {
    const user = userEvent.setup();
    const options = Array.from({ length: 12 }, (_, i) => opt(`v${i}`, `Item ${i}`, 1));
    render(<FacetGroup title="Muitos" options={options} onToggle={() => {}} />);
    expect(screen.getAllByRole('checkbox')).toHaveLength(8);
    await user.click(screen.getByRole('button', { name: /ver mais/i }));
    expect(screen.getAllByRole('checkbox')).toHaveLength(12);
    await user.click(screen.getByRole('button', { name: /ver menos/i }));
    expect(screen.getAllByRole('checkbox')).toHaveLength(8);
  });

  it('com 8 itens ou menos NÃO mostra "Ver mais"', () => {
    const options = Array.from({ length: 8 }, (_, i) => opt(`v${i}`, `Item ${i}`, 1));
    render(<FacetGroup title="Poucos" options={options} onToggle={() => {}} />);
    expect(screen.queryByRole('button', { name: /ver mais/i })).toBeNull();
  });

  it('itens selecionados além do limite continuam visíveis', () => {
    const options = Array.from({ length: 12 }, (_, i) => opt(`v${i}`, `Item ${i}`, 1, i === 10));
    render(<FacetGroup title="Muitos" options={options} onToggle={() => {}} />);
    expect(screen.getByRole('checkbox', { name: 'Item 10, 1 centro' })).toBeChecked();
  });

  it('com searchable, filtra as opções por texto sem diferenciar acento (UF)', async () => {
    const user = userEvent.setup();
    const options = [opt('SP', 'São Paulo', 5), opt('PE', 'Pernambuco', 4), opt('PA', 'Pará', 1)];
    render(<FacetGroup title="UF" options={options} onToggle={() => {}} searchable />);
    await user.type(screen.getByRole('searchbox', { name: /buscar em uf/i }), 'sao');
    expect(screen.getAllByRole('checkbox')).toHaveLength(1);
    expect(screen.getByRole('checkbox', { name: 'São Paulo, 5 centros' })).toBeInTheDocument();
  });

  it('o grupo pode ser recolhido pelo título (aria-expanded)', async () => {
    const user = userEvent.setup();
    render(<FacetGroup title="Tipo" options={[opt('A', 'Alfa', 1)]} onToggle={() => {}} />);
    const header = screen.getByRole('button', { name: /tipo/i });
    expect(header).toHaveAttribute('aria-expanded', 'true');
    await user.click(header);
    expect(header).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('checkbox')).toBeNull();
  });
});

describe('ConditionFacet', () => {
  const conditions: FacetsDTO['conditions'] = CONDITIONS.map((c) => ({
    value: c.id,
    group: c.group,
    count: 2,
    selected: false,
  }));
  const groups: FacetsDTO['conditionGroups'] = ConditionGroupId.options.map((group) => ({
    group,
    count: 5,
  }));

  it('agrupa por grupo, com o count do grupo', () => {
    render(<ConditionFacet conditions={conditions} groups={groups} onChange={() => {}} />);
    const dor = screen.getByRole('checkbox', { name: 'Dor crônica, 5 centros' });
    expect(dor).toBeInTheDocument();
    expect(screen.getAllByRole('checkbox', { name: /centros$/ }).length).toBeGreaterThan(6);
  });

  it('marcar o grupo "Dor crônica" seleciona as 4 condições dele', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<ConditionFacet conditions={conditions} groups={groups} onChange={onChange} />);
    await user.click(screen.getByRole('checkbox', { name: 'Dor crônica, 5 centros' }));
    expect(onChange).toHaveBeenCalledWith([
      'dor-cronica',
      'fibromialgia',
      'dor-neuropatica',
      'migranea',
    ]);
  });

  it('com o grupo todo selecionado, clicar nele desmarca as 4 (mantém as de outros grupos)', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    const selected = new Set([
      'dor-cronica',
      'fibromialgia',
      'dor-neuropatica',
      'migranea',
      'avc',
    ]);
    render(
      <ConditionFacet
        conditions={conditions.map((c) => ({ ...c, selected: selected.has(c.value) }))}
        groups={groups}
        onChange={onChange}
      />,
    );
    const group = screen.getByRole('checkbox', { name: 'Dor crônica, 5 centros' });
    expect(group).toBeChecked();
    await user.click(group);
    expect(onChange).toHaveBeenCalledWith(['avc']);
  });

  it('seleção parcial deixa o checkbox do grupo "indeterminate"', () => {
    render(
      <ConditionFacet
        conditions={conditions.map((c) => ({ ...c, selected: c.value === 'migranea' }))}
        groups={groups}
        onChange={() => {}}
      />,
    );
    const group = screen.getByRole('checkbox', {
      name: 'Dor crônica, 5 centros',
    }) as HTMLInputElement;
    expect(group.indeterminate).toBe(true);
    expect(group.checked).toBe(false);
  });

  it('clicar numa condição alterna só ela', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<ConditionFacet conditions={conditions} groups={groups} onChange={onChange} />);
    await user.click(screen.getByRole('checkbox', { name: 'Fibromialgia, 2 centros' }));
    expect(onChange).toHaveBeenCalledWith(['fibromialgia']);
  });

  it('grupo com count 0 e sem seleção fica desabilitado', () => {
    render(
      <ConditionFacet
        conditions={conditions.map((c) => ({ ...c, count: 0 }))}
        groups={groups.map((g) => ({ ...g, count: 0 }))}
        onChange={() => {}}
      />,
    );
    const checkboxes = screen.getAllByRole('checkbox', { name: 'Dor crônica, 0 centros' });
    expect(checkboxes.length).toBeGreaterThan(0);
    for (const checkbox of checkboxes) expect(checkbox).toBeDisabled();
  });
});

// ── componentes conectados à URL (nuqs, adaptador de teste) ───────────────────

function facetsFixture(): FacetsDTO {
  const make = (values: readonly string[]) =>
    values.map((value) => ({ value, count: 3, selected: false }));
  return {
    regions: make(MacroRegion.options),
    states: make(UF.options),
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

function withUrl(search: string) {
  const onUrlUpdate = vi.fn<OnUrlUpdateFunction>();
  return {
    onUrlUpdate,
    wrapper: withNuqsTestingAdapter({ searchParams: search, onUrlUpdate, hasMemory: true }),
  };
}

describe('FilterSidebar', () => {
  it('renderiza as 10 facetas na ordem da SPEC §14.3', () => {
    const { wrapper } = withUrl('');
    render(<FilterSidebar facets={facetsFixture()} />, { wrapper });
    const titles = screen
      .getAllByRole('button', { expanded: true })
      .map((b) => b.textContent?.trim() ?? '');
    expect(titles).toEqual([
      'Região',
      'UF',
      'Organização',
      'Gestão',
      'Situação',
      'Atividades',
      'Técnicas',
      'Condição clínica',
      'Formas de acesso',
      'Faixas etárias',
      'Profissões',
      'Rede NAPeN',
    ]);
  });

  it('clicar numa opção grava o filtro na URL e a opção reflete o rótulo pt-BR', async () => {
    const user = userEvent.setup();
    const { wrapper, onUrlUpdate } = withUrl('');
    render(<FilterSidebar facets={facetsFixture()} />, { wrapper });
    // 27 UFs: só 8 aparecem de início, então a pessoa usa a busca interna da faceta.
    await user.type(screen.getByRole('searchbox', { name: /buscar em uf/i }), 'pernamb');
    await user.click(screen.getByRole('checkbox', { name: `${UF_LABELS.PE}, 3 centros` }));
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(onUrlUpdate.mock.calls.at(-1)?.[0].searchParams.get('states')).toBe('PE');
  });

  it('"Rede NAPeN" é um checkbox que liga verified=1', async () => {
    const user = userEvent.setup();
    const { wrapper, onUrlUpdate } = withUrl('');
    render(<FilterSidebar facets={facetsFixture()} />, { wrapper });
    await user.click(
      screen.getByRole('checkbox', { name: 'Somente membros da Rede NAPeN, 5 centros' }),
    );
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(onUrlUpdate.mock.calls.at(-1)?.[0].searchParams.get('verified')).toBe('1');
  });
});

describe('ActiveFiltersBar', () => {
  it('sem filtros, não renderiza', () => {
    const { wrapper } = withUrl('');
    const { container } = render(<ActiveFiltersBar />, { wrapper });
    expect(container).toBeEmptyDOMElement();
  });

  it('um chip por valor, com rótulo pt-BR, mais busca e verificado', () => {
    const { wrapper } = withUrl(
      '?states=PE,SP&modalities=iTBS_cTBS&q=ufpe&verified=1&conditions=avc',
    );
    render(<ActiveFiltersBar />, { wrapper });
    const bar = screen.getByRole('region', { name: /filtros ativos/i });
    for (const text of [
      'Pernambuco',
      'São Paulo',
      'iTBS/cTBS',
      'Busca: ufpe',
      'Membro verificado',
      'AVC',
    ]) {
      expect(within(bar).getByText(text)).toBeInTheDocument();
    }
  });

  it('o × remove só aquele valor', async () => {
    const user = userEvent.setup();
    const { wrapper, onUrlUpdate } = withUrl('?states=PE,SP');
    render(<ActiveFiltersBar />, { wrapper });
    await user.click(screen.getByRole('button', { name: 'Remover filtro: Pernambuco' }));
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(onUrlUpdate.mock.calls.at(-1)?.[0].searchParams.get('states')).toBe('SP');
  });

  it('remover o chip da busca limpa só o q', async () => {
    const user = userEvent.setup();
    const { wrapper, onUrlUpdate } = withUrl('?q=ufpe&states=PE');
    render(<ActiveFiltersBar />, { wrapper });
    await user.click(screen.getByRole('button', { name: 'Remover filtro: Busca: ufpe' }));
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    const params = onUrlUpdate.mock.calls.at(-1)?.[0].searchParams;
    expect(params?.has('q')).toBe(false);
    expect(params?.get('states')).toBe('PE');
  });

  it('"Limpar filtros (n)" remove tudo e preserva a aba', async () => {
    const user = userEvent.setup();
    const { wrapper, onUrlUpdate } = withUrl('?states=PE&types=HOSPITAL&tab=professionals');
    render(<ActiveFiltersBar />, { wrapper });
    await user.click(screen.getByRole('button', { name: 'Limpar filtros (2)' }));
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    const params = onUrlUpdate.mock.calls.at(-1)?.[0].searchParams;
    expect([...(params?.keys() ?? [])]).toEqual(['tab']);
  });
});
