# Status da V5 Rust

Atualizado em 2026-12-07 (revisão pré-prova-final; números só medidos). Plano completo: `docs/PLANO-V5-RUST.md`.

| # | etapa | status |
|---|---|---|
| 1 | Diagnóstico e planejamento | ✅ plano aprovado pelo criador em 2026-12-06 |
| 2 | Sonda wgpu no PC + estrutura Rust mínima | ✅ DX12 aprovado na UHD 620 (saída limpa, 3,44 ms/quadro em 1080x1920); Vulkan caiu ao abrir e não é reserva nesta máquina; estrutura em `rust/` |
| 3 | Exportador JS (pacote de cena) | 🔄 fatias 1–2 prontas: exportador sem navegador + trilhas quadro a quadro medidas (300 quadros, JSON 19,1 MB, determinístico); faltam textos/2D e fixtures |
| 4 | Formato binário e manifesto | ✅ `.mmcena` v1 + manifesto (docs/FORMATO-PACOTE-V1.md); exemplo 11,6 MB vs JSON 19,1 MB, round-trip PASS, determinístico |
| 5 | Carregador Rust | ✅ lê/valida o `.mmcena` v1 sem crate nova (JSON+SHA-256 próprios); soma das matrizes mundo igual à do conferidor JS; carga ~110 ms no exemplo |
| 6 | Renderizador wgpu headless | 🔄 fatia 1 provada no PC: 1 quadro 540x960 desenhado (464.712 triângulos, 31,66 ms desenho+leitura); lacunas visuais declaradas p/ etapas seguintes |
| 7 | Tempo determinístico | ✅ provado no PC: 90 quadros, redesenho fora de ordem idêntico (PASS), média 16,03 ms/quadro em 540x960 |
| 8 | Personagens e animações | ✅ provado no PC: close inteiro, acenando, sem corpo duplicado (skinning), PASS, 6,34 ms/quadro |
| 9 | Cenários e objetos | ✅ provado no PC (v2: determinismo=PASS, 12,19 ms/quadro 540x960, imagens conferidas) |
| 10 | Sistemas didáticos | ✅ provado no PC (v2: determinismo=PASS, 16,58 ms/quadro 540x960, imagens conferidas) |
| 11 | Textos, placas, camada 2D e iluminação/pós | ✅ provado no PC (v2: determinismo=PASS, 11,00 ms/quadro 540x960, placas/sombra conferidas); pendências declaradas: camada 2D/legendas/rótulos, brilho/neblina de lente, ordenação transparente |
| 12 | Otimização | ✅ provado no PC (video.mp4 da cidade + PASS) |
| 13 | Integração FFmpeg | ✅ provado no PC (video.mp4 da cidade + PASS) |
| 14 | Integração com npm | ✅ provado no PC (video.mp4 da cidade + PASS) |
| 15 | Testes V1–V5 | 🔄 oficina: round-trip PASS V1–V5 (docs/TESTES-V1-V5-RUST.md); país inteiro OOM declarado; check 55✓/2✗ pré-existentes; testes.mjs exige Chrome (PC) |
| 16 | Comparação visual | 🔄 tools/comparar-motores.mjs provado aqui com BMPs sintéticos; JS×Rust real só no PC (docs/COMPARACAO-VISUAL-RUST.md) |
| 17 | Validação de RAM e desempenho | 🔄 exportação medida aqui (cidade RSS ~502 MB); tools/medir-rust.ps1 revisado, orçamento só o PC prova (docs/MEDICAO-RUST.md) |
| 18 | Ativação controlada | 🔄 padrão NÃO trocado (JS segue padrão); critérios/checklist/volta atrás em docs/ATIVACAO-RUST.md; ativação só após 15–17 no PC + aprovação |

Recebimento: parte1 + parte2 + exemplo.zip reconstruídos e validados
(1.871 arquivos, 66.486.472 bytes, 0 conflitos, 0 inválidos).
Render JS intacto; código novo em `rust/` (carregador + desenho + sequência determinística + inflate + pipe ffmpeg), `tools/exportar-cena.mjs`, `tools/canvas2d.mjs`, `tools/conferir-pacote.mjs` e `tools/render-rust.mjs` (desvio `--motor rust` no `tools/video.mjs`).
Próxima ação: prova final no PC com um script só (`PROVA-FINAL.ps1` na
raiz do kit: compila com cargo, compara JS×Rust, mede RAM/tempo e
renderiza, tudo `--trabalhadores 1`, gera `prova-final-resultados.zip`
para devolver). Etapas 15–18 só fecham com o resultado devolvido e
conferido. Entrega sem .exe pronto (só código + `COMPILAR-RUST.bat`),
sem .env/node_modules/target/cache de render.

## Revisão 2026-12-07 (medido na oficina, sem GPU)

- `assets/scenery/*.js` revertidos ao original V5: 30/30 SHA-256 iguais
  ao zip parte1 (28 restaurados, 2 já iguais). Upgrade/revisão de formas
  viraram proposta separada fora do kit, sem aplicar.
- Camada 2D/legendas/rótulos no Rust: fixture didatico exporta+confere
  PASS (51 estados 2D/90 quadros, 10 sprites, pacote 641.749 B,
  determinismo byte a byte); texto PASS (15 estados, 597.220 B).
  Transparência ordenada como o three. Folha/inspetor no `--motor rust`
  provados com exe falso (folha.jpg 9.450 B, folha-problemas.jpg
  20.883 B, inspecao.json detectou vazio+citado). Desenho 2D real e
  folha com quadros reais: só o PC prova.
- País em partes: sintético 32 cenas/4.800 quadros, pico RSS
  3.003 MB (único) → 497 MB (em partes); cidade 535–551 → 478 MB.
  Sem fixture país real aqui; desenho em partes só o PC prova.
- `cargo test` 23/23; `node --check` nos arquivos mexidos OK;
  fixtures cenario/compat-v2/didatico/personagem/texto conferem PASS.

## Prova no PC + qualidade/velocidade 2026-12-07

Medido no PC do usuário (zip devolvido): compilar OK 275 s; prévia
97,3 s pico 705 MB; final 192,3 s pico 1.236 MB (dentro do orçamento);
render final OK 171,5 s. Comparação JS×Rust no exemplo-v5: DIFERENTE
nas 9 cenas (80–97% dos pixels > 8; média 20–108). Prévia JS
98–110 s vs Rust 97,3 s: ponta a ponta ainda sem ganho. Bug do zip no
PROVA-FINAL.ps1 (Add-Type System.IO.Compression) corrigido.

Melhorias desta rodada (medido na oficina, sem GPU; imagem/custo só o
PC mede): camada 2D na ordem do DOM + efeitos (flash, lupa/janela,
tela dividida, relâmpago, PiP) exportam+conferem PASS nas 4 fixtures
(didatico 644.491 B, texto 597.648 B, cenario 570.182 B, personagem
504.930 B) e sintético de efeitos 120 quadros PASS determinístico.
Pós do palco no Rust: MSAA 4× (media/alta/máxima), GTAO+denoise,
bloom, bokeh, grão (0 por padrão, como o palco), ACES+sRGB+grade;
cargo test 28/28, WGSL validado com naga. Velocidade: tempos por fase
exportar/desenhar/ffmpeg/áudio instrumentados; cache de pacote por
hash (repetida: exportar 0,1–0,3 s aqui); prévia avalia só quadros
desenhados (~11% menos CPU de exportação na cidade) e usa perfil
equilibrado como a prévia JS. Meta prévia ≥3× JS fria: NÃO atingível
com isto (gargalo canvas2d JS ~40% do perfil de exportação);
repetida, exportar some. Aceite PERTO exemplo-v5+cidade: só o PC
prova. JS continua padrão.
