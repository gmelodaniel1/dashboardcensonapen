import type { CenterDetailDTO, EquipmentRowDTO, ProfessionalRowDTO } from '@/domain/schemas/dtos';
import {
  ACCESS_TYPE_LABELS,
  ANVISA_STATUS_LABELS,
  CENTER_TYPE_LABELS,
  EQUIPMENT_PURPOSE_LABELS,
  LEGAL_NATURE_LABELS,
  MACRO_REGION_LABELS,
  MODALITY_LABELS,
  PILLAR_LABELS,
} from '@/domain/taxonomy/labels';

import { toCsv } from './csv';

// Colunas de cada aba (SPEC §15): cabeçalhos em pt-BR e valores com os RÓTULOS (não os códigos).

export interface Column<T> {
  readonly header: string;
  readonly value: (item: T) => string;
}

const LIST_SEPARATOR = ' | ';
const yesNo = (value: boolean): string => (value ? 'Sim' : 'Não');
const list = (values: readonly string[]): string => values.join(LIST_SEPARATOR);

export const CENTER_COLUMNS: readonly Column<CenterDetailDTO>[] = [
  { header: 'ID', value: (c) => c.id },
  { header: 'Nome', value: (c) => c.name },
  { header: 'Sigla', value: (c) => c.acronym ?? '' },
  { header: 'Instituição', value: (c) => c.institutionName },
  { header: 'Tipo', value: (c) => CENTER_TYPE_LABELS[c.type] },
  { header: 'Natureza', value: (c) => LEGAL_NATURE_LABELS[c.legalNature] },
  { header: 'Pilares', value: (c) => list(c.pillars.map((p) => PILLAR_LABELS[p])) },
  { header: 'Região', value: (c) => MACRO_REGION_LABELS[c.macroRegion] },
  { header: 'UF', value: (c) => c.stateCode },
  { header: 'Cidade', value: (c) => c.city },
  { header: 'Endereço', value: (c) => c.address ?? '' },
  { header: 'Modalidades', value: (c) => list(c.modalities.map((m) => MODALITY_LABELS[m])) },
  {
    header: 'Tipos de acesso',
    value: (c) => list(c.accessTypes.map((a) => ACCESS_TYPE_LABELS[a])),
  },
  { header: 'Nº profissionais', value: (c) => String(c.professionalsCount) },
  { header: 'Unidades de equipamento', value: (c) => String(c.equipmentUnits) },
  { header: 'E-mail', value: (c) => c.contact.email ?? '' },
  { header: 'Telefone', value: (c) => c.contact.phone ?? '' },
  { header: 'Site', value: (c) => c.contact.website ?? '' },
  { header: 'Instagram', value: (c) => c.contact.instagram ?? '' },
  { header: 'Membro verificado', value: (c) => yesNo(c.isVerifiedMember) },
  { header: 'Ano de adesão', value: (c) => (c.joinedYear !== undefined ? String(c.joinedYear) : '') },
];

export const PROFESSIONAL_COLUMNS: readonly Column<ProfessionalRowDTO>[] = [
  { header: 'ID', value: (p) => p.id },
  { header: 'Nome', value: (p) => p.fullName },
  { header: 'Titulação', value: (p) => p.title },
  { header: 'Profissão', value: (p) => p.profession },
  { header: 'Especialidades', value: (p) => list(p.specialties) },
  {
    header: 'Centros (Nome — Papel)',
    value: (p) => list(p.centers.map((c) => `${c.name} — ${c.role}`)),
  },
  { header: 'Lattes', value: (p) => p.lattesUrl ?? '' },
  { header: 'ORCID', value: (p) => p.orcid ?? '' },
];

export const EQUIPMENT_COLUMNS: readonly Column<EquipmentRowDTO>[] = [
  { header: 'ID', value: (e) => e.id },
  { header: 'Equipamento', value: (e) => e.name },
  { header: 'Fabricante', value: (e) => e.manufacturer },
  { header: 'Modalidades', value: (e) => list(e.modalities.map((m) => MODALITY_LABELS[m])) },
  { header: 'Quantidade', value: (e) => String(e.quantity) },
  { header: 'ANVISA', value: (e) => ANVISA_STATUS_LABELS[e.anvisaStatus] },
  { header: 'Finalidade', value: (e) => list(e.purposes.map((p) => EQUIPMENT_PURPOSE_LABELS[p])) },
  { header: 'Centro', value: (e) => e.center.name },
  { header: 'Cidade', value: (e) => e.center.city },
  { header: 'UF', value: (e) => e.center.stateCode },
];

function csvFor<T>(columns: readonly Column<T>[], items: readonly T[]): string {
  return toCsv(
    columns.map((c) => c.header),
    items.map((item) => columns.map((c) => c.value(item))),
  );
}

export const centersToCsv = (items: readonly CenterDetailDTO[]): string =>
  csvFor(CENTER_COLUMNS, items);
export const professionalsToCsv = (items: readonly ProfessionalRowDTO[]): string =>
  csvFor(PROFESSIONAL_COLUMNS, items);
export const equipmentsToCsv = (items: readonly EquipmentRowDTO[]): string =>
  csvFor(EQUIPMENT_COLUMNS, items);
