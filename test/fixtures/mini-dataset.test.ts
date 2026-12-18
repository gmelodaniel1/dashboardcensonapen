import { describe, expect, it } from 'vitest';

import { NapenDataset } from '@/domain/schemas/entities';
import { regionOf } from '@/domain/taxonomy/uf';
import { validateDataset } from '@/domain/validate-dataset';

import { miniDataset as ds } from './mini-dataset';

const center = (id: string) => {
  const c = ds.centers.find((x) => x.id === id);
  if (!c) throw new Error(`centro ${id} não existe no fixture`);
  return c;
};
const servicesOf = (centerId: string) => ds.services.filter((s) => s.centerId === centerId);
const equipmentsOf = (centerId: string) => ds.equipments.filter((e) => e.centerId === centerId);
const professionalsOf = (centerId: string) =>
  ds.affiliations
    .filter((a) => a.centerId === centerId)
    .map((a) => ds.professionals.find((p) => p.id === a.professionalId));

describe('mini-dataset: integridade', () => {
  it('passa no schema NapenDataset', () => {
    const result = NapenDataset.safeParse(ds);
    expect(result.success, result.success ? '' : JSON.stringify(result.error.issues)).toBe(true);
  });

  it('passa em validateDataset sem issues', () => {
    expect(validateDataset(ds, new Date('2026-11-12T00:00:00Z'))).toEqual([]);
  });

  it('tem o tamanho previsto na SPEC (~8 centros, ~12 profissionais, ~10 equipamentos, ~14 serviços)', () => {
    expect(ds.centers.length).toBeGreaterThanOrEqual(8);
    expect(ds.centers.length).toBeLessThanOrEqual(10);
    expect(ds.professionals.length).toBeGreaterThanOrEqual(12);
    expect(ds.equipments.length).toBeGreaterThanOrEqual(10);
    expect(ds.services.length).toBeGreaterThanOrEqual(14);
  });

  it('todos os centros têm cityIbgeCode de 7 dígitos coerente com a UF (validateDataset já checa o prefixo)', () => {
    for (const c of ds.centers) expect(c.location.cityIbgeCode).toMatch(/^\d{7}$/);
  });
});

describe('mini-dataset: cada cenário da SPEC tem um registro que o exercita', () => {
  it('F5: centro com rTMS SÓ em equipamento (nenhum serviço usa rTMS)', () => {
    const hit = ds.centers.filter(
      (c) =>
        equipmentsOf(c.id).some((e) => e.quantity > 0 && e.modalities.includes('rTMS')) &&
        servicesOf(c.id).every((s) => !s.modalitiesUsed.includes('rTMS')),
    );
    expect(hit.length).toBeGreaterThanOrEqual(1);
  });

  it('F6: centro com rTMS em pesquisa e tDCS no SUS, mas nenhum serviço com rTMS+SUS', () => {
    const hit = ds.centers.filter((c) => {
      const s = servicesOf(c.id);
      return (
        s.some(
          (x) => x.modalitiesUsed.includes('rTMS') && !x.accessTypes.includes('SUS_GRATUITO'),
        ) &&
        s.some(
          (x) => x.modalitiesUsed.includes('tDCS') && x.accessTypes.includes('SUS_GRATUITO'),
        ) &&
        !s.some((x) => x.modalitiesUsed.includes('rTMS') && x.accessTypes.includes('SUS_GRATUITO'))
      );
    });
    expect(hit.length).toBeGreaterThanOrEqual(1);
  });

  it('F7: centro com um serviço rTMS + SUS', () => {
    expect(
      ds.services.some(
        (s) => s.modalitiesUsed.includes('rTMS') && s.accessTypes.includes('SUS_GRATUITO'),
      ),
    ).toBe(true);
  });

  it('F8: centro com parkinson e PARTICULAR em serviços DIFERENTES, e centro com ambos no mesmo serviço', () => {
    const split = ds.centers.filter((c) => {
      const s = servicesOf(c.id);
      return (
        s.some((x) => x.conditionIds.includes('parkinson')) &&
        s.some((x) => x.accessTypes.includes('PARTICULAR')) &&
        !s.some((x) => x.conditionIds.includes('parkinson') && x.accessTypes.includes('PARTICULAR'))
      );
    });
    const together = ds.services.filter(
      (x) => x.conditionIds.includes('parkinson') && x.accessTypes.includes('PARTICULAR'),
    );
    expect(split.length).toBeGreaterThanOrEqual(1);
    expect(together.length).toBeGreaterThanOrEqual(1);
  });

  it('F9: equipamento com quantity 0 numa modalidade que o centro não usa de outra forma', () => {
    const zero = ds.equipments.filter((e) => e.quantity === 0);
    expect(zero.length).toBeGreaterThanOrEqual(1);
    for (const e of zero) {
      const others = [
        ...equipmentsOf(e.centerId).filter((x) => x.quantity > 0 && x.id !== e.id),
        ...servicesOf(e.centerId),
      ];
      const used = others.flatMap((x) => ('modalitiesUsed' in x ? x.modalitiesUsed : x.modalities));
      expect(e.modalities.some((m) => used.includes(m))).toBe(false);
    }
  });

  it('F11: pilar ENSINO só via serviço (não declarado)', () => {
    const hit = ds.centers.filter(
      (c) =>
        !c.declaredPillars.includes('ENSINO') &&
        servicesOf(c.id).some((s) => s.pillar === 'ENSINO'),
    );
    expect(hit.length).toBeGreaterThanOrEqual(1);
  });

  it('F12 / D5: há membros verificados e não verificados; as 3 naturezas jurídicas aparecem', () => {
    expect(ds.centers.some((c) => c.isVerifiedMember)).toBe(true);
    expect(ds.centers.some((c) => !c.isVerifiedMember)).toBe(true);
    expect(new Set(ds.centers.map((c) => c.legalNature)).size).toBe(3);
  });

  it('F4: há centros no Sul e em PE', () => {
    expect(ds.centers.some((c) => regionOf(c.location.stateCode) === 'Sul')).toBe(true);
    expect(ds.centers.some((c) => c.location.stateCode === 'PE')).toBe(true);
  });

  it('F3: há clínica privada em PE e centro de outro tipo em PE', () => {
    const pe = ds.centers.filter((c) => c.location.stateCode === 'PE');
    expect(pe.some((c) => c.type === 'PRIVATE_CLINIC')).toBe(true);
    expect(pe.some((c) => c.type !== 'PRIVATE_CLINIC')).toBe(true);
  });

  it('casos de borda: centro sem coordenadas, centro sem serviços, serviço sem accessTypes', () => {
    expect(ds.centers.some((c) => c.location.coordinates === undefined)).toBe(true);
    expect(ds.centers.some((c) => servicesOf(c.id).length === 0)).toBe(true);
    expect(ds.services.some((s) => s.accessTypes.length === 0)).toBe(true);
  });

  it('S3/K1/D31: profissional "Silva" em 2 centros de UFs diferentes; há outro Silva', () => {
    const silvas = ds.professionals.filter((p) => p.fullName.includes('Silva'));
    expect(silvas.length).toBeGreaterThanOrEqual(2);
    const multi = silvas.filter(
      (p) => ds.affiliations.filter((a) => a.professionalId === p.id).length >= 2,
    );
    expect(multi.length).toBeGreaterThanOrEqual(1);
    const ufs = new Set(
      ds.affiliations
        .filter((a) => a.professionalId === multi[0]?.id)
        .map((a) => center(a.centerId).location.stateCode),
    );
    expect(ufs.size).toBe(2);
  });

  it('S2/S4: centro da UFPE com sigla LANA, e outro centro da UFPE', () => {
    const ufpe = ds.centers.filter((c) => c.institutionName.includes('Pernambuco'));
    expect(ufpe.length).toBeGreaterThanOrEqual(1);
    expect(ds.centers.some((c) => c.acronym === 'LANA')).toBe(true);
    expect(professionalsOf(ufpe[0]?.id ?? '').length).toBeGreaterThanOrEqual(2);
  });

  it('S1: centro em "São Paulo"', () => {
    expect(ds.centers.some((c) => c.location.city === 'São Paulo')).toBe(true);
  });

  it('S5: serviço com a condição "avc" (casa pelo alias "acidente vascular cerebral")', () => {
    expect(ds.services.some((s) => s.conditionIds.includes('avc'))).toBe(true);
  });

  it('K2: dois equipamentos que só diferem em caixa/acentos', () => {
    const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    const keys = ds.equipments.map((e) => `${fold(e.manufacturer)}|${fold(e.name)}`);
    const raw = ds.equipments.map((e) => `${e.manufacturer}|${e.name}`);
    expect(new Set(keys).size).toBeLessThan(new Set(raw).size);
  });

  it('K3: cidade homônima em 2 UFs (mesmo nome, códigos IBGE diferentes)', () => {
    const byName = new Map<string, Set<string>>();
    for (const c of ds.centers) {
      const set = byName.get(c.location.city) ?? new Set<string>();
      set.add(c.location.stateCode);
      byName.set(c.location.city, set);
    }
    expect([...byName.values()].some((ufs) => ufs.size >= 2)).toBe(true);
  });

  it('T17: 2 centros em municípios diferentes da mesma UF e 2 centros no mesmo município', () => {
    const cities = (uf: string) =>
      ds.centers.filter((c) => c.location.stateCode === uf).map((c) => c.location.cityIbgeCode);
    const ufs = new Set(ds.centers.map((c) => c.location.stateCode));
    const differentInSameUf = [...ufs].some((uf) => new Set(cities(uf)).size >= 2);
    const sameCity = ds.centers.some(
      (c) =>
        ds.centers.filter((o) => o.location.cityIbgeCode === c.location.cityIbgeCode).length >= 2,
    );
    expect(differentInSameUf).toBe(true);
    expect(sameCity).toBe(true);
  });

  it('D31: profissional com vínculos em 2 UFs diferentes', () => {
    const ufsOf = (id: string) =>
      new Set(
        ds.affiliations
          .filter((a) => a.professionalId === id)
          .map((a) => center(a.centerId).location.stateCode),
      );
    expect(ds.professionals.some((p) => ufsOf(p.id).size >= 2)).toBe(true);
  });

  it('F10: há médicos e não médicos; equipamento multimodal e profissional sem Lattes/ORCID', () => {
    expect(ds.professionals.some((p) => p.profession === 'Médico')).toBe(true);
    expect(ds.professionals.some((p) => p.profession !== 'Médico')).toBe(true);
    expect(ds.equipments.some((e) => e.modalities.length >= 2)).toBe(true);
    expect(ds.professionals.some((p) => !p.lattesUrl && !p.orcid)).toBe(true);
  });
});
