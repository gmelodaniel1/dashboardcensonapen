'use client';

import type { MapDTO } from '@/domain/schemas/dtos';
import { pluralize } from '@/lib/format';

type Municipality = NonNullable<MapDTO['focus']>['municipalities'][number];

const MAX_LISTED = 5;

interface MunicipalityCardProps {
  name: string;
  /** `undefined`: município da malha sem nenhum centro no escopo. */
  data: Municipality | undefined;
  onOpenCenter: (id: string) => void;
}

/** Cartão do município (SPEC §14.6): os 3 números e os centros (até 5 + "e mais n"). */
export function MunicipalityCard({ name, data, onOpenCenter }: MunicipalityCardProps) {
  const listed = data?.centerList.slice(0, MAX_LISTED) ?? [];
  const hidden = (data?.centerList.length ?? 0) - listed.length;

  return (
    <div
      role="status"
      aria-label={`Resumo de ${name}`}
      className="w-72 rounded-lg border border-border bg-card p-3 text-sm shadow-lg"
    >
      <p className="font-semibold text-navy-950">{name}</p>
      {data === undefined ? (
        <p className="mt-1 text-xs text-muted">Nenhum centro mapeado</p>
      ) : (
        <>
          <p className="mt-1 font-medium text-navy-950">{pluralize(data.centers, 'centro')}</p>
          <p className="text-xs text-muted">
            {pluralize(data.professionals, 'profissional', 'profissionais')} ·{' '}
            {pluralize(data.equipmentUnits, 'equipamento')}
          </p>
          <hr className="my-2 border-border" />
          <ul className="flex flex-col gap-0.5">
            {listed.map((center) => (
              <li key={center.id}>
                <button
                  type="button"
                  onClick={() => onOpenCenter(center.id)}
                  className="text-left text-xs text-navy-800 underline-offset-2 hover:underline"
                >
                  {center.acronym ? `${center.name} (${center.acronym})` : center.name}
                </button>
              </li>
            ))}
          </ul>
          {hidden > 0 && <p className="mt-1 text-xs text-muted">e mais {hidden}</p>}
        </>
      )}
    </div>
  );
}
