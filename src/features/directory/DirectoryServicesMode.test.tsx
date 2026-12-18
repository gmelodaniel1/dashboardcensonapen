import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { withNuqsTestingAdapter } from 'nuqs/adapters/testing';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import type { CenterSummaryDTO } from '@/domain/schemas/dtos';
import { ExportMenu } from '@/features/export/ExportMenu';

import { DirectoryPanel } from './DirectoryPanel';

const sampleCenter: CenterSummaryDTO = {
  id: 'c1',
  name: 'Laboratório de Neuromodulação',
  acronym: 'LANA',
  institutionName: 'UFPE',
  type: 'PUBLIC_ACADEMIC',
  legalNature: 'PUBLICO',
  city: 'Recife',
  stateCode: 'PE',
  macroRegion: 'Nordeste',
  pillars: ['PESQUISA', 'ENSINO'],
  modalities: ['tDCS', 'rTMS'],
  accessTypes: ['SUS_GRATUITO'],
  professionalsCount: 8,
  equipmentUnits: 5,
  isVerifiedMember: true,
};

describe('DirectoryPanel · modo servicesOnly (aba Estatísticas)', () => {
  it('renderiza somente serviços públicos, oculta abas antigas e integra exportação de centros', async () => {
    const user = userEvent.setup();
    const wrapper = withNuqsTestingAdapter({ searchParams: '', hasMemory: true });

    const { container } = render(
      <DirectoryPanel
        tab="centers"
        data={{ items: [sampleCenter], page: 1, pageSize: 20, total: 1, totalPages: 1 }}
        counts={{ centers: 1, professionals: 0, equipments: 0 }}
        servicesOnly
        actions={<ExportMenu forceTab="centers" />}
      />,
      { wrapper },
    );

    expect(
      screen.getByRole('heading', { level: 2, name: /diretório público de serviços/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/1 serviço com divulgação autorizada/i)).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /pesquisadores/i })).toBeNull();
    expect(screen.queryByRole('tab', { name: /equipamentos/i })).toBeNull();

    await user.click(screen.getByRole('button', { name: /exportar/i }));
    const csvLink = await screen.findByRole('menuitem', { name: /csv \(serviços listados\)/i });
    expect(csvLink).toHaveAttribute('href', '/api/v1/export?tab=centers&format=csv');

    const results = await axe(container, {
      rules: { region: { enabled: false }, 'color-contrast': { enabled: false } },
    });
    const serious = results.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical',
    );
    expect(serious).toEqual([]);
  });
});
