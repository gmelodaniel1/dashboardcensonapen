import type { LoadedIndex } from './dataset-loader';

/** Dependências comuns dos serviços: só o carregador do índice e um relógio injetável. */
export interface ServiceDeps {
  loadIndex: () => Promise<LoadedIndex>;
  now?: () => Date;
}

/** Paginação e ordenação pedidas ao diretório (a whitelist de `sort` é aplicada no engine). */
export interface PageQuery {
  page: number;
  pageSize: number;
  sort?: string | undefined;
}
