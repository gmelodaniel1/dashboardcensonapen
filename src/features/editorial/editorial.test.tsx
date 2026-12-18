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
  it('renderiza fluxo de coleta, conformidade LGPD e governança sem download público', async () => {
    const { container } = render(<MethodologySection />);

    expect(
      screen.getByRole('heading', { level: 1, name: /metodologia e privacidade/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/deduplicação automática/i)).toBeInTheDocument();
    expect(screen.getByText(/privacidade e conformidade lgpd/i)).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: /governança e propriedade dos dados/i }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /baixar/i })).toBeNull();

    await expectNoSeriousViolations(container);
  });
});

describe('EditorialFooter', () => {
  it('exibe créditos da Rede NAPeN e proteção LGPD sem link de download', async () => {
    const { container } = render(<EditorialFooter />);

    expect(screen.getByText(/rede napen/i)).toBeInTheDocument();
    expect(screen.getByText(/protegidos conforme a lgpd/i)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /baixar/i })).toBeNull();

    await expectNoSeriousViolations(container);
  });
});
