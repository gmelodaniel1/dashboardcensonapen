import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { EditorialFooter } from '@/features/layout/EditorialFooter';

import { AboutCensusSection } from './AboutCensusSection';
import { MethodologySection } from './MethodologySection';

async function expectNoSeriousViolations(container: Element) {
  const results = await axe(container, {
    rules: { region: { enabled: false }, 'color-contrast': { enabled: false } },
  });
  const serious = results.violations.filter(
    (v) => v.impact === 'serious' || v.impact === 'critical',
  );
  expect(serious).toEqual([]);
}

describe('AboutCensusSection', () => {
  it('renderiza H1, os 4 eixos do III Censo, âncora #participar e CTA quando formUrl é informado', async () => {
    const { container } = render(
      <AboutCensusSection formUrl="https://docs.google.com/forms/d/e/exemplo/viewform" />,
    );

    expect(
      screen.getByRole('heading', { level: 1, name: /sobre o iii censo da rede napen/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/cobertura territorial/i)).toBeInTheDocument();
    expect(screen.getByText(/técnicas e estrutura/i)).toBeInTheDocument();
    expect(screen.getByText(/perfil clínico/i)).toBeInTheDocument();
    expect(screen.getByText(/gestão e acesso/i)).toBeInTheDocument();

    expect(container.querySelector('#participar')).not.toBeNull();
    const cta = screen.getByRole('link', { name: /responder ao iii censo/i });
    expect(cta).toHaveAttribute('href', 'https://docs.google.com/forms/d/e/exemplo/viewform');
    expect(cta).toHaveAttribute('rel', 'noopener noreferrer');

    await expectNoSeriousViolations(container);
  });
});

describe('MethodologySection', () => {
  it('renderiza fluxo de coleta, conformidade LGPD e links de exportação CSV/JSON', async () => {
    const { container } = render(<MethodologySection />);

    expect(
      screen.getByRole('heading', { level: 1, name: /metodologia e privacidade/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/deduplicação automática/i)).toBeInTheDocument();
    expect(screen.getByText(/privacidade e conformidade lgpd/i)).toBeInTheDocument();

    const csv = screen.getByRole('link', { name: /baixar csv consolidado/i });
    expect(csv).toHaveAttribute('href', '/api/v1/export?tab=centers&format=csv');
    expect(csv).toHaveAttribute('download');

    const json = screen.getByRole('link', { name: /baixar json/i });
    expect(json).toHaveAttribute('href', '/api/v1/export?tab=centers&format=json');
    expect(json).toHaveAttribute('download');

    await expectNoSeriousViolations(container);
  });
});

describe('EditorialFooter', () => {
  it('exibe créditos da Rede NAPeN e link de download CSV consolidado', async () => {
    const { container } = render(<EditorialFooter />);

    expect(screen.getByText(/rede napen/i)).toBeInTheDocument();
    const link = screen.getByRole('link', { name: /baixar dados consolidados \(csv\)/i });
    expect(link).toHaveAttribute('href', '/api/v1/export?tab=centers&format=csv');
    expect(link).toHaveAttribute('download');

    await expectNoSeriousViolations(container);
  });
});
