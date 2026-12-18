import type {
  AcademicTitle,
  AccessType,
  AffiliationRole,
  AgeGroup,
  AnvisaStatus,
  CenterType,
  ConditionGroupId,
  EquipmentPurpose,
  LegalNature,
  MacroRegion,
  Modality,
  Pillar,
  Profession,
  ServiceStatus,
  UF,
} from '../schemas/enums';
import { UF_TABLE } from './uf';

// Rótulos pt-BR de todos os enums (SPEC §5.3, D19). Os `Record<Enum, string>` fazem o
// TypeScript acusar na hora se um enum ganhar um valor sem rótulo.

export const MACRO_REGION_LABELS: Record<MacroRegion, string> = {
  Norte: 'Norte',
  Nordeste: 'Nordeste',
  'Centro-Oeste': 'Centro-Oeste',
  Sudeste: 'Sudeste',
  Sul: 'Sul',
};

/** O rótulo da UF é o nome do estado (a sigla é o próprio valor). */
export const UF_LABELS: Record<UF, string> = Object.fromEntries(
  UF_TABLE.map((u) => [u.code, u.name]),
) as Record<UF, string>;

export const CENTER_TYPE_LABELS: Record<CenterType, string> = {
  PUBLIC_ACADEMIC: 'Acadêmico/Público',
  PRIVATE_CLINIC: 'Clínica privada',
  HOSPITAL: 'Hospital',
  INNOVATION_HUB: 'Hub de inovação',
};

export const LEGAL_NATURE_LABELS: Record<LegalNature, string> = {
  PUBLICO: 'Público',
  PRIVADO: 'Privado',
  FILANTROPICO: 'Filantrópico',
  MISTO: 'Misto / Parceria',
};

export const PILLAR_LABELS: Record<Pillar, string> = {
  ASSISTENCIA: 'Assistência clínica',
  PESQUISA: 'Pesquisa científica',
  ENSINO: 'Ensino / Capacitação',
  EXTENSAO: 'Extensão universitária',
  INOVACAO: 'Inovação',
};

export const ACCESS_TYPE_LABELS: Record<AccessType, string> = {
  SUS_GRATUITO: 'SUS',
  PESQUISA_VOLUNTARIOS: 'Projetos de pesquisa (gratuito)',
  PARTICULAR: 'Particular',
  CONVENIO: 'Convênio / Plano de saúde',
  FILANTROPICO_GRATUITO: 'Filantrópico / Gratuito',
};

export const MODALITY_LABELS: Record<Modality, string> = {
  tDCS: 'ETCC / tDCS',
  rTMS: 'EMT / rTMS',
  tACS: 'ETCA / tACS',
  tRNS: 'ETRA / tRNS',
  taVNS: 'tVNS / taVNS',
  FES: 'Est. elétrica periférica / FES',
  'HD-tDCS': 'HD-tDCS',
  iTBS_cTBS: 'iTBS/cTBS',
  Navigated_TMS: 'TMS Neuronavegada',
  tsDCS: 'tsDCS',
  LIFU_tFUS: 'LIFU/tFUS',
  Neurofeedback_EEG: 'Neurofeedback/qEEG',
  fNIRS: 'fNIRS',
  OUTRA: 'Outra',
};

export const ACADEMIC_TITLE_LABELS: Record<AcademicTitle, string> = {
  Graduado: 'Graduado',
  Especialista: 'Especialista',
  Mestre: 'Mestre',
  Doutor: 'Doutor',
  'Pós-Doutor': 'Pós-Doutor',
};

export const PROFESSION_LABELS: Record<Profession, string> = {
  Fisioterapeuta: 'Fisioterapia',
  Médico: 'Medicina',
  Psicólogo: 'Psicologia',
  Fonoaudiólogo: 'Fonoaudiologia',
  'Terapeuta Ocupacional': 'Terapia Ocupacional',
  Enfermeiro: 'Enfermagem',
  'Educador Físico': 'Educação Física',
  'Biomédico/Neurocientista': 'Biomedicina / Neurociência',
  Engenheiro: 'Engenharia',
  Outra: 'Outra',
};

export const AGE_GROUP_LABELS: Record<AgeGroup, string> = {
  CRIANCAS: 'Crianças (0 a 11 anos)',
  ADOLESCENTES: 'Adolescentes (12 a 17 anos)',
  ADULTOS: 'Adultos (18 a 59 anos)',
  IDOSOS: 'Idosos (60 anos ou mais)',
};

export const SERVICE_STATUS_LABELS: Record<ServiceStatus, string> = {
  ATIVO: 'Em funcionamento',
  EM_IMPLANTACAO: 'Em implantação',
  PAUSADO: 'Pausado / Inativo',
};

export const AFFILIATION_ROLE_LABELS: Record<AffiliationRole, string> = {
  Coordenador: 'Coordenador',
  Pesquisador: 'Pesquisador',
  'Clínico Associado': 'Clínico Associado',
};

export const ANVISA_STATUS_LABELS: Record<AnvisaStatus, string> = {
  REGISTRADO: 'Registrado',
  NAO_REGISTRADO: 'Não registrado',
  USO_PESQUISA: 'Uso em pesquisa',
  NAO_INFORMADO: 'Não informado',
};

export const EQUIPMENT_PURPOSE_LABELS: Record<EquipmentPurpose, string> = {
  CLINICAL: 'Clínico',
  RESEARCH: 'Pesquisa',
};

export const CONDITION_GROUP_LABELS: Record<ConditionGroupId, string> = {
  REABILITACAO_NEUROFUNCIONAL: 'Reabilitação neurofuncional',
  SAUDE_MENTAL: 'Saúde mental',
  DOR_CRONICA: 'Dor crônica',
  NEUROPEDIATRIA: 'Neuropediatria',
  COMUNICACAO_DEGLUTICAO: 'Comunicação e deglutição',
  COGNICAO_ENVELHECIMENTO: 'Cognição e envelhecimento',
};
