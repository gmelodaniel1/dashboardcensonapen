import type { MacroRegion, UF } from '../schemas/enums';

export interface UfInfo {
  readonly code: UF;
  /** Código numérico da UF no IBGE (os 2 primeiros dígitos do código de município). */
  readonly ibgeCode: number;
  readonly name: string;
  readonly region: MacroRegion;
  /** `true` = no mapa do Brasil o rótulo vai numa caixa lateral (UF pequena). SPEC §5.1. */
  readonly callout: boolean;
}

const uf = (
  code: UF,
  ibgeCode: number,
  name: string,
  region: MacroRegion,
  callout = false,
): UfInfo => ({ code, ibgeCode, name, region, callout });

/** As 27 UFs, na mesma ordem do enum `UF`. Regiões conforme o IBGE. */
export const UF_TABLE: readonly UfInfo[] = [
  uf('AC', 12, 'Acre', 'Norte'),
  uf('AL', 27, 'Alagoas', 'Nordeste', true),
  uf('AP', 16, 'Amapá', 'Norte'),
  uf('AM', 13, 'Amazonas', 'Norte'),
  uf('BA', 29, 'Bahia', 'Nordeste'),
  uf('CE', 23, 'Ceará', 'Nordeste'),
  uf('DF', 53, 'Distrito Federal', 'Centro-Oeste', true),
  uf('ES', 32, 'Espírito Santo', 'Sudeste', true),
  uf('GO', 52, 'Goiás', 'Centro-Oeste'),
  uf('MA', 21, 'Maranhão', 'Nordeste'),
  uf('MT', 51, 'Mato Grosso', 'Centro-Oeste'),
  uf('MS', 50, 'Mato Grosso do Sul', 'Centro-Oeste'),
  uf('MG', 31, 'Minas Gerais', 'Sudeste'),
  uf('PA', 15, 'Pará', 'Norte'),
  uf('PB', 25, 'Paraíba', 'Nordeste', true),
  uf('PR', 41, 'Paraná', 'Sul'),
  uf('PE', 26, 'Pernambuco', 'Nordeste', true),
  uf('PI', 22, 'Piauí', 'Nordeste'),
  uf('RJ', 33, 'Rio de Janeiro', 'Sudeste', true),
  uf('RN', 24, 'Rio Grande do Norte', 'Nordeste', true),
  uf('RS', 43, 'Rio Grande do Sul', 'Sul'),
  uf('RO', 11, 'Rondônia', 'Norte'),
  uf('RR', 14, 'Roraima', 'Norte'),
  uf('SC', 42, 'Santa Catarina', 'Sul'),
  uf('SP', 35, 'São Paulo', 'Sudeste'),
  uf('SE', 28, 'Sergipe', 'Nordeste', true),
  uf('TO', 17, 'Tocantins', 'Norte'),
];

const BY_CODE: ReadonlyMap<UF, UfInfo> = new Map(UF_TABLE.map((u) => [u.code, u]));
const BY_IBGE: ReadonlyMap<number, UF> = new Map(UF_TABLE.map((u) => [u.ibgeCode, u.code]));

/** Informações da UF. Lança se `code` não estiver na tabela (impossível para um valor de `UF`). */
export function ufInfo(code: UF): UfInfo {
  const info = BY_CODE.get(code);
  if (info === undefined) throw new Error(`UF desconhecida: ${code}`);
  return info;
}

export function regionOf(code: UF): MacroRegion {
  return ufInfo(code).region;
}

/** UFs da região, na ordem do enum `UF`. */
export function ufsOf(region: MacroRegion): UF[] {
  return UF_TABLE.filter((u) => u.region === region).map((u) => u.code);
}

export function ufByIbgeCode(ibgeCode: number): UF | undefined {
  return BY_IBGE.get(ibgeCode);
}
