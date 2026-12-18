import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { withNuqsTestingAdapter, type OnUrlUpdateFunction } from 'nuqs/adapters/testing';
import type { Topology } from 'topojson-specification';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import ufMeshJson from '../../../test/fixtures/geo/br-uf.topo.json';
import type { MapDTO } from '@/domain/schemas/dtos';
import { UF } from '@/domain/schemas/enums';

import { DOT_COLORS } from './geo/colors';
import type { MeshLoader } from './geo/load-mesh';
import { NapenMap } from './NapenMap';

const ufMesh = ufMeshJson as unknown as Topology;
const okLoader: MeshLoader = () => Promise.resolve(ufMesh);

function mapFixture(): MapDTO {
  return {
    national: { centers: 3, professionals: 12, equipmentUnits: 8 },
    states: UF.options.map((uf) => ({
      uf,
      centers: uf === 'PE' ? 2 : uf === 'SP' ? 1 : 0,
      professionals: uf === 'PE' ? 8 : uf === 'SP' ? 4 : 0,
      equipmentUnits: uf === 'PE' ? 5 : uf === 'SP' ? 3 : 0,
      byLegalNature: { PUBLICO: 0, PRIVADO: 0, FILANTROPICO: 0, MISTO: 0 },
      topModalities: [],
      shareOfNationalCenters: 0,
    })),
    focus: null,
    markers: [
      {
        id: 'c-acad',
        name: 'LANA UFPE',
        acronym: 'LANA',
        institutionName: 'UFPE',
        city: 'Recife',
        cityIbgeCode: '2611606',
        stateCode: 'PE',
        type: 'PUBLIC_ACADEMIC',
        legalNature: 'PUBLICO',
        lat: -8.0476,
        lng: -34.9511,
        modalities: ['tDCS'],
      },
      {
        id: 'c-pub',
        name: 'Hospital Estadual SUS',
        institutionName: 'SES-PE',
        city: 'Recife',
        cityIbgeCode: '2611606',
        stateCode: 'PE',
        type: 'HOSPITAL',
        legalNature: 'PUBLICO',
        lat: -8.05,
        lng: -34.9,
        modalities: ['rTMS'],
      },
      {
        id: 'c-priv',
        name: 'Clínica NeuroSP',
        institutionName: 'NeuroSP Ltda',
        city: 'São Paulo',
        cityIbgeCode: '3550308',
        stateCode: 'SP',
        type: 'PRIVATE_CLINIC',
        legalNature: 'PRIVADO',
        lat: -23.5505,
        lng: -46.6333,
        modalities: ['tDCS'],
      },
    ],
    centersWithoutCoordinates: 0,
  };
}

describe('NapenMap · modo editorial (O Mapa)', () => {
  it('renderiza sem título de card, exibe pontos coloridos por perfil no Brasil e abre ?center= ao clicar', async () => {
    const user = userEvent.setup();
    const onUrlUpdate = vi.fn<OnUrlUpdateFunction>();
    const wrapper = withNuqsTestingAdapter({ searchParams: '', onUrlUpdate, hasMemory: true });

    render(
      <NapenMap
        map={mapFixture()}
        selectedStates={[]}
        variant="editorial"
        loadMesh={okLoader}
      />,
      { wrapper },
    );

    await screen.findByRole('group', { name: 'Mapa do Brasil por UF' });
    expect(screen.queryByText('Mapa da rede')).toBeNull();

    const dots = screen.getByTestId('center-dots');
    const dotAcad = dots.querySelector('[data-center="c-acad"]');
    const dotPub = dots.querySelector('[data-center="c-pub"]');
    const dotPriv = dots.querySelector('[data-center="c-priv"]');

    expect(dotAcad).toHaveAttribute('fill', DOT_COLORS.academic);
    expect(dotPub).toHaveAttribute('fill', DOT_COLORS.public);
    expect(dotPriv).toHaveAttribute('fill', DOT_COLORS.private);

    const legend = screen.getByLabelText('Legenda do mapa por perfil');
    expect(within(legend).getByText('Público & SUS')).toBeInTheDocument();
    expect(within(legend).getByText('Privado & Convênio')).toBeInTheDocument();
    expect(within(legend).getByText('Universitário & Pesquisa')).toBeInTheDocument();
    expect(within(legend).getByText('Total: 3 serviços')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Abrir LANA UFPE (LANA)' }));
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(onUrlUpdate.mock.calls.at(-1)?.[0].searchParams.get('center')).toBe('c-acad');
  });

  it('não possui violações sérias ou críticas de acessibilidade (axe)', async () => {
    const wrapper = withNuqsTestingAdapter({ searchParams: '', hasMemory: true });
    const { container } = render(
      <NapenMap
        map={mapFixture()}
        selectedStates={[]}
        variant="editorial"
        loadMesh={okLoader}
      />,
      { wrapper },
    );
    await screen.findByRole('group', { name: 'Mapa do Brasil por UF' });
    const results = await axe(container, {
      rules: { region: { enabled: false }, 'color-contrast': { enabled: false } },
    });
    const serious = results.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical',
    );
    expect(serious).toEqual([]);
  });
});
