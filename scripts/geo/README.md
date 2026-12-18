# Malhas do mapa (`public/geo`)

As malhas do mapa SVG (SPEC §14.6) vêm do IBGE e são **commitadas**: o app e os testes nunca acessam a rede. Este documento explica como foram geradas e como regenerá-las.

## Fonte

- **IBGE — API de malhas v3** (dados abertos, sem credencial):
  `https://servicodados.ibge.gov.br/api/v3/malhas`
  - UFs: `paises/BR?intrarregiao=UF&qualidade=minima`
  - Municípios: `estados/{código da UF}?intrarregiao=municipio&qualidade=minima`
- **Licença:** dados públicos do IBGE, uso livre com citação da fonte ("Fonte: IBGE").
- **Nomes e UF dos municípios:** vêm de `src/server/reference/ibge-municipios.json` (T33), gerado da API de localidades do IBGE.
- **Gerado em:** 2026-11-12.

## Como regenerar

```bash
npm run geo:build
```

O script [`build-geo.mjs`](build-geo.mjs) baixa as malhas, junta nome e sigla, simplifica com o [`mapshaper`](https://github.com/mbloch/mapshaper) (Visvalingam, `keep-shapes`) e grava TopoJSON quantizado (10 000 níveis). Ele **falha** se algum arquivo passar do limite de tamanho (UFs ≤ 150 KB; cada UF de municípios ≤ 250 KB).

Se a API do IBGE estiver fora do ar, baixe os GeoJSON manualmente, coloque-os num arquivo local e adapte a função `fetchJson`.

## Arquivos

| Arquivo                                | Objeto TopoJSON | Propriedades              |
| -------------------------------------- | --------------- | ------------------------- |
| `public/geo/br-uf.topo.json`           | `uf` (27 UFs)   | `sigla`                   |
| `public/geo/municipios/{UF}.topo.json` | `municipios`    | `cod` (7 dígitos), `nome` |

O nível **Brasil** do mapa carrega só `br-uf.topo.json`. O nível **Estado** baixa `municipios/{UF}.topo.json` sob demanda.

## Conferência de cobertura

A malha tem **5.570** municípios. A tabela `ibge-municipios.json` tem **5.571**. A diferença é:

- **Boa Esperança do Norte/MT (5101837)** — município criado recentemente que ainda não consta da malha do IBGE.

Isso é tratado pela SPEC §18: um centro cujo `cityIbgeCode` não está na malha continua contando nos números do município (DTO) e aparece como ponto se tiver coordenadas; só não há polígono para colorir. Ao regenerar as malhas, o script lista os municípios que ficaram sem desenho.

## Fixture de teste

`test/fixtures/geo/` tem uma malha mínima (3 UFs com formas simples e 3 municípios de PE) usada pelos testes de UI, para eles não depender dos arquivos grandes. Atenção: o `d3-geo` espera anéis externos em **sentido horário**; um anel anti-horário é lido como "o globo inteiro menos o polígono" e quebra a projeção.
