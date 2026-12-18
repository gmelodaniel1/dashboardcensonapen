import type { NapenDataset } from '@/domain/schemas/entities';
import {
  type DatasetVersion,
  type INapenDataRepository,
  RepositoryError,
} from '@/server/repositories/INapenDataRepository';
import { MockNapenRepository } from '@/server/repositories/mock/MockNapenRepository';

/**
 * Repositório de teste que delega a um `MockNapenRepository` e permite, durante o teste,
 * trocar o dataset (muda a versão) ou fazer a "fonte" falhar. Conta as leituras de versão.
 */
export class SwitchableRepository implements INapenDataRepository {
  private inner: MockNapenRepository;
  failing = false;
  versionReads = 0;

  constructor(dataset: NapenDataset) {
    this.inner = new MockNapenRepository(dataset);
  }

  setDataset(dataset: NapenDataset): void {
    this.inner = new MockNapenRepository(dataset);
  }

  private guard(): void {
    if (this.failing) throw new RepositoryError('fonte indisponível (teste)');
  }

  getVersion(): Promise<DatasetVersion> {
    this.versionReads += 1;
    this.guard();
    return this.inner.getVersion();
  }
  listCenters() {
    this.guard();
    return this.inner.listCenters();
  }
  listProfessionals() {
    this.guard();
    return this.inner.listProfessionals();
  }
  listAffiliations() {
    this.guard();
    return this.inner.listAffiliations();
  }
  listEquipments() {
    this.guard();
    return this.inner.listEquipments();
  }
  listServices() {
    this.guard();
    return this.inner.listServices();
  }
  getDataIssues() {
    this.guard();
    return this.inner.getDataIssues();
  }
}
