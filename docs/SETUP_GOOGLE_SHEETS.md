# Guia: ligar o dashboard a uma planilha Google

Este guia leva do zero até o dashboard lendo uma planilha e se atualizando sozinho quando alguém a edita. Tempo estimado: 30 a 40 minutos. Especificação técnica: [`SPEC.md`](SPEC.md) §16A.

---

## Modo III Censo NAPeN (Google Forms — 1 aba, recomendado)

Se a planilha vem diretamente das respostas do **Google Forms do III Censo NAPeN** (aba única com as 65 colunas originais, padrão `Respostas ao formulário 1`), o dashboard **detecta o formato automaticamente** — não é necessário converter para 5 abas.

- **Privacidade (LGPD):** registros sem consentimento são descartados; e-mail do respondente, CNPJ, CNES e campos abertos `"Outra"` nunca são expostos; serviços que respondem `"Não"` para aparecer no mapa entram apenas nos agregados (KPIs, gráficos e mapa coroplético).
- **Deduplicação e geolocalização:** respostas duplicadas são consolidadas por CNPJ (em memória) ou `(nome, UF, município)` mantendo a mais recente; o código IBGE e as coordenadas do município são resolvidos automaticamente via tabela offline (`src/server/reference/ibge-centroids.json`).
- **Aba renomeada:** se a aba do Forms tiver outro nome, defina `NAPEN_SHEET_TAB="Nome da Aba"` no `.env.local` (ou deixe vazio para fallback automático na 1ª aba).
- **Teste local sem credenciais Google (modo CSV):**
  ```bash
  NAPEN_DATA_SOURCE=csv
  NAPEN_CSV_PATH="Respostas – III Censo NAPeN - Respostas ao formulário 1.csv"
  ```
- **Botão `+ Cadastrar Serviço` (opcional):** preencha `NEXT_PUBLIC_CENSUS_FORM_URL` com o link público do Google Forms para ativar o botão no cabeçalho e o CTA na aba *Sobre o Censo*.
- **Checklist rápido na Vercel (Environment Variables):**
  `NAPEN_DATA_SOURCE=sheets`, `NAPEN_SHEET_ID`, `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY`, `NAPEN_WEBHOOK_SECRET`, e opcionalmente `NAPEN_SHEET_TAB` e `NEXT_PUBLIC_CENSUS_FORM_URL`.

---

**Como funciona, em uma frase:** o servidor lê a planilha com uma **conta de serviço** (um "usuário robô" que só tem permissão de leitura), guarda uma cópia por até 2 minutos e, quando a planilha muda, um script dela avisa o servidor para buscar tudo de novo.

> **Segurança:** a chave da conta de serviço é uma senha. Nunca a coloque no código, em prints, em mensagens ou no Git. Ela vive só em `.env.local` (seu computador) e nas variáveis de ambiente da hospedagem.

---

## 1. Criar o projeto no Google Cloud e ativar as APIs

1. Acesse <https://console.cloud.google.com/> com a conta Google que será a "dona" da integração.
2. No seletor de projetos (topo da página) → **Novo projeto** → nome sugerido `napen-dashboard` → **Criar**.
3. Com o projeto selecionado, abra **APIs e serviços → Biblioteca** e ative as duas APIs abaixo (busque pelo nome e clique em **Ativar**):
   - **Google Sheets API**
   - **Google Drive API**

## 2. Criar a conta de serviço e a chave

1. **IAM e administrador → Contas de serviço → Criar conta de serviço**.
2. Nome: `napen-leitor`. Clique em **Criar e continuar**. Não precisa dar nenhum papel: pule os passos opcionais e finalize em **Concluído**.
3. Abra a conta criada e **copie o e-mail dela** (algo como `napen-leitor@napen-dashboard.iam.gserviceaccount.com`). Você vai usá-lo duas vezes.
4. Aba **Chaves → Adicionar chave → Criar nova chave → JSON → Criar**. O navegador baixa um arquivo `.json`. **Guarde-o fora da pasta do projeto** (ou, pelo menos, nunca o adicione ao Git).

No arquivo JSON, os dois campos que importam são `client_email` e `private_key`.

## 3. Preencher o `.env.local`

Na raiz do projeto, copie o modelo e edite:

```bash
cp .env.example .env.local
```

Preencha:

| Variável | O que colocar |
| --- | --- |
| `NAPEN_DATA_SOURCE` | `sheets` |
| `NAPEN_SHEET_ID` | o id da planilha (passo 4) |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | o `client_email` do JSON |
| `GOOGLE_PRIVATE_KEY` | o `private_key` do JSON, **entre aspas, exatamente como está no arquivo** (com os `\n` escritos). Exemplo: `"-----BEGIN PRIVATE KEY-----\nMIIE...\n-----END PRIVATE KEY-----\n"` |
| `NAPEN_WEBHOOK_SECRET` | um segredo aleatório de pelo menos 32 caracteres (veja abaixo) |
| `NAPEN_ADMIN_TOKEN` | opcional, outro valor aleatório. Habilita o relatório de problemas (passo 7) |

Para gerar um segredo aleatório:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Se faltar alguma variável, o servidor **não sobe** e a mensagem de erro lista exatamente quais faltam (sem mostrar valores).

## 4. Criar a planilha de teste e compartilhá-la

1. Gere o arquivo-modelo, com dados fictícios de exemplo:

   ```bash
   npm run sheet:template
   ```

   Ele cria `out/napen-planilha-modelo.xlsx` com as abas `Centros`, `Profissionais`, `Vinculos`, `Equipamentos`, `Servicos` e uma aba `LEIA-ME` com as regras de preenchimento.

2. No Google Sheets (<https://sheets.google.com>): **Arquivo → Importar → Fazer upload** → escolha o `.xlsx` → **Criar nova planilha de cálculo**.
3. **Compartilhar** (botão azul) → cole o e-mail da conta de serviço → papel **Leitor** → desmarque "Notificar" → **Compartilhar**.
4. Copie o **id da planilha** da URL: `https://docs.google.com/spreadsheets/d/`**`ESTE_TRECHO`**`/edit` e coloque em `NAPEN_SHEET_ID`.

> A planilha **não** precisa ser pública. Só a conta de serviço a enxerga, e só para leitura.

## 5. Conferir localmente

```bash
npm run dev
```

1. Abra <http://localhost:3000>: os números devem ser os da planilha.
2. Abra <http://localhost:3000/api/v1/version>: deve aparecer `{"version":"…","updatedAt":"…","dataStale":false}`.
3. **Teste a edição:** na planilha, mude a coluna `quantidade` de um equipamento. Em até **2 minutos** o servidor local enxerga a mudança (é o prazo de segurança do cache). O aviso instantâneo vem do passo 6 e exige um endereço público.

## 6. Atualização em quase tempo real (Apps Script)

O Google precisa conseguir chamar o seu servidor, então este passo exige o dashboard publicado (por exemplo na Vercel). Em `localhost` o Google não alcança o seu computador; use o prazo de 2 minutos do passo anterior ou um túnel (ngrok, Cloudflare Tunnel) só para testar.

1. **Publique o dashboard** e cadastre nas variáveis de ambiente da hospedagem as mesmas variáveis do passo 3 (Vercel: *Project → Settings → Environment Variables*). Faça um novo deploy depois de salvar.
2. Na planilha: **Extensões → Apps Script**.
3. Apague o conteúdo do editor e cole o arquivo [`scripts/apps-script/onChange.gs`](../scripts/apps-script/onChange.gs). Salve.
4. **Configurações do projeto** (engrenagem) → **Propriedades do script → Adicionar propriedade**:

   | Propriedade | Valor |
   | --- | --- |
   | `NAPEN_WEBHOOK_URL` | `https://SEU-DOMINIO/api/v1/webhooks/sheet-updated` |
   | `NAPEN_WEBHOOK_SECRET` | o **mesmo** valor de `NAPEN_WEBHOOK_SECRET` do servidor |

5. No editor, escolha a função **`instalarGatilho`** e clique em **Executar**. Autorize o acesso quando o Google pedir (é o seu próprio script). Isso cria o gatilho "ao alterar" da planilha.
6. **Teste:** com o dashboard aberto no navegador, edite uma célula. Em até **~30 segundos** (60 no pior caso) aparece o aviso "Dados atualizados" e os números mudam, **sem recarregar** e mantendo filtros, aba e perfil aberto.

## 7. Conferir problemas nos dados

Com `NAPEN_ADMIN_TOKEN` configurado, o relatório de linhas descartadas fica em `/api/v1/admin/data-issues`:

```bash
curl -H "Authorization: Bearer SEU_TOKEN" https://SEU-DOMINIO/api/v1/admin/data-issues
```

Cada item informa o **código**, a **aba**, a **linha** (a mesma numeração da tela da planilha) e a **coluna**. Sem a variável a rota responde 404; com token errado, 401.

**Teste de linha inválida:** em `Centros`, troque a `uf` de uma linha por `XX`. A linha some do dashboard (junto com o que dependia dela), o resto continua normal, e o relatório mostra `INVALID_CELL` com aba, linha e coluna. Desfaça a edição e o relatório volta a ficar vazio.

## 8. Trocar a planilha de teste pela definitiva

1. Compartilhe a planilha definitiva com a conta de serviço (Leitor) e confirme que ela segue o modelo (abas e colunas da aba `LEIA-ME`).
2. Troque `NAPEN_SHEET_ID` (localmente e na hospedagem) e faça um novo deploy.
3. Refaça o **Apps Script** na planilha definitiva (passo 6) e confira `/api/v1/admin/data-issues`: o objetivo é zero problemas, ou só problemas que você reconhece como erro de digitação na planilha.

---

## Regras de preenchimento (resumo)

A aba `LEIA-ME` da planilha-modelo tem o resumo completo. O essencial:

- Linha 1 é o cabeçalho; os dados começam na linha 2. As colunas são reconhecidas pelo **nome**, em qualquer ordem; colunas extras são ignoradas.
- Opções fixas aceitam o código ou o nome em português (`Acadêmico/Público`), sem diferenciar acento ou maiúsculas. Modalidades aceitam apelidos (`ETCC` = tDCS, `EMTr` = rTMS).
- Listas: separe por vírgula ou ponto e vírgula. Sim/Não: `Sim`, `Não`, `S`, `N`, `1`, `0`. Números aceitam vírgula decimal.
- `codigo_ibge` vazio: o sistema descobre pelo município + UF. Latitude/longitude vazias: o centro aparece nas listas, mas sem ponto no mapa.
- Cada `id` é único e estável. Equipamentos, serviços e vínculos apontam para ids existentes.

## Solução de problemas

| Sintoma | Causa provável | O que fazer |
| --- | --- | --- |
| O servidor não sobe e cita variáveis faltando | `.env.local` incompleto | Preencha as que a mensagem lista. `NAPEN_WEBHOOK_SECRET` precisa de 32+ caracteres |
| Dashboard mostra erro 503 / "fonte indisponível" | O Google recusou ou a chave está errada | Veja o log do servidor: a mensagem diz se foi autenticação, permissão ou planilha não encontrada |
| `HTTP 403` / "O Google negou o acesso" | Planilha não compartilhada com a conta de serviço, ou APIs não ativadas | Compartilhe como **Leitor** com o `client_email` e confirme que Sheets API e Drive API estão ativas no projeto certo |
| `HTTP 404` / "Planilha não encontrada" | `NAPEN_SHEET_ID` errado | Copie de novo o trecho entre `/d/` e `/edit` |
| "Não foi possível autenticar na conta de serviço" | `GOOGLE_PRIVATE_KEY` cortada, sem aspas ou sem os `\n` | Copie o campo `private_key` inteiro do JSON, entre aspas |
| `HTTP 429` | Cota de leitura do Google | O servidor já tenta de novo uma vez; basta aguardar. Edições em rajada são agrupadas (no máximo 1 atualização a cada 5 s) |
| Aviso "dados desatualizados" no topo | A planilha ficou indisponível e o dashboard mostra a última cópia boa | Resolva a causa acima; some sozinho na próxima leitura bem-sucedida |
| Editei a planilha e nada mudou | O gatilho não está instalado ou o webhook falhou | Apps Script → **Execuções**: procure `onChange`. Erro de HTTP 401 = segredo diferente do servidor. Sem execuções = rode `instalarGatilho()` de novo. Em último caso, a cópia expira sozinha em 2 minutos |
| Uma linha não aparece | Linha rejeitada | Veja `/api/v1/admin/data-issues`: aba, linha e coluna dizem o que corrigir |
| Um centro sumiu inteiro, com equipe e equipamentos | O centro foi rejeitado e o que depende dele sai junto (cascata) | Corrija a linha do centro; os itens voltam |
| `MUNICIPALITY_NOT_FOUND` | Nome do município não confere com o IBGE | Corrija a grafia ou preencha `codigo_ibge` (7 dígitos) |
| `MISSING_COLUMN` | Cabeçalho renomeado ou coluna apagada | Restaure o nome da coluna obrigatória: a aba inteira é ignorada enquanto faltar |

## Segurança: se a chave vazar

1. No Google Cloud, em **Contas de serviço → Chaves**, **exclua** a chave comprometida.
2. Crie uma nova (passo 2), atualize `.env.local` e as variáveis da hospedagem e faça um novo deploy.
3. Se o `NAPEN_WEBHOOK_SECRET` vazou, gere outro e atualize **os dois lados** (servidor e Propriedades do script).
