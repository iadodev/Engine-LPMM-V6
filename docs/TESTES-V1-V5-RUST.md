# Testes V1–V5 do motor Rust (etapa 15)

Exportação (`tools/exportar-cena.mjs --binario`) e conferência de round-trip
(`tools/conferir-pacote.mjs` contra o JSON de `--trilhas`) de todas as
fixtures de compatibilidade e das fixtures do Rust, nesta oficina (sem
navegador/Chrome, sem GPU). Não é prova visual nem prova no PC do usuário:
é a prova de que storyboard de cada versão expande, exporta para o pacote
`.mmcena` e volta igual no conferidor.

## Inventário e cobertura

`tests/compat/projetos/` tem 9 projetos congelados (os mesmos de
`tests/compat/expansao.json`, conferidos pelo `tools/check.mjs`) e
`tests/compat/v5/pais/` é o país dos 158 lotes reescrito em V5.
`tests/fixtures-rust/` tem 5 fixtures mínimas. Versão real de cada
storyboard (campo `versao`; sem campo, o padrão de `engine/padroes.js`
é 2):

- **V1**: `compat/projetos/exemplo-casa` (`versao: 1`).
- **V2**: `compat/projetos/vitrine` (sem `versao` → expande como 2) e
  `fixtures-rust/compat-v2` (`versao: 2` explícita).
- **V3**: `compat/projetos/dia-e-noite`, `compat/projetos/vitrine-v3`.
- **V4**: `compat/projetos/_cidade-simulacao`, `exemplo-v4`,
  `fim-do-onibus-fretado-escolar`, `simulacao-de-pais-casa-do-streamer`,
  `simulacao-pais-atualizacao-1`; fixtures `cenario` e `personagem`.
- **V5**: `compat/v5/pais`; fixtures `didatico` e `texto`.

Cobertura V1–V5 completa com o que já existia — nenhuma fixture nova foi
criada e nenhuma fixture compat foi alterada.

## Comandos

Por fixture (saídas em `/tmp`, apagadas após conferir; `/tmp` aqui tem
512 MB, por isso um projeto por vez):

```
node tools/exportar-cena.mjs <pasta> --trilhas --saida /tmp/<nome>-trilhas.json
node tools/exportar-cena.mjs <pasta> --binario --saida /tmp/<nome>.mmcena
node tools/conferir-pacote.mjs /tmp/<nome>.mmcena /tmp/<nome>-trilhas.json
```

Dependência: só o tarball `three@0.187.0` do `package-lock.json`
(integridade sha512 conferida) extraído para `node_modules/three` e
removido ao fim. Nenhuma dependência nova.

## Resultado por fixture

Quadros/nós são os do conferidor (nós = média por quadro,
matrizes comparadas ÷ quadros). Pacote = tamanho do `.mmcena`.
`naoExportado` conta os itens declarados no manifesto; os itens-base
presentes em todas são: camada 2D/DOM, legendas DOM, efeitos DOM/pós do
player, pós do palco (GTAO/bloom/bokeh/grade/ACES), PMREM, ShaderMaterial
(GLSL só como hash), FPS da prévia não amostrada, atributos crus sem
quantização e normal/cor quantizadas. A coluna lista só o que passa disso.

| fixture | versão | cenas | quadros | nós/quadro | pacote (B) | round-trip | naoExportado além da base |
|---|---|---|---|---|---|---|---|
| fixtures-rust/personagem | 4 | 1 | 60 | 147 | 461.584 | PASS | 12 materiais onBeforeCompile |
| fixtures-rust/compat-v2 | 2 | 1 | 60 | 133 | 394.232 | PASS | — |
| fixtures-rust/cenario | 4 | 1 | 90 | 150 | 518.984 | PASS | 12 materiais onBeforeCompile |
| fixtures-rust/didatico | 5 | 1 | 90 | 299 | 554.664 | PASS | 24 ShaderMaterial, 2 onBeforeCompile |
| fixtures-rust/texto | 5 | 1 | 90 | 74 | 546.188 | PASS | — |
| compat/exemplo-casa | 1 | 8 | 975 | 181 | 2.555.280 | PASS | — |
| compat/vitrine | 2 (sem campo) | 15 | 1.560 | 494 | 6.478.680 | PASS | 5 sprites |
| compat/vitrine-v3 | 3 | 11 | 1.308 | 683 | 12.765.488 | PASS | onBeforeCompile (várias cenas), 8 sprites, horário dinâmico |
| compat/dia-e-noite | 3 | 14 | 1.647 | 485 | 17.327.335 | PASS | 8 sprites, horário dinâmico, onBeforeCompile |
| compat/_cidade-simulacao | 4 | 2 | 300 | 495 | 2.021.778 | PASS | onBeforeCompile |
| compat/exemplo-v4 | 4 | 10 | 1.383 | 405 | 10.711.890 | PASS | onBeforeCompile |
| compat/simulacao-de-pais-casa-do-streamer | 4 | 19 | 2.403 | 567 | 6.397.601 | PASS | — |
| compat/fim-do-onibus-fretado-escolar | 4 | 32 | — | — | 29.796.739 | binário exportado; round-trip inteiro não conferido (ver limites) | onBeforeCompile (várias cenas) |
| compat/fim-do-onibus-fretado-escolar `--cena 0` | 4 | 1 de 32 | 81 | 2.365 | 1.209.682 | PASS | 37 materiais onBeforeCompile |
| compat/simulacao-pais-atualizacao-1 `--cena 0` | 4 | 1 de 33 | 136 | 2.882 | 6.009.918 | PASS | — |
| compat/v5/pais `--cena 0` | 5 | 1 de 33 | 5 | 2.882 | 5.741.054 | PASS | — |

Erro máximo de matriz mundo no round-trip: ≤ 5,0e-7 em todas as
conferências (arredondamento de 1e-6 das trilhas). Geometrias/materiais/
texturas conferidos por fixture vão de 26/131/19 (`texto`) a
1.094/794/25 (`vitrine-v3`); a cena 0 do país (V4 e V5) tem
340 geometrias, 164 texturas e 1.212 (V4) / 890 (V5) materiais.

## Defeito achado e corrigido no exportador

`fim-do-onibus-fretado-escolar` (158,7 s) morria no fim da exportação
com `RangeError: Invalid string length`: o JSON de trilhas passa do
limite de string do V8 e `JSON.stringify(pacote)` era usado tanto para
escrever o JSON quanto para o `hashPacote` — ou seja, até o modo
`--binario` de projeto longo caía. Correção em `tools/exportar-cena.mjs`:
serialização JSON em fluxo (pedaços de ~1 MB) para o hash e para a
escrita, byte a byte igual ao `JSON.stringify` (compacto e indentado
com 1 espaço). Prova de não-mudança: em `fixtures-rust/compat-v2` o
JSON de trilhas e o `.mmcena` gerados depois da correção são idênticos
(`cmp`) aos de antes, com o mesmo `hashPacote`
(`5720c3adee1a75be49c5f0182b25f5a317baad6690b8f4d4da34ea3f3411447d`) e o
mesmo sha256 de arquivo. Depois da correção, o binário inteiro do
ônibus exportou: 29.796.739 B em ~241 s nesta oficina.

## Limites honestos (declarados, não escondidos)

- **País inteiro (V4 e V5) não exporta nesta oficina**: as 33 cenas da
  cidade (2.882 nós/cena) retidas em memória pelo exportador estouram a
  memória disponível aqui (processo morto por OOM, duas tentativas no
  V5). Só a cena 0 foi exportada e conferida (PASS nas duas versões).
  O exportador retém as trilhas de todas as cenas até o fim; projeto
  longo/grande no PC de 8 GB corre o mesmo risco — corrigir isso é
  exportar em fluxo cena a cena, fatia maior, não feita aqui.
- **`compat/v5/pais` sozinho expande para 5 s**: a pasta não tem
  `frases.json`/`palavras.json` (o `check.mjs` empresta os do projeto
  V4); as 33 cenas viram ~0,15 s cada. A cena 0 conferida tem 5
  quadros — prova a sintaxe V5 e a cidade, não a duração real.
- **Round-trip inteiro do ônibus não conferido**: o JSON de trilhas
  dele passa do limite de string do V8 (e dos 512 MB de `/tmp` daqui),
  então `conferir-pacote.mjs`, que lê o JSON inteiro de uma vez, não
  roda nele. O binário inteiro exportou e a cena 0 passou no
  round-trip; o restante é limite do conferidor, não defeito provado
  do pacote.
- **Sem navegador**: `tools/testes.mjs` exige Chrome/Chromium +
  `puppeteer-core` (nenhum dos dois nesta máquina) — não rodou, sem
  resultado inventado. O que rodou sem navegador foi
  `node tools/check.mjs`: 55 conferências ✓, incluindo
  "9 projetos V1–V4 expandem idênticos à versão original" e os testes
  V5 de geradores/vida/tokens; 2 ✗ pré-existentes desta cópia parcial
  (`projects/exemplo-casa/storyboard.json` ausente — `projects/` só tem
  `_cidade-simulacao` — e o Render Studio que espera esse projeto).
- Nada aqui prova o desenho no Rust (isso é das etapas anteriores e da
  comparação visual): prova expansão + exportação + round-trip do
  pacote por versão. As pendências declaradas seguem as mesmas: camada
  2D/legendas/rótulos, GTAO/bloom/bokeh, ordenação transparente,
  inspetor/folha no modo rust.
