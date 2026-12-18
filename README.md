# Dashboard Nacional da Rede NAPeN

Dashboard público de centros, profissionais e equipamentos de neuromodulação no Brasil: busca, filtros com contagem, KPIs, mapa em dois níveis (Brasil → Estado → município), gráficos, diretório em abas, perfil do centro e exportação CSV/JSON.

- **Especificação (fonte de verdade):** [`docs/SPEC.md`](docs/SPEC.md)
- **Tickets:** [`docs/TICKETS.md`](docs/TICKETS.md) · **Plano e progresso:** [`docs/IMPLEMENTATION_PLAN.md`](docs/IMPLEMENTATION_PLAN.md)

## Como rodar

Requisitos: Node.js ≥ 20 (`.nvmrc` = 24) e npm.

```bash
npm install
npm run dev        # http://localhost:3000
```

Por padrão os dados vêm do repositório **mock** (80 centros, 300 profissionais, 253 equipamentos, gerados de forma determinística). Nada precisa ser configurado.

## Comandos

| Comando                           | O que faz                                                                                  |
| --------------------------------- | ------------------------------------------------------------------------------------------ |
| `npm run dev` / `build` / `start` | Next.js em desenvolvimento / build de produção / servidor de produção                      |
| `npm run lint`                    | ESLint, incluindo as **fronteiras de arquitetura**                                         |
| `npm run typecheck`               | `tsc --noEmit` (strict, sem `any`)                                                         |
| `npm run test` / `test:watch`     | Vitest (projetos `node` e `jsdom`)                                                         |
| `npm run coverage`                | Testes com cobertura. **Falha** abaixo dos limites da SPEC §17.1                           |
| `npm run verify`                  | lint + typecheck + coverage. Precisa passar antes de todo commit                           |
| `npm run ibge:build`              | Regenera `src/server/reference/ibge-municipios.json` (API do IBGE)                         |
| `npm run sheet:template`          | Gera `out/napen-planilha-modelo.xlsx` (5 abas + LEIA-ME) para importar no Google Sheets    |
| `npm run geo:build`               | Regenera as malhas em `public/geo/` (ver [`scripts/geo/README.md`](scripts/geo/README.md)) |

Testes automatizados **nunca** acessam a rede. Os dois scripts acima são os únicos que baixam dados, e seus resultados são commitados.

## Arquitetura

Camadas, de baixo para cima (a SPEC §3.2 define quem pode importar quem; o ESLint e `test/architecture.test.ts` garantem):

```
domain/            schemas Zod, tipos, taxonomias e rótulos (sem IO, só depende de zod)
server/engine/     funções PURAS: filtros, busca, KPIs, facetas, gráficos, mapa, ordenação, export
server/repositories/  INapenDataRepository  ←  MockNapenRepository  (futuro: planilha, banco)
server/services/   orquestram: repositório → snapshot em cache → índice → engine → DTO
server/container.ts   composition root: o ÚNICO lugar que conhece as implementações concretas
app/               página (RSC) e rotas /api/v1, sobre os mesmos serviços
features/          UI cliente: só recebe DTOs por props e formata (não calcula agregações)
```

Fluxo de uma requisição: a URL é a fonte de verdade do estado (`filtros`, `aba`, `página`, `ordenação`, `center`, `mapMetric`) → a página (Server Component) interpreta a URL de forma leniente → os serviços calculam **tudo** no servidor sobre um índice imutável do dataset → a UI desenha os DTOs. Qualquer mudança de filtro é uma navegação (`nuqs`) e o servidor recalcula; o link compartilhado reproduz exatamente a mesma tela.

Decisões importantes (todas registradas em `docs/SPEC.md` §1):

- Filtros de modalidade, condição e acesso são **correlacionados por serviço**: "rTMS pelo SUS" só casa centros que têm UM serviço com as duas coisas.
- Os contadores das facetas ignoram o filtro da própria faceta.
- O mapa é SVG próprio (`d3-geo` + `d3-zoom`), sem tiles. **Zoom = filtro**: o nível Estado aparece quando `states` tem exatamente 1 UF.
- O snapshot dos dados fica no cache de dados do Next (tag `napen-dataset`, 120 s); o índice é reconstruído só quando a versão muda. Fonte fora do ar com snapshot anterior → mostra os dados antigos com aviso.

## API `/api/v1`

`GET /dashboard`, `/centers`, `/centers/{id}`, `/professionals`, `/equipments`, `/taxonomy` e `/export?tab=…&format=csv|json`, todas com os mesmos filtros da URL e `Cache-Control: no-store`. Filtros inválidos são descartados em silêncio; só `tab`/`format` inválidos geram 400. Detalhes em `docs/SPEC.md` §12.2.

## Como trocar a fonte de dados

O repositório é uma interface pequena (`src/server/repositories/INapenDataRepository.ts`). Para um banco real:

1. Crie `src/server/repositories/db/DbNapenRepository.ts` implementando a interface (entidades normalizadas, nunca DTOs; erros como `RepositoryError`).
2. Faça-o passar na suíte de contrato: `describeRepositoryContract('Db', () => …)` em `test/contracts/repository.contract.ts`.
3. Adicione um `case` em `createRepository` (`src/server/container.ts`) e defina `NAPEN_DATA_SOURCE=db`.

Nenhum arquivo em `features/`, `app/`, `engine/` ou `services/` muda. A planilha Google já é um repositório assim (`NAPEN_DATA_SOURCE=sheets`, SPEC §16A): copie `.env.example` para `.env.local` e preencha as variáveis. `GET /api/v1/admin/data-issues` (com `NAPEN_ADMIN_TOKEN`) lista as linhas descartadas. Quando a planilha muda, o Apps Script (`scripts/apps-script/onChange.gs`) chama `POST /api/v1/webhooks/sheet-updated` e os navegadores abertos se atualizam em até ~30 s (`GET /api/v1/version`). Passo a passo de configuração: [`docs/SETUP_GOOGLE_SHEETS.md`](docs/SETUP_GOOGLE_SHEETS.md).

## Qualidade

- TypeScript estrito (`noUncheckedIndexedAccess`), sem `any` nem `@ts-ignore`.
- Cobertura mínima: engine, services e domain ≥ 90%; global ≥ 80%.
- Acessibilidade: `vitest-axe` nos componentes principais (zero violações sérias/críticas). Mapa navegável por teclado; o gráfico por UF e a faceta UF são a alternativa ao mapa.
- Desempenho: `buildIndex` < 100 ms e `getDashboard` < 50 ms com o dataset gerado (testes com tolerância).
