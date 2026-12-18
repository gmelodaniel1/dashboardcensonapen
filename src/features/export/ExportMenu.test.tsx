import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { withNuqsTestingAdapter } from 'nuqs/adapters/testing';
import { describe, expect, it } from 'vitest';

import { ExportMenu } from './ExportMenu';

const renderMenu = (search = '') =>
  render(<ExportMenu />, {
    wrapper: withNuqsTestingAdapter({ searchParams: search, hasMemory: true }),
  });

describe('ExportMenu', () => {
  it('oferece "CSV da aba atual" e "JSON da aba atual", com o nome da aba no texto', async () => {
    const user = userEvent.setup();
    renderMenu();
    await user.click(screen.getByRole('button', { name: /exportar/i }));
    expect(
      await screen.findByRole('menuitem', { name: 'CSV da aba atual (Centros)' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('menuitem', { name: 'JSON da aba atual (Centros)' }),
    ).toBeInTheDocument();
  });

  it('os itens são links de download para /api/v1/export com os filtros e a aba atuais', async () => {
    const user = userEvent.setup();
    renderMenu('?states=PE&tab=professionals&q=silva');
    await user.click(screen.getByRole('button', { name: /exportar/i }));
    const csv = await screen.findByRole('menuitem', { name: /csv da aba atual/i });
    const json = screen.getByRole('menuitem', { name: /json da aba atual/i });
    expect(csv.tagName).toBe('A');
    expect(csv).toHaveAttribute('download');
    expect(csv).toHaveAttribute(
      'href',
      '/api/v1/export?q=silva&states=PE&tab=professionals&format=csv',
    );
    expect(json).toHaveAttribute(
      'href',
      '/api/v1/export?q=silva&states=PE&tab=professionals&format=json',
    );
    expect(csv).toHaveTextContent('Pesquisadores & Clínicos');
  });

  it('sem filtros a URL só leva a aba e o formato', async () => {
    const user = userEvent.setup();
    renderMenu('?tab=equipments');
    await user.click(screen.getByRole('button', { name: /exportar/i }));
    expect(await screen.findByRole('menuitem', { name: /csv da aba atual/i })).toHaveAttribute(
      'href',
      '/api/v1/export?tab=equipments&format=csv',
    );
  });

  it('a paginação e a ordenação da URL não vão para o export', async () => {
    const user = userEvent.setup();
    renderMenu('?page=3&pageSize=50&sort=name:desc&types=HOSPITAL');
    await user.click(screen.getByRole('button', { name: /exportar/i }));
    const href =
      (await screen.findByRole('menuitem', { name: /csv da aba atual/i })).getAttribute('href') ??
      '';
    expect(href).toBe('/api/v1/export?types=HOSPITAL&tab=centers&format=csv');
  });

  it('o menu é acessível por teclado: abre com Enter e fecha com Esc', async () => {
    const user = userEvent.setup();
    renderMenu();
    screen.getByRole('button', { name: /exportar/i }).focus();
    await user.keyboard('{Enter}');
    expect(await screen.findByRole('menu')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).toBeNull();
  });
});
