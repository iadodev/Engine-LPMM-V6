# Medição Rust — etapa 17 (RAM/desempenho)

Orçamento do plano (`docs/PLANO-V5-RUST.md`): pico total
Node + Rust + ffmpeg ≤ 1,2 GB na prévia e ≤ 1,7 GB no final, no projeto
pesado de referência, no PC do criador (Windows 11, i5-8265U, Intel
UHD 620, 8 GB de RAM), um render por vez, `--trabalhadores 1`.
No formato padrão do kit (1080×1920×30), a prévia é 540×960 até 24 fps e
o final é 1080×1920 no fps do storyboard — é esse par que o medidor roda.

## Roteiro no PC

1. Copie o projeto pesado para `projects\_teste-<nome>`, com nome simples
   (letras, números, ponto, hífen, sublinhado). O medidor só aceita projeto
   `_teste-*` direto em `projects\` — nunca mede no projeto original.
2. Feche programas pesados e não rode outro render ao mesmo tempo.
3. Na raiz do kit:

   ```powershell
   powershell -ExecutionPolicy Bypass -File tools\medir-rust.ps1 -Projeto projects/_teste-<nome>
   ```

4. Espere a prévia e o final terminarem. O script roda, um de cada vez:

   ```text
   npm run video -- projects/_teste-<nome> --motor rust --previa --trabalhadores 1
   npm run video -- projects/_teste-<nome> --motor rust --trabalhadores 1
   ```

5. Devolva `tools\medicao-rust-resultado.txt` (ao lado do script). O log de
   cada passo fica em `tools\medicao-rust-previa.log` e
   `tools\medicao-rust-final.log` (stdout+stderr intercalados pela leitura,
   sem linhas vazias; é lá que saem `desenhoLeituraMs media/min/max`,
   `totalMs`, tamanho/fps e triângulos que o exe imprime). Cada rodada
   sobrescreve resultado e logs: copie/devolva antes de rodar de novo.

O script é o dono do resultado: grava `medicao-rust-resultado.txt` desde
o início e a cada passo, mesmo se um passo ou a validação falhar, com
tempo de parede, pico amostrado, limite, veredito, códigos de saída e o
formato esperado lido do storyboard (com aviso se não for o padrão
1080×1920). Código de saída do script: `0` = os dois passos com código 0
e dentro do orçamento; `1` = passo falhou ou passou do orçamento; `2` =
parâmetro/projeto inválido; `3` = não conseguiu gravar o resultado.

## Como mede (e o que não mede)

- A cada 500 ms (ajustável com `-IntervaloMs`, 100–5000), soma o
  WorkingSet de `node.exe` + `mundomodelado-render.exe` + `ffmpeg.exe`
  na árvore do comando. Outros processos da árvore (cmd etc.) são
  reportados à parte, fora do orçamento. Mesmo método de
  `tests/linha-de-base/medir.ps1`.
- Limites comparados em bytes crus: prévia ≤ 1228.8 MB (1,2 × 1024) e
  final ≤ 1740.8 MB (1,7 × 1024), com 1 MB = 1048576 bytes. O resultado
  traz os números crus, então dá para reinterpretar se a convenção mudar.
- É pico **amostrado**: pico mais curto que o intervalo pode escapar (o
  intervalo real é o nominal mais o tempo de amostrar). WorkingSet conta
  página compartilhada em cada processo (conservador). Memória gráfica
  compartilhada da UHD 620 pode não estar toda no WorkingSet do exe. Ou
  seja: compara com o orçamento, mas não é um teto absoluto de RAM da
  máquina.
- As fases são sequenciais: durante a exportação quem pesa é o Node
  exportador (mais os Node pais: npm, `video.mjs`, `render-rust.mjs`);
  no desenho o exportador já saiu e entram Rust + ffmpeg. O pico do
  passo é o maior total simultâneo amostrado, não a soma dos picos de
  cada fase. A exportação é a mesma na prévia e no final (pacote na fps
  cheia); o que muda é o desenho (prévia: metade da resolução, até
  24 fps).
- O medidor não mede p95 por quadro nem compara tempo JS × Rust: ele
  mede parede + RAM dos dois comandos Rust e guarda no log a
  média/mín/máx de desenho+leitura que o exe imprime. p95 e JS × Rust
  continuam pendentes se o plano for cobrado ao pé da letra.
- Aqui não há PowerShell: o `medir-rust.ps1` foi validado por leitura
  cuidadosa (PowerShell 5.1, UTF-8 com BOM, CRLF, sem sintaxe nova),
  não executado. A primeira execução de verdade é a do PC.

## Linha de base da oficina: só a exportação (2026-12-06)

Medido fora do PC (Linux, Node v24.22.1, `three` 0.187.0 — a versão do
`package-lock.json` — em `node_modules` durante a medição e removido ao
fim), no modo que o motor Rust usa de verdade, com saída fora dos
projetos (projetos/fixtures só lidos):

```text
node tools/exportar-cena.mjs <projeto> --binario --saida /tmp/<nome>.mmcena
```

Método: um processo por medição, em sequência; tempo de parede por
relógio monotônico em volta do processo (inclui partida do Node e
imports) e RSS de pico pelo `ru_maxrss` do processo exportador (pico
real, não amostrado; nesta máquina não há `/usr/bin/time`, então o
`ru_maxrss` foi lido via Python `resource.getrusage(RUSAGE_CHILDREN)`,
o mesmo número que o `time -v` mostraria). Duas execuções de cada um:

| projeto | quadros | parede (s) | RSS pico (MB) | pacote .mmcena (B) |
|---|---:|---:|---:|---:|
| `tests/fixtures-rust/personagem` | 60 | 3.356 / 3.619 | 150.9 / 152.6 | 461584 |
| `tests/fixtures-rust/cenario` | 90 | 3.735 / 3.793 | 157.6 / 152.7 | 518984 |
| `tests/fixtures-rust/didatico` | 90 | 4.099 / 4.909 | 199.0 / 196.8 | 554664 |
| `tests/fixtures-rust/texto` | 90 | 4.891 / 4.783 | 155.7 / 158.8 | 546188 |
| `projects/_cidade-simulacao` | 300 | 15.551 / 16.260 | 502.2 / 501.0 | 2021778 |

Na cidade, as duas execuções geraram pacote idêntico byte a byte
(mesmo `sha256Arquivo`), 88 geometrias, 227 materiais, 31 texturas.

Leitura honesta:

- O exportador sozinho, na cidade, fica em ~0,50 GB de RSS de pico —
  cerca de 41% do orçamento de 1,2 GB da prévia, antes de contar os
  Node pais (Rust + ffmpeg entram depois, quando o exportador já
  saiu). No PC, quem diz o total da árvore é o `medir-rust.ps1`.
- O tempo de parede daqui não prevê o do PC: a máquina da oficina é
  compartilhada e estava carregada (parede bem acima do
  `tempoExportacaoMs` interno do exportador); CPU, disco e RAM livre
  do PC são outros. O RSS foi estável entre as duas execuções.
- Isto **não** prova a etapa 17. Só o PC prova: pico total
  Node + Rust + ffmpeg na prévia (540×960) e no final (1080×1920) do
  projeto pesado, tempo total dos dois comandos e o veredito contra
  1228.8/1740.8 MB — rodando o comando do roteiro acima e devolvendo
  `tools\medicao-rust-resultado.txt`.
