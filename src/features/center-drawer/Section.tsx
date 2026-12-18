import type { ReactNode } from 'react';

interface SectionProps {
  title: string;
  children: ReactNode;
}

/** Seção do drawer: uma região rotulada (`aria-label`) com título. */
export function Section({ title, children }: SectionProps) {
  return (
    <section aria-label={title} className="flex flex-col gap-2 border-t border-border pt-4">
      <h3 className="text-sm font-semibold text-navy-950">{title}</h3>
      {children}
    </section>
  );
}

export function EmptyNote({ children }: { children: ReactNode }) {
  return <p className="text-sm text-muted">{children}</p>;
}
