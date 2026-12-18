import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { withNuqsTestingAdapter, type OnUrlUpdateFunction } from 'nuqs/adapters/testing';
import { describe, expect, it, vi } from 'vitest';

import type { CenterDetailDTO } from '@/domain/schemas/dtos';
import { useCenterDrawer } from '@/lib/url-state';

import { CenterDrawer } from './CenterDrawer';

const fullDetail = (): CenterDetailDTO => ({
  id: 'c1',
  name: 'Laboratório de Neuromodulação e Reabilitação',
  acronym: 'LANA',
  institutionName: 'Universidade Federal de Pernambuco (UFPE)',
  type: 'PUBLIC_ACADEMIC',
  legalNature: 'PUBLICO',
  city: 'Recife',
  stateCode: 'PE',
  macroRegion: 'Nordeste',
  pillars: ['PESQUISA', 'ENSINO', 'ASSISTENCIA'],
  modalities: ['tDCS', 'rTMS'],
  accessTypes: ['SUS_GRATUITO'],
  professionalsCount: 3,
  equipmentUnits: 3,
  isVerifiedMember: true,
  address: 'Av. Prof. Moraes Rego, 1235, Cidade Universitária',
  coordinates: { lat: -8.0476, lng: -34.9511 },
  contact: {
    email: 'contato@lana.example.br',
    phone: '+55 81 3000-0000',
    website: 'https://lana.example.br',
    instagram: '@lana_ufpe',
  },
  joinedYear: 2019,
  updatedAt: '2026-10-01T12:00:00Z',
  team: [
    {
      professionalId: 'p1',
      fullName: 'Ana Beatriz Souza',
      title: 'Doutor',
      profession: 'Médico',
      role: 'Coordenador',
      specialties: ['Neurologia', 'Neuromodulação'],
      lattesUrl: 'http://lattes.cnpq.br/1000000000000001',
      orcid: '0000-0001-0000-0001',
    },
    {
      professionalId: 'p2',
      fullName: 'Carlos Eduardo Silva',
      title: 'Mestre',
      profession: 'Fisioterapeuta',
      role: 'Pesquisador',
      specialties: [],
    },
  ],
  equipments: [
    {
      id: 'e1',
      name: 'Estimulador Neuro A1',
      manufacturer: 'Fabricante Alfa',
      modalities: ['tDCS'],
      quantity: 2,
      anvisaStatus: 'REGISTRADO',
      purposes: ['CLINICAL'],
    },
    {
      id: 'e2',
      name: 'Magneto Pesquisa M1',
      manufacturer: 'Fabricante Beta',
      modalities: ['rTMS'],
      quantity: 0,
      anvisaStatus: 'USO_PESQUISA',
      purposes: ['RESEARCH'],
    },
  ],
  services: [
    {
      id: 's1',
      name: 'Reabilitação pós-AVC com tDCS',
      pillar: 'ASSISTENCIA',
      conditions: [{ id: 'avc', label: 'AVC' }],
      modalitiesUsed: ['tDCS'],
      accessTypes: ['SUS_GRATUITO'],
    },
    {
      id: 's2',
      name: 'Curso de formação',
      pillar: 'ENSINO',
      conditions: [],
      modalitiesUsed: [],
      accessTypes: [],
    },
  ],
});

function renderDrawer(detail: CenterDetailDTO | null, search = '?center=c1') {
  const onUrlUpdate = vi.fn<OnUrlUpdateFunction>();
  const wrapper = withNuqsTestingAdapter({ searchParams: search, onUrlUpdate, hasMemory: true });
  const view = render(<CenterDrawer detail={detail} />, { wrapper });
  return {
    ...view,
    onUrlUpdate,
    lastParams: () => onUrlUpdate.mock.calls.at(-1)?.[0].searchParams,
  };
}

const section = (name: string) => within(screen.getByRole('dialog')).getByRole('region', { name });

describe('CenterDrawer: conteúdo', () => {
  it('não renderiza nada sem `center` na URL', () => {
    renderDrawer(fullDetail(), '');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('com o detalhe completo mostra as seções e o rodapé "Atualizado em 01/10/2026"', async () => {
    renderDrawer(fullDetail());
    const dialog = await screen.findByRole('dialog', {
      name: /laboratório de neuromodulação e reabilitação/i,
    });
    for (const name of [
      'Localização e contato',
      'Técnicas de neuromodulação',
      'Formas de acesso',
      'Equipe',
      'Equipamentos',
      'Serviços',
    ]) {
      expect(section(name)).toBeInTheDocument();
    }
    // cabeçalho (título do diálogo)
    expect(
      within(dialog).getByRole('heading', { level: 2, name: /laboratório de neuromodulação/i }),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('Atualizado em 01/10/2026')).toBeInTheDocument();
  });

  it('cabeçalho: sigla, instituição, badges de tipo/natureza/verificado e pilares', async () => {
    renderDrawer(fullDetail());
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('LANA');
    expect(dialog).toHaveTextContent('Universidade Federal de Pernambuco (UFPE)');
    expect(dialog).toHaveTextContent('Acadêmico/Público');
    expect(dialog).toHaveTextContent('Público');
    expect(dialog).toHaveTextContent('Rede NAPeN');
    for (const pillar of ['Pesquisa científica', 'Ensino / Capacitação', 'Assistência clínica'])
      expect(dialog).toHaveTextContent(pillar);
  });

  it('localização e contato: mailto:, tel:, site e Instagram com rel seguro', async () => {
    renderDrawer(fullDetail());
    await screen.findByRole('dialog');
    const loc = section('Localização e contato');
    expect(loc).toHaveTextContent('Av. Prof. Moraes Rego, 1235');
    expect(loc).toHaveTextContent('Recife/PE');
    expect(within(loc).getByRole('link', { name: 'contato@lana.example.br' })).toHaveAttribute(
      'href',
      'mailto:contato@lana.example.br',
    );
    expect(within(loc).getByRole('link', { name: '+55 81 3000-0000' })).toHaveAttribute(
      'href',
      'tel:+558130000000',
    );
    const site = within(loc).getByRole('link', { name: 'lana.example.br' });
    expect(site).toHaveAttribute('href', 'https://lana.example.br');
    expect(site).toHaveAttribute('target', '_blank');
    expect(site).toHaveAttribute('rel', 'noopener noreferrer');
    const insta = within(loc).getByRole('link', { name: '@lana_ufpe' });
    expect(insta).toHaveAttribute('href', 'https://www.instagram.com/lana_ufpe');
    expect(insta).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('modalidades: rótulos pt-BR', async () => {
    renderDrawer(fullDetail());
    await screen.findByRole('dialog');
    const mods = section('Técnicas de neuromodulação');
    expect(mods).toHaveTextContent('ETCC / tDCS');
    expect(mods).toHaveTextContent('EMT / rTMS');
  });

  it('equipe: o Coordenador vem primeiro; links Lattes/ORCID com href e rel corretos', async () => {
    renderDrawer(fullDetail());
    await screen.findByRole('dialog');
    const team = section('Equipe');
    const names = within(team)
      .getAllByRole('listitem')
      .map((li) => li.textContent ?? '');
    expect(names[0]).toContain('Ana Beatriz Souza');
    expect(names[0]).toContain('Coordenador');
    expect(names[1]).toContain('Carlos Eduardo Silva');
    const lattes = within(team).getByRole('link', { name: /lattes de ana beatriz souza/i });
    expect(lattes).toHaveAttribute('href', 'http://lattes.cnpq.br/1000000000000001');
    expect(lattes).toHaveAttribute('rel', 'noopener noreferrer');
    expect(within(team).getByRole('link', { name: /orcid de ana beatriz souza/i })).toHaveAttribute(
      'href',
      'https://orcid.org/0000-0001-0000-0001',
    );
    // o 2º membro não tem Lattes/ORCID: nenhum link para ele
    expect(within(team).queryByRole('link', { name: /carlos eduardo silva/i })).toBeNull();
  });

  it('equipamentos: ANVISA e finalidade com rótulos; quantity 0 vira "Indisponível"', async () => {
    renderDrawer(fullDetail());
    await screen.findByRole('dialog');
    const eq = section('Equipamentos');
    expect(eq).toHaveTextContent('Registrado');
    expect(eq).toHaveTextContent('Clínico');
    expect(eq).toHaveTextContent('Uso em pesquisa');
    expect(eq).toHaveTextContent('Pesquisa');
    expect(within(eq).getByText('Indisponível')).toBeInTheDocument();
    expect(eq).toHaveTextContent('Fabricante Alfa');
  });

  it('serviços: pilar com badge, condições com rótulo e omite acesso quando não há', async () => {
    renderDrawer(fullDetail());
    await screen.findByRole('dialog');
    const services = section('Serviços');
    expect(services).toHaveTextContent('Reabilitação pós-AVC com tDCS');
    expect(services).toHaveTextContent('Assistência clínica');
    expect(services).toHaveTextContent('AVC');
    expect(services).toHaveTextContent('SUS');
    expect(services).toHaveTextContent('Curso de formação');
    expect(within(services).queryByText('Sem tipo de acesso')).toBeNull();
  });

  it('centro sem coordenadas nem contato opcional: omite os campos, sem rótulos vazios', async () => {
    const minimal: CenterDetailDTO = {
      ...fullDetail(),
      acronym: undefined,
      coordinates: undefined,
      contact: { email: 'contato@x.example.br' },
      isVerifiedMember: false,
      accessTypes: [],
      team: [],
      equipments: [],
      services: [],
    };
    renderDrawer(minimal);
    const dialog = await screen.findByRole('dialog');
    const loc = section('Localização e contato');
    expect(within(loc).queryByText(/telefone/i)).toBeNull();
    expect(within(loc).queryByText(/instagram/i)).toBeNull();
    expect(within(loc).queryByText(/site/i)).toBeNull();
    expect(within(loc).getAllByRole('link')).toHaveLength(1);
    expect(dialog).not.toHaveTextContent('Rede NAPeN');
    expect(section('Equipe e profissões')).toHaveTextContent('3 aplicadores · 3 equipamentos');
    expect(within(dialog).queryByRole('region', { name: 'Equipamentos' })).toBeNull();
    expect(within(dialog).queryByRole('region', { name: 'Serviços' })).toBeNull();
  });
});

describe('CenterDrawer: abrir e fechar', () => {
  it('detail=null com `center` na URL mostra "Centro não encontrado" e o botão fechar', async () => {
    renderDrawer(null, '?center=inexistente');
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('Centro não encontrado');
    expect(within(dialog).getAllByRole('button', { name: /fechar/i }).length).toBeGreaterThan(0);
  });

  it('fechar com o × remove `center` da URL (replace)', async () => {
    const user = userEvent.setup();
    const { onUrlUpdate, lastParams } = renderDrawer(fullDetail(), '?center=c1&states=PE');
    await screen.findByRole('dialog');
    await user.click(
      within(screen.getByRole('dialog')).getAllByRole('button', {
        name: 'Fechar',
      })[0] as HTMLElement,
    );
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(lastParams()?.has('center')).toBe(false);
    expect(lastParams()?.get('states')).toBe('PE'); // os outros params ficam
    expect(onUrlUpdate.mock.calls.at(-1)?.[0].options.history).toBe('replace');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('Esc também fecha', async () => {
    const user = userEvent.setup();
    const { onUrlUpdate, lastParams } = renderDrawer(fullDetail());
    await screen.findByRole('dialog');
    await user.keyboard('{Escape}');
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(lastParams()?.has('center')).toBe(false);
  });

  it('prende o foco dentro do drawer ao abrir', async () => {
    renderDrawer(fullDetail());
    const dialog = await screen.findByRole('dialog');
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
  });

  it('devolve o foco ao elemento de origem ao fechar', async () => {
    const user = userEvent.setup();
    const onUrlUpdate = vi.fn<OnUrlUpdateFunction>();
    const wrapper = withNuqsTestingAdapter({ searchParams: '', onUrlUpdate, hasMemory: true });
    function Harness() {
      return (
        <>
          <OpenButton />
          <CenterDrawer detail={fullDetail()} />
        </>
      );
    }
    function OpenButton() {
      const { open } = useCenterDrawer();
      return (
        <button type="button" onClick={() => void open('c1')}>
          abrir centro
        </button>
      );
    }
    render(<Harness />, { wrapper });
    const origin = screen.getByRole('button', { name: 'abrir centro' });
    await user.click(origin);
    await screen.findByRole('dialog');
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(origin).toHaveFocus());
  });

  it('a largura é 560 px a partir de md e a tela toda abaixo disso', async () => {
    renderDrawer(fullDetail());
    const dialog = await screen.findByRole('dialog');
    expect(dialog.className).toContain('w-full');
    expect(dialog.className).toContain('md:max-w-[560px]');
  });
});
