import { z } from 'zod';

// Enums do domínio (SPEC §4). A ordem dos valores é significativa: facetas, gráficos e
// ordenações derivadas usam a ordem declarada aqui.

export const MacroRegion = z.enum(['Norte', 'Nordeste', 'Centro-Oeste', 'Sudeste', 'Sul']);
export type MacroRegion = z.infer<typeof MacroRegion>;

export const UF = z.enum([
  'AC',
  'AL',
  'AP',
  'AM',
  'BA',
  'CE',
  'DF',
  'ES',
  'GO',
  'MA',
  'MT',
  'MS',
  'MG',
  'PA',
  'PB',
  'PR',
  'PE',
  'PI',
  'RJ',
  'RN',
  'RS',
  'RO',
  'RR',
  'SC',
  'SP',
  'SE',
  'TO',
]);
export type UF = z.infer<typeof UF>;

export const CenterType = z.enum([
  'PUBLIC_ACADEMIC',
  'PRIVATE_CLINIC',
  'HOSPITAL',
  'INNOVATION_HUB',
]);
export type CenterType = z.infer<typeof CenterType>;

export const LegalNature = z.enum(['PUBLICO', 'PRIVADO', 'FILANTROPICO', 'MISTO']);
export type LegalNature = z.infer<typeof LegalNature>;

export const Pillar = z.enum(['ASSISTENCIA', 'PESQUISA', 'ENSINO', 'EXTENSAO', 'INOVACAO']);
export type Pillar = z.infer<typeof Pillar>;

export const AccessType = z.enum([
  'SUS_GRATUITO',
  'PESQUISA_VOLUNTARIOS',
  'PARTICULAR',
  'CONVENIO',
  'FILANTROPICO_GRATUITO',
]);
export type AccessType = z.infer<typeof AccessType>;

export const Modality = z.enum([
  'tDCS',
  'rTMS',
  'tACS',
  'tRNS',
  'taVNS',
  'FES',
  'HD-tDCS',
  'iTBS_cTBS',
  'Navigated_TMS',
  'tsDCS',
  'LIFU_tFUS',
  'Neurofeedback_EEG',
  'fNIRS',
  'OUTRA',
]);
export type Modality = z.infer<typeof Modality>;

export const AcademicTitle = z.enum(['Graduado', 'Especialista', 'Mestre', 'Doutor', 'Pós-Doutor']);
export type AcademicTitle = z.infer<typeof AcademicTitle>;

export const Profession = z.enum([
  'Fisioterapeuta',
  'Médico',
  'Psicólogo',
  'Fonoaudiólogo',
  'Terapeuta Ocupacional',
  'Enfermeiro',
  'Educador Físico',
  'Biomédico/Neurocientista',
  'Engenheiro',
  'Outra',
]);
export type Profession = z.infer<typeof Profession>;

export const AgeGroup = z.enum(['CRIANCAS', 'ADOLESCENTES', 'ADULTOS', 'IDOSOS']);
export type AgeGroup = z.infer<typeof AgeGroup>;

export const ServiceStatus = z.enum(['ATIVO', 'EM_IMPLANTACAO', 'PAUSADO']);
export type ServiceStatus = z.infer<typeof ServiceStatus>;

export const AffiliationRole = z.enum(['Coordenador', 'Pesquisador', 'Clínico Associado']);
export type AffiliationRole = z.infer<typeof AffiliationRole>;

export const AnvisaStatus = z.enum([
  'REGISTRADO',
  'NAO_REGISTRADO',
  'USO_PESQUISA',
  'NAO_INFORMADO',
]);
export type AnvisaStatus = z.infer<typeof AnvisaStatus>;

export const EquipmentPurpose = z.enum(['CLINICAL', 'RESEARCH']);
export type EquipmentPurpose = z.infer<typeof EquipmentPurpose>;

export const ConditionGroupId = z.enum([
  'REABILITACAO_NEUROFUNCIONAL',
  'SAUDE_MENTAL',
  'DOR_CRONICA',
  'NEUROPEDIATRIA',
  'COMUNICACAO_DEGLUTICAO',
  'COGNICAO_ENVELHECIMENTO',
]);
export type ConditionGroupId = z.infer<typeof ConditionGroupId>;
