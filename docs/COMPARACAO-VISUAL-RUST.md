# Comparação visual JS × Rust (etapa 16)

Pôr os dois motores lado a lado, nos mesmos tempos, e medir a diferença com
número — não só no olho. Quem faz isso é `tools/comparar-motores.mjs`
(o `tools/comparar.mjs` continua sendo JS × JS, intacto).

## Passo a passo no PC

1. Trabalhe numa cópia de teste, nunca no projeto de verdade:
   copie um projeto para `projects/_teste-comparacao` (ou use uma fixture,
   ex.: `tests/fixtures-rust/texto`).
2. Rode, na raiz do kit (um trabalhador por vez, como sempre):

   ```
   node tools/comparar-motores.mjs projects/_teste-comparacao
   ```

   Padrão: 1 quadro no meio de cada cena, em 540×960 (tamanho da prévia).
   Variações úteis:

   ```
   node tools/comparar-motores.mjs projects/_teste-comparacao --quadros 12
   node tools/comparar-motores.mjs projects/_teste-comparacao --tempos 1.2,5,9.5
   node tools/comparar-motores.mjs projects/_teste-comparacao --w 1080 --h 1920
   ```

   O lado JS abre o Chrome e lê os pixels do canvas 3D (sem JPEG, para a
   diferença ser do motor e não da compressão); o lado Rust exporta o pacote
   `.mmcena` e desenha com o `mundomodelado-render` (mesma busca de exe do
   `--motor rust`: `MM_RENDER_RUST`, `rust/target/release/`, raiz do kit).
   Um lado de cada vez, para caber nos 8 GB.
   Rodada nova apaga `js-*.bmp`/`rust-*.bmp`/`folha.*` anteriores da saída
   do lado que vai rodar (lado com `--pular-js`/`--pular-rust` preserva os
   dele de propósito, para reaproveitar quadro pronto): quadro velho nunca
   vira PASS de uma rodada que falhou. Devolva/zippe antes de rodar de novo
   se quiser guardar a rodada anterior.
3. Abra o resultado em `projects/_teste-comparacao/render/comparacao-motores/`:
   - `folha.png` — pior quadro lado a lado: **JS | Rust | diferença**
     (vermelho = onde difere, ampliado ×8; sem ffmpeg fica só `folha.bmp`);
   - `js-NNN.bmp` e `rust-NNN.bmp` — os quadros de cada motor;
   - `relatorio.txt` / `relatorio.json` — os números por quadro e o veredito.

   Para comparar quadros já prontos, sem rodar motor nenhum:

   ```
   node tools/comparar-motores.mjs --a js.bmp --b rust.bmp
   node tools/comparar-motores.mjs --a pasta-js --b pasta-rust
   ```

## Como ler os números

Por quadro: **média** (diferença média por pixel, 0–255), **máx** (maior
diferença de um canal) e **% dos pixels acima do limiar** (padrão 8, mesma
régua do `comparar.mjs`; também sai o % acima de 32, que é diferença grossa).
O canal alfa não entra (os dois lados são opacos). O veredito usa o pior
quadro:

| Pior quadro (% > 8) | Leitura |
|---|---|
| < 1% | **VISUALMENTE IGUAL** — diferença de borda/antialiasing |
| 1–5% | **PERTO** — olhar a folha: costuma ser sombra, brilho ou fonte |
| > 5% | **DIFERENTE** — algo falta ou está no lugar errado; ver a folha |

Média perto de 0 com máx alto = poucos pixels muito diferentes (um objeto
sumiu/apareceu). Média alta espalhada = luz/cor/fundo diferentes no quadro
inteiro. Código de saída: 0 igual, 3 perto/diferente, 1 faltou um lado ou
erro (sem Chrome, sem exe ou sem ffmpeg o script avisa o que faltou, gera o
lado que der, grava o relatório e sai 1 — nunca quebra em silêncio), 2 uso
errado (opção desconhecida, `--quadros` inválido, opção do outro modo).

## Diferenças já esperadas (declaradas, não são regressão)

- **Camada 2D e legendas queimadas**: fora dos dois lados nesta comparação
  (o JS lê só o canvas 3D; o Rust ainda não exporta a camada 2D). Título e
  legenda não aparecem em nenhum dos dois — isso é o esperado por ora.
- Pós-processamento do player JS (bloom, GTAO, grade de cor/ACES), efeitos
  DOM (flash, lupa, tela dividida), ambiente PMREM e `ShaderMaterial`
  próprios: ainda não vão para o Rust — a lista exata de cada projeto sai no
  `relatorio.txt` (linha "Não exportado p/ o Rust", vinda do manifesto).
- Fonte das texturas de canvas (placas/escritas) pode trocar conforme as
  fontes instaladas na máquina que exporta; normal/cor quantizadas no pacote
  podem mudar um facetado de leve. Isso aparece como % pequeno e localizado.

## O que já foi provado fora do PC (2026-12-06, sem Chrome/GPU)

Na máquina da oficina (Linux, Node v24.22.1, com ffmpeg; sem Chrome, sem
`puppeteer-core`, sem GPU utilizável pelo exe), com BMPs sintéticos 64×48
gerados em `/tmp` por um gerador independente do script:

- `node --check tools/comparar-motores.mjs` passa.
- Iguais: média 0, máx 0, 0% > 8, IDÊNTICO, VISUALMENTE IGUAL, saída 0,
  folha 200×48 (`folha.bmp` + `folha.png`) e `relatorio.json` gerados.
- Metade dos pixels com +100 num canal: média 16,667, máx 100, 50% > 8 e
  50% > 32, DIFERENTE, saída 3, folha gerada. Com 61/3072 pixels mudados:
  média 0,662, 1,986% > 8, PERTO, saída 3.
- PNG e PPM (inclusive cabeçalho PPM com CRLF/comentário) do mesmo desenho
  comparam IDÊNTICO contra o BMP. Pastas `--a/--b` comparam pares de mesmo
  nome e avisam imagem sem par.
- Sem ffmpeg no PATH: folha só em `.bmp`, com aviso, mesmos números/saída.
- Erros educados: tamanhos diferentes, arquivo ausente e BMP truncado
  saem 1 com o motivo; uso errado (`--a` sem `--b`, opção desconhecida,
  `--quadros abc`/`0`, `--pular-js` no modo arquivos) sai 2.
- Modo projeto em `tests/fixtures-rust/texto` com saída em `/tmp` (fixture
  só lida): `--pular-js --pular-rust` sem quadros prontos sai 1 com
  relatório "SEM COMPARAÇÃO"; sem `puppeteer-core` o lado JS avisa e sai 1;
  com `--pular-js` o lado Rust exporta o pacote (546.188 B) e o exe recusa
  sem placa utilizável, com aviso e relatório, saída 1. Quadro velho de
  rodada anterior não gera mais PASS falso, e quadro reaproveitado em
  tamanho diferente do `--w/--h` é recusado no relatório.

Isto prova a régua e os caminhos de erro. **Não** prova JS × Rust de
verdade: nenhum quadro JS (Chrome) nem quadro Rust (GPU/DX12) foi gerado
aqui, e nenhum número acima é diferença entre motores.

## O que só o PC prova e o que devolver

Só no PC (Chrome + UHD 620/DX12): os quadros dos dois motores nos mesmos
tempos, a folha lado a lado de verdade e o veredito por projeto. Rode o
passo a passo acima num `projects/_teste-<nome>` e devolva zip da pasta
`render/comparacao-motores/` desse projeto de teste (relatório, folha e os
BMPs dos dois lados; o `pacote.mmcena` pode ir junto, é pequeno nas
fixtures) + a saída do terminal. Com isso dá para dizer, quadro a quadro,
se o Rust está igual, perto ou diferente — e onde.
