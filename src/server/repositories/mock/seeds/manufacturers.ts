import type { Modality } from '@/domain/schemas/enums';

export interface EquipmentModelSeed {
  readonly name: string;
  readonly manufacturer: string;
  readonly modalities: readonly Modality[];
  /** Peso no sorteio (equipamentos de tDCS são muito mais comuns que LIFU). */
  readonly weight: number;
}

const m = (
  name: string,
  manufacturer: string,
  modalities: readonly Modality[],
  weight: number,
): EquipmentModelSeed => ({ name, manufacturer, modalities, weight });

/**
 * Catálogo FICTÍCIO de modelos e fabricantes (D8): nenhuma marca real.
 * Os nomes lembram o domínio (neuro, pulso, córtex) mas não correspondem a produtos existentes.
 */
export const EQUIPMENT_MODELS: readonly EquipmentModelSeed[] = [
  m('NeuroStim DC-1', 'Neurotec Dispositivos', ['tDCS'], 10),
  m('NeuroStim DC-2 Plus', 'Neurotec Dispositivos', ['tDCS'], 6),
  m('Polaris M8', 'Polaris Médica', ['tDCS', 'tACS', 'tRNS'], 6),
  m('CorticoLink HD-4', 'CorticoSystems', ['HD-tDCS', 'tDCS'], 4),
  m('MagPulse R30', 'MagnaPulso Ltda.', ['rTMS', 'iTBS_cTBS'], 6),
  m('MagPulse R50 Nav', 'MagnaPulso Ltda.', ['rTMS', 'Navigated_TMS'], 3),
  m('TBS Pro-X', 'MagnaPulso Ltda.', ['iTBS_cTBS'], 3),
  m('Equilíbrio tACS-2', 'Equilibra Tecnologias', ['tACS'], 3),
  m('VagoTouch V2', 'Vagotech', ['taVNS'], 2),
  m('SpinalWave S1', 'BioFlux', ['tsDCS'], 2),
  m('MotoFES 600', 'BioFlux', ['FES'], 5),
  m('SonarFocus L1', 'Sonaris', ['LIFU_tFUS'], 1),
  m('CerebroEEG 32', 'NeuroLab Instrumentos', ['Neurofeedback_EEG'], 4),
  m('NIRSight 16', 'NeuroLab Instrumentos', ['fNIRS'], 2),
  m('Estimula Tri-Mod', 'Equilibra Tecnologias', ['tDCS', 'tACS'], 3),
  m('NeuroPulso Kids', 'Polaris Médica', ['tDCS'], 2),
];
