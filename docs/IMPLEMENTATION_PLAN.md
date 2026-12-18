# Plano de Implementação — Dashboard Rede NAPeN

> Complementa [`SPEC.md`](SPEC.md) (o quê) e [`TICKETS.md`](TICKETS.md) (em que unidades).
> Este documento define **como** executar: ambiente, marcos, fluxo por ticket, git, gestão de contexto, riscos e acompanhamento.
> Data: 2026-11-12 · **Rev. 2**: mapa SVG em dois níveis + integração com Google Sheets (SPEC D22–D31).

---

## 1. Ambiente verificado

| Item | Encontrado | Implicação |
|---|---|---|
| Node.js | v24.21.0 | Atende ≥ 20. `.nvmrc` = `24` |
| npm | 11.19.0 | Gerenciador padrão (pnpm não está instalado). Commitar o `package-lock.json` |
| Git | 2.56, `user.name`/`user.email` configurados | Commits locais OK |
| GitHub CLI (`gh`) | **não instalado** | Sem PRs. Fluxo 100% local (§4) |
| SO | Windows 11 + Git Bash/PowerShell | Risco de CRLF (§6, R7) |

**Versões estáveis no npm em 2026-11-12** (fixar exatas no ticket que introduz cada uma; rodar `npm view <pkg> version` de novo no dia):

| Pacote | Versão | Observação |
|---|---|---|
| next | 16.4.x | **Major 16** (a SPEC dizia "≥ 15", está compatível) |
| tailwindcss | 4.3.x | config CSS-first (`@theme`) |
| typescript | **6.0.3** (não 7.x) | `typescript-eslint` 8.72 exige `typescript <6.1.0` (fixado no T01) |
| eslint | **9.39.5** (não 10.x) | os plugins do `eslint-config-next` 16 (react, import, jsx-a11y) declaram só `eslint ^9` (fixado no T01) |
| zod | **4.x** | API diferente do Zod 3 nos exemplos da SPEC (§5.1) |
| nuqs | 2.10.x | adapter `nuqs/adapters/next/app` |
| recharts | 3.x | API de tooltip/legenda mudou em relação à v2 |
| vitest | 5.x | config de `projects` (antes `workspace`) |
| d3-geo / d3-zoom / d3-selection | 3.1.x / 3.0.x / 3.0.x | mapa SVG (T26, T35) |
| topojson-client | 3.1.x | malhas do IBGE |
| mapshaper | 0.7.x | devDependency, só para gerar as malhas (T34) |
| google-auth-library | 11.x | JWT da conta de serviço (T38) |
| exceljs | 4.4.x | devDependency, planilha-modelo (T37) |

---

## 2. Marcos (milestones) e pontos de demonstração

Cada marco termina com uma **demonstração** que você valida antes de seguir. É o momento de corrigir o rumo sem custo alto.

| Marco | Tickets (ordem) | Demonstração / o que você valida | Esforço |
|---|---|---|---|
| **M0 · Fundação** | T01, T02 | `npm run verify` verde. Mostro um import proibido sendo barrado | ~5 h |
| **M1 · Domínio** | T03–T07 | Revisão dos schemas e da taxonomia: rótulos pt-BR, condições, regras de validação | ~12 h |
| **M2 · Dados** | T08, T09, T33, T10 | Relatório do dataset gerado: distribuição por região/UF/tipo, amostra de 3 centros. **Você aprova se o mock "parece real"** | ~13 h |
| **M3 · Motor** | T11–T19 | Tabela de cenários F/S/K/FC/M/P/X verde. Script que imprime KPIs e dados do mapa para 3 combinações de filtros | ~23 h |
| **M4 · API** | T20, T21 | `curl` nos endpoints, CSV abrindo corretamente no Excel pt-BR | ~6 h |
| **M5 · UI** | T22–T25, T34, T26, T35, T27–T29 | `npm run dev`: dashboard completo, com o mapa nos dois níveis, em desktop e celular. **Você compara o mapa com a referência (seuimposto)** | ~40 h |
| **M6 · Fechamento** | T30, T31 | Checklist de casos de borda, axe sem violações, cobertura, build de produção | ~6 h |
| **M7 · Planilha Google** | T36–T40 | Configuração feita **com você** (T40): dashboard lendo a planilha de teste; editar uma célula e ver a mudança no navegador em ≤ 60 s | ~16 h |
| **Total** | 39 (+ T32 opcional) | | **~121 h** (+3 h) |

Base da estimativa: P ≈ 2 h, M ≈ 3 h, G ≈ 6 h (14 P, 19 M, 6 G).

**Caminho crítico:** T01 → T02 → T03 → T04 → T05 → T08 → T12 → T13 → T14 → T17/T18 → T20 → T22 → T26 → T35 → T30 → T31 → T38 → T39 → T40.

**Por que a planilha vem por último (M7):** o mock continua sendo a base do desenvolvimento e dos testes. Assim, o dashboard inteiro fica pronto e validado sem depender de credenciais do Google. Quando chegar a M7, só entra um novo repositório e o mecanismo de atualização; nada da UI muda. Se você quiser ver dados reais antes, T36–T38 podem ser antecipados para logo depois da M4.

---

## 3. Fluxo por ticket (Etapas 4 → 6)

```
┌─ 0. Preparar ───────────────────────────────────────────────────────────┐
│  git switch main && git switch -c t<NN>-<slug>                           │
│  Ler o ticket + as seções da SPEC citadas nele                           │
├─ 1. RED ────────────────────────────────────────────────────────────────┤
│  Escrever os testes dos "Cenários de teste" (nomeados com os IDs: F6, …) │
│  npm run test → falham pelo motivo certo (não por erro de import/sintaxe)│
├─ 2. GREEN ──────────────────────────────────────────────────────────────┤
│  Código mínimo para passar                                               │
├─ 3. REFACTOR ───────────────────────────────────────────────────────────┤
│  Limpar, extrair helpers, nomes; testes continuam verdes                 │
├─ 4. VERIFY ─────────────────────────────────────────────────────────────┤
│  npm run verify (lint + typecheck + test)  [+ coverage a partir do T31]  │
│  Conferir os critérios de aceite um a um                                 │
├─ 5. REVIEW (/code-review) ──────────────────────────────────────────────┤
│  Contra a SPEC: vazamento de lógica para a UI, any, fronteiras,          │
│  cobertura, code smells → corrigir → verify de novo                      │
├─ 6. COMMIT ─────────────────────────────────────────────────────────────┤
│  git status / git diff --stat → commit semântico (msg do ticket)         │
│  git switch main && git merge --ff-only t<NN>-<slug> && apagar a branch  │
│  Marcar o ticket como concluído na §8                                    │
└─────────────────────────────────────────────────────────────────────────┘
```

**Regras de execução**
1. **Um ticket por vez.** Não antecipar código de tickets futuros, nem "aproveitar para já fazer".
2. **Desvio da SPEC = parar e perguntar.** Se a implementação revelar que a SPEC está errada ou incompleta, eu proponho a alteração e só sigo com o seu aval. A alteração entra na SPEC **no mesmo commit** do ticket.
3. **Testes falhando nunca são commitados.** `--no-verify` é proibido.
4. **Testes automatizados nunca acessam a rede** (IBGE, Google). Downloads de dados públicos só nos scripts de T33/T34, cujo resultado é commitado.
5. **Commits** seguem o Conventional Commits, com o ID do ticket no rodapé:
   ```
   feat(engine): implement cross-filter center matching with service correlation

   Refs: T13
   Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
   ```
6. **Commit:** a partir do T02, o usuário autorizou a execução dos tickets restantes sem PR. Cada ticket é commitado e mergeado **localmente** em `main` (sem `push`, que fica com o usuário). Qualquer desvio da SPEC continua exigindo parada e aval.

---

## 4. Estratégia de Git

- Remoto: `origin` no GitHub. **Sem Pull Requests** (trabalho individual, `gh` não instalado): branch curta por ticket (`t02-arch-boundaries`, `t13-filter-centers`, ...), 1 commit por ticket, merge `--ff-only` em `main`, `git push` e a branch é apagada. O histórico fica linear.
- **Tag por marco:** `m0-foundation`, `m1-domain`, ..., `m7-sheets` (`git tag` + `git push origin <tag>`). Elas servem para voltar a um ponto estável.
- **Commit zero:** `docs: add context, spec, tickets and implementation plan`.
- `.env.local` e `out/` no `.gitignore` desde o T01. Credenciais **nunca** entram no repositório.

## 5. Ajustes de ambiente sobre a SPEC (aplicar no T01/T05/T20)

### 5.1 Zod 4: a sintaxe dos exemplos da SPEC é ilustrativa
Os trechos da SPEC §4/§9 foram escritos no estilo do Zod 3. Ao implementar, use os equivalentes do Zod 4:

| Na SPEC | Usar no Zod 4 |
|---|---|
| `z.string().email()` | `z.email()` |
| `z.string().url()` | `z.url()` |
| `z.string().datetime()` | `z.iso.datetime()` |
| `z.record(LegalNature, z.number())` | idem. No Zod 4, record com chave enum é **exaustivo** (todas as chaves são obrigatórias), o que é exatamente o desejado para `byLegalNature` |
| `.extend()` / `.omit()` | iguais |

Nos trechos da SPEC, alguns schemas aparecem antes de serem definidos (ex.: `MapDTO`). No código, a ordem de declaração deve respeitar as dependências.

### 5.2 Next.js 16
- `searchParams` da página é uma **Promise** (`await props.searchParams`).
- O comando `next lint` foi removido: o script `lint` chama `eslint .` direto, com flat config (`eslint.config.mjs`).
- O Turbopack é o padrão em dev/build.
- Confirmar no T01 que o `nuqs` 2.10 declara suporte ao Next 16 (peerDependencies). Se não declarar, fixar o Next na última versão que ele suporta.
- **Cache com tag (T20):** spike curto entre `'use cache'` + `cacheTag` (exige `cacheComponents: true`, que muda o comportamento de renderização dinâmica) e `unstable_cache` com tags. Escolher o que funcionar com `revalidateTag` sem complicar a página, e registrar na SPEC §11.1.

### 5.3 Vitest 5
- Usar `test.projects` no `vitest.config.ts` (node + jsdom), como a SPEC §17.1 prevê.

---

## 6. Riscos e mitigações

| # | Risco | Prob. | Impacto | Mitigação | Ticket |
|---|---|---|---|---|---|
| R1 | Incompatibilidade de peer deps (Next 16 × nuqs × shadcn × Recharts 3) | Média | Alto | Instalar e checar `npm ls` no T01. Fixar versões exatas. Spike de 15 min por lib no ticket que a introduz | T01, T22, T25 |
| R2 | A regra correlacionada (§7.2) ficar confusa no código | Média | Alto | Tabela de cenários escrita **antes**. Função `serviceMatches()` isolada e testada sozinha | T13 |
| R3 | Mapa SVG: desempenho no nível Estado (MG ~850 municípios) e zoom/rótulos sem sobreposição | Média | Médio | Malhas simplificadas, um `<path>` por município com `React.memo`, rótulos só no nível Brasil, posições das caixas laterais fixas na tabela de UFs. Medição no T31 | T26, T35, T31 |
| R4 | Recharts 3 em jsdom (tamanho 0, SVG) | Alta | Baixo | Mock do `ResponsiveContainer`. Testar o comportamento (cliques, aria), não o SVG | T25 |
| R5 | Baixar e simplificar as malhas e a lista de municípios do IBGE (rede, formato da API) | Média | Médio | Scripts reprodutíveis, resultado commitado. Se a rede falhar, eu peço que você baixe os arquivos | T33, T34 |
| R6 | Mock "parece falso" ou não exercita os cenários | Média | Médio | Invariantes testadas no T10 + revisão sua no marco M2 | T10 |
| R7 | CRLF no Windows quebrando snapshots/teste de CSV | Média | Baixo | `.gitattributes` com `* text=auto eol=lf`. O CSV usa `\r\n` explícito no código | T01, T19 |
| R8 | Re-render do RSC a cada filtro deixar a UI lenta | Baixa | Médio | Dataset pequeno + cache + `useTransition`; troca de aba do mapa é `shallow`. Medir no T31. Plano B: TanStack Query nos `/api/v1` | T22, T31 |
| R9 | Contexto longo da conversa degradar a qualidade | Alta | Médio | §7: uma conversa por ticket, começando do ticket + seções da SPEC | todos |
| R10 | `faker` pesar no bundle do cliente | Baixa | Baixo | Importado só em `server/repositories/mock/**` (fronteira do T02) + `server-only` | T10 |
| R11 | Semântica do cache do Next 16 (`use cache`/`cacheComponents`) diferente do esperado na Vercel | Média | Alto | Spike no T20 com teste de `revalidateTag`; `SnapshotCache` atrás de interface para trocar a estratégia sem mexer nos serviços | T20, T39 |
| R12 | Planilha definitiva fora do modelo (colunas renomeadas, abas diferentes, formulário) | Alta | Médio | Modelo definido pelo sistema + `LEIA-ME` + relatório de issues. Se o formato for outro, um conversor dedicado (novo ticket), sem tocar no resto | T36, T40 |
| R13 | Credenciais Google: configuração errada, chave vazada, planilha não compartilhada | Média | Alto | Guia passo a passo (T40), validação das variáveis na inicialização, mensagem de erro clara para 403, nada de segredo em log ou no repositório | T38, T40 |
| R14 | Apps Script: gatilho não dispara ou dispara em rajada; cotas das APIs | Média | Baixo | Expiração do cache em 120 s como rede de segurança; limite de 1 revalidação a cada 5 s; leitura da planilha só 1× por revisão | T39 |

---

## 7. Gestão de contexto entre sessões

O projeto tem 39 tickets. Para manter a qualidade:

- **Recomendado: uma conversa nova (ou `/clear`) a cada ticket**, com o prompt da Etapa 4:
  `/implement Ticket T13` (eu leio o `TICKETS.md`, as seções da SPEC citadas e o código já existente que o ticket toca).
- **No mesmo ticket**, as Etapas 4 → 5 → 6 acontecem na mesma conversa.
- A **§8 deste arquivo** é a fonte de verdade do progresso, na ordem de execução. Eu a atualizo em cada commit de ticket.
- Decisões tomadas durante a implementação entram na SPEC (§1, nova linha D32, D33, ...) e não ficam só no chat.

---

## 8. Acompanhamento (na ordem de execução)

Status: ⬜ a fazer · 🟦 em andamento · 🟡 parcial (falta uma parte que depende de você) · ✅ concluído · ⛔ bloqueado

| # | Marco | Ticket | Título | Status | Commit |
|---|---|---|---|---|---|
| 0 | — | T00 | Commit dos documentos (`docs/`) | ✅ | `b9a6bc5` |
| 1 | M0 | T01 | Setup do projeto e toolchain | ✅ | `22dc7d8` |
| 2 | M0 | T02 | Fronteiras de arquitetura | ✅ | `e7bab83` |
| 3 | M1 | T03 | Enums, UFs e rótulos | ✅ | `ececb51` |
| 4 | M1 | T04 | Taxonomia de condições | ✅ | `e2cc447` |
| 5 | M1 | T05 | Schemas de entidades + validateDataset | ✅ | `c75d8f4` |
| 6 | M1 | T06 | Contrato de filtros + parse | ✅ | `20bd103` |
| 7 | M1 | T07 | Schemas de DTOs | ✅ | `089367e` |
| 8 | M2 | T08 | Interface do repositório + contrato + mini-dataset | ✅ | `4324045` |
| 9 | M2 | T09 | MockNapenRepository | ✅ | `11b2e2c` |
| 10 | M2 | T33 | Referência IBGE de municípios | ✅ | `d9cf303` |
| 11 | M2 | T10 | Gerador de dados mock | ✅ | `3498921` |
| 12 | M3 | T11 | Normalização e busca | ✅ | `0742366` |
| 13 | M3 | T12 | DatasetIndex | ✅ | `8f6beba` |
| 14 | M3 | T13 | Filtro de centros (C*) | ✅ | `61d7856` |
| 15 | M3 | T14 | Escopos P* e E* | ✅ | `4ec852e` |
| 16 | M3 | T15 | KPIs | ✅ | `3ff5577` |
| 17 | M3 | T16 | Facetas com contagem | ✅ | `6088c84` |
| 18 | M3 | T17 | Gráficos e mapa em dois níveis (agregações) | ✅ | `c71386d` |
| 19 | M3 | T18 | Projeções, ordenação, paginação | ✅ | `30846fd` |
| 20 | M3 | T19 | Export CSV/JSON (engine) | ✅ | `24696d6` |
| 21 | M4 | T20 | Serviços + cache com tag + container | ✅ | `68cdcc9` |
| 22 | M4 | T21 | Route Handlers /api/v1 | ✅ | `661e10e` |
| 23 | M5 | T22 | Shell da UI + estado na URL | ✅ | `79951ff` |
| 24 | M5 | T23 | Busca, filtros, chips | ✅ | `bb2e7e6` |
| 25 | M5 | T24 | KPIs (UI) | ✅ | `7256593` |
| 26 | M5 | T25 | Gráficos (UI) | ✅ | `b2ff910` |
| 27 | M5 | T34 | Malhas TopoJSON | ✅ | `5a0dd50` |
| 28 | M5 | T26 | Mapa · nível Brasil | ✅ | `51c82f5` |
| 29 | M5 | T35 | Mapa · nível Estado | ✅ | `dc99719` |
| 30 | M5 | T27 | Diretório | ✅ | `8381fbf` |
| 31 | M5 | T28 | Drawer do centro | ✅ | `5af6d7f` |
| 32 | M5 | T29 | Menu de exportação | ✅ | `b58c66d` |
| 33 | M6 | T30 | Estados globais | ✅ | `6edac0d` |
| 34 | M6 | T31 | Hardening | ✅ | `8e14e47` |
| 35 | M7 | T36 | Parser da planilha | ✅ | `4a4ce0b` |
| 36 | M7 | T37 | Planilha-modelo .xlsx | ✅ | `cdb033a` |
| 37 | M7 | T38 | GoogleSheetsSource + repositório + issues | ✅ | `8e2f3ad` |
| 38 | M7 | T39 | Atualização quase em tempo real | ✅ | `6619529` |
| 39 | M7 | T40 | Guia + validação com a planilha real | 🟡 | guia `73e0ba7`; falta a validação ao vivo (§8.1) |
| 40 | — | T32 | *(Opcional)* E2E | ⬜ | |

---

### 8.1 Situação atual (atualizada em 2026-11-12)

**Resumo:** 39 de 40 itens da tabela estão ✅ ou 🟡. O dashboard está **completo e funcionando com dados mock** (`NAPEN_DATA_SOURCE=mock`, o padrão) e **pronto para ler uma planilha Google**, mas essa integração **ainda não foi testada contra o Google de verdade**. Estado do código: `main` limpo, `npm run verify` e `npm run build` verdes, 985 testes, cobertura ≈ 97,5% de linhas / 89% de ramos.

| Marco | Situação | Tag |
|---|---|---|
| M0 a M6 | ✅ concluídos | `m0-foundation` … `m6-closing` |
| M7 · Planilha Google | 🟡 T36–T39 ✅; T40 com o guia pronto e a validação ao vivo pendente | `m7-sheets` **ainda não criada** (criar ao fechar o T40) |
| T32 · E2E (opcional) | ⬜ não iniciado | — |

**O que está pronto, em uma linha por área**
- **Domínio e dados:** schemas Zod, taxonomia, filtros na URL, repositório mock determinístico (80 centros / 300 profissionais / 253 equipamentos), referência IBGE.
- **Motor e API:** filtros (OU na faceta, E entre facetas, serviço correlacionado), KPIs, facetas com contagem, gráficos, mapa, export CSV/JSON, cache com tag, 7 rotas de dados em `/api/v1`.
- **UI:** shell, busca, filtros, KPIs, gráficos, **mapa SVG em dois níveis** (Brasil → Estado → município), diretório em abas, perfil do centro, exportação, estados de carregamento/erro/vazio.
- **Planilha Google (M7):** parser com relatório de problemas, planilha-modelo `.xlsx` (`npm run sheet:template`), `GoogleSheetsSource` + `SpreadsheetNapenRepository`, `/api/v1/admin/data-issues`, `/api/v1/version`, webhook `/api/v1/webhooks/sheet-updated`, vigia no navegador com toast, `scripts/apps-script/onChange.gs`, guia [`SETUP_GOOGLE_SHEETS.md`](SETUP_GOOGLE_SHEETS.md).
- **Correção pós-M6:** hover de AC/RR/AP no mapa (`466aa08`).

#### O que AINDA FALTA

**A. Fechar o T40 (precisa de você; credenciais do Google)**
1. Criar o projeto no Google Cloud, ativar Sheets API + Drive API, criar a conta de serviço e a chave JSON (guia, passos 1–2).
2. `npm run sheet:template` → importar `out/napen-planilha-modelo.xlsx` no Google Sheets → compartilhar com a conta de serviço como **Leitor** (passos 3–4).
3. Preencher `.env.local` com `NAPEN_DATA_SOURCE=sheets` e as variáveis do `.env.example`; rodar `npm run dev` (passo 3 e 5).
4. Critérios de aceite do T40: (a) o dashboard mostra os dados da planilha; (b) editar uma célula reflete no navegador em ≤ 60 s (exige o dashboard **publicado** + Apps Script, passo 6; localmente vale o prazo de 120 s do cache); (c) uma linha inválida aparece em `/api/v1/admin/data-issues` e o resto segue visível (passo 7).
5. Registrar o resultado, fazer o commit `docs(sheets): add google sheets setup guide and validate live integration`, mergear e criar a tag `m7-sheets`.

**B. Verificações manuais que não consegui fazer (não há navegador no ambiente de desenvolvimento)**
- Aparência do mapa nos dois níveis comparada com a referência (seuimposto) e o **hover de AC/RR/AP** corrigido em `466aa08` (confirmar que parou de piscar).
- Layout em celular (360 px): filtros em Sheet, tabelas, drawer.
- Navegação completa por teclado e leitor de tela (mapa, drawer, filtros).
- Contraste real das cores (o axe não mede contraste no jsdom).
- Desempenho do nível Estado de **MG** (853 municípios) no navegador.
- Qualquer ajuste visual que você pedir sai como `fix(...)`/`feat(...)` pequeno, sem ticket novo.

**C. Opcional**
- **T32 · E2E com Playwright** (4 fluxos, fora do `verify`). Depende do T40. Só vale a pena se você quiser rede de segurança para mudanças futuras.

**D. Publicação (decisão sua, fora dos tickets)**
- Nada foi enviado ao remoto. Para publicar o código: `git push -u origin main` e `git push origin --tags` (remoto `https://github.com/Joao-Melo-phy/Dashboard_Censo.git`).
- Hospedagem (ex.: Vercel) ainda não foi definida nem configurada. Ela é necessária para o aviso instantâneo da planilha (o Google precisa alcançar o servidor).

#### Pontos de atenção para quem retoma
- **Rode os testes no PowerShell** (ou no terminal do VS Code em PowerShell). No Git Bash o Vitest falha com "failed to find the current suite" por causa da caixa da letra do drive (`c:` × `C:`), mesmo com o código correto.
- **Fluxo por ticket:** branch `tNN-…` → testes primeiro → `npm run verify` → commit Conventional Commits com `Refs: T<NN>` + `Co-Authored-By` → `git merge --ff-only` em `main` → apagar a branch → tag por marco. Sem PR. Desvio da SPEC = parar e perguntar.
- **Testes nunca acessam a rede.** Só `npm run ibge:build`, `npm run geo:build` e o uso real do T40 usam a internet.
- **Decisões tomadas durante o M7 que não estão na SPEC** (registrar como D32+ se quiser formalizar): (1) `readTabs` lista as abas antes do `batchGet`, porque pedir uma aba inexistente derruba a leitura inteira; (2) aviso do webhook barrado pelo limite de 5 s fica pendente e é aplicado na próxima consulta de `/version`; (3) webhook sem `NAPEN_WEBHOOK_SECRET` configurado responde 401 (nunca aceita); (4) `deepFreeze` mudou para `src/server/repositories/` (compartilhado por mock e planilha); (5) o Tailwind varre só `src/app`, `src/components` e `src/features` (varrer tudo quebrou o build lendo regex do servidor como classes); (6) `DatasetIssue` ganhou o campo opcional `sheet`; (7) `StaleDataBanner` permaneceu em `features/layout`.
- **Dependências novas no M7:** `exceljs` e `tsx` (dev), `google-auth-library`, `sonner`.
- **Segredos:** `.env.local` está no `.gitignore`; a chave JSON da conta de serviço nunca deve ir para o Git, para prints ou para a conversa.
- **Riscos ainda abertos:** R12 (planilha definitiva fora do modelo) e R13 (credenciais Google: configuração errada ou chave vazada) só se resolvem de fato no T40.

---

## 9. Como retomar (próximos passos)

1. **Confira o estado:** `git status` limpo em `main`; `npm install`; `npm run verify` (no PowerShell).
2. **Veja o dashboard:** `npm run dev` → <http://localhost:3000> e faça as verificações do item **B** acima. Anote o que ajustar.
3. **Planilha Google:** siga o item **A** com o guia [`SETUP_GOOGLE_SHEETS.md`](SETUP_GOOGLE_SHEETS.md). Peça ajuda a qualquer momento (sem colar a chave privada na conversa).
4. **Fechamento:** ao passar nos 3 critérios do T40, commit + merge + tag `m7-sheets`; atualizar esta seção (T40 → ✅ com o hash).
5. **Depois (opcional):** T32 (E2E) e a publicação (item **D**).

Para pedir cada etapa a uma nova conversa: "Leia `docs/IMPLEMENTATION_PLAN.md` §8.1 e continue pelo item A (ou B, C, D)".
