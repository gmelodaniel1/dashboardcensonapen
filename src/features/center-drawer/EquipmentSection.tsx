import { Badge } from '@/components/ui/badge';
import type { CenterDetailDTO } from '@/domain/schemas/dtos';
import {
  ANVISA_STATUS_LABELS,
  EQUIPMENT_PURPOSE_LABELS,
  MODALITY_LABELS,
} from '@/domain/taxonomy/labels';
import { formatNumber } from '@/lib/format';

import { EmptyNote, Section } from './Section';

export function EquipmentSection({ equipments }: { equipments: CenterDetailDTO['equipments'] }) {
  return (
    <Section title="Equipamentos">
      {equipments.length === 0 ? (
        <EmptyNote>Nenhum equipamento cadastrado.</EmptyNote>
      ) : (
        <ul className="flex flex-col gap-3">
          {equipments.map((equipment) => (
            <li key={equipment.id} className="flex flex-col gap-1">
              <p className="flex flex-wrap items-center gap-2 text-sm">
                <span className="font-medium text-navy-950">{equipment.name}</span>
                {equipment.quantity === 0 ? (
                  <Badge variant="secondary">Indisponível</Badge>
                ) : (
                  <span className="text-xs text-muted">{formatNumber(equipment.quantity)} un.</span>
                )}
              </p>
              <p className="text-xs text-muted">{equipment.manufacturer}</p>
              <p className="flex flex-wrap gap-1">
                {equipment.modalities.map((m) => (
                  <Badge key={m} variant="outline">
                    {MODALITY_LABELS[m]}
                  </Badge>
                ))}
                <Badge variant="secondary">
                  ANVISA: {ANVISA_STATUS_LABELS[equipment.anvisaStatus]}
                </Badge>
              </p>
              <p className="text-xs text-muted">
                Finalidade: {equipment.purposes.map((p) => EQUIPMENT_PURPOSE_LABELS[p]).join(', ')}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
