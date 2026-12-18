# SPEC — Dashboard Nacional da Rede NAPeN (Protótipo v1)

> Status: **Aprovada para quebra em tickets** · Data: 2026-11-12 · **Rev. 2** (2026-11-12): fonte Google Sheets, atualização quase em tempo real, mapa SVG em dois níveis (D22–D31)
> Fontes: `docs/context/01-domain-context-napen.txt`, `docs/context/02-architecture-and-data-contracts.txt`, `docs/context/03-ui-ux-and-functional-reqs.txt` + decisões do planning (§1).
> Em caso de conflito, **esta SPEC prevalece** sobre os documentos de contexto.

---

## Índice

0. [Escopo](#0-escopo)
1. [Registro de decisões](#1-registro-de-decisões)
2. [Stack e configuração](#2-stack-e-configuração)
3. [Arquitetura e estrutura de pastas](#3-arquitetura-e-estrutura-de-pastas)
4. [Modelo de domínio (entidades)](#4-modelo-de-domínio-entidades)
5. [Taxonomias e rótulos](#5-taxonomias-e-rótulos)
6. [Contrato de filtros](#6-contrato-de-filtros)
7. [Semântica do motor de filtros](#7-semântica-do-motor-de-filtros)
8. [KPIs, facetas e gráficos](#8-kpis-facetas-e-gráficos)
9. [DTOs de saída (projeções)](#9-dtos-de-saída-projeções)
10. [Repositório desacoplado](#10-repositório-desacoplado)
11. [Serviços de aplicação](#11-serviços-de-aplicação)
12. [Rotas (páginas e API)](#12-rotas-páginas-e-api)
13. [Estado na URL](#13-estado-na-url)
14. [UI: layout, componentes e estados](#14-ui-layout-componentes-e-estados)
15. [Exportação](#15-exportação)
16. [Dados mock](#16-dados-mock)
16A. [Fonte Google Sheets e atualização](#16a-fonte-google-sheets-e-atualização)
17. [Estratégia de testes](#17-estratégia-de-testes)
18. [Casos de borda](#18-casos-de-borda)
19. [Requisitos não funcionais](#19-requisitos-não-funcionais)
20. [Definition of Done (por ticket)](#20-definition-of-done-por-ticket)

---

## 0. Escopo

**Dentro:**
- Frontend completo do dashboard (busca, filtros, KPIs, mapa, gráficos, diretório em abas, drawer do centro, exportação).
- Backend da aplicação no próprio Next.js: motor de filtros cruzados, agregação de KPIs/facetas/gráficos, paginação, exportação e API REST `/api/v1`.
- `MockNapenRepository` em memória, com dados determinísticos e realistas do Brasil. É a fonte padrão em desenvolvimento e nos testes.
- `SpreadsheetNapenRepository`: leitura **somente leitura** de uma planilha Google privada, no modelo de abas definido pelo sistema (§16A), com atualização quase em tempo real no dashboard.

**Fora:**
- Banco de dados físico, migrations, escrita na planilha.

> Numeração da §14: 14.1 tokens · 14.2 layout · 14.3 componentes · 14.4 estados · 14.6 mapa · 14.7 acessibilidade (a 14.5 foi absorvida pela 14.6 na Rev. 2).
- Autenticação, área administrativa, edição de dados (dashboard público e somente leitura).
- i18n além de pt-BR, modo escuro, E2E com navegador real (Playwright fica como ticket opcional no fim).

---

## 1. Registro de decisões

| # | Tema | Decisão |
|---|---|---|
| D1 | Correlação de filtros | `modalities`, `conditions` e `accessTypes` são **correlacionados por serviço** (o mesmo serviço precisa satisfazer todos os ativos). Os demais filtros são independentes, no nível do centro. Ver §7. |
| D2 | Combinação | **OU** dentro de uma faceta, **E** entre facetas. |
| D3 | Escopo dos KPIs | Cada KPI conta **a própria entidade**, restrita por todos os filtros que se aplicam a ela. Ex.: com `professions=[Médico]`, o KPI 2 conta só médicos. |
| D4 | Contadores nas facetas | Sim. Contagem de **centros** que satisfazem todos os filtros **exceto o da própria faceta**. |
| D5 | Natureza jurídica | Novo eixo `legalNature` (`PUBLICO`/`PRIVADO`/`FILANTROPICO`), separado de `CenterType`. Também é filtrável. |
| D6 | Equipamento multimodal | `Equipment.modalities: Modality[]` (mínimo 1). |
| D7 | Condições clínicas | Taxonomia **fechada** em dois níveis (grupo → condição), referenciada por `id`. |
| D8 | Mock | Instituições reais (UFPE, USP, ...). Laboratórios, clínicas e **pessoas 100% fictícios**. Lattes/ORCID com formato válido, mas inexistentes. |
| D9 | Volume | ~80 centros nas 27 UFs (concentrados no SE/NE), ~300 profissionais (~20% com vínculo em mais de um centro), ~250 registros de equipamento. |
| D10 | Privacidade | Sem e-mail/telefone de pessoas. Só o contato institucional do centro. |
| D11 | Mapa | ~~React-Leaflet~~ **Substituída por D28.** |
| D12 | Cross-filter | Clicar em barra/fatia de gráfico **alterna** o filtro correspondente. O comportamento do clique no mapa está em D28. UFs fora do filtro ficam **esmaecidas**, não somem. |
| D13 | Estado | `nuqs` com parsers derivados do schema Zod. Busca com debounce de 300 ms também vai para a URL. |
| D14 | Busca | Sem diferenciar acentos e maiúsculas (normalização NFD), por substring, tokens combinados com E. Feita no serviço, sem biblioteca fuzzy. |
| D15 | Diretório | TanStack Table (headless) + paginação **no servidor**, `pageSize` padrão 20 e máximo 100. |
| D16 | Fluxo de dados | RSC + `nuqs` (`shallow: false`) + `useTransition`. Os Server Components chamam serviços. `/api/v1` existe para export e consumo externo, sobre os **mesmos** serviços. |
| D17 | Export | Exporta a **aba ativa** com todos os filtros (sem paginação). CSV com `;`, BOM UTF-8 e proteção contra injeção de fórmula. JSON com o DTO completo. |
| D18 | Versões | Majors estáveis mais recentes no momento do setup (Next ≥ 15, React 19, Tailwind v4, shadcn atual), fixadas exatas no `package.json`. Deploy alvo: Vercel. |
| D19 | Idioma | Somente pt-BR. Rótulos centralizados em `domain/taxonomy/labels.ts`. |
| D20 | Testes | Contrato do repositório + unitários do motor em tabela + RTL nos componentes. Recharts mockado no jsdom; o mapa SVG roda de verdade no jsdom com uma malha de teste. |
| D21 | Arquitetura do repositório | **Opção A**: o repositório entrega coleções e o motor roda em memória no serviço. As assinaturas aceitam um `options` opcional (que o mock ignora) para permitir que filtros sejam empurrados ao banco no futuro. |
| D22 | Fonte real | **Google Sheets privada**, lida via conta de serviço (Sheets API + Drive API, somente leitura). Seleção por `NAPEN_DATA_SOURCE=mock\|sheets`. Mock é o padrão. |
| D23 | Modelo da planilha | **O sistema define o modelo**: 5 abas com cabeçalhos fixos (§16A.2). A planilha de teste é gerada a partir do mock. Trocar pela definitiva = mudar `NAPEN_SHEET_ID`, desde que siga o modelo. Formato diferente → conversor dedicado, sem mexer no resto. |
| D24 | Independência de provedor | `SpreadsheetNapenRepository` = `ISheetSource` (só ele conhece o Google) + `rowsToDataset()` (comum). Outro provedor (ex.: Excel Online) = novo `ISheetSource`. |
| D25 | Validação tolerante | Fontes reais: linha inválida é **descartada** e registrada como `DatasetIssue` (aba, linha, coluna, motivo). O resto do dataset segue válido. O mock continua **estrito** (lança erro). Relatório em `/api/v1/admin/data-issues`. |
| D26 | Cache | Cache de dados do Next com tag `napen-dataset` (compartilhado entre instâncias na Vercel), com expiração de segurança de 120 s. O índice é memorizado por `version` em cada instância. Planilha indisponível → serve o último dataset válido com `meta.dataStale = true`. |
| D27 | Atualização quase em tempo real | Gatilho `onChange` do Google Apps Script → `POST /api/v1/webhooks/sheet-updated` (segredo compartilhado) → `revalidateTag`. Navegadores abertos consultam `/api/v1/version` a cada 30 s (só com a aba visível) e, se mudou, chamam `router.refresh()` mantendo os filtros. |
| D28 | Mapa | **SVG próprio** (`d3-geo` + `d3-zoom` + `topojson-client`), sem tiles, em **dois níveis**: **Brasil** (UFs coloridas, rótulos "UF valor", caixas laterais para UFs pequenas, total nacional) e **Estado** (zoom animado, municípios da UF, pontos dos centros, cartão por município). **Zoom = filtro**: o mapa entra no estado quando `states` tem **exatamente 1** UF. Clicar na UF aplica `states=[UF]`. "← Brasil" remove o filtro. |
| D29 | Indicador do mapa | Abas **Centros \| Profissionais \| Equipamentos**, sempre em **valores absolutos**. Param de URL `mapMetric`. Legenda em 5 faixas calculadas dos dados. |
| D30 | Município | `Center.location.cityIbgeCode` (7 dígitos) liga o centro ao desenho do município. Na planilha, a coluna é opcional: sem ela, o código é resolvido por (nome normalizado + UF) na tabela oficial do IBGE. Sem correspondência → issue e linha descartada. |
| D31 | Contagem por UF | Profissionais por UF/município contam quem tem vínculo com centro ∈ C* naquele recorte. Uma pessoa em PE e SP conta nos **dois** cartões estaduais e **uma vez** no total nacional. O cartão exibe a nota. |

---

## 2. Stack e configuração

| Camada | Escolha |
|---|---|
| Framework | Next.js (App Router), TypeScript, Node ≥ 20 |
| UI | Tailwind CSS v4, shadcn/ui (Radix), lucide-react |
| Tabelas | @tanstack/react-table v8 |
| Mapa | d3-geo, d3-zoom, d3-selection, topojson-client (SVG renderizado pelo React; d3 só para projeção e zoom). Malhas do IBGE preparadas com `mapshaper` (devDependency) |
| Google | google-auth-library (JWT da conta de serviço) + `fetch` nas REST APIs do Sheets v4 e Drive v3. **Sem** o pacote `googleapis` (pesado) |
| Planilha-modelo | exceljs (devDependency): gera o `.xlsx` de teste a partir do mock |
| Gráficos | recharts |
| URL state | nuqs |
| Validação | zod (todas as formas de dados vêm de schemas; tipos via `z.infer`) |
| Mock | @faker-js/faker (locale `pt_BR`, seed fixo). Fica em `dependencies`, porque o mock roda em runtime, mas só pode ser importado por `server/repositories/mock/**` |
| Testes | vitest, @testing-library/react, @testing-library/user-event, @testing-library/jest-dom, jsdom, @vitest/coverage-v8 |
| Qualidade | eslint (config Next + typescript-eslint strict), prettier |

> **Nota de versões (2026-11-12):** as versões estáveis atuais são Next 16 e Zod 4. Os trechos de código Zod desta SPEC são **ilustrativos** (estilo Zod 3) e devem ser escritos com a API do Zod 4. Ver o mapeamento e os ajustes do Next 16 em [`IMPLEMENTATION_PLAN.md` §5](IMPLEMENTATION_PLAN.md#5-ajustes-de-ambiente-sobre-a-spec-aplicar-no-t01t05).

**`tsconfig.json`** (obrigatório):
```jsonc
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "noFallthroughCasesInSwitch": true,
    "forceConsistentCasingInFileNames": true,
    "paths": { "@/*": ["./src/*"] }
  }
}
```

**ESLint** (obrigatório):
- `@typescript-eslint/no-explicit-any: error`, `@typescript-eslint/no-non-null-assertion: error`, `@typescript-eslint/consistent-type-imports: error`.
- `no-restricted-imports` aplicando as fronteiras da §3.2.

**Scripts `package.json`:**
```
dev, build, start
lint        → eslint .
typecheck   → tsc --noEmit
test        → vitest run
test:watch  → vitest
coverage    → vitest run --coverage
verify      → npm run lint && npm run typecheck && npm run test
geo:build   → node scripts/geo/build-geo.mjs          (gera public/geo/**; resultado commitado)
ibge:build  → node scripts/build-ibge-municipios.mjs  (gera ibge-municipios.json; commitado)
sheet:template → tsx scripts/generate-sheet-template.ts
```

---

## 3. Arquitetura e estrutura de pastas

### 3.1 Camadas

```
┌────────────────────────────────────────────────────────────────────┐
│ app/ (RSC pages + Route Handlers)          features/ (Client UI)    │
│   └─ chama services via container            └─ recebe DTOs por props│
├────────────────────────────────────────────────────────────────────┤
│ server/services/   orquestram: repo → index → engine → DTO          │
├────────────────────────────────────────────────────────────────────┤
│ server/engine/     funções PURAS: filtros, busca, KPIs, facetas,    │
│                    gráficos, paginação, ordenação, export           │
├────────────────────────────────────────────────────────────────────┤
│ server/repositories/  INapenDataRepository ← MockNapenRepository    │
│                                         ← (futuro) DbNapenRepository│
├────────────────────────────────────────────────────────────────────┤
│ domain/            schemas Zod, tipos, taxonomias, rótulos (sem IO) │
└────────────────────────────────────────────────────────────────────┘
```

### 3.2 Regras de fronteira (aplicadas via ESLint)

| Módulo | Pode importar | **Não pode** importar |
|---|---|---|
| `domain/**` | nada além de `zod` | qualquer outro diretório |
| `server/engine/**` | `domain` | `repositories`, `services`, `next/*`, React |
| `server/repositories/**` | `domain`, `server/reference` (resolver município, D30) | `engine`, `services`, `features`, `app` |
| `server/repositories/mock/**`, `server/repositories/spreadsheet/**` | só podem ser importados por `server/container.ts`, scripts (`scripts/**`) e testes | — |
| `server/reference/**` (tabelas IBGE) | `domain` | `engine`, `services`, `features` (o engine recebe nomes já resolvidos no dataset) |
| `server/services/**` | `domain`, `engine`, a **interface** do repositório | implementações concretas do repositório |
| `features/**`, `components/**` | `domain` (tipos/labels), `lib` | `server/**` (inclusive tipos de entidade: só DTOs de `domain/schemas/dtos.ts`) |
| `app/**` | `server/container`, `server/http`, `features`, `domain` | `server/repositories/**`, `server/engine/**` |

Todo arquivo em `server/**` (exceto `engine` e testes) começa com `import 'server-only'`.

> **Aplicação (T02):** `eslint.config.mjs` (`no-restricted-imports`) e `test/architecture.test.ts` (`findViolations`) implementam esta tabela de forma independente. Arquivos de teste, `test/**` e `scripts/**` ficam fora das regras. O ESLint não vê imports relativos que saem da camada; o teste de arquitetura vê.

### 3.3 Árvore

```
.
├── docs/
│   ├── context/               # documentos originais
│   ├── SPEC.md
│   └── TICKETS.md             # gerado na Etapa 3
├── public/
│   └── geo/
│       ├── br-uf.topo.json         # TopoJSON das 27 UFs (prop. "sigla"), ≤ 150 KB
│       └── municipios/{UF}.topo.json  # municípios por UF (prop. "cod", "nome"), ≤ 250 KB cada
├── scripts/
│   ├── geo/README.md               # passos reprodutíveis (IBGE → mapshaper → topojson)
│   ├── geo/build-geo.mjs
│   ├── build-ibge-municipios.mjs   # gera src/server/reference/ibge-municipios.json
│   ├── generate-sheet-template.ts  # mock → out/napen-planilha-modelo.xlsx
│   └── apps-script/onChange.gs     # gatilho a colar no Apps Script da planilha
├── .env.example
├── src/
│   ├── app/
│   │   ├── layout.tsx         # fontes, NuqsAdapter, Toaster
│   │   ├── page.tsx           # Dashboard (RSC)
│   │   ├── loading.tsx
│   │   ├── error.tsx
│   │   ├── not-found.tsx
│   │   └── api/v1/
│   │       ├── dashboard/route.ts
│   │       ├── centers/route.ts
│   │       ├── centers/[id]/route.ts
│   │       ├── professionals/route.ts
│   │       ├── equipments/route.ts
│   │       ├── taxonomy/route.ts
│   │       ├── export/route.ts
│   │       ├── version/route.ts
│   │       ├── webhooks/sheet-updated/route.ts   # POST
│   │       └── admin/data-issues/route.ts        # Bearer token
│   ├── domain/
│   │   ├── schemas/
│   │   │   ├── enums.ts       # MacroRegion, UF, CenterType, LegalNature, ...
│   │   │   ├── entities.ts    # Center, Professional, Affiliation, Equipment, Service
│   │   │   ├── filters.ts     # DashboardFilters + parse leniente
│   │   │   └── dtos.ts        # projeções de saída
│   │   └── taxonomy/
│   │       ├── uf.ts          # 27 UFs: sigla, nome, região
│   │       ├── conditions.ts  # grupos + condições
│   │       └── labels.ts      # rótulos pt-BR de todos os enums
│   ├── server/
│   │   ├── container.ts       # composition root (único que conhece o Mock)
│   │   ├── repositories/
│   │   │   ├── INapenDataRepository.ts
│   │   │   ├── mock/
│   │   │   │   ├── MockNapenRepository.ts
│   │   │   │   ├── generator.ts       # gera NapenDataset determinístico
│   │   │   │   ├── prng.ts
│   │   │   │   └── seeds/             # instituições, cidades (+coords, cód. IBGE), fabricantes
│   │   │   └── spreadsheet/
│   │   │       ├── ISheetSource.ts            # contrato provider-agnostic
│   │   │       ├── sheet-template.ts          # abas e colunas (§16A.2) — fonte única
│   │   │       ├── rows-to-dataset.ts         # linhas → entidades + issues (tolerante)
│   │   │       ├── cell-parsers.ts            # listas, booleanos, enums por código/rótulo
│   │   │       ├── dataset-to-rows.ts         # inverso (usado pela planilha-modelo)
│   │   │       ├── SpreadsheetNapenRepository.ts
│   │   │       └── google/GoogleSheetsSource.ts
│   │   ├── reference/
│   │   │   ├── ibge-municipios.json   # { cod, nome, uf }[] (5.570)
│   │   │   └── municipios.ts          # resolveMunicipio(nome, uf), getMunicipio(cod)
│   │   ├── engine/
│   │   │   ├── dataset-index.ts       # Maps por id, adjacências
│   │   │   ├── normalize.ts           # normalização de texto
│   │   │   ├── search.ts
│   │   │   ├── filter-centers.ts
│   │   │   ├── scope.ts               # P* e E* a partir de C*
│   │   │   ├── kpis.ts
│   │   │   ├── facets.ts
│   │   │   ├── charts.ts
│   │   │   ├── map.ts
│   │   │   ├── projections.ts         # entidade → DTO
│   │   │   ├── paginate-sort.ts
│   │   │   └── export/{csv.ts,json.ts}
│   │   ├── services/
│   │   │   ├── dataset-loader.ts      # repo → NapenDataset (cache c/ tag) → índice (memo por versão)
│   │   │   ├── freshness.service.ts   # versão atual, revalidação via webhook
│   │   │   ├── dashboard.service.ts
│   │   │   ├── directory.service.ts
│   │   │   ├── center.service.ts
│   │   │   └── export.service.ts
│   │   └── http/
│   │       ├── parse-request.ts       # URLSearchParams → DashboardFilters
│   │       └── responses.ts           # json(), error()
│   ├── features/
│   │   ├── filters/      # Sidebar, FacetGroup, SearchBar, ActiveFiltersBar
│   │   ├── kpis/         # KpiRow, KpiCard
│   │   ├── map/          # NapenMap, BrazilLevel, StateLevel, MapTooltipCard, MapLegend,
│   │   │                 # MetricTabs, CalloutLabels, Breadcrumb, ZoomControls, geo/ (projeção, faixas)
│   │   ├── freshness/    # DataFreshnessWatcher (polling de versão + toast)
│   │   ├── charts/       # RegionChart, ModalityRanking, PillarChart, AccessChart
│   │   ├── directory/    # DirectoryTabs, CentersTable, ProfessionalsTable, EquipmentsTable
│   │   ├── center-drawer/# CenterDrawer + seções
│   │   └── export/       # ExportMenu
│   ├── components/ui/    # shadcn gerados
│   ├── lib/
│   │   ├── url-state.ts  # parsers nuqs + hook useDashboardFilters
│   │   ├── format.ts     # números pt-BR, plural
│   │   └── cn.ts
│   └── styles/globals.css  # tokens (§14.1)
└── test/
    ├── setup.ts
    ├── contracts/repository.contract.ts
    ├── fixtures/mini-dataset.ts        # dataset pequeno escrito à mão
    ├── fixtures/sheet-rows/            # linhas de planilha (válidas e sujas) para o parser
    ├── fakes/FakeSheetSource.ts        # ISheetSource em memória (sem rede)
    └── mocks/recharts.tsx
```

---

## 4. Modelo de domínio (entidades)

Formas **normalizadas** devolvidas pelo repositório. Nenhuma entidade embute outra: as relações são feitas por `id`.

```ts
// domain/schemas/enums.ts
export const MacroRegion = z.enum(['Norte', 'Nordeste', 'Centro-Oeste', 'Sudeste', 'Sul']);
export const UF = z.enum([
  'AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA',
  'PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO',
]);
export const CenterType   = z.enum(['PUBLIC_ACADEMIC','PRIVATE_CLINIC','HOSPITAL','INNOVATION_HUB']);
export const LegalNature  = z.enum(['PUBLICO','PRIVADO','FILANTROPICO']);
export const Pillar       = z.enum(['PESQUISA','ENSINO','ASSISTENCIA','INOVACAO']);
export const AccessType   = z.enum(['SUS_GRATUITO','PESQUISA_VOLUNTARIOS','PARTICULAR','CONVENIO']);
export const Modality     = z.enum([
  'tDCS','HD-tDCS','tACS','tRNS','rTMS','iTBS_cTBS','Navigated_TMS',
  'taVNS','tsDCS','FES','LIFU_tFUS','Neurofeedback_EEG','fNIRS',
]);
export const AcademicTitle = z.enum(['Graduado','Especialista','Mestre','Doutor','Pós-Doutor']);
export const Profession = z.enum([
  'Fisioterapeuta','Médico','Psicólogo','Fonoaudiólogo',
  'Terapeuta Ocupacional','Biomédico/Neurocientista','Engenheiro',
]);
export const AffiliationRole = z.enum(['Coordenador','Pesquisador','Clínico Associado']);
export const AnvisaStatus = z.enum(['REGISTRADO','NAO_REGISTRADO','USO_PESQUISA','NAO_INFORMADO']);
export const EquipmentPurpose = z.enum(['CLINICAL','RESEARCH']);
export const ConditionGroupId = z.enum([
  'REABILITACAO_NEUROFUNCIONAL','SAUDE_MENTAL','DOR_CRONICA',
  'NEUROPEDIATRIA','COMUNICACAO_DEGLUTICAO','COGNICAO_ENVELHECIMENTO',
]);
// Tipos: export type UF = z.infer<typeof UF>; etc.
```

```ts
// domain/schemas/entities.ts
const Id = z.string().min(1);

export const Center = z.object({
  id: Id,
  name: z.string().min(1),
  acronym: z.string().min(1).optional(),
  institutionName: z.string().min(1),
  type: CenterType,
  legalNature: LegalNature,
  declaredPillars: z.array(Pillar),          // pilares declarados pelo centro
  location: z.object({
    address: z.string().min(1),
    city: z.string().min(1),
    cityIbgeCode: z.string().regex(/^\d{7}$/), // D30: liga o centro ao desenho do município
    stateCode: UF,                            // região é DERIVADA (taxonomy/uf.ts)
    coordinates: z.object({
      lat: z.number().min(-34).max(6),
      lng: z.number().min(-74).max(-34),
    }).optional(),                            // centro sem geocodificação
  }),
  contact: z.object({
    email: z.string().email(),
    phone: z.string().optional(),
    website: z.string().url().optional(),
    instagram: z.string().regex(/^@[\w.]{1,30}$/).optional(),
  }),
  isVerifiedMember: z.boolean(),
  joinedYear: z.number().int().min(2018),     // ≤ ano corrente (refine)
  updatedAt: z.string().datetime(),
});

export const Professional = z.object({
  id: Id,
  fullName: z.string().min(1),
  title: AcademicTitle,
  profession: Profession,
  specialties: z.array(z.string().min(1)),
  lattesUrl: z.string().regex(/^https?:\/\/lattes\.cnpq\.br\/\d{16}$/).optional(),
  orcid: z.string().regex(/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/).optional(),
});

export const CenterAffiliation = z.object({
  centerId: Id,
  professionalId: Id,
  role: AffiliationRole,
});

export const Equipment = z.object({
  id: Id,
  centerId: Id,
  name: z.string().min(1),
  manufacturer: z.string().min(1),
  modalities: z.array(Modality).min(1),
  quantity: z.number().int().min(0),          // 0 = cadastrado mas indisponível
  anvisaStatus: AnvisaStatus,
  purposes: z.array(EquipmentPurpose).min(1),
});

export const ServiceOffering = z.object({
  id: Id,
  centerId: Id,
  name: z.string().min(1),
  pillar: Pillar,
  conditionIds: z.array(z.string()),          // ids de taxonomy/conditions.ts
  modalitiesUsed: z.array(Modality),
  accessTypes: z.array(AccessType),           // pode ser [] (ENSINO/INOVACAO)
});

export const NapenDataset = z.object({
  centers: z.array(Center),
  professionals: z.array(Professional),
  affiliations: z.array(CenterAffiliation),
  equipments: z.array(Equipment),
  services: z.array(ServiceOffering),
});
```

### 4.1 Invariantes do dataset (`validateDataset(ds): DatasetIssue[]`)

1. Ids únicos dentro de cada coleção. `CenterAffiliation` é única por `(centerId, professionalId)`.
2. Toda referência (`centerId`, `professionalId`, `conditionIds[]`) existe.
3. Todo profissional tem pelo menos 1 vínculo.
4. `joinedYear ≤ ano corrente`.
5. Os 2 primeiros dígitos de `cityIbgeCode` correspondem ao código IBGE numérico da `stateCode` (ex.: `26…` ↔ PE).

O `MockNapenRepository` valida o dataset gerado na construção e **lança erro** se houver issues. O `SpreadsheetNapenRepository` usa as mesmas regras, mas **descarta** o que viola e registra a issue (D25), de modo que o dataset entregue também satisfaz 1–5. As duas implementações passam no mesmo teste de contrato (§17.2).

`DatasetIssue` (forma única para mock e planilha):
```ts
{ code: 'DUPLICATE_ID' | 'DUPLICATE_AFFILIATION' | 'DANGLING_REF' | 'ORPHAN_PROFESSIONAL'
      | 'UNKNOWN_CONDITION' | 'FUTURE_JOINED_YEAR' | 'IBGE_UF_MISMATCH'
      | 'INVALID_CELL' | 'MISSING_COLUMN' | 'MUNICIPALITY_NOT_FOUND';
  entity: 'centers' | 'professionals' | 'affiliations' | 'equipments' | 'services';
  id?: string; sheetRow?: number; column?: string; detail: string }
```

### 4.2 Atributos derivados (calculados no `DatasetIndex`, nunca armazenados)

| Derivado | Regra |
|---|---|
| `macroRegion(center)` | `UF_TABLE[stateCode].region` |
| `modalities(center)` | ∪ `equipments[c].modalities` (quantity > 0) ∪ `services[c].modalitiesUsed` |
| `pillars(center)` | `declaredPillars` ∪ `services[c].pillar` |
| `accessTypes(center)` | ∪ `services[c].accessTypes` |
| `conditionIds(center)` | ∪ `services[c].conditionIds` |
| `professions(center)` | profissões dos profissionais vinculados |

---

## 5. Taxonomias e rótulos

### 5.1 UFs (`domain/taxonomy/uf.ts`)
Tabela com as 27 UFs `{ code, ibgeCode, name, region }` (ex.: `{ code: 'PE', ibgeCode: 26, name: 'Pernambuco', region: 'Nordeste' }`), seguindo a divisão do IBGE. Funções: `regionOf(uf)`, `ufsOf(region)`, `ufByIbgeCode(n)`.

Para a visão Brasil do mapa, a tabela também marca as UFs que usam **rótulo lateral** (`callout: true`): RN, PB, PE, AL, SE, ES, RJ e DF.

### 5.2 Condições (`domain/taxonomy/conditions.ts`)

| Grupo | ids |
|---|---|
| REABILITACAO_NEUROFUNCIONAL | `avc`, `lesao-medular`, `parkinson`, `esclerose-multipla`, `tce` |
| SAUDE_MENTAL | `depressao-refrataria`, `ansiedade`, `toc`, `esquizofrenia`, `dependencia-quimica` |
| DOR_CRONICA | `fibromialgia`, `dor-neuropatica`, `migranea` |
| NEUROPEDIATRIA | `tea`, `paralisia-cerebral`, `tdah` |
| COMUNICACAO_DEGLUTICAO | `afasia`, `disfagia` |
| COGNICAO_ENVELHECIMENTO | `alzheimer`, `dcl` |

Cada condição: `{ id, label, group, aliases: string[] }`. Ex.: `avc` tem os aliases `['acidente vascular cerebral', 'AVE']`. Os aliases entram na busca.

### 5.3 Rótulos (`domain/taxonomy/labels.ts`)
`Record<Enum, string>` para **todos** os enums. Exemplos: `PUBLIC_ACADEMIC → "Acadêmico/Público"`, `SUS_GRATUITO → "SUS (gratuito)"`, `iTBS_cTBS → "iTBS/cTBS"`, `LIFU_tFUS → "LIFU/tFUS"`, `Navigated_TMS → "TMS Neuronavegada"`, `Neurofeedback_EEG → "Neurofeedback/qEEG"`, `USO_PESQUISA → "Uso em pesquisa"`. O teste garante que cada valor de enum tem rótulo.

---

## 6. Contrato de filtros

```ts
// domain/schemas/filters.ts
export const DashboardFilters = z.object({
  q:           z.string().trim().max(100).optional(),
  regions:     z.array(MacroRegion).optional(),
  states:      z.array(UF).optional(),
  types:       z.array(CenterType).optional(),
  natures:     z.array(LegalNature).optional(),
  pillars:     z.array(Pillar).optional(),
  modalities:  z.array(Modality).optional(),
  conditions:  z.array(z.string()).optional(),   // ids válidos de conditions.ts
  access:      z.array(AccessType).optional(),
  professions: z.array(Profession).optional(),
  verified:    z.boolean().optional(),           // true = só membros verificados
});
export type DashboardFilters = z.infer<typeof DashboardFilters>;

export const DirectoryQuery = z.object({
  tab:      z.enum(['centers','professionals','equipments']).default('centers'),
  page:     z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
  sort:     z.string().optional(),               // ver §11.3
});

export const MapMetric = z.enum(['centers','professionals','equipment']); // D29, padrão 'centers'
```

`mapMetric` é estado **só de apresentação**: não altera C*/P*/E*, KPIs nem facetas, e não conta como filtro ativo.

### 6.1 Parse leniente: `parseFilters(input: URLSearchParams | Record<string, string | string[] | undefined>): DashboardFilters`
- Arrays vêm como CSV (`states=PE,SP`). Também aceita a chave repetida.
- **Valores inválidos são descartados em silêncio** (ex.: `states=PE,XX` vira `['PE']`). Nunca retorna 400 por filtro.
- Arrays vazios após a limpeza viram `undefined`. Duplicatas são removidas. A ordem é normalizada (ordem do enum) para chaves de cache estáveis.
- `q` com menos de 2 caracteres normalizados vira `undefined`.
- `page`/`pageSize` fora do intervalo são ajustados ao limite (*clamp*).
- `countActiveFilters(f)` conta 1 por faceta ativa (`q` e `verified` contam 1 cada).

---

## 7. Semântica do motor de filtros

Notação: `C` = todos os centros, `S(c)` = serviços do centro `c`, `A(c)` = profissionais vinculados a `c`.

### 7.1 Predicados no nível do centro (independentes)

| Filtro | O centro `c` passa se... |
|---|---|
| `regions` | `macroRegion(c) ∈ regions` |
| `states` | `c.stateCode ∈ states` |
| `types` | `c.type ∈ types` |
| `natures` | `c.legalNature ∈ natures` |
| `pillars` | `pillars(c) ∩ pillars ≠ ∅` |
| `verified` | `verified !== true` ou `c.isVerifiedMember` |
| `professions` | `∃ p ∈ A(c): p.profession ∈ professions` |
| `q` | `matchSearch(c)` (§7.4) |

Se `regions` e `states` estiverem ativos ao mesmo tempo, os dois se aplicam (E). Ex.: `regions=[Sul]` + `states=[PE]` resulta em vazio, e a UI mostra o estado vazio (§14.4).

### 7.2 Grupo correlacionado por serviço (D1)

Seja `G = { modalities, conditions, access }` restrito aos filtros **ativos**.

- **Se só `modalities` estiver ativo** (conditions e access inativos): `c` passa se `modalities(c) ∩ modalities ≠ ∅`. Isso usa o derivado, então equipamento sem serviço também conta.
- **Se `conditions` ou `access` estiver ativo:** `c` passa se existe `s ∈ S(c)` tal que, para cada filtro ativo em G:
  - `modalities` ativo → `s.modalitiesUsed ∩ modalities ≠ ∅`
  - `conditions` ativo → `s.conditionIds ∩ conditions ≠ ∅`
  - `access` ativo → `s.accessTypes ∩ access ≠ ∅`

Essa regra responde "onde encontro rTMS para depressão refratária pelo SUS?". Um centro que tem rTMS só em pesquisa e outro serviço SUS de tDCS **não** aparece.

### 7.3 Conjuntos resultantes

```
C* = { c ∈ C | todos os predicados de 7.1 e 7.2 passam }

P* (profissionais) = { p | ∃ c ∈ C*: (c,p) ∈ affiliations
                         ∧ (professions inativo ∨ p.profession ∈ professions)
                         ∧ (q inativo ∨ centerMatchesOwn(c, q) ∨ professionalMatches(p, q)) }

E* (equipamentos)  = { e | e.centerId ∈ C*
                         ∧ (modalities inativo ∨ e.modalities ∩ modalities ≠ ∅) }
```

Explicação de P*: ao buscar "Silva", a aba Pesquisadores mostra só os Silvas, e não todos os colegas dos centros onde trabalha algum Silva. Ao buscar "UFPE", mostra todos os profissionais dos centros da UFPE.

### 7.4 Busca

- `normalize(s)`: `NFD` → remove diacríticos (`\p{M}`) → minúsculas → troca não-alfanuméricos por espaço → junta espaços → trim.
- `tokens(q)`: `normalize(q).split(' ')`, removendo tokens com menos de 2 caracteres. Sem tokens, a busca fica inativa.
- Um texto (*haystack*) "casa" quando **todo** token é substring dele.
- `centerHaystack(c)` = name, acronym, institutionName, city, stateCode, nome da UF, nomes dos serviços, rótulos e aliases das condições dos serviços, rótulos das modalidades derivadas. Pré-calculado no índice.
- `professionalHaystack(p)` = fullName, specialties.
- `centerMatchesOwn(c, q)` = tokens casam `centerHaystack(c)`.
- `matchSearch(c)` = `centerMatchesOwn(c,q)` **ou** ∃ `p ∈ A(c)` com `professionalMatches(p,q)`.
- Limitação aceita: tokens espalhados entre pessoa e centro ("silva recife") não casam.

### 7.5 Pureza e desempenho
Todas as funções do engine são puras e recebem `(index: DatasetIndex, filters)`. O `DatasetIndex` é imutável e contém `Map`s por id, as adjacências `servicesByCenter`, `equipmentsByCenter`, `affiliationsByCenter`, `affiliationsByProfessional`, os derivados da §4.2 e os haystacks normalizados.

---

## 8. KPIs, facetas e gráficos

### 8.1 KPIs (todos sobre C*, P*, E*)

| KPI | Valor principal | Detalhe |
|---|---|---|
| 1. Centros | `|C*|` | `byLegalNature: { PUBLICO, PRIVADO, FILANTROPICO }`. A UI mostra "Públicos x% · Privados y% · Filantrópicos z%" (sem casas decimais; com total 0, mostra "—"). |
| 2. Profissionais | `|P*|`, únicos por `id` | `withLattesOrOrcid` (contagem) |
| 3. Parque tecnológico | `units = Σ e.quantity, e ∈ E*` | `distinctModels = |{ (normalize(manufacturer), normalize(name)) : e ∈ E*, e.quantity > 0 }|` |
| 4. Cobertura | `states = |{ c.stateCode }|` (de 27) | `cities = |{ (stateCode, normalize(city)) }|` (a chave inclui a UF, porque existem cidades homônimas) |

### 8.2 Facetas

Para cada faceta `f ∈ {regions, states, types, natures, pillars, modalities, conditions, access, professions, verified}`:

```
counts[f][v] = |{ c ∈ C*_(sem f) | c possui v }|
```

`C*_(sem f)` aplica todos os filtros exceto `f`. Dentro do grupo correlacionado, remover `f` mantém a correlação entre os filtros restantes. "c possui v" segue a mesma regra do predicado de `f`, aplicada ao valor isolado `v`.

- Todas as opções do enum/taxonomia aparecem, inclusive com count 0 (a UI as mostra desabilitadas, a menos que já estejam selecionadas).
- Para `conditions`, o count também é agregado por grupo (`groupCounts`), contando centros distintos.

### 8.3 Gráficos (sobre C*, salvo indicação)

| Gráfico | Dados | Interação |
|---|---|---|
| Centros por região | `{ region, count }[]` nas 5 regiões, ordem fixa N, NE, CO, SE, S | Clique alterna `regions` |
| Centros por UF | `{ uf, count }[]` só com count > 0, ordem decrescente (empate: alfabética) | Alternância Região/UF no mesmo card. Clique alterna `states` |
| Ranking de modalidades | `{ modality, centers, units }[]`, ordem decrescente por `centers`. `units` = Σ quantity em E* | Barra horizontal. Clique alterna `modalities` |
| Pilares | `{ pillar, count }[]`, centros com o pilar | Clique alterna `pillars` |
| Tipo de acesso | `{ access, count }[]`, centros com pelo menos 1 serviço daquele acesso | Clique alterna `access` |

### 8.4 Mapa (D28–D31)

O engine entrega **os três indicadores de uma vez**, para que trocar a aba do mapa seja instantâneo (sem ida ao servidor).

```ts
AreaStats = {
  centers: number;                 // |{ c ∈ C* no recorte }|
  professionals: number;           // |{ p ∈ P* com vínculo a centro ∈ C* no recorte }| (D31)
  equipmentUnits: number;          // Σ quantity de E* no recorte
}

map = {
  national: AreaStats;                         // professionals deduplicado no país (= KPI 2)
  states: (AreaStats & {                       // as 27 UFs, inclusive zeradas
    uf: UF;
    byLegalNature: Record<LegalNature, number>;
    topModalities: Modality[];                 // até 3, por nº de centros; empate na ordem do enum
    shareOfNationalCenters: number;            // 0..1 (centros da UF / centros do país)
  })[];
  focus: null | {                              // ≠ null sse filters.states tem exatamente 1 UF
    uf: UF;
    municipalities: (AreaStats & {             // só municípios com ≥ 1 centro em C*
      ibgeCode: string; name: string;
      centerList: { id: string; name: string; acronym?: string }[]; // p/ o cartão, ordenada por nome
    })[];
  };
  markers: CenterMarkerDTO[];                  // centros de C* com coordenadas (exibidos só no nível Estado)
  centersWithoutCoordinates: number;
}
```

**Regras:**
- No nível Brasil, `states[].*` é calculado sobre C*/P*/E* **ignorando o filtro `states`** (como uma faceta), para que o mapa continue mostrando o país inteiro, com as UFs não selecionadas esmaecidas. `national` também ignora `states`.
- No nível Estado (`focus`), os números do município usam C*/P*/E* normais (com `states=[UF]`).
- Municípios sem centro não vêm no DTO: a UI os desenha neutros a partir da malha e mostra no cartão "Nenhum centro mapeado".
- A divisão em 5 faixas da legenda é **apresentação** e fica na UI (`features/map/geo/breaks.ts`, função pura e testada): quebras "arredondadas" a partir dos valores > 0 do nível atual; o valor 0 tem cor neutra própria.

---

## 9. DTOs de saída (projeções)

Ficam em `domain/schemas/dtos.ts` como schemas Zod. As rotas da API validam a saída em desenvolvimento e nos testes.

```ts
export const CenterSummaryDTO = z.object({
  id: z.string(), name: z.string(), acronym: z.string().optional(),
  institutionName: z.string(), type: CenterType, legalNature: LegalNature,
  city: z.string(), stateCode: UF, macroRegion: MacroRegion,
  pillars: z.array(Pillar), modalities: z.array(Modality), accessTypes: z.array(AccessType),
  professionalsCount: z.number().int(), equipmentUnits: z.number().int(),
  isVerifiedMember: z.boolean(),
});

export const CenterMarkerDTO = z.object({
  id: z.string(), name: z.string(), acronym: z.string().optional(),
  institutionName: z.string(), city: z.string(), cityIbgeCode: z.string(), stateCode: UF,
  type: CenterType, lat: z.number(), lng: z.number(),
  modalities: z.array(Modality),            // resumo rápido do popup
});

export const CenterDetailDTO = CenterSummaryDTO.extend({
  address: z.string(),
  coordinates: z.object({ lat: z.number(), lng: z.number() }).optional(),
  contact: Center.shape.contact,
  joinedYear: z.number().int(), updatedAt: z.string(),
  team: z.array(z.object({
    professionalId: z.string(), fullName: z.string(), title: AcademicTitle,
    profession: Profession, role: AffiliationRole, specialties: z.array(z.string()),
    lattesUrl: z.string().optional(), orcid: z.string().optional(),
  })),                                        // ordem: Coordenador > Pesquisador > Clínico, depois nome
  equipments: z.array(Equipment.omit({ centerId: true })),
  services: z.array(ServiceOffering.omit({ centerId: true, conditionIds: true }).extend({
    conditions: z.array(z.object({ id: z.string(), label: z.string() })),
  })),
});

export const ProfessionalRowDTO = z.object({
  id: z.string(), fullName: z.string(), title: AcademicTitle, profession: Profession,
  specialties: z.array(z.string()),
  lattesUrl: z.string().optional(), orcid: z.string().optional(),
  centers: z.array(z.object({                 // só vínculos com centros ∈ C*
    id: z.string(), name: z.string(), stateCode: UF, role: AffiliationRole,
  })),
});

export const EquipmentRowDTO = Equipment.omit({ centerId: true }).extend({
  center: z.object({ id: z.string(), name: z.string(), city: z.string(), stateCode: UF }),
});

export const Paginated = <T extends z.ZodTypeAny>(item: T) => z.object({
  items: z.array(item), page: z.number().int(), pageSize: z.number().int(),
  total: z.number().int(), totalPages: z.number().int(),
});

export const DashboardKpisDTO = z.object({
  centers: z.object({ total: z.number().int(), byLegalNature: z.record(LegalNature, z.number().int()) }),
  professionals: z.object({ total: z.number().int(), withLattesOrOrcid: z.number().int() }),
  equipment: z.object({ units: z.number().int(), distinctModels: z.number().int() }),
  coverage: z.object({ states: z.number().int(), totalStates: z.literal(27), cities: z.number().int() }),
});

export const FacetOptionDTO = z.object({ value: z.string(), count: z.number().int(), selected: z.boolean() });
export const FacetsDTO = z.object({
  regions: z.array(FacetOptionDTO), states: z.array(FacetOptionDTO), types: z.array(FacetOptionDTO),
  natures: z.array(FacetOptionDTO), pillars: z.array(FacetOptionDTO), modalities: z.array(FacetOptionDTO),
  conditions: z.array(FacetOptionDTO.extend({ group: ConditionGroupId })),
  conditionGroups: z.array(z.object({ group: ConditionGroupId, count: z.number().int() })),
  access: z.array(FacetOptionDTO), professions: z.array(FacetOptionDTO),
  verified: z.object({ count: z.number().int(), selected: z.boolean() }),
});

export const DashboardViewDTO = z.object({
  meta: z.object({
    generatedAt: z.string(), datasetVersion: z.string(), dataUpdatedAt: z.string(),
    dataStale: z.boolean(),                    // D26: planilha indisponível, servindo último dataset válido
    appliedFilters: DashboardFilters, activeFilterCount: z.number().int(),
    scopeCounts: z.object({ centers: z.number().int(), professionals: z.number().int(), equipments: z.number().int() }),
  }),
  kpis: DashboardKpisDTO,
  facets: FacetsDTO,
  charts: z.object({
    byRegion: z.array(z.object({ region: MacroRegion, count: z.number().int() })),
    byState: z.array(z.object({ uf: UF, count: z.number().int() })),
    modalityRanking: z.array(z.object({ modality: Modality, centers: z.number().int(), units: z.number().int() })),
    byPillar: z.array(z.object({ pillar: Pillar, count: z.number().int() })),
    byAccess: z.array(z.object({ access: AccessType, count: z.number().int() })),
  }),
  map: MapDTO,                                 // definido abaixo, espelha §8.4
});

export const AreaStatsDTO = z.object({
  centers: z.number().int(), professionals: z.number().int(), equipmentUnits: z.number().int(),
});
export const MapDTO = z.object({
  national: AreaStatsDTO,
  states: z.array(AreaStatsDTO.extend({
    uf: UF,
    byLegalNature: z.record(LegalNature, z.number().int()),
    topModalities: z.array(Modality).max(3),
    shareOfNationalCenters: z.number().min(0).max(1),
  })).length(27),
  focus: z.object({
    uf: UF,
    municipalities: z.array(AreaStatsDTO.extend({
      ibgeCode: z.string().regex(/^\d{7}$/), name: z.string(),
      centerList: z.array(z.object({ id: z.string(), name: z.string(), acronym: z.string().optional() })),
    })),
  }).nullable(),
  markers: z.array(CenterMarkerDTO),
  centersWithoutCoordinates: z.number().int(),
});

export const DatasetVersionDTO = z.object({
  version: z.string(), updatedAt: z.string(), dataStale: z.boolean(),
});

export const TaxonomyDTO = z.object({ /* labels de todos os enums + conditions + ufs */ });
```

---

## 10. Repositório desacoplado

```ts
// server/repositories/INapenDataRepository.ts
import type { Center, Professional, CenterAffiliation, Equipment, ServiceOffering } from '@/domain/schemas/entities';

/** Reservado para empurrar filtros ao banco no futuro (D21). O mock ignora. */
export interface ListOptions {
  ids?: readonly string[];
  centerIds?: readonly string[];
}

export interface DatasetVersion {
  version: string;      // muda sempre que os dados mudam (hash/etag/timestamp)
  updatedAt: string;    // ISO
}

export interface INapenDataRepository {
  getVersion(): Promise<DatasetVersion>;
  listCenters(options?: ListOptions): Promise<readonly Center[]>;
  listProfessionals(options?: ListOptions): Promise<readonly Professional[]>;
  listAffiliations(options?: ListOptions): Promise<readonly CenterAffiliation[]>;
  listEquipments(options?: ListOptions): Promise<readonly Equipment[]>;
  listServices(options?: ListOptions): Promise<readonly ServiceOffering[]>;
  /** D25: problemas encontrados na última carga. Mock: sempre []. */
  getDataIssues(): Promise<readonly DatasetIssue[]>;
}
```

**Regras:**
- Tudo é assíncrono, inclusive no mock.
- O repositório devolve **entidades** (§4), nunca DTOs.
- Erros de infraestrutura são lançados como `RepositoryError` (com `cause`). O serviço os traduz em HTTP 503.
- `MockNapenRepository(dataset = generateDataset({ seed: 2018 }))`: o construtor aceita um dataset injetado (os testes usam o `mini-dataset`). Ele valida com o schema e com `validateDataset`, guarda cópias congeladas (`Object.freeze` profundo) e retorna `version` = hash estável do dataset.

**Composition root (`server/container.ts`):**
```ts
import 'server-only';
export function getRepository(): INapenDataRepository   // singleton por processo
// NAPEN_DATA_SOURCE = 'mock' (padrão) | 'sheets' | futuro 'db'. Valor desconhecido → erro na inicialização.
// 'sheets' sem as variáveis Google obrigatórias (§16A.5) → erro na inicialização, listando as que faltam.
export function getServices(): { dashboard; directory; center; export; freshness }
```

**Planilha (D22–D25):** `SpreadsheetNapenRepository(source: ISheetSource)` está detalhado na §16A.

**Para trocar pelo banco real:** criar `server/repositories/db/DbNapenRepository.ts`, fazê-lo passar em `describeRepositoryContract`, adicionar um `case 'db'` no container e definir `NAPEN_DATA_SOURCE=db`. Nenhum arquivo em `features/`, `app/`, `engine/` ou `services/` muda.

---

## 11. Serviços de aplicação

### 11.1 `dataset-loader.ts` (D26)
```ts
getCachedSnapshot(): Promise<DatasetSnapshot>   // { version, updatedAt, dataset, issues, dataStale }
loadIndex(): Promise<{ index: DatasetIndex; snapshot: DatasetSnapshot }>
```
Duas camadas:

1. **Snapshot com cache compartilhado.** `getCachedSnapshot` lê `getVersion()`, as 5 listas e `getDataIssues()` do repositório, e guarda o resultado (JSON serializável) no **cache de dados do Next** com a tag `napen-dataset` e expiração de segurança de 120 s. Usar `'use cache'` + `cacheTag` + `cacheLife` (Next 16, `cacheComponents`) ou `unstable_cache(..., { tags, revalidate })`. A escolha entre os dois fica para um spike curto no T20, registrado na SPEC.
2. **Índice memorizado por instância.** `loadIndex` compara `snapshot.version` com a versão do índice guardado no módulo. Igual → reutiliza. Diferente → `buildIndex` e substitui. Também é envolvido com `React.cache` para deduplicar dentro de uma requisição.

> **Decisão do spike (T20, 2026-11-12): `unstable_cache`.** O Next 16.4 oferece `unstable_cache(fn, keyParts, { tags, revalidate })` e `revalidateTag(tag, profile)` (o 2º argumento agora é obrigatório; o loader usa `{ expire: 0 }` para expirar na hora). `'use cache'` exigiria ligar `cacheComponents`, que muda a renderização de todas as páginas, sem ganho para este caso. A função de cache fica atrás da interface `SnapshotCache` (`services/dataset-loader.ts`; implementação em `services/next-snapshot-cache.ts`), então trocar de estratégia não toca nos serviços. O comportamento real de `revalidateTag` sob o servidor do Next será validado ponta a ponta no T39. Dois detalhes além do texto original: (1) com a fonte fora do ar e um snapshot anterior, o loader espera `staleRetryMs` (10 s) antes de tentar de novo, para não martelar a planilha a cada requisição; (2) `React.cache` é aplicado no `container`, não no loader, porque fora de um Server Component ele pode não existir.

**Planilha indisponível:** se o repositório lançar `RepositoryError` e existir um snapshot anterior válido, a última versão válida continua sendo servida, com `dataStale: true` e log de erro. Sem snapshot anterior → propaga o erro (503).

### 11.1A `freshness.service.ts` (D27)
```ts
getVersion(): Promise<DatasetVersionDTO>               // lido do snapshot em cache (barato)
handleSheetUpdated(): Promise<{ revalidated: boolean }> // revalidateTag('napen-dataset'), no máx. 1×/5 s por instância
```

### 11.2 Assinaturas

```ts
interface DashboardService {
  getDashboard(filters: DashboardFilters): Promise<DashboardViewDTO>;
}

interface DirectoryService {
  listCenters(f: DashboardFilters, q: PageQuery<CenterSort>): Promise<Paginated<CenterSummaryDTO>>;
  listProfessionals(f: DashboardFilters, q: PageQuery<ProfessionalSort>): Promise<Paginated<ProfessionalRowDTO>>;
  listEquipments(f: DashboardFilters, q: PageQuery<EquipmentSort>): Promise<Paginated<EquipmentRowDTO>>;
}

interface CenterService {
  getCenterDetail(id: string): Promise<CenterDetailDTO | null>;   // ignora filtros
}

interface ExportService {
  export(f: DashboardFilters, tab: DirectoryTab, format: 'csv' | 'json'):
    Promise<{ filename: string; contentType: string; body: string }>;
}
```

### 11.3 Ordenação (whitelist; valor inválido usa o padrão)

| Aba | Opções (`campo:dir`) | Padrão |
|---|---|---|
| centers | `name:asc`, `name:desc`, `state:asc`, `professionals:desc`, `equipment:desc` | `name:asc` |
| professionals | `name:asc`, `name:desc`, `profession:asc`, `centers:desc` | `name:asc` |
| equipments | `units:desc`, `name:asc`, `manufacturer:asc`, `state:asc` | `units:desc` |

Ordenação textual com `localeCompare(…, 'pt-BR', { sensitivity: 'base' })`. Empates são resolvidos por `id`, para a ordem ser estável.

### 11.4 Paginação
`totalPages = max(1, ceil(total/pageSize))`. Se `page > totalPages`, devolve a última página (o ajuste vale também para a URL).

---

## 12. Rotas (páginas e API)

### 12.1 Página
`/` (`app/page.tsx`, RSC, `dynamic = 'force-dynamic'`):
1. `filters = parseFilters(searchParams)`, `dir = parseDirectoryQuery(searchParams)`, `centerId = searchParams.center`.
2. Em paralelo: `dashboard.getDashboard(filters)`, `directory.list<Tab>(filters, dir)` e, se houver `centerId`, `center.getCenterDetail(centerId)`.
3. Renderiza as seções com `<Suspense>` próprio (KPIs, mapa, gráficos, diretório) para fazer streaming.

### 12.2 API `/api/v1` (todas `GET`, JSON, `Cache-Control: no-store`)

| Rota | Query | Resposta 200 |
|---|---|---|
| `/dashboard` | filtros | `DashboardViewDTO` |
| `/centers` | filtros + `page,pageSize,sort` | `Paginated<CenterSummaryDTO>` |
| `/centers/[id]` | — | `CenterDetailDTO` (404 se não existir) |
| `/professionals` | filtros + paginação | `Paginated<ProfessionalRowDTO>` |
| `/equipments` | filtros + paginação | `Paginated<EquipmentRowDTO>` |
| `/taxonomy` | — | `TaxonomyDTO` |
| `/export` | filtros + `tab` + `format=csv\|json` | arquivo (`Content-Disposition: attachment`) |
| `/version` | — | `DatasetVersionDTO` (consultado a cada 30 s pelos navegadores) |
| `POST /webhooks/sheet-updated` | header `x-napen-webhook-secret` | `{ revalidated: boolean }`. Segredo ausente/errado → 401 `UNAUTHORIZED` (comparação em tempo constante) |
| `/admin/data-issues` | header `Authorization: Bearer <NAPEN_ADMIN_TOKEN>` | `{ version, issues: DatasetIssue[] }`. Sem token válido → 401. Token não configurado → 404 |

**Formato de erro:** `{ "error": { "code": "NOT_FOUND" | "BAD_REQUEST" | "UNAUTHORIZED" | "UNAVAILABLE" | "INTERNAL", "message": string } }`.
- Filtro inválido **não** gera erro (parse leniente). `BAD_REQUEST` só para `format`/`tab` inválidos no export.
- `RepositoryError` gera 503. Erros inesperados geram 500, com log no servidor e mensagem genérica na resposta.

---

## 13. Estado na URL

| Param | Tipo | Exemplo |
|---|---|---|
| `q` | string | `q=parkinson` |
| `regions`, `states`, `types`, `natures`, `pillars`, `modalities`, `conditions`, `access`, `professions` | CSV | `states=PE,SP` |
| `verified` | `1` | `verified=1` |
| `tab` | `centers\|professionals\|equipments` | `tab=professionals` |
| `page`, `pageSize`, `sort` | — | `page=2&sort=name:desc` |
| `center` | id | `center=ctr_0012` (drawer aberto) |
| `mapMetric` | `centers\|professionals\|equipment` | `mapMetric=professionals` (aba do mapa; padrão omitido) |

O **nível do mapa não tem param próprio**: ele é derivado de `states` (exatamente 1 UF → nível Estado). Assim, link compartilhado e o "Voltar" do navegador reproduzem o zoom.

- `lib/url-state.ts` exporta os parsers nuqs **gerados a partir dos enums Zod** (`parseAsArrayOf(parseAsStringLiteral(Enum.options))`) e o hook `useDashboardFilters()`.
- Opções: `shallow: false`, `history: 'replace'` para filtros e busca, `history: 'push'` para abrir o drawer e para **entrar/sair de um estado pelo mapa** (o botão "Voltar" do navegador fecha o drawer ou volta ao Brasil), `startTransition` para mostrar o indicador de "atualizando". `mapMetric` usa `shallow: true` (não precisa de dados novos).
- **Qualquer mudança de filtro reinicia `page` para 1.** Trocar de aba também reinicia `page` e `sort`.
- "Limpar filtros" remove os params de filtro e preserva `tab`.
- Params com valor padrão são omitidos da URL.

---

## 14. UI: layout, componentes e estados

### 14.1 Design tokens (`globals.css`, Tailwind v4 `@theme`)

| Token | Valor | Uso |
|---|---|---|
| `--color-navy-950` | `#0A1A33` | header, títulos |
| `--color-navy-800` | `#12355B` | primary (botões, seleção) |
| `--color-cyan-500` | `#06B6D4` | accent, foco, barras do gráfico |
| `--color-surface` | `#F8FAFC` (slate-50) | fundo da página |
| `--color-card` | `#FFFFFF` | cards |
| `--color-muted` | `#64748B` | texto secundário |
| Pilar PESQUISA | `#2563EB` | badge |
| Pilar ENSINO | `#7C3AED` | badge |
| Pilar ASSISTENCIA | `#059669` | badge |
| Pilar INOVACAO | `#D97706` | badge |
| Coroplético | 5 faixas de `#CFFAFE` a `#0B3B5C` (ciano claro → azul-marinho). Valor 0: `#F1F5F9` | mapa |
| Contorno UF (nível Brasil) | branco, 1,5 px. Hover/foco: `#0A1A33`, 2 px | mapa |
| Contorno município | branco, 0,5 px. Hover/foco: `#0A1A33`, 1,5 px | mapa |
| UF esmaecida | opacidade 0,25 | mapa |

Contraste mínimo AA (4.5:1 para texto). Os badges de pilar usam fundo a 12% de opacidade com o texto na cor cheia. Fonte: Inter (via `next/font`).

### 14.2 Layout

```
┌──────────────────────────────────────────────────────────────────┐
│ Header: logo/título · SearchBar (debounce 300ms) · Export ▾       │
├───────────────┬──────────────────────────────────────────────────┤
│ FilterSidebar │ ActiveFiltersBar (chips removíveis · "Limpar")   │
│ (lg: fixa,    │ KpiRow [4 cards]                                  │
│  w-72, scroll │ ┌──────────── Map (lg:col-span-7) ┬ Region/UF ───┐│
│  próprio)     │ └──────────────────────────────────┴ chart (5) ──┘│
│ <lg: Sheet    │ [Ranking modalidades] [Pilares] [Tipo de acesso]  │
│  aberto por   │ DirectoryTabs: Centros | Pesquisadores | Equip.   │
│  botão Filtros│   tabela paginada                                 │
│  (badge n)    │                                                   │
└───────────────┴──────────────────────────────────────────────────┘
CenterDrawer: Sheet à direita (≥ md: 560px), tela cheia abaixo de md
```

Breakpoints: em mobile, os KPIs ficam 2×2 e o mapa tem 360 px de altura. Sem scroll horizontal da página (as tabelas rolam dentro do próprio container).

### 14.3 Componentes

| Componente | Responsabilidade | Props principais |
|---|---|---|
| `SearchBar` | input controlado, debounce de 300 ms, botão limpar, `Esc` limpa | — (usa hook) |
| `FilterSidebar` | renderiza `FacetGroup`s na ordem: Região, UF, Tipo, Natureza, Pilar, Modalidade, Condição (agrupada), Acesso, Profissão, Verificado | `facets: FacetsDTO` |
| `FacetGroup` | checkboxes com count. Opções com count 0 ficam desabilitadas, salvo se estiverem selecionadas. "Ver mais" acima de 8 itens. UF com busca interna | `options, labels, onToggle` |
| `ActiveFiltersBar` | um chip por valor selecionado (com ×) e o botão "Limpar filtros (n)" | `filters, activeCount` |
| `KpiCard` | título, valor (pt-BR), detalhe, ícone lucide e skeleton | `KpiCardProps` |
| `NapenMap` | Mapa em dois níveis (§14.6). Escolhe o nível por `map.focus` | `map: MapDTO, selectedStates, metric` |
| `RegionChart` | alternância Região/UF, barras clicáveis, barra selecionada destacada | `byRegion, byState, selected` |
| `ModalityRanking` | barras horizontais, tooltip com centros e unidades | `data, selected` |
| `PillarChart`, `AccessChart` | barras/donut com cores de pilar e legenda | `data, selected` |
| `DirectoryTabs` | abas controladas pela URL, contador de cada aba (`meta.scopeCounts`: `|C*|`, `|P*|`, `|E*|`) | `active, counts` |
| `CentersTable` | colunas: Centro (nome + sigla), Instituição, Cidade/UF, Tipo, Pilares (badges), Modalidades (até 3 + "+n"), Equipe, Equip. A linha é clicável e acessível por teclado (`Enter`) e abre o drawer | `Paginated<CenterSummaryDTO>` |
| `ProfessionalsTable` | Nome, Titulação, Profissão, Centros (chips com papel), links Lattes/ORCID (ícone, `target=_blank rel=noopener noreferrer`) | `Paginated<ProfessionalRowDTO>` |
| `EquipmentsTable` | Equipamento, Fabricante, Modalidades, Qtd, ANVISA (badge), Finalidade, Centro (link que abre o drawer) | `Paginated<EquipmentRowDTO>` |
| `Pagination` | anterior/próxima, "x–y de N", seletor de pageSize (20/50/100) | — |
| `CenterDrawer` | seções: Cabeçalho (nome, sigla, instituição, badges de tipo/natureza/verificado, pilares) · Localização e contato (endereço, e-mail `mailto:`, telefone `tel:`, site, Instagram) · Modalidades · Equipe · Equipamentos · Serviços (pilar, condições, acessos, modalidades) · rodapé "Atualizado em dd/mm/aaaa" | `detail: CenterDetailDTO \| null` |
| `ExportMenu` | dropdown CSV/JSON da aba ativa. Vira um link para `/api/v1/export?...` com os filtros atuais | — |

Os componentes de `features/` **não calculam agregações**. Só formatam e exibem DTOs. Transformações permitidas na UI: formatar números e datas, aplicar rótulos e truncar listas para exibição.

### 14.4 Estados

| Estado | Comportamento |
|---|---|
| Carregamento inicial | `loading.tsx` com skeletons do layout inteiro |
| Atualizando (transition) | barra de progresso fina no topo + `aria-busy` nas seções. O conteúdo anterior continua visível |
| Vazio (`|C*| = 0`) | KPIs em 0, mapa com UFs neutras e sem pontos, gráficos com o texto "Nenhum dado para os filtros atuais", tabela com ilustração + "Nenhum centro encontrado" + botão "Limpar filtros" |
| Aba vazia, mas C* não vazio | mensagem específica, ex.: "Nenhum profissional corresponde aos filtros" |
| Drawer com id inexistente | conteúdo "Centro não encontrado" + botão fechar (a página continua funcionando) |
| Erro de dados (503/500) | `error.tsx` com mensagem amigável e botão "Tentar novamente" (`reset()`) |
| Mapa falhou ao carregar a malha (UF ou municípios) | card com aviso + "Tentar novamente". O restante do dashboard segue normal |
| Dados desatualizados (`meta.dataStale`) | faixa discreta no topo: "Exibindo dados de dd/mm hh:mm — a planilha está temporariamente indisponível" |
| Dados novos detectados (D27) | `router.refresh()` + toast "Dados atualizados" (sem perder filtros, aba ou drawer) |

### 14.6 Mapa (D28–D31)

```
NÍVEL BRASIL                                     NÍVEL ESTADO (states = [UF])
┌ [Centros] Profissionais Equipamentos ────┐     ┌ Brasil › Pernambuco   [← Brasil] ─────┐
│                                          │     │ (demais UFs a 0,25 de opacidade)      │
│  UFs coloridas pelo indicador            │     │  municípios da UF coloridos;          │
│  rótulo central "SP ▪ 18"                │     │  sem centro = neutro                  │
│  UFs pequenas → caixas laterais [RN 3]   │     │  • pontos = centros (clicáveis)       │
│  com linha-guia                 [PB 2]   │     │                                       │
│                          [🌐 Brasil 80]   │     │                              [+] [−]  │
│ Legenda: ▢0 ▤1–2 ▤3–5 ▤6–10 ▤11+  (centros)│    │ Legenda (faixas do nível Estado)      │
└──────────────────────────────────────────┘     └───────────────────────────────────────┘
```

**Renderização**
- SVG renderizado pelo React. `d3-geo` (`geoMercator().fitSize`) faz a projeção. `topojson-client` converte a malha. `d3-zoom` faz o zoom/pan e a transição animada (750 ms, `prefers-reduced-motion` → sem animação).
- Malha das UFs (`/geo/br-uf.topo.json`) sempre carregada. Malha de municípios (`/geo/municipios/{UF}.topo.json`) baixada **sob demanda** ao entrar no estado, com cache no cliente.
- O componente é client (`'use client'`), mas o primeiro desenho do nível Brasil não depende de `window` (sem `ssr: false`).

**Nível Brasil**
- Cor de cada UF = faixa do indicador ativo (`mapMetric`) em `map.states`.
- Rótulo no centróide: sigla + quadradinho da cor + valor. UFs com `callout: true` (§5.1) usam caixa lateral à direita, com linha-guia até o centróide, empilhadas na ordem norte → sul.
- Caixa "🌐 Brasil" com o valor nacional do indicador.
- Se `states` tiver 2+ UFs (vindo da barra lateral), elas ficam normais e as demais esmaecidas.
- **Hover/foco na UF** → contorno escuro + **cartão**:
  ```
  [PE] Pernambuco
  12 centros                         15% do país
  48 profissionais · 31 equipamentos
  ────────────────────────────────────────────
  Públicos 7 · Privados 4 · Filantrópicos 1
  Principais modalidades: tDCS, rTMS, FES
  ────────────────────────────────────────────
  Clique para ver os municípios
  ```
  Se a UF tem profissional também contado em outra UF, nota: "Profissionais com atuação em mais de um estado contam em cada um".
- **Clique/Enter na UF** → `states=[UF]` (history push) → nível Estado.

**Nível Estado**
- Breadcrumb "Brasil › {Nome da UF}" + botão "← Brasil" (remove `states`). Botões + / − de zoom e arrastar para mover.
- Municípios coloridos pelo indicador (`focus.municipalities`); municípios sem centro em neutro.
- Pontos dos centros (`markers` da UF) por cima, raio 4 px, com contorno branco.
- **Hover/foco no município** → cartão: nome do município, os 3 números, e a lista de centros (até 5 + "e mais n"). Sem centro: "Nenhum centro mapeado".
- **Clique no ponto ou no nome do centro no cartão** → abre o drawer (`center=id`).

**Celular (sem hover):** primeiro toque mostra o cartão com o botão "Ver estado" / "Ver centros"; o segundo toque (ou o botão) executa a ação.

**Legenda:** 5 faixas calculadas a partir dos valores > 0 do nível atual, em números absolutos, com o nome do indicador. O aviso "n centros sem coordenadas" aparece quando > 0.

**Acessibilidade do mapa:** cada UF/município é um `<path>` focável (`tabIndex=0`, `role="button"`, `aria-label="Pernambuco: 12 centros"`). O foco abre o mesmo cartão. `Esc` fecha o cartão; no nível Estado, `Esc` sem cartão aberto volta ao Brasil. A alternativa ao mapa continua sendo o gráfico por UF e a faceta UF.

### 14.7 Acessibilidade
- Navegação completa por teclado. Foco visível em ciano. O drawer prende o foco e devolve o foco ao fechar (Radix).
- Mapa: regras na §14.6. A alternativa acessível ao mapa é o gráfico por UF e a faceta UF.
- Gráficos com `role="img"` e `aria-label` descritivo, e tabela oculta (`sr-only`) com os dados.
- Os counts das facetas são lidos: "Pernambuco, 12 centros".

---

## 15. Exportação

- Fonte: `ExportService`, que reutiliza C*, P* e E*. Sem paginação; a ordenação é o padrão da aba.
- Nome do arquivo: `napen-{tab}-{AAAA-MM-DD}.{csv|json}`.
- **CSV:** separador `;`, quebra de linha `\r\n`, BOM `﻿`, aspas duplas em todo campo que contenha `;`, `"` ou quebra de linha (escapando `"` como `""`). Listas são juntadas com ` | `. **Proteção contra injeção de fórmula:** campos que começam com `=`, `+`, `-`, `@`, tab ou CR recebem o prefixo `'`. Cabeçalhos em pt-BR, valores com os rótulos (não os códigos).

| Aba | Colunas |
|---|---|
| centers | ID; Nome; Sigla; Instituição; Tipo; Natureza; Pilares; Região; UF; Cidade; Endereço; Modalidades; Tipos de acesso; Nº profissionais; Unidades de equipamento; E-mail; Telefone; Site; Instagram; Membro verificado; Ano de adesão |
| professionals | ID; Nome; Titulação; Profissão; Especialidades; Centros (Nome — Papel); Lattes; ORCID |
| equipments | ID; Equipamento; Fabricante; Modalidades; Quantidade; ANVISA; Finalidade; Centro; Cidade; UF |

- **JSON:** `{ generatedAt, filters: DashboardFilters, tab, total, items: (CenterDetailDTO | ProfessionalRowDTO | EquipmentRowDTO)[] }`. Na aba centers, o item é o `CenterDetailDTO` completo.

---

## 16. Dados mock

`generateDataset({ seed }): NapenDataset` em `server/repositories/mock/generator.ts`:

- PRNG próprio (`mulberry32`) **e** `faker.seed(seed)` com locale `pt_BR`, para que a saída seja idêntica entre execuções e máquinas. Nada de `Date.now()`: `updatedAt` sai de uma data base fixa (`2026-10-01`) somada a um deslocamento determinístico.
- **Seeds estáticas** (`seeds/`):
  - `institutions.ts`: ~35 instituições reais com UF e cidade (UFPE, USP, UNIFESP, UNICAMP, UFRJ, UFMG, UFRGS, UFSC, UFPR, UFBA, UFC, UFPB, UFRN, UnB, UFG, UFMS, UFMT, UFES, UFPA, UFAM, UFAL, UFS, UFPI, UFMA, UFT, UNIR, UFRR, UNIFAP, UFAC, UFJF, UFSCar, UFU, UFCSPA, UECE, UPE, etc.), cobrindo as 27 UFs.
  - `cities.ts`: cidades com lat/lng **e código IBGE** (todas as capitais + ~30 polos do interior). As coordenadas do centro = cidade + *jitter* de até ±0,03°. Um teste confere cada código contra `ibge-municipios.json`.
  - `manufacturers.ts`: catálogo **fictício** de modelos (`{ name, manufacturer, modalities[] }`), por exemplo "NeuroStim DC-1" com [tDCS], "Polaris M8" com [tDCS, tACS, tRNS] e "MagPulse R30" com [rTMS, iTBS_cTBS]. Não usar marcas reais.
- **Distribuição** (aproximada, em testes com tolerância):
  - Centros: 80. SE ~35%, NE ~30%, S ~15%, CO ~10%, N ~10%, com pelo menos 1 em **cada** UF.
  - Tipos: PUBLIC_ACADEMIC 45%, PRIVATE_CLINIC 30%, HOSPITAL 15%, INNOVATION_HUB 10%. `legalNature` coerente: acadêmico → PUBLICO, clínica → PRIVADO, hospital → FILANTROPICO/PRIVADO/PUBLICO, hub → PRIVADO/PUBLICO.
  - Um centro com `acronym: 'LANA'` na UFPE (Recife/PE), para o exemplo de busca do doc 03.
  - 3 centros sem coordenadas. 2 com equipamento de `quantity: 0`. 1 sem serviços. 1 hub só com serviços de INOVACAO (accessTypes vazio).
  - Profissionais: 300. ~20% com 2 a 3 vínculos. Cada centro tem 1 Coordenador. Pelo menos 1 profissional que é Coordenador em um centro e Clínico Associado em outro.
  - ~70% com Lattes, ~50% com ORCID.
  - Equipamentos: ~250 registros, `quantity` de 1 a 6. Serviços: 2 a 5 por centro.
  - Os nomes de pessoas vêm do faker pt_BR (fictícios), com o título como prefixo opcional só na exibição.
- **Coerência:** `service.modalitiesUsed ⊆ modalidades dos equipamentos do centro` (exceto Neurofeedback/fNIRS de parceiros, permitido em ≤ 5%). Contato institucional fictício (`contato@<slug>.example.br`).

---

## 16A. Fonte Google Sheets e atualização

### 16A.1 Componentes (D22–D24)

```ts
// ISheetSource — único ponto que conhece o provedor
interface SheetTab { name: string; header: string[]; rows: { rowNumber: number; cells: string[] }[] }
interface ISheetSource {
  getRevision(): Promise<{ revision: string; modifiedAt: string }>; // Drive: files.get?fields=version,modifiedTime
  readTabs(names: readonly string[]): Promise<SheetTab[]>;          // Sheets: values:batchGet (valores formatados)
}

rowsToDataset(tabs: SheetTab[], ref: MunicipalityResolver): { dataset: NapenDataset; issues: DatasetIssue[] }

class SpreadsheetNapenRepository implements INapenDataRepository {
  constructor(source: ISheetSource, ref: MunicipalityResolver)
  // carrega uma vez por revisão; version = revision do Drive
}
```

- `GoogleSheetsSource`: JWT da conta de serviço (`google-auth-library`), escopos `spreadsheets.readonly` e `drive.metadata.readonly`, `fetch` nas REST APIs, timeout de 10 s, 1 nova tentativa em erro 429/5xx. Falha → `RepositoryError`.
- A planilha é compartilhada com o e-mail da conta de serviço como **Leitor**. Nada mais é público.

### 16A.2 Modelo da planilha (fonte única: `sheet-template.ts`)

Regras gerais:
- Linha 1 = cabeçalho; dados a partir da linha 2. Colunas reconhecidas pelo **nome** normalizado (sem acento/caixa), em qualquer ordem. Colunas extras são ignoradas. Coluna obrigatória ausente → issue `MISSING_COLUMN` e **a aba inteira** é descartada.
- Linhas totalmente vazias são ignoradas sem issue.
- **Listas** numa célula: separadas por vírgula ou ponto e vírgula (`tDCS, rTMS`).
- **Enums** aceitam o código (`PUBLIC_ACADEMIC`) **ou** o rótulo pt-BR (`Acadêmico/Público`), sem diferenciar acento/caixa. Modalidades aceitam também apelidos comuns (`ETCC` → tDCS, `EMTr` → rTMS, `tVNS` → taVNS).
- **Booleanos**: `Sim/Não`, `S/N`, `true/false`, `1/0`.
- Números com vírgula decimal (`-8,05`) são aceitos.

| Aba | Colunas (**obrigatórias** em negrito) |
|---|---|
| `Centros` | **id**, **nome**, sigla, **instituicao**, **tipo**, **natureza_juridica**, pilares, **endereco**, **municipio**, **uf**, codigo_ibge, latitude, longitude, **email**, telefone, site, instagram, **membro_verificado**, **ano_adesao**, atualizado_em |
| `Profissionais` | **id**, **nome_completo**, **titulacao**, **profissao**, especialidades, lattes, orcid |
| `Vinculos` | **id_centro**, **id_profissional**, **papel** |
| `Equipamentos` | **id**, **id_centro**, **nome**, **fabricante**, **modalidades**, **quantidade**, **anvisa**, **finalidades** |
| `Servicos` | **id**, **id_centro**, **nome**, **pilar**, condicoes, modalidades, tipos_acesso |

- `codigo_ibge` vazio → resolvido por (`municipio` normalizado + `uf`) em `ibge-municipios.json` (D30). Não encontrado → `MUNICIPALITY_NOT_FOUND` e o centro é descartado.
- `latitude`/`longitude` vazias → centro sem coordenadas (válido).
- `atualizado_em` vazio → usa `modifiedAt` da planilha.
- `condicoes` aceita id (`avc`), rótulo ou alias da taxonomia.

### 16A.3 Ordem de validação (D25)
1. Cada linha de cada aba → parse das células → schema Zod da entidade. Falha → `INVALID_CELL` (aba, linha, coluna, motivo) e a linha sai.
2. Integridade (§4.1) sobre o que sobrou, **em cascata**: equipamentos/serviços/vínculos de centro descartado saem; profissional que ficou sem vínculo sai. Cada descarte gera issue.
3. O resultado satisfaz §4.1 e passa no contrato do repositório.

### 16A.4 Atualização quase em tempo real (D26, D27)

```
Planilha editada
  └─ Apps Script (gatilho instalável onChange) — scripts/apps-script/onChange.gs
       └─ POST {APP_URL}/api/v1/webhooks/sheet-updated   header x-napen-webhook-secret
            └─ revalidateTag('napen-dataset')
                 └─ próxima leitura busca a planilha de novo (nova revision do Drive)
Navegador aberto
  └─ DataFreshnessWatcher: GET /api/v1/version a cada 30 s (só com document.visibilityState = 'visible'
     e logo ao voltar para a aba)
       └─ version mudou → router.refresh() + toast "Dados atualizados"
Rede de segurança: expiração do cache em 120 s, caso o webhook falhe.
```

- O `onChange.gs` lê a URL e o segredo das **Propriedades do script** (não ficam no código).
- O webhook não lê o corpo da requisição; só valida o segredo e revalida.

### 16A.5 Variáveis de ambiente (`.env.example`)

| Variável | Uso |
|---|---|
| `NAPEN_DATA_SOURCE` | `mock` (padrão) \| `sheets` |
| `NAPEN_SHEET_ID` | id da planilha (trocar de teste → definitiva) |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | conta de serviço |
| `GOOGLE_PRIVATE_KEY` | chave privada (com `\n` escapados) |
| `NAPEN_WEBHOOK_SECRET` | segredo compartilhado com o Apps Script (≥ 32 caracteres) |
| `NAPEN_ADMIN_TOKEN` | opcional; habilita `/api/v1/admin/data-issues` |

Nenhuma delas usa o prefixo `NEXT_PUBLIC_`. Com `NAPEN_DATA_SOURCE=sheets`, as 4 primeiras do Google + o segredo são obrigatórias.

### 16A.6 Planilha-modelo de teste (D23)
`npm run sheet:template` → `out/napen-planilha-modelo.xlsx` com as 5 abas preenchidas a partir de `generateDataset({ seed: 2018 })` (via `dataset-to-rows.ts`, com rótulos pt-BR) + uma aba `LEIA-ME` com as regras da §16A.2. É importada no Google Sheets (Arquivo → Importar) para criar a planilha de teste. Teste de ida e volta: `rowsToDataset(datasetToRows(ds))` = `ds`, sem issues.

---

## 17. Estratégia de testes

### 17.1 Configuração
- `vitest.config.ts` com dois projetos: **`node`** (`src/domain/**`, `src/server/**`, `src/app/api/**`) e **`jsdom`** (`src/features/**`, `src/components/**`, `src/lib/**`).
- `test/setup.ts`: jest-dom, `ResizeObserver`/`matchMedia` falsos, mock de `server-only`.
- Mapa: **sem mock de biblioteca**. O SVG renderiza no jsdom; a malha é carregada de um TopoJSON pequeno de teste (`test/fixtures/geo/`, 3 UFs fictícias simplificadas), injetado no lugar do `fetch`. A transição do `d3-zoom` é desligada nos testes (`prefers-reduced-motion`).
- `test/mocks/recharts.tsx`: `ResponsiveContainer` com tamanho fixo. As barras renderizam botões acessíveis por rótulo.
- **Cobertura mínima** (falha a CI): `src/server/engine/**` e `src/server/services/**` ≥ 90% de linhas e branches. `src/domain/**` ≥ 90%. Global ≥ 80%.
- Testes ficam ao lado do código (`*.test.ts[x]`).

### 17.2 Testes de contrato do repositório
```ts
// test/contracts/repository.contract.ts
export function describeRepositoryContract(name: string, factory: () => Promise<INapenDataRepository>): void
```
Verifica:
1. Todas as listas passam no schema Zod.
2. `validateDataset` sem issues.
3. Referências íntegras.
4. `getVersion()` estável entre chamadas sem mudança.
5. Os objetos retornados não podem ser mutados (mutar lança erro ou não afeta a próxima leitura).
6. As listas são `Promise`s.

Roda em `MockNapenRepository.test.ts` com o dataset gerado **e** com o `mini-dataset`, e em `SpreadsheetNapenRepository.test.ts` com um `FakeSheetSource` alimentado por `datasetToRows(miniDataset)` **e** por linhas sujas (`test/fixtures/sheet-rows/`). Check extra: `getDataIssues()` é `[]` no mock.

### 17.3 Motor de filtros (unitários em tabela sobre `mini-dataset`)
O `mini-dataset` é escrito à mão: ~8 centros, ~12 profissionais, ~10 equipamentos e ~14 serviços, desenhados para cobrir cada regra. Cenários obrigatórios:

| # | Cenário | Esperado |
|---|---|---|
| F1 | sem filtros | C* = todos |
| F2 | `states=[PE,SP]` | OU dentro da faceta |
| F3 | `states=[PE]` + `types=[PRIVATE_CLINIC]` | E entre facetas |
| F4 | `regions=[Sul]` + `states=[PE]` | vazio |
| F5 | só `modalities=[rTMS]`, centro com rTMS só em equipamento | o centro aparece |
| F6 | `modalities=[rTMS]` + `access=[SUS_GRATUITO]`, centro com rTMS em pesquisa e tDCS no SUS | o centro **não** aparece |
| F7 | idem, centro com serviço rTMS+SUS | aparece |
| F8 | `conditions=[parkinson]` + `access=[PARTICULAR]` | correlação por serviço |
| F9 | equipamento com quantity 0 não conta em `modalities(c)` | — |
| F10 | `professions=[Médico]` | C* = centros com médico. P* = só médicos |
| F11 | `pillars=[ENSINO]` via serviço, sem estar em `declaredPillars` | aparece |
| F12 | `verified=true` | só membros verificados |
| S1 | `q="sao paulo"` casa "São Paulo" | sem diferenciar acento |
| S2 | `q="LANA"` | casa pela sigla |
| S3 | `q="silva"` | C* = centros com algum Silva. P* = só os Silvas |
| S4 | `q="ufpe"` | P* = todos dos centros da UFPE |
| S5 | `q="acidente vascular"` | casa pelo alias de `avc` |
| S6 | `q="a"` | busca inativa |
| S7 | `q="silva recife"` (tokens entre pessoa e centro) | não casa (limitação documentada) |
| K1 | profissional em 2 centros de C* | conta 1 no KPI 2 |
| K2 | `units` = Σ quantity. `distinctModels` ignora caixa e acento e exclui quantity 0 | — |
| K3 | cidades homônimas em UFs diferentes | contam 2 |
| K4 | `byLegalNature` soma `|C*|` | — |
| FC1 | count de `states` ignora o próprio filtro `states` | — |
| FC2 | count de `modalities` com `access` ativo mantém a correlação | — |
| FC3 | opções com 0 aparecem | — |
| P1 | ordenação estável com empate | desempate por id |
| P2 | `page` > totalPages | ajustada à última página |
| X1 | CSV com `;`, aspas, quebra de linha e `=cmd` no campo | escapado + prefixo `'` |
| X2 | CSV começa com BOM | — |

### 17.4 Parse de filtros e URL
Valores inválidos são descartados, CSV e chaves repetidas são aceitos, ordem e duplicatas são normalizadas, `q` curto é ignorado, e o *round-trip* `serialize(parse(x))` é estável. Também: cada enum tem rótulo (`labels.test.ts`) e as 27 UFs têm região.

### 17.5 Serviços e API
- Os serviços são testados com `MockNapenRepository(miniDataset)`. As saídas são validadas pelos schemas de DTO.
- Para os Route Handlers, `GET(new Request(url))` é chamado diretamente. Verificar status, `Content-Type`, schema e `Content-Disposition` no export. 404 em `/centers/[id]` inexistente. 503 com um repositório *stub* que lança `RepositoryError`.
- Teste do container: `NAPEN_DATA_SOURCE` desconhecido lança erro. Valor padrão = mock.

### 17.6 Componentes (RTL)
- `SearchBar`: o debounce chama `setQ` uma vez após 300 ms (`vi.useFakeTimers`). `Esc` limpa.
- `FacetGroup`: alterna valor, opção com count 0 fica desabilitada, opção selecionada com 0 fica habilitada.
- `ActiveFiltersBar`: remover chip, "Limpar" preserva `tab`.
- `KpiCard`/`KpiRow`: formatação pt-BR (`1.234`), percentuais e total 0 mostrando "—".
- Mapa (com a malha de teste): hover/foco na UF mostra o cartão com os números do `MapDTO`; clique/Enter aplica `states=[UF]` com history push; `focus ≠ null` desenha o nível Estado com breadcrumb; "← Brasil" e `Esc` removem `states`; clique no ponto abre o drawer; troca de aba muda a cor e a legenda sem nova requisição; `breaks.ts` testado como função pura (0 isolado, 5 faixas, valores repetidos, todos 0); caixas laterais aparecem só para UFs `callout`; toque (pointer `touch`) segue o fluxo de dois passos.
- `DataFreshnessWatcher` (timers falsos): consulta a cada 30 s só com a aba visível; versão diferente → `router.refresh()` + toast; erro de rede → silencioso, tenta de novo no próximo ciclo.
- Gráficos: clicar na barra alterna o filtro. Estado vazio.
- Tabelas: colunas, clique e `Enter` na linha abrem o drawer, paginação, estado vazio.
- `CenterDrawer`: todas as seções renderizam, links Lattes/ORCID com `rel`, estado "não encontrado".
- Hooks de URL testados com `nuqs/adapters/testing`.
- **Teste de arquitetura:** um teste de lint/estrutura garante que `src/features/**` e `src/app/**` não importam `server/repositories` nem `server/engine` (roda o ESLint programaticamente ou faz grep nos imports).

### 17.7 Planilha e atualização (sem rede)
| # | Cenário | Esperado |
|---|---|---|
| G1 | colunas em ordem trocada + coluna extra | lido normalmente |
| G2 | aba sem coluna obrigatória | `MISSING_COLUMN`, aba descartada, demais abas OK |
| G3 | `tipo = "acadêmico/público"`, `modalidades = "ETCC; EMTr"` | `PUBLIC_ACADEMIC`, `[tDCS, rTMS]` |
| G4 | `uf = "XX"` | `INVALID_CELL` com aba, linha e coluna |
| G5 | `codigo_ibge` vazio, `municipio = "sao paulo"`, `uf = SP` | resolvido para 3550308 |
| G6 | município inexistente | `MUNICIPALITY_NOT_FOUND`, centro descartado |
| G7 | centro descartado com equipamentos e vínculos | descarte em cascata + profissional órfão descartado, cada um com issue |
| G8 | `latitude = "-8,05"` | -8.05 |
| G9 | ida e volta `rowsToDataset(datasetToRows(mini))` | igual ao `mini`, 0 issues |
| G10 | `ISheetSource` lança erro sem snapshot anterior | `RepositoryError` → 503 |
| G11 | erro com snapshot anterior | último snapshot servido, `dataStale = true` |
| G12 | webhook sem segredo / segredo errado | 401, sem revalidar |
| G13 | webhook correto 2× em 1 s | 1 revalidação |
| G14 | `/admin/data-issues` sem token configurado / token errado / certo | 404 / 401 / 200 |
| G15 | `NAPEN_DATA_SOURCE=sheets` sem variáveis Google | erro de inicialização listando as que faltam |
| G16 | `GoogleSheetsSource` com `fetch` falso: 429 depois 200 | 1 nova tentativa e sucesso; monta as URLs e o header `Authorization` corretos |

---

## 18. Casos de borda

| Caso | Tratamento |
|---|---|
| Filtros sem resultado | estado vazio + "Limpar filtros" (§14.4) |
| Combinação contraditória (região × UF) | resultado vazio, sem erro |
| UF/enum inválido na URL | descartado em silêncio |
| `q` com 1 caractere ou só espaços | ignorado |
| `q` com caracteres especiais/regex (`(`, `*`) | tratado como texto literal (sem RegExp a partir da entrada) |
| `q` com mais de 100 caracteres | truncado |
| Centro sem coordenadas | sem ponto no nível Estado. Conta na UF, no município (pelo `cityIbgeCode`), nos KPIs e na lista. O aviso aparece na legenda |
| Centro sem serviços | `pillars` = declarados. Não passa em filtros de conditions/access |
| Serviço sem accessTypes | nunca passa no filtro `access` |
| Equipamento com quantity 0 | aparece na lista com o badge "Indisponível". Soma 0 unidades. Fora de `distinctModels` e de `modalities(c)` |
| Profissional com vínculos fora de C* | a linha mostra só os centros de C* |
| Profissional sem Lattes/ORCID | ícones ausentes (sem link quebrado) |
| `center=id` inexistente | drawer "Centro não encontrado" |
| `page` acima do total / `pageSize` > 100 | ajustados ao limite |
| `sort` inválido | ordenação padrão |
| Malha do mapa falha ao carregar | card do mapa com erro + "Tentar novamente". O resto funciona |
| `states` com 1 UF sem nenhum centro | nível Estado com todos os municípios neutros e legenda "Nenhum centro nesta UF" |
| Centro com `cityIbgeCode` ausente da malha de municípios (malha desatualizada) | conta nos números do município (DTO), aparece como ponto se tiver coordenadas; aviso no console em dev |
| Planilha com linhas inválidas | linhas descartadas, resto exibido, issues em `/admin/data-issues` (§16A.3) |
| Planilha indisponível | último dataset válido + faixa "dados desatualizados"; sem dataset anterior → `error.tsx` |
| Webhook não chega | dados atualizam em até 120 s pela expiração do cache |
| Edição em rajada na planilha | no máx. 1 revalidação a cada 5 s por instância; a expiração cobre o restante |
| Repositório lança erro | 503 na API, `error.tsx` na página |
| Total 0 nos percentuais | "—" |
| Cidades homônimas | chave `(UF, cidade)` |

---

## 19. Requisitos não funcionais

- **Desempenho:** `getDashboard` < 50 ms com o mock padrão (medido em teste com tolerância generosa, sem bloquear a CI). `buildIndex` < 100 ms. A página interativa atualiza em < 500 ms após mudança de filtro, localmente.
- **Bundle/malhas:** `br-uf.topo.json` ≤ 150 KB; cada `municipios/{UF}.topo.json` ≤ 250 KB, baixado só ao entrar no estado. Desenho do nível Estado (até ~850 municípios em MG) sem travar: < 100 ms de renderização em máquina comum.
- **Atualização:** edição na planilha visível no dashboard aberto em ≤ 60 s com o webhook funcionando (≤ 30 s de polling + carga), ≤ 150 s sem ele.
- **Cotas Google:** com cache, a planilha é lida no máx. 1× por revisão + 1× a cada 120 s por região de cache; o polling dos navegadores lê só o cache.
- **Segurança:** sem `dangerouslySetInnerHTML`. Links externos com `rel="noopener noreferrer"`. CSV com proteção contra fórmulas. Nenhum dado pessoal de contato de profissionais. Credenciais só em variáveis de ambiente do servidor; segredo do webhook e token admin comparados em tempo constante; nenhum segredo em log.
- **Tipagem:** zero `any`, zero `@ts-ignore` (`@ts-expect-error` só em testes, com comentário). `npm run typecheck` limpo.
- **Observabilidade mínima:** os erros de serviço são logados com `console.error` e contexto (rota e filtros).

---

## 20. Definition of Done (por ticket)

1. Testes escritos **antes** da implementação (TDD) e passando.
2. `npm run verify` (lint + typecheck + test) passando.
3. Sem `any`, sem violação das fronteiras da §3.2.
4. Os critérios de aceite do ticket são verificáveis por teste ou pela checagem manual descrita nele.
5. Cobertura das pastas tocadas dentro do mínimo da §17.1.
6. Commit semântico (Conventional Commits) referenciando o ticket.
