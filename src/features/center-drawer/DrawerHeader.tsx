import { BadgeCheck } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import type { CenterDetailDTO } from '@/domain/schemas/dtos';
import type { Pillar } from '@/domain/schemas/enums';
import {
  CENTER_TYPE_LABELS,
  LEGAL_NATURE_LABELS,
  PILLAR_LABELS,
  SERVICE_STATUS_LABELS,
} from '@/domain/taxonomy/labels';

const PILLAR_VARIANT = {
  ASSISTENCIA: 'assistencia',
  PESQUISA: 'pesquisa',
  ENSINO: 'ensino',
  EXTENSAO: 'extensao',
  INOVACAO: 'inovacao',
} as const satisfies Record<Pillar, string>;

/** Cabeçalho: nome (título do diálogo), sigla, instituição, badges e pilares. */
export function DrawerHeader({ detail }: { detail: CenterDetailDTO }) {
  const showNature = !(
    detail.type === 'PUBLIC_ACADEMIC' && detail.legalNature === 'PUBLICO'
  );
  return (
    <SheetHeader className="sticky -top-4 z-10 -mx-4 -mt-4 gap-2 border-b border-border bg-card px-4 pt-4 pb-3">
      <SheetTitle className="font-serif">{detail.name}</SheetTitle>
      <SheetDescription>
        {detail.acronym && (
          <span className="mr-2 font-semibold text-navy-950">{detail.acronym}</span>
        )}
        {detail.institutionName}
      </SheetDescription>
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant="secondary">{CENTER_TYPE_LABELS[detail.type]}</Badge>
        {showNature && <Badge variant="secondary">{LEGAL_NATURE_LABELS[detail.legalNature]}</Badge>}
        {detail.status && (
          <Badge variant="outline">{SERVICE_STATUS_LABELS[detail.status]}</Badge>
        )}
        {detail.isVerifiedMember && (
          <Badge variant="default" className="gap-1">
            <BadgeCheck className="size-3" aria-hidden="true" />
            Rede NAPeN
          </Badge>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {detail.pillars.map((pillar) => (
          <Badge key={pillar} variant={PILLAR_VARIANT[pillar]}>
            {PILLAR_LABELS[pillar]}
          </Badge>
        ))}
      </div>
    </SheetHeader>
  );
}
