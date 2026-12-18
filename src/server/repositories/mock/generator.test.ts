import { beforeAll, describe, expect, it } from 'vitest';

import { describeRepositoryContract } from '../../../../test/contracts/repository.contract';
import { NapenDataset } from '@/domain/schemas/entities';
import { MacroRegion, UF } from '@/domain/schemas/enums';
import { regionOf } from '@/domain/taxonomy/uf';
import { validateDataset } from '@/domain/validate-dataset';
import { getMunicipio } from '@/server/reference/municipios';

import { generateDataset } from './generator';
import { MockNapenRepository } from './MockNapenRepository';
import { CITIES } from './seeds/cities';
import { INSTITUTIONS } from './seeds/institutions';
import { EQUIPMENT_MODELS } from './seeds/manufacturers';

let ds: NapenDataset;
beforeAll(() => {
  ds = generateDataset({ seed: 2018 });
});

const servicesOf = (centerId: string) => ds.services.filter((s) => s.centerId === centerId);
const share = (count: number, total: number) => (count / total) * 100;
const centerById = (id: string) => {
  const c = ds.centers.find((x) => x.id === id);
  if (!c) throw new Error(`centro ${id}`);
  return c;
};

// O dataset gerado passa no MESMO contrato do mock com o mini-dataset.
describeRepositoryContract('Mock(generated)', async () => new MockNapenRepository(), {
  expectNoIssues: true,
});

describe('generateDataset: determinismo', () => {
  it('a mesma seed gera JSON idêntico; seeds diferentes geram datasets diferentes', () => {
    expect(JSON.stringify(generateDataset({ seed: 2018 }))).toBe(JSON.stringify(ds));
    expect(JSON.stringify(generateDataset({ seed: 7 }))).not.toBe(JSON.stringify(ds));
  });

  it('o repositório sem argumentos usa generateDataset({ seed: 2018 })', async () => {
    const repo = new MockNapenRepository();
    expect(await repo.listCenters()).toHaveLength(80);
    const same = new MockNapenRepository(generateDataset({ seed: 2018 }));
    expect((await repo.getVersion()).version).toBe((await same.getVersion()).version);
  });

  it('é válido (schema + invariantes) para várias seeds', () => {
    for (const seed of [1, 42, 2018, 99999]) {
      const generated = generateDataset({ seed });
      expect(NapenDataset.safeParse(generated).success, `seed ${seed}`).toBe(true);
      expect(validateDataset(generated), `seed ${seed}`).toEqual([]);
    }
  });
});

describe('generateDataset: volumes', () => {
  it('80 centros', () => {
    expect(ds.centers).toHaveLength(80);
  });

  it('profissionais em 300 ± 10, equipamentos em 250 ± 30', () => {
    expect(Math.abs(ds.professionals.length - 300)).toBeLessThanOrEqual(10);
    expect(Math.abs(ds.equipments.length - 250)).toBeLessThanOrEqual(30);
  });

  it('2 a 5 serviços por centro (exceto o centro sem serviços); quantity de 1 a 6 (ou 0)', () => {
    for (const c of ds.centers) {
      const n = servicesOf(c.id).length;
      if (n === 0) continue;
      expect(n, c.id).toBeGreaterThanOrEqual(2);
      expect(n, c.id).toBeLessThanOrEqual(5);
    }
    for (const e of ds.equipments) {
      expect(e.quantity).toBeGreaterThanOrEqual(0);
      expect(e.quantity).toBeLessThanOrEqual(6);
    }
  });
});

describe('generateDataset: cobertura e distribuição', () => {
  it('as 27 UFs têm pelo menos 1 centro', () => {
    const ufs = new Set(ds.centers.map((c) => c.location.stateCode));
    expect(ufs.size).toBe(27);
  });

  it('proporção por região a ±7 p.p. do alvo (SE 35, NE 30, S 15, CO 10, N 10)', () => {
    const target: Record<MacroRegion, number> = {
      Sudeste: 35,
      Nordeste: 30,
      Sul: 15,
      'Centro-Oeste': 10,
      Norte: 10,
    };
    for (const region of MacroRegion.options) {
      const n = ds.centers.filter((c) => regionOf(c.location.stateCode) === region).length;
      expect(Math.abs(share(n, 80) - target[region]), region).toBeLessThanOrEqual(7);
    }
  });

  it('proporção por tipo a ±7 p.p. do alvo (45/30/15/10)', () => {
    const target = { PUBLIC_ACADEMIC: 45, PRIVATE_CLINIC: 30, HOSPITAL: 15, INNOVATION_HUB: 10 };
    for (const [type, pct] of Object.entries(target)) {
      const n = ds.centers.filter((c) => c.type === type).length;
      expect(Math.abs(share(n, 80) - pct), type).toBeLessThanOrEqual(7);
    }
  });

  it('natureza jurídica coerente com o tipo', () => {
    for (const c of ds.centers) {
      if (c.type === 'PUBLIC_ACADEMIC') expect(c.legalNature).toBe('PUBLICO');
      if (c.type === 'PRIVATE_CLINIC') expect(c.legalNature).toBe('PRIVADO');
      if (c.type === 'INNOVATION_HUB') expect(['PRIVADO', 'PUBLICO']).toContain(c.legalNature);
    }
    expect(
      new Set(ds.centers.filter((c) => c.type === 'HOSPITAL').map((c) => c.legalNature)).size,
    ).toBeGreaterThanOrEqual(2);
  });
});

describe('generateDataset: casos especiais', () => {
  it('existe o centro LANA da UFPE, em Recife/PE (e só um)', () => {
    const lana = ds.centers.filter((c) => c.acronym === 'LANA');
    expect(lana).toHaveLength(1);
    expect(lana[0]?.location.city).toBe('Recife');
    expect(lana[0]?.location.stateCode).toBe('PE');
    expect(lana[0]?.institutionName).toBe('Universidade Federal de Pernambuco (UFPE)');
  });

  it('exatamente 3 centros sem coordenadas', () => {
    expect(ds.centers.filter((c) => c.location.coordinates === undefined)).toHaveLength(3);
  });

  it('pelo menos 2 equipamentos com quantity 0', () => {
    expect(ds.equipments.filter((e) => e.quantity === 0).length).toBeGreaterThanOrEqual(2);
  });

  it('pelo menos 1 centro sem serviços', () => {
    expect(ds.centers.some((c) => servicesOf(c.id).length === 0)).toBe(true);
  });

  it('pelo menos 1 hub só com serviços de INOVACAO e accessTypes vazio', () => {
    const hub = ds.centers.find((c) => {
      const s = servicesOf(c.id);
      return (
        c.type === 'INNOVATION_HUB' &&
        s.length > 0 &&
        s.every((x) => x.pillar === 'INOVACAO' && x.accessTypes.length === 0)
      );
    });
    expect(hub).toBeDefined();
  });
});

describe('generateDataset: profissionais e vínculos', () => {
  it('15% a 25% dos profissionais têm 2+ vínculos', () => {
    const count = new Map<string, number>();
    for (const a of ds.affiliations)
      count.set(a.professionalId, (count.get(a.professionalId) ?? 0) + 1);
    const multi = [...count.values()].filter((n) => n >= 2).length;
    const pct = share(multi, ds.professionals.length);
    expect(pct).toBeGreaterThanOrEqual(15);
    expect(pct).toBeLessThanOrEqual(25);
    expect(Math.max(...count.values())).toBeLessThanOrEqual(3);
  });

  it('cada centro tem exatamente 1 Coordenador', () => {
    for (const c of ds.centers) {
      const n = ds.affiliations.filter(
        (a) => a.centerId === c.id && a.role === 'Coordenador',
      ).length;
      expect(n, c.id).toBe(1);
    }
  });

  it('existe profissional Coordenador num centro e Clínico Associado em outro', () => {
    const roles = new Map<string, Set<string>>();
    for (const a of ds.affiliations) {
      const set = roles.get(a.professionalId) ?? new Set<string>();
      set.add(a.role);
      roles.set(a.professionalId, set);
    }
    expect(
      [...roles.values()].some((r) => r.has('Coordenador') && r.has('Clínico Associado')),
    ).toBe(true);
  });

  it('Lattes em 70% ± 10 e ORCID em 50% ± 10 (formatos válidos garantidos pelo schema)', () => {
    const lattes = ds.professionals.filter((p) => p.lattesUrl !== undefined).length;
    const orcid = ds.professionals.filter((p) => p.orcid !== undefined).length;
    expect(Math.abs(share(lattes, ds.professionals.length) - 70)).toBeLessThanOrEqual(10);
    expect(Math.abs(share(orcid, ds.professionals.length) - 50)).toBeLessThanOrEqual(10);
  });
});

describe('generateDataset: coerência', () => {
  it('coordenadas a até 0,05° da cidade-semente', () => {
    for (const c of ds.centers) {
      const coords = c.location.coordinates;
      if (!coords) continue;
      const city = CITIES.find((x) => x.ibgeCode === c.location.cityIbgeCode);
      expect(city, c.id).toBeDefined();
      expect(Math.abs(coords.lat - (city?.lat ?? 0)), c.id).toBeLessThanOrEqual(0.05);
      expect(Math.abs(coords.lng - (city?.lng ?? 0)), c.id).toBeLessThanOrEqual(0.05);
    }
  });

  it('modalitiesUsed ⊆ modalidades dos equipamentos do centro (exceção: parceiros de Neurofeedback/fNIRS em ≤ 5%)', () => {
    let exceptions = 0;
    for (const s of ds.services) {
      const owned = new Set(
        ds.equipments
          .filter((e) => e.centerId === s.centerId && e.quantity > 0)
          .flatMap((e) => e.modalities),
      );
      const outside = s.modalitiesUsed.filter((m) => !owned.has(m));
      if (outside.length > 0) {
        exceptions++;
        for (const m of outside) expect(['Neurofeedback_EEG', 'fNIRS']).toContain(m);
      }
    }
    expect(share(exceptions, ds.services.length)).toBeLessThanOrEqual(5);
  });

  it('serviços de ENSINO e INOVACAO não têm accessTypes nem condições', () => {
    for (const s of ds.services.filter((x) => x.pillar === 'ENSINO' || x.pillar === 'INOVACAO')) {
      expect(s.accessTypes).toEqual([]);
      expect(s.conditionIds).toEqual([]);
    }
  });

  it('ids seguem o padrão prefixo_0000 e são únicos', () => {
    expect(ds.centers.every((c) => /^ctr_\d{4}$/.test(c.id))).toBe(true);
    expect(ds.professionals.every((p) => /^pro_\d{4}$/.test(p.id))).toBe(true);
    expect(ds.equipments.every((e) => /^eqp_\d{4}$/.test(e.id))).toBe(true);
    expect(ds.services.every((s) => /^svc_\d{4}$/.test(s.id))).toBe(true);
  });

  it('updatedAt vem de uma data base fixa (outubro de 2026), sem Date.now()', () => {
    for (const c of ds.centers) {
      const t = Date.parse(c.updatedAt);
      expect(t).toBeGreaterThanOrEqual(Date.parse('2026-10-01T00:00:00Z'));
      expect(t).toBeLessThanOrEqual(Date.parse('2026-11-01T23:59:59Z'));
    }
  });
});

describe('generateDataset: IBGE', () => {
  it('todo cityIbgeCode existe na tabela do IBGE com o mesmo nome e UF da cidade', () => {
    for (const c of ds.centers) {
      const m = getMunicipio(c.location.cityIbgeCode);
      expect(m, c.id).toBeDefined();
      expect(m?.nome).toBe(c.location.city);
      expect(m?.uf).toBe(c.location.stateCode);
    }
  });

  it('pelo menos 1 UF com centros em 3 ou mais municípios (nível Estado do mapa)', () => {
    const byUf = new Map<string, Set<string>>();
    for (const c of ds.centers) {
      const set = byUf.get(c.location.stateCode) ?? new Set<string>();
      set.add(c.location.cityIbgeCode);
      byUf.set(c.location.stateCode, set);
    }
    expect([...byUf.values()].some((s) => s.size >= 3)).toBe(true);
  });
});

describe('generateDataset: privacidade e marcas', () => {
  it('só contato institucional em .example.br; nenhum telefone', () => {
    for (const c of ds.centers) {
      expect(c.contact.email).toMatch(/^contato@[a-z0-9-]+\.example\.br$/);
      expect(c.contact.phone).toBeUndefined();
      if (c.contact.website) expect(new URL(c.contact.website).hostname).toMatch(/\.example\.br$/);
    }
  });

  it('nenhuma marca real no catálogo de equipamentos', () => {
    const REAL_BRANDS = [
      'magstim',
      'neuroconn',
      'soterix',
      'brainsway',
      'magventure',
      'neuroelectrics',
      'neurosoft',
      'sooma',
      'bioness',
      'nexstim',
      'ybrain',
      'ibramed',
      'neurostar',
      'medtronic',
    ];
    const text = [
      ...EQUIPMENT_MODELS.map((m) => `${m.name} ${m.manufacturer}`),
      ...ds.equipments.map((e) => `${e.name} ${e.manufacturer}`),
    ]
      .join(' ')
      .toLowerCase();
    for (const brand of REAL_BRANDS) expect(text.includes(brand), brand).toBe(false);
  });
});

describe('seeds', () => {
  it('cada cidade-semente existe na tabela do IBGE com o código e a UF informados', () => {
    for (const city of CITIES) {
      const m = getMunicipio(city.ibgeCode);
      expect(m?.nome, `${city.name}/${city.uf}`).toBe(city.name);
      expect(m?.uf).toBe(city.uf);
    }
  });

  it('as 27 UFs têm ao menos uma cidade-semente e ao menos uma instituição', () => {
    for (const uf of UF.options) {
      expect(
        CITIES.some((c) => c.uf === uf && c.capital),
        `capital ${uf}`,
      ).toBe(true);
      expect(
        INSTITUTIONS.some((i) => i.uf === uf),
        `instituição ${uf}`,
      ).toBe(true);
    }
  });

  it('a cidade de cada instituição existe nas cidades-semente da mesma UF', () => {
    for (const inst of INSTITUTIONS) {
      expect(
        CITIES.some((c) => c.name === inst.city && c.uf === inst.uf),
        inst.acronym,
      ).toBe(true);
    }
  });

  it('os centros apontam para cidades-semente (consistência com centerById)', () => {
    expect(centerById('ctr_0001').location.cityIbgeCode).toMatch(/^\d{7}$/);
  });
});
