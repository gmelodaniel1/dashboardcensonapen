import { Badge } from '@/components/ui/badge';
import type { CenterDetailDTO } from '@/domain/schemas/dtos';
import type { Pillar } from '@/domain/schemas/enums';
import { ACCESS_TYPE_LABELS, MODALITY_LABELS, PILLAR_LABELS } from '@/domain/taxonomy/labels';

import { EmptyNote, Section } from './Section';

const PILLAR_VARIANT = {
  ASSISTENCIA: 'assistencia',
  PESQUISA: 'pesquisa',
  ENSINO: 'ensino',
  EXTENSAO: 'extensao',
  INOVACAO: 'inovacao',
} as const satisfies Record<Pillar, string>;

export function ServicesSection({ services }: { services: CenterDetailDTO['services'] }) {
  return (
    <Section title="Serviços">
      {services.length === 0 ? (
        <EmptyNote>Nenhum serviço cadastrado.</EmptyNote>
      ) : (
        <ul className="flex flex-col gap-3">
          {services.map((service) => (
            <li key={service.id} className="flex flex-col gap-1">
              <p className="flex flex-wrap items-center gap-2 text-sm">
                <span className="font-medium text-navy-950">{service.name}</span>
                <Badge variant={PILLAR_VARIANT[service.pillar]}>
                  {PILLAR_LABELS[service.pillar]}
                </Badge>
              </p>
              {service.conditions.length > 0 && (
                <p className="flex flex-wrap gap-1">
                  {service.conditions.map((condition) => (
                    <Badge key={condition.id} variant="outline">
                      {condition.label}
                    </Badge>
                  ))}
                </p>
              )}
              {service.modalitiesUsed.length > 0 && (
                <p className="text-xs text-muted">
                  Modalidades: {service.modalitiesUsed.map((m) => MODALITY_LABELS[m]).join(', ')}
                </p>
              )}
              {service.accessTypes.length > 0 && (
                <p className="text-xs text-muted">
                  Acesso: {service.accessTypes.map((a) => ACCESS_TYPE_LABELS[a]).join(', ')}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
