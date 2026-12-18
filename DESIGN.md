# Diretrizes de Design — Mapa da Neuromodulação (Estilo Editorial / The Pudding)

## 1. Estética Geral
- Visual de **ensaio visual / jornalismo de dados** (inspirado no *The Pudding* e *Nexo Jornal*).
- **NÃO USAR:** estética genérica de dashboard SaaS/IA (sem gradientes roxos/azuis, sem sombras pesadas, sem dark mode neon, sem cards arredondados em excesso).
- Priorizar espaço em branco, hierarquia tipográfica clara e leitura fluida.

## 2. Paleta de Cores
- **Fundo principal:** `#F7F5F0` (off-white estilo papel)
- **Superfície secundária (painéis/drawers):** `#EFECE6`
- **Texto principal:** `#1A1A1A`
- **Texto secundário / legendas:** `#5E5C58`
- **Bordas e divisórias:** `1px solid #D6D2C9`
- **Cor de destaque principal (ex: serviços mapeados / hover):** `#1F4E5F` (azul petróleo sóbrio)
- **Cor de destaque secundária (ex: contraste/destaque pontual):** `#C85A32` (terracota)
- **Estados sem registro no mapa:** `#E4E0D8`

## 3. Tipografia (Google Fonts)
- **Títulos e narrativa:** `Fraunces` ou `Newsreader` (serifa editorial, peso 600/700).
- **Corpo e interface:** `Inter` ou `DM Sans`.
- **Números, contagens, siglas e filtros:** `IBM Plex Mono` (tamanho pequeno, `uppercase` para rótulos).

## 4. Layout e Estrutura
1. **Cabeçalho minimalista:** Apenas título da iniciativa, subtítulo curto (1–2 linhas) e botão discreto "Adicionar serviço" (link para o Google Forms).
2. **Faixa de síntese editorial (opcional):** Uma frase dinâmica em vez de cards gigantes de KPI — ex: *"Atualmente **X** serviços mapeados em **Y** estados."*
3. **Área Principal (O Mapa):**
   - Mapa do Brasil centralizado, ocupando grande parte da largura da tela (`GeoJSON`/`SVG` nítido).
   - Filtros compactos e limpos logo acima do mapa (estilo pílulas ou abas sublinhadas: Estado/Região, Técnica — ex: EMT, ETCC/tDCS, taVNS —, Perfil público/privado).
   - Interatividade: tooltip discreto no hover e um **painel lateral (drawer)** que desliza pela direita ao clicar em um estado/serviço, mostrando a lista e detalhes sem poluir a tela inicial.
4. **Rodapé metodológico:** Breve nota explicando a fonte dos dados (Google Forms → Google Sheets atualizado automaticamente) e créditos.

## 5. Princípios de Código
- Front-end leve e direto (HTML/CSS/JS ou React + Vite), fácil de hospedar no GitHub Pages ou Vercel.
- Transições sutis (`transition: 200ms ease`) e layout 100% responsivo (no mobile, o painel de detalhes vira um modal/bottom-sheet inferior).