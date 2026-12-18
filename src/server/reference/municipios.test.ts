import { describe, expect, it } from 'vitest';

import { miniDataset } from '../../../test/fixtures/mini-dataset';
import { UF } from '@/domain/schemas/enums';
import { ufByIbgeCode } from '@/domain/taxonomy/uf';
import { normalizeText } from '@/domain/text';

import rawMunicipios from './ibge-municipios.json';
import {
  getMunicipio,
  resolveMunicipio,
  resolveMunicipioCoords,
  type MunicipalityResolver,
} from './municipios';

describe('ibge-municipios.json', () => {
  it('tem ~5.570 municípios', () => {
    expect(rawMunicipios.length).toBeGreaterThanOrEqual(5560);
    expect(rawMunicipios.length).toBeLessThanOrEqual(5580);
  });

  it('todo item tem cod de 7 dígitos, nome e UF válida; cod é único', () => {
    const seen = new Set<string>();
    for (const m of rawMunicipios) {
      expect(m.cod).toMatch(/^\d{7}$/);
      expect(m.nome.trim().length).toBeGreaterThan(0);
      expect(UF.safeParse(m.uf).success, `${m.cod} UF ${m.uf}`).toBe(true);
      expect(seen.has(m.cod), `cod duplicado ${m.cod}`).toBe(false);
      seen.add(m.cod);
    }
  });

  it('o prefixo de cada cod bate com o ibgeCode da UF (taxonomia do T03)', () => {
    for (const m of rawMunicipios) {
      expect(ufByIbgeCode(Number(m.cod.slice(0, 2))), m.cod).toBe(m.uf);
    }
  });

  it('as 27 UFs têm municípios', () => {
    expect(new Set(rawMunicipios.map((m) => m.uf)).size).toBe(27);
  });

  it('os códigos IBGE do mini-dataset existem, com o mesmo nome e UF do centro', () => {
    for (const c of miniDataset.centers) {
      const m = getMunicipio(c.location.cityIbgeCode);
      expect(m, `${c.id} ${c.location.cityIbgeCode}`).toBeDefined();
      expect(normalizeText(m?.nome ?? '')).toBe(normalizeText(c.location.city));
      expect(m?.uf).toBe(c.location.stateCode);
    }
  });
});

describe('resolveMunicipio', () => {
  it('resolve ignorando acento e caixa', () => {
    expect(resolveMunicipio('sao paulo', 'SP')).toBe('3550308');
    expect(resolveMunicipio('Recife', 'PE')).toBe('2611606');
    expect(resolveMunicipio('  BRASÍLIA ', 'DF')).toBe('5300108');
  });

  it('homônimos em UFs diferentes resolvem para códigos diferentes', () => {
    const to = resolveMunicipio('Palmas', 'TO');
    const pr = resolveMunicipio('Palmas', 'PR');
    expect(to).toBe('1721000');
    expect(pr).toBe('4117602');
    expect(to).not.toBe(pr);
    const a = resolveMunicipio('Bom Jesus', 'PI');
    const b = resolveMunicipio('Bom Jesus', 'RS');
    expect(a).toBeDefined();
    expect(b).toBeDefined();
    expect(a).not.toBe(b);
  });

  it('cidade que não existe na UF, ou nome inexistente → undefined', () => {
    expect(resolveMunicipio('Recife', 'SP')).toBeUndefined();
    expect(resolveMunicipio('Xyzlândia', 'PE')).toBeUndefined();
    expect(resolveMunicipio('', 'PE')).toBeUndefined();
  });

  it("tolera apóstrofo e hífen ('Santa Bárbara d'Oeste')", () => {
    const cod = resolveMunicipio('santa barbara d oeste', 'SP');
    expect(cod).toBeDefined();
    expect(getMunicipio(cod ?? '')?.nome).toBe("Santa Bárbara d'Oeste");
    expect(resolveMunicipio("Santa Bárbara d'Oeste", 'SP')).toBe(cod);
  });

  it('satisfaz o tipo MunicipalityResolver', () => {
    const resolver: MunicipalityResolver = resolveMunicipio;
    expect(resolver('Recife', 'PE')).toBe('2611606');
  });
});

describe('getMunicipio', () => {
  it('devolve o município pelo código', () => {
    expect(getMunicipio('2611606')).toEqual({ cod: '2611606', nome: 'Recife', uf: 'PE' });
  });

  it('código inexistente ou mal formado → undefined', () => {
    expect(getMunicipio('9999999')).toBeUndefined();
    expect(getMunicipio('abc')).toBeUndefined();
  });
});

describe('resolveMunicipioCoords', () => {
  it('devolve centroides válidos no Brasil para municípios conhecidos e undefined para inexistentes', () => {
    const recife = resolveMunicipioCoords('2611606');
    expect(recife).toBeDefined();
    expect(recife?.lat).toBeGreaterThan(-34);
    expect(recife?.lat).toBeLessThan(6);
    expect(recife?.lng).toBeGreaterThan(-74);
    expect(recife?.lng).toBeLessThan(-28);

    const sp = resolveMunicipioCoords('3550308');
    expect(sp).toBeDefined();
    expect(sp?.lat).toBeLessThan(-20);

    expect(resolveMunicipioCoords('0000000')).toBeUndefined();
  });
});
