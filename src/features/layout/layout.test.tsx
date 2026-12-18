import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { withNuqsTestingAdapter, type OnUrlUpdateFunction } from 'nuqs/adapters/testing';
import { describe, expect, it, vi } from 'vitest';

import { AppHeader } from './AppHeader';
import { DashboardShell } from './DashboardShell';
import { EditorialHero } from './EditorialHero';
import { HeaderNav } from './HeaderNav';
import { MobileFiltersButton } from './MobileFiltersButton';
import { UpdatingIndicator } from './UpdatingIndicator';

describe('MobileFiltersButton', () => {
  it('mostra o badge com activeCount e esconde quando é 0', () => {
    const { rerender } = render(
      <MobileFiltersButton activeCount={3}>
        <p>conteúdo dos filtros</p>
      </MobileFiltersButton>,
    );
    const button = screen.getByRole('button', { name: /filtros/i });
    expect(within(button).getByText('3')).toBeInTheDocument();

    rerender(
      <MobileFiltersButton activeCount={0}>
        <p>conteúdo dos filtros</p>
      </MobileFiltersButton>,
    );
    expect(within(screen.getByRole('button', { name: /filtros/i })).queryByText('0')).toBeNull();
  });

  it('o rótulo acessível inclui a quantidade de filtros ativos', () => {
    render(<MobileFiltersButton activeCount={2}>x</MobileFiltersButton>);
    expect(screen.getByRole('button', { name: 'Filtros (2 ativos)' })).toBeInTheDocument();
  });

  it('abre o Sheet com o conteúdo ao clicar', async () => {
    const user = userEvent.setup();
    render(
      <MobileFiltersButton activeCount={1}>
        <p>conteúdo dos filtros</p>
      </MobileFiltersButton>,
    );
    expect(screen.queryByText('conteúdo dos filtros')).toBeNull();
    await user.click(screen.getByRole('button', { name: /filtros/i }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('conteúdo dos filtros')).toBeInTheDocument();
  });
});

describe('UpdatingIndicator', () => {
  it('aparece quando isPending é true, com role status', () => {
    render(<UpdatingIndicator isPending />);
    expect(screen.getByRole('status')).toHaveTextContent(/atualizando/i);
  });

  it('não renderiza nada quando isPending é false', () => {
    render(<UpdatingIndicator isPending={false} />);
    expect(screen.queryByRole('status')).toBeNull();
  });
});

describe('AppHeader', () => {
  it('mostra a marca NAPeN, o CTA Cadastrar Serviço e os slots nav e actions', () => {
    render(<AppHeader nav={<div>abas</div>} actions={<div>exportar</div>} />);
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /logo da rede napen/i })).toBeInTheDocument();
    expect(screen.getByText(/núcleo de assistência/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /cadastrar serviço/i })).toBeInTheDocument();
    expect(screen.getByText('abas')).toBeInTheDocument();
    expect(screen.getByText('exportar')).toBeInTheDocument();
  });
});

describe('HeaderNav', () => {
  it('renderiza as 4 abas, marca "O Mapa" como ativa e grava view=estatisticas ao clicar', async () => {
    const user = userEvent.setup();
    const onUrlUpdate = vi.fn<OnUrlUpdateFunction>();
    const wrapper = withNuqsTestingAdapter({ searchParams: '', onUrlUpdate, hasMemory: true });
    render(<HeaderNav />, { wrapper });

    const nav = screen.getByRole('navigation', { name: /navegação principal/i });
    const buttons = within(nav).getAllByRole('button');
    expect(buttons.map((b) => b.textContent?.trim())).toEqual([
      'O Mapa',
      'Estatísticas',
      'Sobre o Censo',
      'Metodologia',
    ]);
    expect(screen.getByRole('button', { name: 'O Mapa' })).toHaveAttribute('aria-current', 'page');

    await user.click(screen.getByRole('button', { name: 'Estatísticas' }));
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(onUrlUpdate.mock.calls.at(-1)?.[0].searchParams.get('view')).toBe('estatisticas');
  });
});

describe('EditorialHero', () => {
  it('renderiza kicker e título principal H1', () => {
    render(<EditorialHero />);
    expect(screen.getByText(/mapeamento colaborativo nacional • rede napen/i)).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: /onde está a neuromodulação no brasil\?/i }),
    ).toBeInTheDocument();
  });
});

describe('DashboardShell', () => {
  it('compõe header, sidebar (desktop), botão de filtros (mobile) e o conteúdo principal', () => {
    render(
      <DashboardShell
        activeFilterCount={2}
        header={<AppHeader />}
        sidebar={<nav aria-label="Filtros da busca">facetas</nav>}
      >
        <section aria-label="KPIs">kpis</section>
      </DashboardShell>,
    );
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(
      within(screen.getByRole('main')).getByRole('region', { name: 'KPIs' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('complementary', { name: /filtros/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Filtros (2 ativos)' })).toBeInTheDocument();
  });

  it('quando sidebar é omitida, renderiza apenas o conteúdo principal sem aside nem botão Filtros', () => {
    render(
      <DashboardShell header={<AppHeader />}>
        <section aria-label="Sobre">conteúdo</section>
      </DashboardShell>,
    );
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.queryByRole('complementary', { name: /filtros/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /filtros/i })).toBeNull();
  });

  it('inclui o link "pular para o conteúdo" (acessibilidade por teclado)', () => {
    render(
      <DashboardShell activeFilterCount={0} header={<AppHeader />} sidebar={<div />}>
        x
      </DashboardShell>,
    );
    expect(screen.getByRole('link', { name: /pular para o conteúdo/i })).toHaveAttribute(
      'href',
      '#conteudo',
    );
  });
});
