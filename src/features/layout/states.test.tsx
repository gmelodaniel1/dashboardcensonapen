import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { DashboardShell } from './DashboardShell';
import { ErrorState } from './ErrorState';
import { NotFoundState } from './NotFoundState';
import { StaleDataBanner } from './StaleDataBanner';
import { useUrlTransition } from '@/lib/url-transition';

describe('ErrorState (error.tsx)', () => {
  it('mostra uma mensagem amigável e chama reset ao clicar em "Tentar novamente"', async () => {
    const reset = vi.fn();
    const user = userEvent.setup();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<ErrorState error={new Error('detalhe interno secreto')} reset={reset} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar os dados');
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(reset).toHaveBeenCalledTimes(1);
  });

  it('não vaza a mensagem técnica do erro na tela, mas a registra no console', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<ErrorState error={new Error('senha-do-banco')} reset={() => {}} />);
    expect(document.body).not.toHaveTextContent('senha-do-banco');
    expect(spy).toHaveBeenCalled();
  });

  it('mostra o código (digest) quando existe, para suporte', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const error = Object.assign(new Error('x'), { digest: 'abc123' });
    render(<ErrorState error={error} reset={() => {}} />);
    expect(screen.getByText(/abc123/)).toBeInTheDocument();
  });
});

describe('NotFoundState (not-found.tsx)', () => {
  it('mostra "Página não encontrada" e um link para o dashboard', () => {
    render(<NotFoundState />);
    expect(screen.getByRole('heading', { name: 'Página não encontrada' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /voltar ao dashboard/i })).toHaveAttribute('href', '/');
  });
});

describe('StaleDataBanner', () => {
  it('mostra a data dos dados e o motivo (planilha indisponível)', () => {
    render(<StaleDataBanner updatedAt="2026-11-12T15:30:00Z" />);
    expect(screen.getByRole('status')).toHaveTextContent(
      'Exibindo dados de 12/11 15:30 — a planilha está temporariamente indisponível',
    );
  });
});

describe('DashboardShell: atualizando', () => {
  function Trigger() {
    const { startTransition } = useUrlTransition();
    return (
      <button
        type="button"
        onClick={() =>
          startTransition(async () => {
            await new Promise((resolve) => setTimeout(resolve, 300));
          })
        }
      >
        disparar
      </button>
    );
  }

  it('durante a transição mostra a barra de progresso fina e marca o conteúdo como aria-busy', async () => {
    const user = userEvent.setup();
    render(
      <DashboardShell activeFilterCount={0} header={<header>h</header>} sidebar={<div />}>
        <Trigger />
      </DashboardShell>,
    );
    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(screen.getByRole('main')).toHaveAttribute('aria-busy', 'false');

    await user.click(screen.getByRole('button', { name: 'disparar' }));
    expect(await screen.findByRole('progressbar', { name: /atualizando/i })).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveAttribute('aria-busy', 'true');
    // o conteúdo anterior continua visível
    expect(screen.getByRole('button', { name: 'disparar' })).toBeInTheDocument();

    await vi.waitFor(() => expect(screen.queryByRole('progressbar')).toBeNull());
  });
});
