'use client';

import { useRef, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import type { CenterDetailDTO } from '@/domain/schemas/dtos';
import {
  ACCESS_TYPE_LABELS,
  AGE_GROUP_LABELS,
  MODALITY_LABELS,
  PROFESSION_LABELS,
} from '@/domain/taxonomy/labels';
import { formatDate } from '@/lib/format';
import { useCenterDrawer } from '@/lib/url-state';

import { CenterNotFound } from './CenterNotFound';
import { DrawerHeader } from './DrawerHeader';
import { EquipmentSection } from './EquipmentSection';
import { LocationContact } from './LocationContact';
import { EmptyNote, Section } from './Section';
import { ServicesSection } from './ServicesSection';
import { TeamSection } from './TeamSection';

interface CenterDrawerProps {
  /** Detalhe do centro de `center=` (ou `null` se o id não existe / não há `center`). */
  detail: CenterDetailDTO | null;
}

function CenterBody({ detail }: { detail: CenterDetailDTO }) {
  return (
    <>
      <DrawerHeader detail={detail} />
      <LocationContact detail={detail} />
      <Section title="Técnicas de neuromodulação">
        {detail.modalities.length === 0 ? (
          <EmptyNote>Nenhuma técnica informada.</EmptyNote>
        ) : (
          <p className="flex flex-wrap gap-1.5">
            {detail.modalities.map((modality) => (
              <Badge key={modality} variant="outline">
                {MODALITY_LABELS[modality]}
              </Badge>
            ))}
          </p>
        )}
      </Section>
      {detail.accessTypes.length > 0 && (
        <Section title="Formas de acesso">
          <p className="flex flex-wrap gap-1.5">
            {detail.accessTypes.map((access) => (
              <Badge key={access} variant="secondary">
                {ACCESS_TYPE_LABELS[access]}
              </Badge>
            ))}
          </p>
        </Section>
      )}
      {detail.ageGroups && detail.ageGroups.length > 0 && (
        <Section title="Faixas etárias atendidas">
          <p className="flex flex-wrap gap-1.5">
            {detail.ageGroups.map((group) => (
              <Badge key={group} variant="outline">
                {AGE_GROUP_LABELS[group]}
              </Badge>
            ))}
          </p>
        </Section>
      )}
      {detail.team.length > 0 ? (
        <TeamSection team={detail.team} />
      ) : (
        <Section title="Equipe e profissões">
          <p className="font-mono text-xs text-muted">
            {detail.professionalsCount}{' '}
            {detail.professionalsCount === 1 ? 'aplicador' : 'aplicadores'}
            {' · '}
            {detail.equipmentUnits}{' '}
            {detail.equipmentUnits === 1 ? 'equipamento' : 'equipamentos'}
          </p>
          {detail.professions && detail.professions.length > 0 && (
            <p className="mt-1.5 flex flex-wrap gap-1.5">
              {detail.professions.map((prof) => (
                <Badge key={prof} variant="secondary">
                  {PROFESSION_LABELS[prof]}
                </Badge>
              ))}
            </p>
          )}
        </Section>
      )}
      {detail.equipments.length > 0 && <EquipmentSection equipments={detail.equipments} />}
      {detail.services.length > 0 ? (
        <ServicesSection services={detail.services} />
      ) : (
        detail.conditions &&
        detail.conditions.length > 0 && (
          <Section title="Condições atendidas">
            <p className="flex flex-wrap gap-1.5">
              {detail.conditions.map((cond) => (
                <Badge key={cond.id} variant="outline">
                  {cond.label}
                </Badge>
              ))}
            </p>
          </Section>
        )
      )}
      <p className="border-t border-border pt-3 text-xs text-muted">
        Atualizado em {formatDate(detail.updatedAt)}
      </p>
    </>
  );
}

/**
 * Drawer do centro (SPEC §14.3): abre quando `center` está na URL. Fechar (×, Esc ou "Voltar" do
 * navegador) remove o param. O foco fica preso no painel e volta ao elemento de origem ao fechar
 * (comportamento do Radix).
 */
export function CenterDrawer({ detail }: CenterDrawerProps) {
  const { centerId, close } = useCenterDrawer();

  // Ao fechar, a URL perde `center` e o servidor passa `detail = null`; guardamos o último detalhe
  // para o painel não piscar "Centro não encontrado" durante a animação de saída.
  const [lastDetail, setLastDetail] = useState(detail);
  if (detail !== null && detail !== lastDetail) setLastDetail(detail);
  const content = centerId === null ? lastDetail : detail;

  // O Radix só devolve o foco ao `Trigger`; aqui o drawer abre pela URL, então guardamos o elemento
  // que tinha o foco (linha da tabela, ponto do mapa…) e o refocalizamos ao fechar.
  const origin = useRef<HTMLElement | null>(null);

  return (
    <Sheet
      open={centerId !== null}
      onOpenChange={(open) => {
        if (!open) void close();
      }}
    >
      <SheetContent
        side="right"
        aria-describedby={undefined}
        onOpenAutoFocus={() => {
          // O Radix pode abrir/fechar mais de uma vez seguida; só vale um foco válido (não o `body`).
          const active = document.activeElement;
          if (active instanceof HTMLElement && active !== document.body) origin.current = active;
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (origin.current?.isConnected) origin.current.focus();
        }}
      >
        {content === null ? <CenterNotFound /> : <CenterBody detail={content} />}
      </SheetContent>
    </Sheet>
  );
}
