import { AtSign, Globe, Mail, MapPin, Phone } from 'lucide-react';
import type { ReactNode } from 'react';

import type { CenterDetailDTO } from '@/domain/schemas/dtos';

import { Section } from './Section';

const linkClass = 'text-navy-800 underline-offset-2 hover:underline';

function Row({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-start gap-2 text-sm">
      <span aria-hidden="true" className="mt-0.5 text-muted [&_svg]:size-4">
        {icon}
      </span>
      <span className="min-w-0 break-words">{children}</span>
    </li>
  );
}

/** `https://site.org/x/` → `site.org/x` (só para exibir). */
const displayUrl = (url: string): string => url.replace(/^https?:\/\//, '').replace(/\/$/, '');

/** Endereço e contatos. Campos ausentes são omitidos (sem rótulo vazio). */
export function LocationContact({ detail }: { detail: CenterDetailDTO }) {
  const { address, cep, city, stateCode, contact } = detail;
  const phoneHref = contact.phone ? `tel:${contact.phone.replace(/[^\d+]/g, '')}` : undefined;
  const handle = contact.instagram?.replace(/^@/, '');

  return (
    <Section title="Localização e contato">
      <ul className="flex flex-col gap-2">
        <Row icon={<MapPin />}>
          {address && (
            <>
              {address}
              <br />
            </>
          )}
          {city}/{stateCode}
          {cep ? ` · CEP ${cep}` : ''}
        </Row>
        {contact.email && (
          <Row icon={<Mail />}>
            <a href={`mailto:${contact.email}`} className={linkClass}>
              {contact.email}
            </a>
          </Row>
        )}
        {contact.phone && phoneHref && (
          <Row icon={<Phone />}>
            <a href={phoneHref} className={linkClass}>
              {contact.phone}
            </a>
          </Row>
        )}
        {contact.website && (
          <Row icon={<Globe />}>
            <a
              href={contact.website}
              target="_blank"
              rel="noopener noreferrer"
              className={linkClass}
            >
              {displayUrl(contact.website)}
            </a>
          </Row>
        )}
        {contact.instagram && handle && (
          <Row icon={<AtSign />}>
            <a
              href={`https://www.instagram.com/${handle}`}
              target="_blank"
              rel="noopener noreferrer"
              className={linkClass}
            >
              {contact.instagram}
            </a>
          </Row>
        )}
      </ul>
    </Section>
  );
}
