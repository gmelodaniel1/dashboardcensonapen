import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { withNuqsTestingAdapter, type OnUrlUpdateFunction } from 'nuqs/adapters/testing';
import { describe, expect, it, vi } from 'vitest';

import { AgeGroupChart } from './AgeGroupChart';
import { ConditionChart } from './ConditionChart';
import { ProfessionChart } from './ProfessionChart';

vi.mock('recharts', () => import('../../../test/mocks/recharts'));

function withUrl(search = '') {
  const onUrlUpdate = vi.fn<OnUrlUpdateFunction>();
  return {
    onUrlUpdate,
    wrapper: withNuqsTestingAdapter({ searchParams: search, onUrlUpdate, hasMemory: true }),
    lastParams: () => onUrlUpdate.mock.calls.at(-1)?.[0].searchParams,
  };
}

describe('Gráficos do III Censo', () => {
  it('ConditionChart: exibe rótulos, tabela acessível e clique alterna conditions', async () => {
    const user = userEvent.setup();
    const { wrapper, onUrlUpdate, lastParams } = withUrl();
    render(
      <ConditionChart
        data={[
          { conditionId: 'avc', count: 12 },
          { conditionId: 'zumbido', count: 4 },
        ]}
      />,
      { wrapper },
    );

    expect(screen.getByRole('img', { name: /condições clínicas mais atendidas/i })).toBeInTheDocument();
    const table = screen.getByRole('table', { name: /condições clínicas mais atendidas/i });
    expect(within(table).getByText('AVC')).toBeInTheDocument();
    expect(within(table).getByText('Zumbido')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Zumbido: 4' }));
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(lastParams()?.get('conditions')).toBe('zumbido');
  });

  it('ProfessionChart: clique alterna professions na URL e vazio mostra ChartEmpty', async () => {
    const user = userEvent.setup();
    const { wrapper, onUrlUpdate, lastParams } = withUrl();
    const { rerender } = render(
      <ProfessionChart
        data={[
          { profession: 'Fisioterapeuta', count: 15 },
          { profession: 'Enfermeiro', count: 3 },
        ]}
      />,
      { wrapper },
    );

    await user.click(screen.getByRole('button', { name: 'Enfermagem: 3' }));
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(lastParams()?.get('professions')).toBe('Enfermeiro');

    rerender(<ProfessionChart data={[]} />);
    expect(screen.getByText('Nenhum dado para os filtros atuais')).toBeInTheDocument();
  });

  it('AgeGroupChart: exibe faixas etárias, clique alterna ageGroups e zerado mostra ChartEmpty', async () => {
    const user = userEvent.setup();
    const { wrapper, onUrlUpdate, lastParams } = withUrl();
    const { rerender } = render(
      <AgeGroupChart
        data={[
          { ageGroup: 'CRIANCAS', count: 5 },
          { ageGroup: 'ADULTOS', count: 18 },
        ]}
      />,
      { wrapper },
    );

    await user.click(screen.getByRole('button', { name: 'Crianças (0 a 11 anos): 5' }));
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(lastParams()?.get('ageGroups')).toBe('CRIANCAS');

    rerender(<AgeGroupChart data={[{ ageGroup: 'ADULTOS', count: 0 }]} />);
    expect(screen.getByText('Nenhum dado para os filtros atuais')).toBeInTheDocument();
  });
});
