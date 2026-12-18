import { ExternalLink } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import type { CenterDetailDTO } from '@/domain/schemas/dtos';

import { EmptyNote, Section } from './Section';

const linkClass =
  'inline-flex items-center gap-1 text-xs text-navy-800 underline-offset-2 hover:underline';

/** Equipe, na ordem recebida (Coordenador > Pesquisador > Clínico, depois por nome). */
export function TeamSection({ team }: { team: CenterDetailDTO['team'] }) {
  return (
    <Section title="Equipe">
      {team.length === 0 ? (
        <EmptyNote>Nenhum profissional cadastrado.</EmptyNote>
      ) : (
        <ul className="flex flex-col gap-3">
          {team.map((member) => (
            <li key={member.professionalId} className="flex flex-col gap-0.5">
              <p className="flex flex-wrap items-center gap-2 text-sm">
                <span className="font-medium text-navy-950">{member.fullName}</span>
                <Badge variant={member.role === 'Coordenador' ? 'default' : 'secondary'}>
                  {member.role}
                </Badge>
              </p>
              <p className="text-xs text-muted">
                {member.title} · {member.profession}
                {member.specialties.length > 0 && ` · ${member.specialties.join(', ')}`}
              </p>
              {(member.lattesUrl || member.orcid) && (
                <p className="flex gap-3">
                  {member.lattesUrl && (
                    <a
                      href={member.lattesUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Currículo Lattes de ${member.fullName}`}
                      className={linkClass}
                    >
                      Lattes
                      <ExternalLink className="size-3" aria-hidden="true" />
                    </a>
                  )}
                  {member.orcid && (
                    <a
                      href={`https://orcid.org/${member.orcid}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`ORCID de ${member.fullName}`}
                      className={linkClass}
                    >
                      ORCID
                      <ExternalLink className="size-3" aria-hidden="true" />
                    </a>
                  )}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
