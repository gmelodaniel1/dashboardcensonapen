# TICKETS — Dashboard Rede NAPeN (Protótipo v1)

> Derivado de [`docs/SPEC.md`](SPEC.md). Em caso de dúvida, a SPEC prevalece.
> Cada ticket segue o fluxo **TDD**: escrever os testes dos "Cenários" → implementar → `npm run verify` → refatorar.
> A **Definition of Done** (SPEC §20) vale para todos os tickets e não é repetida em cada um.

## Como usar

- Implemente **um ticket por vez**, na ordem. Um ticket só começa quando todos os itens de `Depends on` estiverem concluídos.
- Os IDs de cenário (F1, S3, K2, ...) são os da SPEC §17.3. Use-os no nome dos testes: `it('F6: modalidade + acesso exigem o mesmo serviço', ...)`.
- "Fora do escopo" de cada ticket é obrigatório: não antecipe trabalho de tickets futuros.
- A mensagem de commit sugerida segue o Conventional Commits.

> **Rev. 2 (2026-11-12):** mapa SVG em dois níveis e fonte Google Sheets (SPEC D22–D31). Mudanças: T26 reescrito, novos T33–T40, ajustes em T03, T05, T07, T08, T10, T17, T20, T22, T27, T31. Os números dos tickets **não** indicam a ordem de execução: siga a coluna "Ordem" da tabela abaixo.

## Mapa de dependências

```
Fase 0 · Fundação        T01 → T02
Fase 1 · Domínio         T03 → T04 → T05 → T06
                                       T05 → T07
Fase 2 · Repositório     T05 → T08 → T09 ;  T03 → T33 (referência IBGE)
                         T09,T33 → T10
Fase 3 · Motor (engine)  T04,T05 → T11 → T12 → T13 → T14 → T15
                                             T13 → T16
                                        T14,T15 → T17
                                        T07,T14 → T18 → T19
Fase 4 · Serviços/API    T09,T15–T19 → T20 → T21
Fase 5 · UI              T20 → T22 → T23, T24, T25, T27
                         T33 → T34 (malhas) ; T22,T34 → T26 (mapa Brasil) → T35 (mapa Estado)
                                     T27 → T28 → T29
Fase 6 · Fechamento      T23–T29,T35 → T30 → T31
Fase 7 · Planilha        T08,T33 → T36 → T37 ; T20,T21,T36 → T38 → T39 → T40
Opcional                 T40 → T32
```

| Ordem | ID | Título | Depends on | Tamanho |
|---|---|---|---|---|
| 1 | T01 | Setup do projeto e toolchain | — | M |
| 2 | T02 | Fronteiras de arquitetura (ESLint + teste) | T01 | P |
| 3 | T03 | Enums, tabela de UFs e rótulos pt-BR | T02 | P |
| 4 | T04 | Taxonomia de condições clínicas | T03 | P |
| 5 | T05 | Schemas de entidades + `validateDataset` | T04 | M |
| 6 | T06 | Contrato de filtros + parse leniente | T05 | M |
| 7 | T07 | Schemas de DTOs de saída | T05 | P |
| 8 | T08 | Interface do repositório + suíte de contrato + mini-dataset | T05 | M |
| 9 | T09 | `MockNapenRepository` | T08 | P |
| 10 | T33 | Referência IBGE de municípios + resolvedor | T03 | P |
| 11 | T10 | Gerador determinístico de dados mock | T09, T33 | G |
| 12 | T11 | Normalização de texto e busca | T04 | P |
| 13 | T12 | `DatasetIndex` (derivados e haystacks) | T11, T08 | M |
| 14 | T13 | Filtro de centros (C*) | T12, T06 | M |
| 15 | T14 | Escopos de profissionais (P*) e equipamentos (E*) | T13 | P |
| 16 | T15 | KPIs | T14 | P |
| 17 | T16 | Facetas com contagem | T13 | M |
| 18 | T17 | Gráficos e mapa em dois níveis (agregações) | T14 | M |
| 19 | T18 | Projeções DTO + ordenação + paginação | T07, T14 | M |
| 20 | T19 | Exportação CSV/JSON (engine) | T18 | P |
| 21 | T20 | Serviços + dataset-loader (cache com tag) + container | T10, T15–T19 | M |
| 22 | T21 | Route Handlers `/api/v1` | T20 | M |
| 23 | T22 | Shell da UI: tokens, layout, estado na URL, página RSC | T20 | M |
| 24 | T23 | Busca, sidebar de filtros e chips ativos | T22 | G |
| 25 | T24 | Linha de KPIs | T22 | P |
| 26 | T25 | Gráficos analíticos (Recharts) | T22 | M |
| 27 | T34 | Malhas TopoJSON (UFs + municípios por UF) | T33 | M |
| 28 | T26 | Mapa · nível Brasil | T22, T34 | G |
| 29 | T35 | Mapa · nível Estado | T26 | G |
| 30 | T27 | Diretório em abas + tabelas + paginação | T22 | G |
| 31 | T28 | Drawer do centro | T27 | M |
| 32 | T29 | Menu de exportação | T21, T22 | P |
| 33 | T30 | Estados globais (loading/vazio/erro) e integração final | T23–T29, T35 | M |
| 34 | T31 | Hardening: acessibilidade, desempenho, cobertura | T30 | M |
| 35 | T36 | Parser da planilha (modelo, células, `rowsToDataset`) | T08, T33 | G |
| 36 | T37 | Planilha-modelo `.xlsx` gerada do mock | T10, T36 | P |
| 37 | T38 | `GoogleSheetsSource` + `SpreadsheetNapenRepository` + relatório de issues | T20, T21, T36 | M |
| 38 | T39 | Atualização quase em tempo real (webhook, versão, watcher, Apps Script) | T38, T22 | M |
| 39 | T40 | Guia de configuração + validação com a planilha de teste real | T37, T39 | P |
| 40 | T32 | *(Opcional)* E2E com Playwright | T40 | M |

Tamanho: P = até ~2 h · M = ~2–4 h · G = ~4–8 h.

---

## Fase 0 · Fundação

### T01 — Setup do projeto e toolchain
**Depends on:** — · **SPEC:** §2, §3.3, §17.1

**Entregáveis**
- Projeto Next.js (App Router, `src/`, TypeScript) na raiz do repositório, com versões **exatas** no `package.json` (D18).
- `tsconfig.json` com as flags da SPEC §2 e o alias `@/*`.
- Tailwind v4 + `shadcn` inicializado (`components.json`, `src/lib/cn.ts`). Ainda sem componentes gerados.
- ESLint (Next + typescript-eslint strict) com as regras `no-explicit-any`, `no-non-null-assertion` e `consistent-type-imports` como **error**. Prettier.
- `vitest.config.ts` com os projetos `node` e `jsdom` (§17.1), `test/setup.ts` e mock de `server-only`.
- Scripts: `dev`, `build`, `start`, `lint`, `typecheck`, `test`, `test:watch`, `coverage`, `verify`.
- `.gitignore`, `.nvmrc` (Node 20+), `README.md` curto (como rodar e link para a SPEC).
- Pastas vazias da §3.3 criadas com `.gitkeep` onde necessário.

**Critérios de aceite**
- [ ] `npm run verify` passa em projeto limpo.
- [ ] `npm run build` passa.
- [ ] Um arquivo com `const x: any = 1` faz o `npm run lint` falhar (verificado manualmente e revertido).
- [ ] Um teste em `src/domain` roda no ambiente node e um em `src/features` no jsdom.

**Cenários de teste (TDD)**
- `src/domain/__smoke__.test.ts`: `expect(typeof window).toBe('undefined')`.
- `src/features/__smoke__.test.tsx`: renderiza um `<div>` com RTL e usa `toBeInTheDocument()`.
- *(Os dois smoke tests são removidos em T03 / T22.)*

**Fora do escopo:** componentes shadcn, d3/topojson, Recharts, nuqs (entram nos tickets que os usam).

**Commit:** `chore: bootstrap next.js app with strict ts, tailwind, eslint and vitest`

---

### T02 — Fronteiras de arquitetura (ESLint + teste)
**Depends on:** T01 · **SPEC:** §3.2

**Entregáveis**
- Regras `no-restricted-imports` / `overrides` no ESLint que implementam a tabela da §3.2.
- `test/architecture.test.ts`: percorre `src/**` e falha se encontrar import proibido. É uma segunda rede de segurança, independente do ESLint.

**Critérios de aceite**
- [ ] Um import de `@/server/repositories/...` dentro de `src/features/` falha no lint **e** no teste.
- [ ] Um import de `@/server/repositories/mock/...` fora de `src/server/container.ts` e de testes falha.
- [ ] Um import de `react` ou `next/*` em `src/server/engine/` falha.
- [ ] Um import de qualquer coisa além de `zod` em `src/domain/` falha.

**Cenários de teste (TDD)**
- A função pura `findViolations(files: {path; source}[]): Violation[]` é testada com fontes sintéticas: 1 caso permitido e 1 proibido para cada linha da tabela §3.2.
- Teste de integração: `findViolations(lerArquivosReais('src'))` resulta em `[]`.

**Fora do escopo:** qualquer código de domínio.

**Commit:** `chore(arch): enforce layer boundaries via eslint and architecture test`

---

## Fase 1 · Domínio

### T03 — Enums, tabela de UFs e rótulos pt-BR
**Depends on:** T02 · **SPEC:** §4 (enums), §5.1, §5.3

**Entregáveis**
- `src/domain/schemas/enums.ts`: todos os `z.enum` da §4, com os tipos exportados via `z.infer`.
- `src/domain/taxonomy/uf.ts`: `UF_TABLE` (27 UFs: `code`, `ibgeCode`, `name`, `region`, `callout`), `regionOf(uf)`, `ufsOf(region)`, `ufByIbgeCode(n)`.
- `src/domain/taxonomy/labels.ts`: rótulos `Record<Enum, string>` para **todos** os enums.

**Critérios de aceite**
- [ ] `UF_TABLE` tem exatamente 27 entradas e as regiões seguem o IBGE (N = 7, NE = 9, CO = 4 incluindo DF, SE = 4, S = 3).
- [ ] Todo valor de todo enum tem rótulo não vazio (o teste falha se um enum ganhar valor sem rótulo).

**Cenários de teste (TDD)**
- `regionOf('PE') === 'Nordeste'`, `regionOf('DF') === 'Centro-Oeste'`, `regionOf('TO') === 'Norte'`.
- `ufsOf('Sul')` resulta em `['PR','RS','SC']`, na ordem do enum.
- `ufByIbgeCode(26) === 'PE'`, `ufByIbgeCode(35) === 'SP'`, `ufByIbgeCode(99) === undefined`. Os 27 `ibgeCode` são únicos.
- UFs com `callout: true` são exatamente RN, PB, PE, AL, SE, ES, RJ e DF.
- A soma de `ufsOf` nas 5 regiões é 27 e não há repetição.
- Rótulos: itera `Enum.options` para cada enum e verifica que `labels[enum][v]` é uma string não vazia.
- Rótulos específicos: `iTBS_cTBS → 'iTBS/cTBS'`, `SUS_GRATUITO → 'SUS (gratuito)'`.

**Fora do escopo:** condições clínicas (T04).

**Commit:** `feat(domain): add enums, brazilian states table and pt-BR labels`

---

### T04 — Taxonomia de condições clínicas
**Depends on:** T03 · **SPEC:** §5.2

**Entregáveis**
- `src/domain/taxonomy/conditions.ts`: `CONDITION_GROUPS`, `CONDITIONS: { id, label, group, aliases }[]`, `getCondition(id)`, `isConditionId(id)`, `conditionsOf(group)`. Os rótulos dos grupos ficam em `labels.ts`.

**Critérios de aceite**
- [ ] Os 20 ids da tabela §5.2 existem, cada um no grupo correto.
- [ ] Ids únicos. Todo grupo tem pelo menos 1 condição.

**Cenários de teste (TDD)**
- `conditionsOf('DOR_CRONICA').map(c => c.id)` resulta em `['fibromialgia','dor-neuropatica','migranea']`.
- `isConditionId('avc') === true`, `isConditionId('xyz') === false`.
- `getCondition('avc')?.aliases` contém `'acidente vascular cerebral'`.
- Nenhum id repetido. Todo grupo de `ConditionGroupId.options` tem rótulo.

**Fora do escopo:** busca por aliases (T11).

**Commit:** `feat(domain): add two-level clinical conditions taxonomy`

---

### T05 — Schemas de entidades + `validateDataset`
**Depends on:** T04 · **SPEC:** §4, §4.1

**Entregáveis**
- `src/domain/schemas/entities.ts`: `Center`, `Professional`, `CenterAffiliation`, `Equipment`, `ServiceOffering`, `NapenDataset` e tipos.
- `src/domain/validate-dataset.ts`: `validateDataset(ds: NapenDataset, now?: Date): DatasetIssue[]`, com o `DatasetIssue` completo da SPEC §4.1 (inclusive os códigos usados só pela planilha, que ficam definidos aqui).
- `Center.location.cityIbgeCode` (7 dígitos), conforme D30.

**Critérios de aceite**
- [ ] Os schemas rejeitam: UF inválida, coordenadas fora do Brasil, `joinedYear < 2018`, `quantity < 0`, `modalities: []` em equipamento, Lattes/ORCID mal formatados, e-mail inválido.
- [ ] `validateDataset` devolve uma issue por violação, com código correto. Dataset válido devolve `[]`.

**Cenários de teste (TDD)**
- Schema: um caso válido mínimo e um caso inválido para cada regra acima.
- `coordinates` ausente é válido. `accessTypes: []` em serviço é válido. `quantity: 0` é válido.
- `validateDataset`: id duplicado em centers, afiliação duplicada, `equipment.centerId` inexistente, afiliação com `professionalId` inexistente, profissional sem afiliação, `conditionIds` com id fora da taxonomia, `joinedYear` no futuro (com `now` injetado), `cityIbgeCode` `35…` com `stateCode: 'PE'` (`IBGE_UF_MISMATCH`).
- Schema: `cityIbgeCode` com 6 ou 8 dígitos é rejeitado.

**Fora do escopo:** derivados (T12), DTOs (T07).

**Commit:** `feat(domain): add normalized entity schemas and dataset integrity validation`

---

### T06 — Contrato de filtros + parse leniente
**Depends on:** T05 · **SPEC:** §6, §6.1, §13

**Entregáveis**
- `src/domain/schemas/filters.ts`: `DashboardFilters`, `DirectoryQuery`, `DirectoryTab`.
- `src/domain/filters/parse.ts`: `parseFilters(input)`, `parseDirectoryQuery(input)`, `serializeFilters(f): URLSearchParams`, `countActiveFilters(f)`, `isEmptyFilters(f)`.
- Formato aceito em `input`: `URLSearchParams | Record<string, string | string[] | undefined>`.

**Critérios de aceite**
- [ ] O parse nunca lança erro, para qualquer entrada.
- [ ] Todas as regras da §6.1 implementadas.

**Cenários de teste (TDD)**
- `states=PE,XX` resulta em `{ states: ['PE'] }`. `states=XX` resulta em `{}` (sem a chave).
- `states=SP&states=PE` (chave repetida) resulta em `['PE','SP']`, na ordem do enum, sem duplicatas.
- `conditions=avc,inexistente` resulta em `['avc']`.
- `q=" a "` resulta em `undefined`. `q` com 150 caracteres é truncado em 100.
- `verified=1` resulta em `true`. `verified=0` ou `verified=abc` resulta em `undefined`.
- `page=0` → 1. `pageSize=500` → 100. `tab=xyz` → `'centers'`.
- Round-trip: `parseFilters(serializeFilters(f))` é igual a `f` para 5 filtros de exemplo.
- `countActiveFilters({ states: ['PE','SP'], q: 'ufpe', verified: true }) === 3`.

**Fora do escopo:** hook nuqs (T22).

**Commit:** `feat(domain): add dashboard filter contract with lenient url parsing`

---

### T07 — Schemas de DTOs de saída
**Depends on:** T05 · **SPEC:** §9

**Entregáveis**
- `src/domain/schemas/dtos.ts`: todos os schemas da §9 (incluindo `Paginated`, `TaxonomyDTO`, `AreaStatsDTO`, `MapDTO`, `DatasetVersionDTO` e `meta` com `dataStale`, `dataUpdatedAt` e `scopeCounts`) e tipos inferidos.

**Critérios de aceite**
- [ ] Todo DTO tem schema e tipo exportado.
- [ ] Nenhum DTO expõe `centerId` de entidade nem campos internos do índice.

**Cenários de teste (TDD)**
- Para cada DTO, um objeto exemplo válido passa no `parse`.
- `CenterDetailDTO` rejeita `team[].role` inválido.
- `Paginated(CenterSummaryDTO)` rejeita `items` com item inválido.
- `DashboardKpisDTO.coverage.totalStates` diferente de 27 é rejeitado.
- `MapDTO.states` com 26 itens é rejeitado. `topModalities` com 4 itens é rejeitado. `focus: null` é válido.
- `byLegalNature` sem uma das 3 chaves é rejeitado (record exaustivo do Zod 4).

**Fora do escopo:** funções de projeção (T18).

**Commit:** `feat(domain): add output DTO schemas`

---

## Fase 2 · Repositório

### T08 — Interface do repositório + suíte de contrato + mini-dataset
**Depends on:** T05 · **SPEC:** §10, §17.2, §17.3 (fixture)

**Entregáveis**
- `src/server/repositories/INapenDataRepository.ts`: interface, `ListOptions`, `DatasetVersion` e a classe `RepositoryError extends Error` (com `cause`).
- `test/contracts/repository.contract.ts`: `describeRepositoryContract(name, factory, opts?: { expectNoIssues?: boolean })` com os checks da §17.2 (inclusive `getDataIssues()`).
- `test/fixtures/mini-dataset.ts`: dataset escrito à mão (~8 centros, ~12 profissionais, ~10 equipamentos, ~14 serviços), **com comentários** dizendo que cenário cada registro cobre. Precisa cobrir, no mínimo:
  - centro com rTMS **só** em equipamento (F5);
  - centro com rTMS em pesquisa + tDCS no SUS (F6) e centro com serviço rTMS+SUS (F7);
  - equipamento com `quantity: 0` (F9);
  - pilar ENSINO só via serviço (F11);
  - centro sem coordenadas; centro sem serviços; serviço sem accessTypes;
  - profissional "Silva" em 2 centros (K1, S3); centro da UFPE com sigla LANA (S2, S4);
  - cidade homônima em 2 UFs (K3);
  - centro em "São Paulo" (S1);
  - dois equipamentos que só diferem em caixa/acentos (K2);
  - 2 centros em municípios diferentes da mesma UF e 2 centros no mesmo município (agregação por município, T17);
  - profissional com vínculos em 2 UFs diferentes (D31).
  - Todos os centros com `cityIbgeCode` real e coerente com a UF.

**Critérios de aceite**
- [ ] O `mini-dataset` passa no schema `NapenDataset` e em `validateDataset` sem issues.
- [ ] A suíte de contrato é exportada e tipada. Ainda não é executada contra nenhuma implementação (isso é T09).

**Cenários de teste (TDD)**
- `mini-dataset.test.ts`: passa no schema e no `validateDataset`, e cada marcador de cenário listado acima existe (assertivas sobre o próprio fixture).
- `RepositoryError` preserva `cause` e `name`.

**Fora do escopo:** implementação do mock.

**Commit:** `feat(repository): define data repository interface, contract suite and test fixture`

---

### T09 — `MockNapenRepository`
**Depends on:** T08 · **SPEC:** §10

**Entregáveis**
- `src/server/repositories/mock/MockNapenRepository.ts`: o construtor recebe `dataset: NapenDataset` (obrigatório neste ticket), valida com schema + `validateDataset` (lança `RepositoryError` se houver issue), aplica freeze profundo e calcula `version` = hash estável (por exemplo, FNV-1a do JSON canônico). `getDataIssues()` devolve `[]`.
- `src/server/repositories/mock/deep-freeze.ts`, `stable-hash.ts`.

**Critérios de aceite**
- [ ] Passa em `describeRepositoryContract('Mock(mini)', ...)`.
- [ ] Dataset inválido lança `RepositoryError` listando as issues.
- [ ] `ListOptions` é aceito e ignorado sem quebrar.

**Cenários de teste (TDD)**
- Contrato completo com o `mini-dataset`.
- Dataset com afiliação órfã lança erro.
- `stableHash` é igual para objetos com chaves em ordem diferente e diferente quando um valor muda.
- Mutar um item retornado lança `TypeError` (strict mode) e a próxima leitura não muda.

**Fora do escopo:** gerador (T10), container (T20).

**Commit:** `feat(repository): implement in-memory mock repository`

---

### T33 — Referência IBGE de municípios + resolvedor
**Depends on:** T03 · **SPEC:** §3.2 (`server/reference`), §16A.2, D30 · **Executar antes do T10**

**Entregáveis**
- `scripts/build-ibge-municipios.mjs`: baixa a lista oficial de municípios do IBGE (API de localidades, dados públicos) e gera `src/server/reference/ibge-municipios.json` (`{ cod, nome, uf }[]`), **commitado**. Fonte e data no cabeçalho do script.
- `src/server/reference/municipios.ts`: `getMunicipio(cod)`, `resolveMunicipio(nome, uf)` (nome normalizado com o `normalize` da SPEC §7.4, sem diferenciar acento, caixa e hífen) e o tipo `MunicipalityResolver`.
- Se a rede ou a API do IBGE falharem: parar e pedir o arquivo ao usuário (risco R5).

**Critérios de aceite**
- [ ] O JSON tem ~5.570 municípios, todos com `cod` de 7 dígitos e UF válida.
- [ ] O prefixo de cada `cod` bate com o `ibgeCode` da UF (T03).

**Cenários de teste (TDD)**
- `resolveMunicipio('sao paulo','SP')` → `3550308`. `resolveMunicipio('Recife','PE')` → `2611606`.
- Homônimo: `resolveMunicipio('Bom Jesus','PI')` ≠ `resolveMunicipio('Bom Jesus','RS')`, e ambos existem.
- `resolveMunicipio('Recife','SP')` → `undefined`. `resolveMunicipio('Xyzlândia','PE')` → `undefined`.
- `resolveMunicipio('santa barbara d oeste','SP')` encontra "Santa Bárbara d'Oeste" (apóstrofo/hífen tolerados).
- `getMunicipio('2611606')?.nome === 'Recife'`.

**Fora do escopo:** malhas geográficas (T34).

**Commit:** `feat(reference): add IBGE municipalities table and name resolver`

---

### T10 — Gerador determinístico de dados mock
**Depends on:** T09, T33 · **SPEC:** §16, D8, D9, D10, D30

**Entregáveis**
- `src/server/repositories/mock/prng.ts` (`mulberry32`, helpers `pick`, `weighted`, `int`, `sample`).
- `src/server/repositories/mock/seeds/{institutions,cities,manufacturers}.ts`. `cities.ts` inclui o código IBGE de cada cidade.
- `src/server/repositories/mock/generator.ts`: `generateDataset({ seed }): NapenDataset`.
- O construtor do `MockNapenRepository` passa a ter o padrão `generateDataset({ seed: 2018 })`.

**Critérios de aceite**
- [ ] O dataset gerado passa em `describeRepositoryContract('Mock(generated)', ...)`.
- [ ] Todas as distribuições e casos especiais da §16 estão presentes.
- [ ] Nenhum e-mail ou telefone de pessoa. O contato institucional usa o domínio `.example.br`.
- [ ] Nenhuma marca real de equipamento no catálogo.

**Cenários de teste (TDD)**
- **Determinismo:** `generateDataset({seed:2018})` gera JSON idêntico em duas chamadas, e seeds diferentes geram datasets diferentes.
- **Volumes:** centros = 80. Profissionais em 300 ± 10. Equipamentos em 250 ± 30. Serviços de 2 a 5 por centro (exceto o centro sem serviços).
- **Cobertura:** as 27 UFs têm pelo menos 1 centro. A proporção por região está dentro de ±7 p.p. do alvo.
- **Casos especiais:** existe `acronym === 'LANA'` em Recife/PE. Exatamente 3 sem coordenadas. Pelo menos 2 equipamentos com quantity 0. Pelo menos 1 centro sem serviços. Pelo menos 1 hub com serviços só de INOVACAO e `accessTypes: []`.
- **Vínculos:** entre 15% e 25% dos profissionais com 2+ vínculos. Cada centro tem exatamente 1 Coordenador. Existe profissional que é Coordenador num centro e Clínico Associado em outro.
- **Coerência:** `legalNature` compatível com `type` (tabela §16). Coordenadas a até 0,05° da cidade-semente.
- **Lattes/ORCID:** proporções em 70% ± 10 e 50% ± 10, todos passando no regex.
- **IBGE:** todo `cityIbgeCode` dos centros existe em `ibge-municipios.json` (T33) com o mesmo nome e UF da cidade-semente. Pelo menos 1 UF com centros em 3+ municípios (para o nível Estado do mapa ter o que mostrar).

**Fora do escopo:** qualquer lógica de filtro.

**Commit:** `feat(mock): add deterministic realistic brazilian dataset generator`

---

## Fase 3 · Motor (engine)

> Todos os testes da Fase 3 usam o `mini-dataset`. O teste de desempenho com o dataset gerado fica em T31.

### T11 — Normalização de texto e busca
**Depends on:** T04 · **SPEC:** §7.4

**Entregáveis**
- `src/server/engine/normalize.ts`: `normalize(s)`, `tokenize(q): string[]`.
- `src/server/engine/search.ts`: `matchesAllTokens(haystack: string, tokens: string[]): boolean`.

**Critérios de aceite**
- [ ] Nenhuma `RegExp` construída a partir da entrada do usuário.

**Cenários de teste (TDD)**
- `normalize('São  Paulo!')` resulta em `'sao paulo'`. `normalize('ÁÉÍÕÇ')` resulta em `'aeioc'`.
- `tokenize('a  UFPE  b')` resulta em `['ufpe']` (tokens com menos de 2 caracteres caem).
- `tokenize('(.*)')` resulta em `[]`, sem lançar erro.
- `matchesAllTokens('lab neuro ufpe recife', ['ufpe','rec'])` é `true`. Com `['ufpe','sp']` é `false`.
- Com tokens vazios, `matchesAllTokens(h, [])` é `true` (busca inativa é tratada no chamador).

**Fora do escopo:** haystacks por entidade (T12).

**Commit:** `feat(engine): add accent-insensitive text normalization and token search`

---

### T12 — `DatasetIndex` (derivados e haystacks)
**Depends on:** T11, T08 · **SPEC:** §4.2, §7.5

**Entregáveis**
- `src/server/engine/dataset-index.ts`: `buildIndex(ds: NapenDataset): DatasetIndex` (imutável), com `Map`s por id, as adjacências (`servicesByCenter`, `equipmentsByCenter`, `affiliationsByCenter`, `affiliationsByProfessional`), `derived: Map<centerId, { macroRegion, modalities, pillars, accessTypes, conditionIds, professions }>`, `centerHaystack` e `professionalHaystack` normalizados.

**Critérios de aceite**
- [ ] Todos os derivados da tabela §4.2 estão corretos.
- [ ] Os conjuntos derivados são retornados como arrays na ordem do enum, de forma determinística.

**Cenários de teste (TDD)**
- `modalities(c)` inclui rTMS para o centro F5 (só equipamento) e **exclui** a modalidade do equipamento com quantity 0 (F9).
- `pillars(c)` inclui ENSINO para o centro F11.
- `macroRegion` correto para um centro de cada região.
- `centerHaystack` contém o nome da UF ("pernambuco"), os rótulos das condições e os aliases ("acidente vascular cerebral").
- `affiliationsByProfessional` do Silva tem 2 entradas.
- Centro sem serviços: `accessTypes = []`, `conditionIds = []`.

**Fora do escopo:** aplicação de filtros (T13).

**Commit:** `feat(engine): build immutable dataset index with derived attributes`

---

### T13 — Filtro de centros (C*)
**Depends on:** T12, T06 · **SPEC:** §7.1, §7.2, §7.4

**Entregáveis**
- `src/server/engine/filter-centers.ts`:
  - `centerMatches(index, centerId, filters, opts?: { exclude?: FacetKey }): boolean`
  - `filterCenters(index, filters, opts?): string[]` (ids, na ordem do dataset)
  - `centerMatchesOwnSearch(index, centerId, tokens)` e `professionalMatchesSearch(index, profId, tokens)` (exportados para T14)
  - tipo `FacetKey`.
- O parâmetro `exclude` já existe aqui, porque é reutilizado pelas facetas (T16).

**Critérios de aceite**
- [ ] Todos os predicados da §7.1 e a regra correlacionada da §7.2 implementados.
- [ ] `exclude` remove só a faceta indicada, mantendo a correlação entre as restantes.

**Cenários de teste (TDD)** — tabela `it.each`:
- **F1, F2, F3, F4, F5, F6, F7, F8, F9, F10 (só o lado C*), F11, F12**, exatamente como na SPEC §17.3.
- **S1, S2, S5, S6, S7** (no nível do centro).
- **S3 (C*):** `q='silva'` traz os 2 centros do Silva.
- `exclude: 'states'` com `states=[PE]` + `types=[X]` é igual ao filtro só com `types=[X]`.
- `exclude: 'access'` com `modalities=[rTMS]` + `access=[SUS]` cai na regra "só modalities" (usa o derivado).

**Fora do escopo:** P*, E* (T14).

**Commit:** `feat(engine): implement cross-filter center matching with service correlation`

---

### T14 — Escopos de profissionais (P*) e equipamentos (E*)
**Depends on:** T13 · **SPEC:** §7.3

**Entregáveis**
- `src/server/engine/scope.ts`: `computeScope(index, filters): { centerIds: string[]; professionalIds: string[]; equipmentIds: string[] }`, com P* e E* exatamente como na §7.3. P* sem duplicatas.

**Critérios de aceite**
- [ ] As fórmulas de P* e E* da §7.3 implementadas literalmente.

**Cenários de teste (TDD)**
- **F10:** `professions=[Médico]` faz P* conter só médicos.
- **S3:** `q='silva'` faz P* conter só os Silvas, apesar de os colegas estarem em C*.
- **S4:** `q='ufpe'` faz P* conter todos os profissionais dos centros da UFPE.
- **K1 (pré-condição):** o Silva aparece uma única vez em P* mesmo com 2 centros em C*.
- E*: `modalities=[rTMS]` faz E* conter só os equipamentos com rTMS dos centros em C*.
- E* sem filtro de modalidade = todos os equipamentos de C*, inclusive quantity 0.
- C* vazio faz P* e E* ficarem vazios.

**Fora do escopo:** KPIs (T15).

**Commit:** `feat(engine): compute professional and equipment scopes from filtered centers`

---

### T15 — KPIs
**Depends on:** T14 · **SPEC:** §8.1

**Entregáveis**
- `src/server/engine/kpis.ts`: `computeKpis(index, scope): DashboardKpisDTO`.

**Critérios de aceite**
- [ ] A saída passa em `DashboardKpisDTO.parse`.

**Cenários de teste (TDD)**
- **K1:** o profissional em 2 centros conta 1.
- **K2:** `units = Σ quantity`. `distinctModels` trata "NeuroStim DC-1"/"neurostim dc-1" como 1 e ignora quantity 0.
- **K3:** cidades homônimas em UFs diferentes contam 2.
- **K4:** a soma de `byLegalNature` é igual a `centers.total`, com as 3 chaves sempre presentes (0 quando ausente).
- `withLattesOrOrcid` conta quem tem Lattes **ou** ORCID, sem contar duas vezes quem tem os dois.
- Escopo vazio faz tudo ficar 0 e `totalStates` igual a 27.

**Fora do escopo:** formatação de percentuais (UI, T24).

**Commit:** `feat(engine): compute deduplicated dashboard KPIs`

---

### T16 — Facetas com contagem
**Depends on:** T13 · **SPEC:** §8.2

**Entregáveis**
- `src/server/engine/facets.ts`: `computeFacets(index, filters): FacetsDTO`.

**Critérios de aceite**
- [ ] Todas as opções de cada enum/taxonomia estão presentes, na ordem do enum, com `selected` correto.
- [ ] A saída passa em `FacetsDTO.parse`.

**Cenários de teste (TDD)**
- **FC1:** com `states=[PE]`, `facets.states` mostra os counts de **todas** as UFs como se `states` estivesse inativo.
- **FC2:** com `access=[SUS_GRATUITO]`, o count de `modalities.rTMS` só considera serviços rTMS+SUS (o centro F6 não conta).
- **FC3:** a opção com count 0 aparece.
- `conditionGroups[g].count` conta centros distintos (um centro com 2 condições do mesmo grupo conta 1).
- `verified.count` = centros verificados com os demais filtros aplicados.
- Sem filtros, o count de cada estado é igual ao número de centros daquela UF no `mini-dataset`.

**Fora do escopo:** UI das facetas (T23).

**Commit:** `feat(engine): compute facet counts excluding own facet`

---

### T17 — Gráficos e mapa em dois níveis (agregações)
**Depends on:** T14 · **SPEC:** §8.3, §8.4, D28, D31

**Entregáveis**
- `src/server/engine/charts.ts`: `computeCharts(index, scope)`.
- `src/server/engine/map.ts`: `computeMap(index, filters): MapDTO`. Calcula `national`/`states` com o escopo **sem** o filtro `states` (reusa `exclude: 'states'` do T13) e `focus` com o escopo normal quando `states` tem exatamente 1 UF.

**Critérios de aceite**
- [ ] As ordenações e os conteúdos seguem exatamente a §8.3.
- [ ] O mapa segue a §8.4 e passa em `MapDTO.parse`.

**Cenários de teste (TDD)**
- `byRegion` sempre tem 5 itens, na ordem N, NE, CO, SE, S, inclusive com 0.
- `byState` só tem count > 0, em ordem decrescente, com empate em ordem alfabética.
- `modalityRanking`: ordem decrescente por `centers`, e `units` soma só os equipamentos de E* daquela modalidade.
- `byAccess` conta centros com pelo menos 1 serviço daquele acesso. O centro sem serviços não conta.
- `map.states` tem 27 itens. `markers` exclui os centros sem coordenadas. `centersWithoutCoordinates` está correto.
- **M1:** com `states=[PE]`, `map.states` mostra os números de **todas** as UFs (ignora o filtro de UF) e `focus.uf === 'PE'`.
- **M2:** com `states=[PE,SP]`, `focus === null`.
- **M3:** com `types=[PRIVATE_CLINIC]`, `map.states` respeita o filtro de tipo.
- **M4 (D31):** o profissional com vínculos em PE e SP conta 1 em PE, 1 em SP e 1 em `national.professionals`.
- **M5:** `focus.municipalities` só traz municípios com centro; 2 centros no mesmo município somam; `centerList` ordenada por nome.
- **M6:** `topModalities` tem no máx. 3, por nº de centros, empate na ordem do enum. `shareOfNationalCenters` soma 1 (± arredondamento) quando há centros.
- **M7:** `byLegalNature` de cada UF tem as 3 chaves.

**Fora do escopo:** renderização (T25, T26, T35); faixas da legenda (UI).

**Commit:** `feat(engine): aggregate chart series and two-level map data`

---

### T18 — Projeções DTO + ordenação + paginação
**Depends on:** T07, T14 · **SPEC:** §9, §11.3, §11.4

**Entregáveis**
- `src/server/engine/projections.ts`: `toCenterSummary`, `toCenterMarker`, `toCenterDetail`, `toProfessionalRow(index, profId, scopeCenterIds)`, `toEquipmentRow`.
- `src/server/engine/paginate-sort.ts`: `sortRows(rows, sortKey, tab)`, `paginate(rows, page, pageSize)`, `parseSort(tab, raw)` (whitelist com fallback).

**Critérios de aceite**
- [ ] Toda projeção passa no schema do DTO correspondente.
- [ ] `team` ordenado por papel (Coordenador > Pesquisador > Clínico) e depois por nome.

**Cenários de teste (TDD)**
- `toProfessionalRow` do Silva com só 1 dos 2 centros em C* lista 1 centro.
- `toCenterDetail` traduz `conditionIds` em `{ id, label }` e não expõe `centerId` nos equipamentos e serviços.
- **P1:** ordenação estável, com desempate por id. "Álvaro" e "alvaro" são ordenados com `localeCompare` pt-BR.
- **P2:** `page=99` resulta na última página. `total=0` resulta em `totalPages=1` e `items=[]`.
- `parseSort('centers','foo:asc')` resulta em `name:asc`. `parseSort('equipments', undefined)` resulta em `units:desc`.

**Fora do escopo:** serviços (T20).

**Commit:** `feat(engine): add DTO projections, sorting and pagination`

---

### T19 — Exportação CSV/JSON (engine)
**Depends on:** T18 · **SPEC:** §15

**Entregáveis**
- `src/server/engine/export/csv.ts`: `toCsv(headers: string[], rows: string[][]): string` e `escapeCsvField(v)`.
- `src/server/engine/export/columns.ts`: definição das colunas de cada aba (rótulos pt-BR e extratores a partir dos DTOs).
- `src/server/engine/export/json.ts`: `toExportJson({ generatedAt, filters, tab, items })`.

**Critérios de aceite**
- [ ] O CSV segue todas as regras da §15 (separador, BOM, CRLF, aspas, ` | `, prefixo `'` contra fórmulas).
- [ ] As colunas são exatamente as da tabela §15, na ordem.

**Cenários de teste (TDD)**
- **X1:** um campo com `;`, um com `"`, um com `\n` e um com `=HYPERLINK(...)`, `+1`, `-1`, `@x`: cada um sai escapado/prefixado corretamente.
- **X2:** a string começa com `﻿` e as linhas terminam com `\r\n`.
- Valores booleanos e enums saem como rótulo ("Sim"/"Não", "Acadêmico/Público").
- Os headers de cada aba são iguais à lista esperada (snapshot inline).
- O JSON passa em um schema de envelope `{ generatedAt, filters, tab, total, items }`, com `total === items.length`.

**Fora do escopo:** Route Handler e nome do arquivo (T20, T21).

**Commit:** `feat(engine): add injection-safe CSV and JSON export builders`

---

## Fase 4 · Serviços e API

### T20 — Serviços + dataset-loader (cache com tag) + container
**Depends on:** T10, T15, T16, T17, T18, T19 · **SPEC:** §10 (container), §11, §11.1, D26

**Entregáveis**
- **Spike (≤ 30 min), registrado na SPEC §11.1:** `'use cache'` + `cacheTag` (Next 16 com `cacheComponents`) **ou** `unstable_cache` com tags. Critério: funcionar com `revalidateTag` e ser testável.
- `src/server/services/dataset-loader.ts`: snapshot em cache compartilhado com tag `napen-dataset` (120 s) + índice memorizado por `version` + `React.cache` + fallback para o último snapshot válido (`dataStale`). A função de cache fica atrás de uma interface pequena (`SnapshotCache`), para os testes usarem uma implementação em memória.
- `meta` do `DashboardViewDTO` preenchido com `dataStale`, `dataUpdatedAt` e `scopeCounts`.
- `src/server/services/{dashboard,directory,center,export}.service.ts`: factories `createXService(deps: { loadIndex: () => Promise<DatasetIndex>; now?: () => Date })` com as assinaturas da §11.2.
- `src/server/container.ts`: `getRepository()` (singleton, `NAPEN_DATA_SOURCE`) e `getServices()`.

**Critérios de aceite**
- [ ] Os serviços dependem **apenas** da interface `INapenDataRepository` e do engine (o teste de arquitetura de T02 continua verde).
- [ ] As saídas passam nos schemas de DTO.
- [ ] O índice é reconstruído só quando `version` muda.

**Cenários de teste (TDD)**
- `getDashboard({})` com o `mini-dataset` traz `meta.activeFilterCount === 0`, KPIs iguais aos de `computeKpis` e o DTO válido.
- `getDashboard({ states: ['PE'] })` traz `meta.appliedFilters` refletindo o filtro.
- `listProfessionals` com `q='silva'` traz só os Silvas, paginado.
- `getCenterDetail('inexistente')` resulta em `null`.
- `export(f,'centers','csv')` traz o filename `napen-centers-2026-11-12.csv` (com `now` injetado) e `contentType: 'text/csv; charset=utf-8'`.
- **dataset-loader:** com o `SnapshotCache` em memória, 2 chamadas seguidas leem o repositório 1 vez. Invalidar a tag faz a próxima chamada ler de novo. Mesma `version` → o índice não é reconstruído (espião em `buildIndex`).
- **G10/G11:** repositório falha sem snapshot anterior → `RepositoryError`. Falha com snapshot anterior → snapshot antigo e `meta.dataStale === true`.
- `meta.scopeCounts` igual a `|C*|`, `|P*|` e `|E*|` do `computeScope`.
- **container:** `NAPEN_DATA_SOURCE='xyz'` lança erro. Sem a variável, usa o Mock (`instanceof`).
- Um repositório *stub* que lança `RepositoryError` faz o serviço propagar `RepositoryError`.

**Fora do escopo:** HTTP (T21).

**Commit:** `feat(services): add dashboard, directory, center and export services with composition root`

---

### T21 — Route Handlers `/api/v1`
**Depends on:** T20 · **SPEC:** §12.2

**Entregáveis**
- `src/server/http/parse-request.ts` e `responses.ts` (`json(data, init?)`, `apiError(code, message, status)`, `withErrorHandling(handler)`).
- As 7 rotas da tabela §12.2.

**Critérios de aceite**
- [ ] Todas as rotas respondem com `Cache-Control: no-store` e o formato de erro da §12.2.
- [ ] Filtros inválidos não geram erro. Só `tab`/`format` inválidos no export geram 400.

**Cenários de teste (TDD)** — chamando `GET(new Request(url))` com o container apontado para o `mini-dataset` (via `vi.mock` do container ou injeção):
- `/dashboard?states=PE,XX` resulta em 200, schema válido e `appliedFilters.states = ['PE']`.
- `/centers?page=2&pageSize=3` resulta em `page === 2` e `items.length <= 3`.
- `/centers/[id]` existente resulta em 200. Inexistente resulta em 404 `NOT_FOUND`.
- `/professionals?q=silva` traz só os Silvas.
- `/equipments?modalities=rTMS` traz só rTMS.
- `/taxonomy` resulta em 200 com rótulos e condições.
- `/export?tab=centers&format=csv` resulta em 200 com `Content-Type` CSV e `Content-Disposition: attachment; filename="napen-centers-...csv"`. `format=xml` resulta em 400 `BAD_REQUEST`.
- O repositório lançando `RepositoryError` resulta em 503 `UNAVAILABLE`. Um erro genérico resulta em 500 `INTERNAL`, sem vazar a mensagem.

**Fora do escopo:** UI.

**Commit:** `feat(api): expose v1 REST route handlers over application services`

---

## Fase 5 · UI

> Regra para todos os tickets desta fase: **componentes não calculam agregações**. Eles recebem DTOs por props e só formatam (SPEC §14.3).
> Testes com RTL no ambiente jsdom. O estado da URL é testado com `nuqs/adapters/testing`.

### T22 — Shell da UI: tokens, layout, estado na URL, página RSC
**Depends on:** T20 · **SPEC:** §12.1, §13, §14.1, §14.2

**Entregáveis**
- `src/styles/globals.css` com os tokens da §14.1 (`@theme`) e a fonte Inter via `next/font`.
- Componentes shadcn necessários para o shell: `button`, `badge`, `card`, `sheet`, `skeleton`, `separator`.
- `src/app/layout.tsx` (com `NuqsAdapter`) e `src/app/page.tsx` (RSC): parse dos params, chamadas paralelas aos serviços, layout da §14.2 com **placeholders** para cada seção (`<section aria-label=...>`).
- `src/lib/url-state.ts`: parsers nuqs gerados dos enums, `useDashboardFilters()` (com `toggle(facet, value)`, `set`, `clear()`), `useDirectoryState()`, `useCenterDrawer()`, `useMapState()` (`metric`, `setMetric` com `shallow: true`, `enterState(uf)` / `exitToBrazil()` com history push) com as regras da §13 (reset de `page`, `history` push/replace, `startTransition`, `isPending`).
- `src/lib/format.ts`: `formatNumber` (pt-BR), `formatPercent`, `formatDate`, `pluralize`.
- `src/features/layout/{AppHeader,DashboardShell,MobileFiltersButton,UpdatingIndicator}.tsx`.

**Critérios de aceite**
- [ ] `npm run dev` mostra o layout com header, sidebar (desktop), o botão "Filtros" que abre um Sheet em mobile, e os placeholders.
- [ ] Sem scroll horizontal em 360 px de largura (verificação manual).
- [ ] `page.tsx` só importa de `server/container`, `domain`, `features` e `lib`.

**Cenários de teste (TDD)**
- `useDashboardFilters().toggle('states','PE')` adiciona `PE`. Uma segunda chamada remove. Qualquer toggle reinicia `page` para 1.
- `clear()` remove todos os filtros e preserva `tab`.
- Trocar de aba reinicia `page` e `sort`.
- Abrir o drawer usa `history: 'push'`. Filtros usam `replace`.
- `enterState('PE')` resulta em `states=PE` com push e `page` reiniciada. `exitToBrazil()` remove `states`. `setMetric('equipment')` grava `mapMetric=equipment`; `setMetric('centers')` remove o param (padrão).
- Os parsers rejeitam valores fora do enum (a URL `states=XX` resulta em `[]`).
- `formatNumber(1234) === '1.234'`, `formatPercent(0.333) === '33%'`, `formatPercent(NaN) === '—'`.
- `MobileFiltersButton` mostra o badge com `activeCount` e abre o Sheet.
- `UpdatingIndicator` aparece quando `isPending` é true.

**Fora do escopo:** conteúdo real das seções.

**Commit:** `feat(ui): add design tokens, dashboard shell and url-synced state hooks`

---

### T23 — Busca, sidebar de filtros e chips ativos
**Depends on:** T22 · **SPEC:** §14.3 (SearchBar, FilterSidebar, FacetGroup, ActiveFiltersBar), §14.7

**Entregáveis**
- Componentes shadcn: `input`, `checkbox`, `collapsible` (ou `accordion`), `scroll-area`.
- `src/features/filters/{SearchBar,FilterSidebar,FacetGroup,ConditionFacet,ActiveFiltersBar}.tsx`, integrados em `page.tsx` com `facets` e `appliedFilters` do `DashboardViewDTO`.

**Critérios de aceite**
- [ ] As facetas aparecem na ordem da §14.3, com counts.
- [ ] A faceta de condição agrupa por grupo (com count do grupo). Marcar o grupo marca/desmarca todas as condições dele.
- [ ] A faceta UF tem uma busca interna. "Ver mais" aparece acima de 8 itens.

**Cenários de teste (TDD)**
- **SearchBar:** digitar "ufpe" chama `setQ('ufpe')` uma única vez após 300 ms (`vi.useFakeTimers`). `Esc` limpa. O botão × limpa.
- **FacetGroup:** clicar na opção chama `toggle`. Opção com count 0 fica `disabled`. Opção com count 0 **selecionada** fica habilitada. O count é lido no `aria-label` ("Pernambuco, 12 centros").
- **ConditionFacet:** marcar o grupo "Dor crônica" alterna as 3 condições. Grupo com seleção parcial fica com checkbox `indeterminate`.
- **ActiveFiltersBar:** um chip por valor, com rótulo pt-BR. O × remove só aquele valor. "Limpar filtros (n)" chama `clear()`. Sem filtros, a barra não renderiza.
- **FilterSidebar:** renderiza as 10 facetas na ordem.

**Fora do escopo:** clique em gráficos e mapa (T25, T26).

**Commit:** `feat(filters): add debounced search, faceted sidebar and active filter chips`

---

### T24 — Linha de KPIs
**Depends on:** T22 · **SPEC:** §8.1, §14.3 (KpiCard)

**Entregáveis**
- `src/features/kpis/{KpiCard,KpiRow,KpiRowSkeleton}.tsx`, integrados na página.

**Critérios de aceite**
- [ ] 4 cards com ícones lucide (`Building2`, `Users`, `Cpu`, `MapPinned`), valor e detalhe conforme §8.1.
- [ ] Grade 2×2 em mobile e 4 colunas em `lg`.

**Cenários de teste (TDD)**
- KPI 1: total 120 com natureza `{PUBLICO:60, PRIVADO:48, FILANTROPICO:12}` mostra "120" e "Públicos 50% · Privados 40% · Filantrópicos 10%".
- KPI 1 com total 0 mostra "0" e "—" nos percentuais.
- KPI 2: mostra o total e "n com Lattes/ORCID".
- KPI 3: "1.234 unidades" e "87 modelos distintos".
- KPI 4: "14 de 27 UFs" e "32 cidades".
- O skeleton tem `aria-busy="true"`.

**Fora do escopo:** —

**Commit:** `feat(kpis): add dynamic KPI cards row`

---

### T25 — Gráficos analíticos (Recharts)
**Depends on:** T22 · **SPEC:** §8.3, §14.3, §14.7

**Entregáveis**
- Dependência `recharts`. `test/mocks/recharts.tsx`.
- `src/features/charts/{ChartCard,RegionChart,ModalityRanking,PillarChart,AccessChart,ChartEmpty,SrDataTable}.tsx`, integrados na página.

**Critérios de aceite**
- [ ] Os cliques alternam os filtros (D12) e o item selecionado aparece destacado.
- [ ] Cores: barras em ciano, pilares com as cores da §14.1, acessos com uma paleta categórica derivada dos tokens.
- [ ] Cada gráfico tem `role="img"`, um `aria-label` descritivo e uma `SrDataTable` com os dados.

**Cenários de teste (TDD)** (com o Recharts mockado):
- `RegionChart`: alterna entre Região e UF. Clicar em "Nordeste" chama `toggle('regions','Nordeste')`. Clicar numa UF chama `toggle('states', uf)`.
- `ModalityRanking`: as barras saem na ordem recebida, com o rótulo "iTBS/cTBS". O tooltip/aria mostra centros e unidades.
- `PillarChart`/`AccessChart`: clique alterna `pillars`/`access`.
- Dados todos em 0 mostram `ChartEmpty` ("Nenhum dado para os filtros atuais").
- `SrDataTable` renderiza uma linha por item.

**Fora do escopo:** mapa (T26).

**Commit:** `feat(charts): add interactive cross-filtering analytic charts`

---

### T34 — Malhas TopoJSON (UFs + municípios por UF)
**Depends on:** T33 · **SPEC:** §3.3 (`public/geo`, `scripts/geo`), §14.6, §19 · **Executar antes do T26**

**Entregáveis**
- `scripts/geo/build-geo.mjs` + `scripts/geo/README.md`: baixa as malhas oficiais do IBGE (API de malhas, dados públicos), simplifica com `mapshaper` e converte para TopoJSON. Registra a fonte, a data e a licença.
- `public/geo/br-uf.topo.json` (objeto `uf`, propriedade `sigla`) e `public/geo/municipios/{UF}.topo.json` (objeto `municipios`, propriedades `cod` e `nome`), **commitados**.
- `test/fixtures/geo/`: malha mínima de teste (3 UFs fictícias e alguns municípios), usada pelos testes de UI.
- Se a rede ou a API do IBGE falharem durante o ticket: parar e pedir os arquivos ao usuário (risco R5 do plano).

**Critérios de aceite**
- [ ] `br-uf.topo.json` ≤ 150 KB, com 27 features e siglas válidas.
- [ ] Cada `municipios/{UF}.topo.json` ≤ 250 KB. A soma dos municípios é 5.570 (± novos municípios oficiais, registrado no README).
- [ ] Todo `cod` da malha existe em `ibge-municipios.json` (T33) com a mesma UF.

**Cenários de teste (TDD)**
- Lê os arquivos de `public/geo` e verifica os tamanhos, a contagem de features e as propriedades.
- Os municípios de cada `{UF}.topo.json` têm `cod` começando com o `ibgeCode` da UF.
- A fixture de teste é um TopoJSON válido (`topojson.feature` não lança erro).

**Fora do escopo:** renderização.

**Commit:** `chore(geo): add simplified IBGE state and municipality topojson meshes`

---

### T26 — Mapa · nível Brasil
**Depends on:** T22, T34 · **SPEC:** §8.4, §14.1 (tokens do mapa), §14.6 (nível Brasil), D28, D29, D31

**Entregáveis**
- Dependências `d3-geo`, `d3-zoom`, `d3-selection` e `topojson-client` (+ tipos).
- `src/features/map/geo/{projection.ts,breaks.ts,load-mesh.ts}`: projeção (`geoMercator().fitSize`), faixas da legenda (função pura) e carregamento da malha com cache no cliente e injeção para testes.
- `src/features/map/{NapenMap.tsx,BrazilLevel.tsx,MetricTabs.tsx,MapTooltipCard.tsx,CalloutLabels.tsx,NationalBadge.tsx,MapLegend.tsx,MapError.tsx}`, integrados na página.
- `NapenMap` decide o nível por `map.focus`; neste ticket o nível Estado mostra só um placeholder (T35).

**Critérios de aceite**
- [ ] Visual da §14.6: UFs coloridas pelo indicador, rótulo "UF ▪ valor", caixas laterais com linha-guia para as UFs `callout`, caixa "🌐 Brasil", legenda de 5 faixas com o nome do indicador.
- [ ] Abas Centros | Profissionais | Equipamentos trocam cor, rótulos e legenda **sem** nova requisição.
- [ ] Hover/foco mostra o cartão da §14.6, com a nota de D31 quando aplicável. Clique/Enter chama `enterState(uf)`.
- [ ] Com 2+ UFs em `states`, as não selecionadas ficam esmaecidas.
- [ ] Toque: primeiro toque mostra o cartão com "Ver estado", segundo toque entra.
- [ ] Falha ao carregar a malha mostra `MapError` com "Tentar novamente".

**Cenários de teste (TDD)** (malha de teste do T34, sem mock de biblioteca)
- `breaks.ts`: `[0,0,0]` → só a faixa neutra; `[1,2,3,…,40]` → 5 faixas crescentes "arredondadas"; valores todos iguais → 1 faixa; 0 sempre isolado; resultado determinístico.
- Renderiza um `<path>` por UF com `aria-label="Pernambuco: 12 centros"`.
- `MetricTabs`: trocar para "Equipamentos" chama `setMetric('equipment')` e muda os rótulos para `equipmentUnits`.
- Hover em PE mostra o cartão com centros, % do país, profissionais, equipamentos, natureza e principais modalidades. `Esc` fecha.
- Clique em PE chama `enterState('PE')`. Enter com foco em PE também.
- `CalloutLabels` renderiza caixas só para as UFs `callout` presentes na malha.
- Com `states=['PE','SP']`, as outras UFs recebem a classe/opacidade de esmaecida.
- Pointer `touch`: 1º toque abre o cartão e não navega; o botão "Ver estado" navega.
- `load-mesh` rejeitado → `MapError`; "Tentar novamente" refaz o carregamento.

**Fora do escopo:** nível Estado (T35), drawer (T28).

**Commit:** `feat(map): add national choropleth level with metric tabs and tooltip cards`

---

### T35 — Mapa · nível Estado
**Depends on:** T26 · **SPEC:** §8.4 (`focus`, `markers`), §14.6 (nível Estado), §18, D28, D30

**Entregáveis**
- `src/features/map/{StateLevel.tsx,Breadcrumb.tsx,ZoomControls.tsx,MunicipalityCard.tsx,CenterDots.tsx}`.
- Zoom animado com `d3-zoom` até o retângulo da UF (750 ms; sem animação com `prefers-reduced-motion`). Botões + / − e arrastar.
- Carregamento sob demanda de `municipios/{UF}.topo.json`, com cache no cliente e estado de carregamento sobre o mapa.

**Critérios de aceite**
- [ ] Com `focus ≠ null`: demais UFs esmaecidas, municípios da UF coloridos pelo indicador (sem centro = neutro), pontos dos centros, breadcrumb "Brasil › {UF}".
- [ ] "← Brasil", `Esc` (sem cartão aberto) e o "Voltar" do navegador voltam ao nível Brasil.
- [ ] Hover/foco no município mostra o cartão (nome, 3 números, até 5 centros + "e mais n" ou "Nenhum centro mapeado").
- [ ] Clique no ponto ou no nome do centro no cartão chama `openCenter(id)`.
- [ ] Legenda recalculada para os valores do nível Estado.

**Cenários de teste (TDD)**
- Com `focus` da malha de teste: renderiza os municípios da UF e o breadcrumb.
- Município com centros: cartão lista os centros; com 7 centros mostra 5 + "e mais 2". Sem centro: "Nenhum centro mapeado".
- Clique no ponto chama `openCenter('ctr_x')`. Clique no nome do centro no cartão também.
- "← Brasil" chama `exitToBrazil()`. `Esc` com cartão aberto fecha só o cartão; sem cartão, chama `exitToBrazil()`.
- `focus` com UF sem centros: tudo neutro e legenda "Nenhum centro nesta UF".
- Centro cujo `cityIbgeCode` não está na malha: o ponto ainda aparece se tiver coordenadas; nenhum erro é lançado.
- Botões + / − alteram a escala (verificado pelo `transform` do grupo).
- Falha ao carregar a malha de municípios → `MapError` dentro do mapa; o resto da página segue.

**Fora do escopo:** conteúdo do drawer (T28).

**Commit:** `feat(map): add state drill-down level with municipalities and center dots`

---

### T27 — Diretório em abas + tabelas + paginação
**Depends on:** T22 · **SPEC:** §11.3, §14.3 (DirectoryTabs, tabelas, Pagination), §14.4

**Entregáveis**
- Dependência `@tanstack/react-table`. Componentes shadcn `tabs`, `table`, `select` e `tooltip`.
- `src/features/directory/{DirectoryTabs,CentersTable,ProfessionalsTable,EquipmentsTable,DataTable,Pagination,SortHeader,DirectoryEmpty}.tsx`.
- `page.tsx` chama o `directory.list<Tab>` certo de acordo com a aba e passa o `Paginated<...>`. Os contadores das abas vêm de `meta.scopeCounts` (já existe desde a T07/T20).

**Critérios de aceite**
- [ ] As colunas são exatamente as da §14.3. Ordenação clicável pelo cabeçalho só nas chaves da whitelist (§11.3).
- [ ] Os links Lattes/ORCID abrem em nova aba com `rel="noopener noreferrer"`.
- [ ] O equipamento com quantity 0 mostra o badge "Indisponível".
- [ ] As tabelas rolam horizontalmente dentro do próprio container em mobile.

**Cenários de teste (TDD)**
- `DirectoryTabs`: clicar em "Pesquisadores & Clínicos" chama `setTab('professionals')`. Os contadores aparecem nas abas.
- `CentersTable`: renderiza as colunas. "+n" aparece quando há mais de 3 modalidades. Clique ou `Enter` na linha chama `openCenter(id)`.
- `ProfessionalsTable`: chips de centro com papel. Sem Lattes, não aparece o link.
- `EquipmentsTable`: o badge ANVISA mostra o rótulo. Clicar no nome do centro chama `openCenter`.
- `Pagination`: "21–40 de 95". "Anterior" desabilitado na página 1. Trocar o pageSize chama `set({pageSize, page:1})`.
- `SortHeader`: clicar alterna asc/desc. Coluna sem sort não é clicável.
- Estado vazio: aba Centros vazia mostra "Nenhum centro encontrado" + "Limpar filtros". Aba Pesquisadores vazia mostra a mensagem específica.

**Fora do escopo:** conteúdo do drawer (T28).

**Commit:** `feat(directory): add tabbed paginated directory tables`

---

### T28 — Drawer do centro
**Depends on:** T27 · **SPEC:** §9 (CenterDetailDTO), §14.3 (CenterDrawer), §14.4, §14.7

**Entregáveis**
- `src/features/center-drawer/{CenterDrawer,DrawerHeader,LocationContact,TeamSection,EquipmentSection,ServicesSection,CenterNotFound}.tsx`.
- `page.tsx` passa `detail` (ou `null` quando o `center` é inválido) e o drawer abre quando `center` está presente na URL.

**Critérios de aceite**
- [ ] Sheet à direita (560 px) a partir de `md`, tela cheia abaixo de `md`. Fechar remove `center` da URL. "Voltar" do navegador fecha.
- [ ] Foco preso no drawer e devolvido ao elemento de origem ao fechar.
- [ ] Contatos com `mailto:`/`tel:`. Site e Instagram com `rel` seguro.

**Cenários de teste (TDD)**
- Com um `CenterDetailDTO` completo, as 6 seções aparecem (cabeçalho, localização/contato, modalidades, equipe, equipamentos, serviços) e o rodapé mostra "Atualizado em 01/10/2026".
- Equipe: o Coordenador vem primeiro. Os links Lattes/ORCID têm `href` e `rel` corretos.
- Equipamentos: o status ANVISA e a finalidade aparecem com rótulos.
- Serviços: pilar com badge colorido, condições com rótulo e "Sem tipo de acesso" quando `accessTypes` está vazio.
- Centro sem coordenadas e sem contato opcional: as seções omitem os campos sem deixar rótulos vazios.
- `detail = null` com `center` na URL mostra "Centro não encontrado" e o botão fechar.
- Fechar (× ou `Esc`) chama `closeCenter()`.

**Fora do escopo:** —

**Commit:** `feat(center): add center profile drawer`

---

### T29 — Menu de exportação
**Depends on:** T21, T22 · **SPEC:** §15, §14.3 (ExportMenu)

**Entregáveis**
- Componente shadcn `dropdown-menu`. `src/features/export/ExportMenu.tsx` no header.
- `src/lib/export-url.ts`: `buildExportUrl(filters, tab, format)`, que reutiliza `serializeFilters`.

**Critérios de aceite**
- [ ] O menu oferece "CSV da aba atual" e "JSON da aba atual". O nome da aba aparece no texto.
- [ ] O download usa um `<a href download>` apontando para `/api/v1/export?...`, sem `fetch` no cliente.

**Cenários de teste (TDD)**
- `buildExportUrl({states:['PE']}, 'professionals', 'csv')` resulta em `/api/v1/export?states=PE&tab=professionals&format=csv`.
- `buildExportUrl({}, 'centers', 'json')` não tem params de filtro.
- O `ExportMenu` renderiza os 2 itens com `href` corretos para os filtros atuais.

**Fora do escopo:** —

**Commit:** `feat(export): add filtered CSV/JSON export menu`

---

## Fase 6 · Fechamento

### T30 — Estados globais (loading/vazio/erro) e integração final
**Depends on:** T23, T24, T25, T26, T27, T28, T29, T35 · **SPEC:** §12.1, §14.4, §18

**Entregáveis**
- `src/app/loading.tsx` (skeletons do layout inteiro), `error.tsx` (mensagem + "Tentar novamente"), `not-found.tsx`.
- `<Suspense>` por seção em `page.tsx`, com fallbacks específicos.
- Indicador de "atualizando" (T22) ligado a todas as mudanças de URL.
- Revisão de todos os casos de borda da §18 que tocam a UI.

**Critérios de aceite**
- [ ] Todos os estados da tabela §14.4 são alcançáveis e verificados.
- [ ] Todos os casos de borda da §18 estão cobertos por algum teste (checklist no PR/commit, referenciando o arquivo de teste).

**Cenários de teste (TDD)**
- `error.tsx`: renderiza a mensagem e chama `reset` ao clicar.
- Teste de integração do `DashboardShell` com um `DashboardViewDTO` vazio: KPIs em 0, `ChartEmpty` nos gráficos e `DirectoryEmpty` com "Limpar filtros".
- Uma URL com `center=inexistente` + filtros válidos faz o drawer mostrar "não encontrado" e a página continuar renderizando.
- Uma URL com `page=999` mostra a última página.
- Checklist da §18: um teste por linha que ainda não estiver coberto pelos tickets anteriores.

**Fora do escopo:** novos recursos.

**Commit:** `feat(ui): add global loading, empty and error states`

---

### T31 — Hardening: acessibilidade, desempenho, cobertura
**Depends on:** T30 · **SPEC:** §14.6, §14.7, §17.1, §19

**Entregáveis**
- `vitest-axe` (ou `jest-axe`) nos testes dos componentes principais.
- `src/server/services/perf.test.ts`: `buildIndex` e `getDashboard` com o dataset **gerado**, com limites generosos (100 ms / 50 ms × 3 de tolerância), marcados para não ficarem instáveis em CI (`retry: 2`).
- Limites de cobertura da §17.1 configurados em `vitest.config.ts` (falham o `npm run coverage`).
- Script `verify` passa a incluir `coverage`.
- README atualizado: arquitetura, como trocar o repositório (SPEC §10) e comandos.

**Critérios de aceite**
- [ ] Zero violações do axe (nível sério/crítico) em `FilterSidebar`, `KpiRow`, `NapenMap` (dois níveis), `DirectoryTabs` + tabela e `CenterDrawer`.
- [ ] Cobertura ≥ os limites definidos. `npm run verify` verde.
- [ ] `npm run build` verde. Malhas dentro dos limites da §19.
- [ ] Nível Estado de MG (~850 municípios) renderiza sem travar (verificação manual com o Performance do navegador, registrada no commit).
- [ ] Navegação completa por teclado verificada manualmente (checklist no commit).

**Cenários de teste (TDD)**
- `expect(await axe(container)).toHaveNoViolations()` para cada componente listado.
- Testes de desempenho (acima).
- Os testes de tamanho das malhas do T34 continuam verdes.

**Fora do escopo:** E2E.

**Commit:** `chore: harden accessibility, performance budgets and coverage thresholds`

---

## Fase 7 · Integração com a planilha Google

> Testes desta fase **nunca** acessam a rede: usam `FakeSheetSource` e `fetch` falso. O acesso real à planilha só acontece no T40, de forma manual e guiada.

### T36 — Parser da planilha (modelo, células, `rowsToDataset`)
**Depends on:** T08, T33 · **SPEC:** §16A.1, §16A.2, §16A.3, §17.7 (G1–G9), D23–D25, D30

**Entregáveis**
- `src/server/repositories/spreadsheet/ISheetSource.ts` (`SheetTab`, `ISheetSource`).
- `sheet-template.ts`: abas, colunas, obrigatoriedade e parser de cada coluna, como **fonte única** (usada também pela planilha-modelo e pelo guia).
- `cell-parsers.ts`: listas, booleanos, números com vírgula, enums por código/rótulo/apelido, condições por id/rótulo/alias.
- `rows-to-dataset.ts`: `rowsToDataset(tabs, resolver)` com validação por linha + integridade em cascata (§16A.3).
- `dataset-to-rows.ts`: inverso, com rótulos pt-BR.
- `test/fakes/FakeSheetSource.ts` e `test/fixtures/sheet-rows/` (linhas válidas e sujas).

**Critérios de aceite**
- [ ] Dataset resultante sempre satisfaz a SPEC §4.1, mesmo com entrada suja.
- [ ] Toda issue tem aba, linha (1-based, como na planilha) e, quando couber, coluna.

**Cenários de teste (TDD)**
- **G1–G9** da SPEC §17.7.
- Linha totalmente vazia não gera issue.
- Duas linhas com o mesmo `id` → a segunda é descartada com `DUPLICATE_ID`.
- `membro_verificado = "S"` → `true`; `"talvez"` → `INVALID_CELL`.
- `condicoes = "Acidente vascular cerebral, TOC"` → `['avc','toc']`.

**Fora do escopo:** acesso ao Google (T38).

**Commit:** `feat(sheets): parse spreadsheet rows into a validated dataset with issue reporting`

---

### T37 — Planilha-modelo `.xlsx` gerada do mock
**Depends on:** T10, T36 · **SPEC:** §16A.6

**Entregáveis**
- devDependency `exceljs` (e `tsx` para rodar o script).
- `scripts/generate-sheet-template.ts` + script `npm run sheet:template` → `out/napen-planilha-modelo.xlsx` (5 abas + `LEIA-ME`). A pasta `out/` fica no `.gitignore`.
- Cabeçalhos em negrito, linha 1 congelada e validação de dados (lista suspensa) nas colunas de enum de valor único (tipo, natureza, UF, papel, pilar, titulação, profissão, ANVISA).

**Critérios de aceite**
- [ ] O arquivo abre no Google Sheets (Arquivo → Importar) com as 5 abas e os cabeçalhos exatos de `sheet-template.ts`.
- [ ] A aba `LEIA-ME` descreve as regras da SPEC §16A.2.

**Cenários de teste (TDD)**
- Gerar o workbook em memória e relê-lo com `exceljs`: abas e cabeçalhos iguais ao modelo; número de linhas igual ao dataset.
- Ida e volta: ler o workbook como `SheetTab[]` → `rowsToDataset` → igual a `generateDataset({ seed: 2018 })`, 0 issues.

**Fora do escopo:** upload automático para o Google.

**Commit:** `feat(sheets): generate xlsx spreadsheet template from mock dataset`

---

### T38 — `GoogleSheetsSource` + `SpreadsheetNapenRepository` + relatório de issues
**Depends on:** T20, T21, T36 · **SPEC:** §10, §12.2 (`/admin/data-issues`), §16A.1, §16A.5, §17.7 (G10, G14–G16), D22, D24, D25

**Entregáveis**
- Dependência `google-auth-library`.
- `google/GoogleSheetsSource.ts`: JWT da conta de serviço, `getRevision()` (Drive `files.get?fields=version,modifiedTime`) e `readTabs()` (Sheets `values:batchGet`), timeout 10 s, 1 nova tentativa em 429/5xx, erros → `RepositoryError`. `fetch` injetável.
- `SpreadsheetNapenRepository.ts`: carrega uma vez por revisão; `version` = revisão do Drive; `getDataIssues()`.
- `server/container.ts`: `NAPEN_DATA_SOURCE=sheets` com validação das variáveis (§16A.5).
- Rota `GET /api/v1/admin/data-issues` (Bearer, comparação em tempo constante).
- `.env.example` com todas as variáveis da §16A.5, sem valores reais.

**Critérios de aceite**
- [ ] `SpreadsheetNapenRepository` passa em `describeRepositoryContract` com `FakeSheetSource` (dados limpos e sujos).
- [ ] Nenhuma credencial aparece em log ou mensagem de erro.

**Cenários de teste (TDD)**
- Contrato com `FakeSheetSource(datasetToRows(mini))` e com as linhas sujas (`expectNoIssues: false`).
- Mesma revisão → `readTabs` chamado 1 vez; revisão nova → lido de novo.
- **G10, G14, G15, G16** da SPEC §17.7.
- `GoogleSheetsSource` com `fetch` falso: URL do `batchGet` contém as 5 abas; header `Authorization: Bearer …`; resposta 403 → `RepositoryError` com mensagem orientando a compartilhar a planilha com a conta de serviço.

**Fora do escopo:** webhook e atualização no navegador (T39).

**Commit:** `feat(sheets): add google sheets data source and spreadsheet repository`

---

### T39 — Atualização quase em tempo real (webhook, versão, watcher, Apps Script)
**Depends on:** T38, T22 · **SPEC:** §11.1A, §12.2 (`/version`, `/webhooks/sheet-updated`), §14.4 (dados desatualizados / novos), §16A.4, §17.7 (G11–G13), D26, D27

**Entregáveis**
- `src/server/services/freshness.service.ts` (`getVersion`, `handleSheetUpdated` com limite de 1×/5 s).
- Rotas `GET /api/v1/version` e `POST /api/v1/webhooks/sheet-updated`.
- `src/features/freshness/{DataFreshnessWatcher.tsx,StaleDataBanner.tsx}` + toast "Dados atualizados" (componente `sonner` do shadcn), integrados no layout.
- `scripts/apps-script/onChange.gs`: lê `NAPEN_WEBHOOK_URL` e `NAPEN_WEBHOOK_SECRET` das Propriedades do script e faz o POST; inclui a função `instalarGatilho()`.

**Critérios de aceite**
- [ ] Com o app rodando e a planilha de teste ligada (T40), uma edição aparece no navegador aberto em ≤ 60 s sem recarregar a página, mantendo filtros, aba e drawer.
- [ ] `meta.dataStale = true` mostra a faixa de dados desatualizados.

**Cenários de teste (TDD)**
- **G11, G12, G13** da SPEC §17.7.
- `/version` devolve `DatasetVersionDTO` válido e `Cache-Control: no-store`.
- `DataFreshnessWatcher` (timers falsos): consulta a cada 30 s só com a aba visível; consulta imediata ao voltar a ficar visível; versão diferente → `router.refresh()` + toast; mesma versão → nada; erro de rede → silencioso.
- `StaleDataBanner` mostra a data/hora formatada de `dataUpdatedAt`.
- `onChange.gs`: revisão manual (não há runtime de Apps Script nos testes); um teste verifica que o arquivo não contém URL nem segredo literais.

**Fora do escopo:** guia de configuração (T40).

**Commit:** `feat(sheets): near real-time refresh via apps script webhook and version polling`

---

### T40 — Guia de configuração + validação com a planilha de teste real
**Depends on:** T37, T39 · **SPEC:** §16A, §19

**Entregáveis**
- `docs/SETUP_GOOGLE_SHEETS.md`, passo a passo com prints opcionais:
  1. Criar projeto no Google Cloud, ativar Sheets API e Drive API.
  2. Criar a conta de serviço e a chave JSON; preencher `.env.local` (e as variáveis na Vercel).
  3. Gerar `npm run sheet:template`, importar no Google Sheets, compartilhar com o e-mail da conta de serviço como **Leitor**.
  4. Colar `onChange.gs` no Apps Script, preencher as Propriedades do script e rodar `instalarGatilho()`.
  5. Trocar a planilha de teste pela definitiva: mudar `NAPEN_SHEET_ID` e conferir `/api/v1/admin/data-issues`.
  6. Solução de problemas (403, 429, gatilho que não dispara, linhas rejeitadas).
- Execução **manual e guiada com o usuário** do passo a passo contra a planilha de teste real, com o resultado registrado no commit.

**Critérios de aceite**
- [ ] Com `NAPEN_DATA_SOURCE=sheets`, o dashboard mostra os dados da planilha de teste.
- [ ] Editar uma célula (ex.: quantidade de um equipamento) reflete no navegador aberto em ≤ 60 s.
- [ ] Inserir uma linha inválida a faz aparecer em `/admin/data-issues`, e o restante continua exibido.

**Cenários de teste:** roteiro manual acima (sem testes automatizados novos).

**Commit:** `docs(sheets): add google sheets setup guide and validate live integration`

---

### T32 — *(Opcional)* E2E com Playwright
**Depends on:** T40 · **SPEC:** §0 (opcional)

**Entregáveis**
- Playwright configurado com o projeto Chromium e o script `test:e2e` (fora do `verify`).
- 4 fluxos E2E.

**Cenários de teste**
1. Abrir `/`, buscar "LANA" e ver o centro na tabela. Abrir o drawer e ver a equipe.
2. Clicar em PE no mapa: a URL contém `states=PE`, o mapa entra no nível Estado, o KPI de cobertura mostra "1 de 27 UFs" e o "Voltar" do navegador volta ao Brasil.
3. Aplicar `modalities=rTMS` + `access=SUS_GRATUITO` e exportar o CSV: o arquivo baixado começa com o BOM e tem o header esperado.
4. Viewport mobile (375 px): abrir o Sheet de filtros, marcar "Nordeste", fechar e ver o badge "1" no botão Filtros.

**Commit:** `test(e2e): add playwright smoke flows`
