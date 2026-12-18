import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { withNuqsTestingAdapter, type OnUrlUpdateFunction } from 'nuqs/adapters/testing';
import { describe, expect, it, vi } from 'vitest';

import type {
  CenterSummaryDTO,
  EquipmentRowDTO,
  Paginated,
  ProfessionalRowDTO,
} from '@/domain/schemas/dtos';

import { CentersTable } from './CentersTable';
import { DirectoryEmpty } from './DirectoryEmpty';
import { DirectoryPanel } from './DirectoryPanel';
import { DirectoryTabs } from './DirectoryTabs';
import { EquipmentsTable } from './EquipmentsTable';
import { Pagination } from './Pagination';
import { ProfessionalsTable } from './ProfessionalsTable';
import { SortHeader } from './SortHeader';
import { allowedDirections, currentSort, nextSort } from './sort';

const center = (over: Partial<CenterSummaryDTO> = {}): CenterSummaryDTO => ({
  id: 'c1',
  name: 'Laboratório de Neuromodulação',
  acronym: 'LANA',
  institutionName: 'Universidade Federal de Pernambuco',
  type: 'PUBLIC_ACADEMIC',
  legalNature: 'PUBLICO',
  city: 'Recife',
  stateCode: 'PE',
  macroRegion: 'Nordeste',
  pillars: ['PESQUISA', 'ENSINO'],
  modalities: ['tDCS', 'rTMS'],
  accessTypes: ['SUS_GRATUITO'],
  professionalsCount: 12,
  equipmentUnits: 7,
  isVerifiedMember: true,
  ...over,
});

const professional = (over: Partial<ProfessionalRowDTO> = {}): ProfessionalRowDTO => ({
  id: 'p1',
  fullName: 'Ana Beatriz Souza',
  title: 'Doutor',
  profession: 'Médico',
  specialties: ['Neurologia'],
  lattesUrl: 'http://lattes.cnpq.br/1000000000000001',
  orcid: '0000-0001-0000-0001',
  centers: [{ id: 'c1', name: 'Laboratório LANA', stateCode: 'PE', role: 'Coordenador' }],
  ...over,
});

const equipment = (over: Partial<EquipmentRowDTO> = {}): EquipmentRowDTO => ({
  id: 'e1',
  name: 'NeuroStim DC-1',
  manufacturer: 'Neurotec Dispositivos',
  modalities: ['tDCS'],
  quantity: 3,
  anvisaStatus: 'REGISTRADO',
  purposes: ['CLINICAL', 'RESEARCH'],
  center: { id: 'c1', name: 'Laboratório LANA', city: 'Recife', stateCode: 'PE' },
  ...over,
});

function withUrl(search = '') {
  const onUrlUpdate = vi.fn<OnUrlUpdateFunction>();
  return {
    onUrlUpdate,
    wrapper: withNuqsTestingAdapter({ searchParams: search, onUrlUpdate, hasMemory: true }),
    lastParams: () => onUrlUpdate.mock.calls.at(-1)?.[0].searchParams,
  };
}

const page = <T,>(items: T[], over: Partial<Paginated<T>> = {}): Paginated<T> => ({
  items,
  page: 1,
  pageSize: 20,
  total: items.length,
  totalPages: 1,
  ...over,
});

describe('sort helpers', () => {
  it('currentSort: usa a ordenação da URL se estiver na whitelist, senão o padrão da aba', () => {
    expect(currentSort('centers', 'name:desc')).toEqual({ key: 'name', dir: 'desc' });
    expect(currentSort('centers', 'lixo')).toEqual({ key: 'name', dir: 'asc' });
    expect(currentSort('equipments', null)).toEqual({ key: 'units', dir: 'desc' });
    expect(currentSort('professionals', 'state:asc')).toEqual({ key: 'name', dir: 'asc' }); // não vale nessa aba
  });

  it('allowedDirections segue a whitelist da SPEC §11.3', () => {
    expect(allowedDirections('centers', 'name')).toEqual(['asc', 'desc']);
    expect(allowedDirections('centers', 'state')).toEqual(['asc']);
    expect(allowedDirections('centers', 'professionals')).toEqual(['desc']);
    expect(allowedDirections('centers', 'institution')).toEqual([]);
  });

  it('nextSort alterna asc/desc quando a coluna aceita as duas; senão aplica a única permitida', () => {
    expect(nextSort('centers', 'name', { key: 'name', dir: 'asc' })).toBe('name:desc');
    expect(nextSort('centers', 'name', { key: 'name', dir: 'desc' })).toBe('name:asc');
    expect(nextSort('centers', 'name', { key: 'state', dir: 'asc' })).toBe('name:asc');
    expect(nextSort('centers', 'equipment', { key: 'name', dir: 'asc' })).toBe('equipment:desc');
    expect(nextSort('centers', 'equipment', { key: 'equipment', dir: 'desc' })).toBe(
      'equipment:desc',
    );
    expect(nextSort('centers', 'institution', { key: 'name', dir: 'asc' })).toBeUndefined();
  });
});

describe('SortHeader', () => {
  it('clicar chama onSort com a próxima ordenação (alterna asc/desc)', async () => {
    const onSort = vi.fn();
    const user = userEvent.setup();
    render(
      <table>
        <thead>
          <tr>
            <SortHeader
              tab="centers"
              label="Centro"
              sortKey="name"
              sort={{ key: 'name', dir: 'asc' }}
              onSort={onSort}
            />
          </tr>
        </thead>
      </table>,
    );
    await user.click(screen.getByRole('button', { name: /centro/i }));
    expect(onSort).toHaveBeenCalledWith('name:desc');
  });

  it('expõe aria-sort na coluna ordenada; as demais ficam "none"', () => {
    render(
      <table>
        <thead>
          <tr>
            <SortHeader
              tab="centers"
              label="Centro"
              sortKey="name"
              sort={{ key: 'name', dir: 'desc' }}
              onSort={() => {}}
            />
            <SortHeader
              tab="centers"
              label="Equipe"
              sortKey="professionals"
              sort={{ key: 'name', dir: 'desc' }}
              onSort={() => {}}
            />
          </tr>
        </thead>
      </table>,
    );
    expect(screen.getByRole('columnheader', { name: /centro/i })).toHaveAttribute(
      'aria-sort',
      'descending',
    );
    expect(screen.getByRole('columnheader', { name: /equipe/i })).toHaveAttribute(
      'aria-sort',
      'none',
    );
  });

  it('coluna sem ordenação (fora da whitelist) não é clicável', () => {
    render(
      <table>
        <thead>
          <tr>
            <SortHeader
              tab="centers"
              label="Instituição"
              sortKey="institution"
              sort={{ key: 'name', dir: 'asc' }}
              onSort={() => {}}
            />
            <SortHeader
              tab="centers"
              label="Tipo"
              sort={{ key: 'name', dir: 'asc' }}
              onSort={() => {}}
            />
          </tr>
        </thead>
      </table>,
    );
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByRole('columnheader', { name: 'Instituição' })).not.toHaveAttribute(
      'aria-sort',
    );
  });
});

describe('DirectoryTabs', () => {
  const counts = { centers: 80, professionals: 1234, equipments: 253 };

  it('mostra os contadores de cada aba (formatados em pt-BR)', () => {
    const { wrapper } = withUrl();
    render(<DirectoryTabs active="centers" counts={counts} />, { wrapper });
    expect(screen.getByRole('tab', { name: /centros/i })).toHaveTextContent('80');
    expect(screen.getByRole('tab', { name: /pesquisadores & clínicos/i })).toHaveTextContent(
      '1.234',
    );
    expect(screen.getByRole('tab', { name: /equipamentos/i })).toHaveTextContent('253');
    expect(screen.getByRole('tab', { name: /centros/i })).toHaveAttribute('aria-selected', 'true');
  });

  it('clicar em "Pesquisadores & Clínicos" muda a aba na URL e reinicia página e ordenação', async () => {
    const user = userEvent.setup();
    const { wrapper, onUrlUpdate, lastParams } = withUrl('?page=3&sort=name:desc');
    render(<DirectoryTabs active="centers" counts={counts} />, { wrapper });
    await user.click(screen.getByRole('tab', { name: /pesquisadores & clínicos/i }));
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(lastParams()?.get('tab')).toBe('professionals');
    expect(lastParams()?.has('page')).toBe(false);
    expect(lastParams()?.has('sort')).toBe(false);
  });
});

describe('CentersTable', () => {
  const noop = () => {};

  it('renderiza as colunas da SPEC §14.3', () => {
    render(
      <CentersTable
        items={[center()]}
        sort={{ key: 'name', dir: 'asc' }}
        onSort={noop}
        onOpenCenter={noop}
      />,
    );
    const headers = screen.getAllByRole('columnheader').map((h) => h.textContent?.trim());
    expect(headers).toEqual([
      'Serviço',
      'Instituição',
      'Cidade/UF',
      'Tipo',
      'Pilares',
      'Modalidades',
      'Equipe',
      'Equip.',
    ]);
  });

  it('mostra nome + sigla, cidade/UF, tipo, pilares como badges, equipe e unidades', () => {
    render(
      <CentersTable
        items={[center()]}
        sort={{ key: 'name', dir: 'asc' }}
        onSort={noop}
        onOpenCenter={noop}
      />,
    );
    const row = screen.getByRole('row', { name: /laboratório de neuromodulação/i });
    expect(row).toHaveTextContent('LANA');
    expect(row).toHaveTextContent('Recife/PE');
    expect(row).toHaveTextContent('Acadêmico/Público');
    expect(row).toHaveTextContent('Pesquisa');
    expect(row).toHaveTextContent('Ensino');
    expect(row).toHaveTextContent('12');
    expect(row).toHaveTextContent('7');
  });

  it('"+n" aparece quando há mais de 3 modalidades', () => {
    render(
      <CentersTable
        items={[center({ modalities: ['tDCS', 'tACS', 'rTMS', 'FES', 'fNIRS'] })]}
        sort={{ key: 'name', dir: 'asc' }}
        onSort={noop}
        onOpenCenter={noop}
      />,
    );
    const row = screen.getByRole('row', { name: /laboratório/i });
    expect(row).toHaveTextContent('+2');
    expect(row).not.toHaveTextContent('FES');
  });

  it('com 3 modalidades ou menos, não há "+n"', () => {
    render(
      <CentersTable
        items={[center({ modalities: ['tDCS', 'rTMS', 'FES'] })]}
        sort={{ key: 'name', dir: 'asc' }}
        onSort={noop}
        onOpenCenter={noop}
      />,
    );
    expect(screen.getByRole('row', { name: /laboratório/i })).not.toHaveTextContent('+');
  });

  it('clicar na linha ou apertar Enter chama onOpenCenter(id)', async () => {
    const onOpen = vi.fn();
    const user = userEvent.setup();
    render(
      <CentersTable
        items={[center({ id: 'ctr_9' })]}
        sort={{ key: 'name', dir: 'asc' }}
        onSort={noop}
        onOpenCenter={onOpen}
      />,
    );
    const row = screen.getByRole('row', { name: /laboratório/i });
    expect(row).toHaveAttribute('tabindex', '0');
    await user.click(row);
    expect(onOpen).toHaveBeenLastCalledWith('ctr_9');
    row.focus();
    await user.keyboard('{Enter}');
    expect(onOpen).toHaveBeenCalledTimes(2);
  });

  it('ordenação clicável só nas colunas da whitelist (Centro, Cidade/UF, Equipe, Equip.)', () => {
    render(
      <CentersTable
        items={[center()]}
        sort={{ key: 'name', dir: 'asc' }}
        onSort={noop}
        onOpenCenter={noop}
      />,
    );
    const sortable = within(screen.getByRole('table'))
      .getAllByRole('button')
      .filter((b) => b.closest('th'));
    expect(sortable.map((b) => b.textContent?.trim())).toEqual([
      'Serviço',
      'Cidade/UF',
      'Equipe',
      'Equip.',
    ]);
  });

  it('o container da tabela rola na horizontal (mobile)', () => {
    const { container } = render(
      <CentersTable
        items={[center()]}
        sort={{ key: 'name', dir: 'asc' }}
        onSort={noop}
        onOpenCenter={noop}
      />,
    );
    expect(container.firstElementChild?.className).toContain('overflow-x-auto');
  });
});

describe('ProfessionalsTable', () => {
  const noop = () => {};

  it('mostra chips de centro com o papel; clicar no chip abre o centro', async () => {
    const onOpen = vi.fn();
    const user = userEvent.setup();
    render(
      <ProfessionalsTable
        items={[professional()]}
        sort={{ key: 'name', dir: 'asc' }}
        onSort={noop}
        onOpenCenter={onOpen}
      />,
    );
    const chip = screen.getByRole('button', { name: /laboratório lana — coordenador/i });
    await user.click(chip);
    expect(onOpen).toHaveBeenCalledWith('c1');
  });

  it('links Lattes e ORCID abrem em nova aba com rel seguro', () => {
    render(
      <ProfessionalsTable
        items={[professional()]}
        sort={{ key: 'name', dir: 'asc' }}
        onSort={noop}
        onOpenCenter={noop}
      />,
    );
    const lattes = screen.getByRole('link', { name: /lattes de ana beatriz souza/i });
    expect(lattes).toHaveAttribute('href', 'http://lattes.cnpq.br/1000000000000001');
    expect(lattes).toHaveAttribute('target', '_blank');
    expect(lattes).toHaveAttribute('rel', 'noopener noreferrer');
    const orcid = screen.getByRole('link', { name: /orcid de ana beatriz souza/i });
    expect(orcid).toHaveAttribute('href', 'https://orcid.org/0000-0001-0000-0001');
    expect(orcid).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('sem Lattes/ORCID, nenhum link aparece (sem link quebrado)', () => {
    render(
      <ProfessionalsTable
        items={[professional({ lattesUrl: undefined, orcid: undefined })]}
        sort={{ key: 'name', dir: 'asc' }}
        onSort={noop}
        onOpenCenter={noop}
      />,
    );
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('colunas: Nome, Titulação, Profissão, Centros, Lattes / ORCID', () => {
    render(
      <ProfessionalsTable
        items={[professional()]}
        sort={{ key: 'name', dir: 'asc' }}
        onSort={noop}
        onOpenCenter={noop}
      />,
    );
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent?.trim())).toEqual([
      'Nome',
      'Titulação',
      'Profissão',
      'Centros',
      'Lattes / ORCID',
    ]);
  });
});

describe('EquipmentsTable', () => {
  const noop = () => {};

  it('o badge ANVISA mostra o rótulo; finalidades e modalidades com rótulos pt-BR', () => {
    render(
      <EquipmentsTable
        items={[equipment({ anvisaStatus: 'USO_PESQUISA' })]}
        sort={{ key: 'units', dir: 'desc' }}
        onSort={noop}
        onOpenCenter={noop}
      />,
    );
    const row = screen.getByRole('row', { name: /neurostim/i });
    expect(row).toHaveTextContent('Uso em pesquisa');
    expect(row).toHaveTextContent('Clínico');
    expect(row).toHaveTextContent('Pesquisa');
    expect(row).toHaveTextContent('tDCS');
  });

  it('equipamento com quantity 0 mostra o badge "Indisponível"', () => {
    render(
      <EquipmentsTable
        items={[equipment({ quantity: 0 })]}
        sort={{ key: 'units', dir: 'desc' }}
        onSort={noop}
        onOpenCenter={noop}
      />,
    );
    expect(screen.getByText('Indisponível')).toBeInTheDocument();
  });

  it('com quantidade > 0 não há badge de indisponível e a quantidade aparece', () => {
    render(
      <EquipmentsTable
        items={[equipment({ quantity: 3 })]}
        sort={{ key: 'units', dir: 'desc' }}
        onSort={noop}
        onOpenCenter={noop}
      />,
    );
    expect(screen.queryByText('Indisponível')).toBeNull();
    expect(screen.getByRole('row', { name: /neurostim/i })).toHaveTextContent('3');
  });

  it('clicar no nome do centro chama onOpenCenter', async () => {
    const onOpen = vi.fn();
    const user = userEvent.setup();
    render(
      <EquipmentsTable
        items={[equipment()]}
        sort={{ key: 'units', dir: 'desc' }}
        onSort={noop}
        onOpenCenter={onOpen}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Laboratório LANA' }));
    expect(onOpen).toHaveBeenCalledWith('c1');
  });
});

describe('Pagination', () => {
  const base = { page: 2, pageSize: 20, total: 95, totalPages: 5 };

  it('mostra "21–40 de 95"', () => {
    render(<Pagination {...base} onPage={() => {}} onPageSize={() => {}} />);
    expect(screen.getByText('21–40 de 95')).toBeInTheDocument();
  });

  it('a última página mostra o intervalo parcial ("81–95 de 95")', () => {
    render(<Pagination {...base} page={5} onPage={() => {}} onPageSize={() => {}} />);
    expect(screen.getByText('81–95 de 95')).toBeInTheDocument();
  });

  it('"Anterior" fica desabilitado na página 1 e "Próxima" na última', () => {
    const { rerender } = render(
      <Pagination {...base} page={1} onPage={() => {}} onPageSize={() => {}} />,
    );
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Próxima' })).toBeEnabled();
    rerender(<Pagination {...base} page={5} onPage={() => {}} onPageSize={() => {}} />);
    expect(screen.getByRole('button', { name: 'Próxima' })).toBeDisabled();
  });

  it('os botões chamam onPage com a página vizinha', async () => {
    const onPage = vi.fn();
    const user = userEvent.setup();
    render(<Pagination {...base} onPage={onPage} onPageSize={() => {}} />);
    await user.click(screen.getByRole('button', { name: 'Próxima' }));
    expect(onPage).toHaveBeenLastCalledWith(3);
    await user.click(screen.getByRole('button', { name: 'Anterior' }));
    expect(onPage).toHaveBeenLastCalledWith(1);
  });

  it('trocar o pageSize (20/50/100) chama onPageSize', async () => {
    const onPageSize = vi.fn();
    const user = userEvent.setup();
    render(<Pagination {...base} onPage={() => {}} onPageSize={onPageSize} />);
    const select = screen.getByRole('combobox', { name: /itens por página/i });
    expect([...select.querySelectorAll('option')].map((o) => o.value)).toEqual(['20', '50', '100']);
    await user.selectOptions(select, '50');
    expect(onPageSize).toHaveBeenCalledWith(50);
  });

  it('sem resultados: "0 de 0" e os dois botões desabilitados', () => {
    render(
      <Pagination
        page={1}
        pageSize={20}
        total={0}
        totalPages={1}
        onPage={() => {}}
        onPageSize={() => {}}
      />,
    );
    expect(screen.getByText('0 de 0')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Próxima' })).toBeDisabled();
  });
});

describe('DirectoryEmpty', () => {
  it('Centros: "Nenhum centro encontrado" + "Limpar filtros"', async () => {
    const onClear = vi.fn();
    const user = userEvent.setup();
    render(<DirectoryEmpty tab="centers" onClear={onClear} />);
    expect(screen.getByText('Nenhum centro encontrado')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it('Pesquisadores e Equipamentos têm mensagens específicas', () => {
    const { rerender } = render(<DirectoryEmpty tab="professionals" onClear={() => {}} />);
    expect(screen.getByText('Nenhum pesquisador ou clínico encontrado')).toBeInTheDocument();
    rerender(<DirectoryEmpty tab="equipments" onClear={() => {}} />);
    expect(screen.getByText('Nenhum equipamento encontrado')).toBeInTheDocument();
  });
});

describe('DirectoryPanel (conectado à URL)', () => {
  const counts = { centers: 95, professionals: 300, equipments: 253 };

  it('mostra a tabela da aba ativa, a paginação e os contadores', () => {
    const { wrapper } = withUrl();
    render(
      <DirectoryPanel
        tab="centers"
        counts={counts}
        data={page([center()], { total: 95, totalPages: 5 })}
      />,
      { wrapper },
    );
    expect(screen.getByRole('tabpanel')).toBeInTheDocument();
    expect(screen.getByRole('row', { name: /laboratório de neuromodulação/i })).toBeInTheDocument();
    expect(screen.getByText('1–20 de 95')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /centros/i })).toHaveTextContent('95');
  });

  it('clicar no cabeçalho "Centro" grava sort=name:desc; trocar de página grava page', async () => {
    const user = userEvent.setup();
    const { wrapper, onUrlUpdate, lastParams } = withUrl();
    render(
      <DirectoryPanel
        tab="centers"
        counts={counts}
        data={page([center()], { total: 95, totalPages: 5, pageSize: 20 })}
      />,
      { wrapper },
    );
    await user.click(screen.getByRole('button', { name: 'Serviço' }));
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(lastParams()?.get('sort')).toBe('name:desc');

    await user.click(screen.getByRole('button', { name: 'Próxima' }));
    await waitFor(() => expect(lastParams()?.get('page')).toBe('2'));
  });

  it('trocar o pageSize grava pageSize e volta para a página 1', async () => {
    const user = userEvent.setup();
    const { wrapper, onUrlUpdate, lastParams } = withUrl('?page=3');
    render(
      <DirectoryPanel
        tab="centers"
        counts={counts}
        data={page([center()], { page: 3, total: 95, totalPages: 5 })}
      />,
      { wrapper },
    );
    await user.selectOptions(screen.getByRole('combobox', { name: /itens por página/i }), '50');
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(lastParams()?.get('pageSize')).toBe('50');
    expect(lastParams()?.has('page')).toBe(false);
  });

  it('clicar numa linha abre o drawer (center=id, push)', async () => {
    const user = userEvent.setup();
    const { wrapper, onUrlUpdate, lastParams } = withUrl();
    render(
      <DirectoryPanel tab="centers" counts={counts} data={page([center({ id: 'ctr_0012' })])} />,
      { wrapper },
    );
    await user.click(screen.getByRole('row', { name: /laboratório/i }));
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(lastParams()?.get('center')).toBe('ctr_0012');
    expect(onUrlUpdate.mock.calls.at(-1)?.[0].options.history).toBe('push');
  });

  it('aba vazia mostra o estado vazio e "Limpar filtros" limpa os filtros (preserva a aba)', async () => {
    const user = userEvent.setup();
    const { wrapper, onUrlUpdate, lastParams } = withUrl('?states=PE&tab=professionals');
    render(
      <DirectoryPanel
        tab="professionals"
        counts={{ ...counts, professionals: 0 }}
        data={page<ProfessionalRowDTO>([], { total: 0 })}
      />,
      { wrapper },
    );
    expect(screen.getByText('Nenhum pesquisador ou clínico encontrado')).toBeInTheDocument();
    expect(screen.queryByRole('table')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(lastParams()?.has('states')).toBe(false);
    expect(lastParams()?.get('tab')).toBe('professionals');
  });

  it('a aba de equipamentos usa a ordenação padrão por unidades (desc)', () => {
    const { wrapper } = withUrl('?tab=equipments');
    render(<DirectoryPanel tab="equipments" counts={counts} data={page([equipment()])} />, {
      wrapper,
    });
    expect(screen.getByRole('columnheader', { name: /qtd/i })).toHaveAttribute(
      'aria-sort',
      'descending',
    );
  });
});
