# Relatório da V5 Rust

## 2026-12-06 — Etapa 1: recebimento, reconstrução e plano

- Recebidas 3 partes (ZIPs independentes): parte1 (20.780.906 B, 301 arquivos),
  parte2 (24.144.039 B, 1.533 JPGs da galeria) e exemplo.zip (9.553.996 B,
  `projects/_cidade-simulacao`, 37 arquivos). Envio confirmado pelo criador.
- Reconstrução: 1.871 arquivos únicos, 66.486.472 bytes, 0 conflitos, 0 inválidos.
  CRC dos ZIPs e SHA-256 de cada arquivo conferidos; manifesto gerado fora do kit.
  `.env` fora por decisão do criador; `node_modules` nasce do `npm ci`; sem `.git`.
- Estudo limitado ao permitido: `docs/PLANO-V5.md`, `AGENTE.md`, `package.json` e o
  caminho de render. Achados centrais: assets paramétricos gerados por código,
  146 closures `userData.update`, texto em canvas e camada 2D em DOM/CSS/SVG,
  pós-processamento (GTAO/bloom/bokeh/ACES/grade) como parte do visual, e o Chrome
  como maior custo de RAM medido.
- Entregue `docs/PLANO-V5-RUST.md`: arquitetura em duas fases (avaliador JS sem
  navegador exportando pacote de cena binário → renderizador Rust/wgpu headless com
  pipe cru para o ffmpeg; depois portar o avaliador sistema a sistema), DX12 primeiro
  na UHD 620 com Vulkan de reserva e JS como último recurso, orçamento de RAM,
  dependências para aprovação, 18 etapas com complexidade e aceite mensurável.
- Não feito (por regra): nenhum código, nenhuma instalação, nenhum teste de GPU.
  Nesta máquina não há GPU nem toolchain Rust; a sonda da etapa 2 roda no PC do criador.
- Aguardando: aprovação explícita do plano (decisões listadas na seção 11 do plano).

## 2026-12-06 — Plano aprovado; etapa 2, primeira parte: sonda do PC

- Criador aprovou o plano. Pedido dele: explicação simples (modo ogro), execução sênior.
- Entregue `sonda-rust.ps1` (PowerShell 5.1, com as correções já conhecidas do
  `verificar-v5.ps1`: `Tee-Object ... | Out-Host` e UTF-8 no console). Ele só lê e anota:
  Windows, CPU, RAM, placa de vídeo e driver, DirectX, Vulkan, versões de
  node/npm/ffmpeg/git/cargo/rustc e presença do kit. Não instala, não apaga, não muda o kit.
- Gera `sonda-rust-<data>.zip` para o criador devolver. Com esse resultado decide-se a
  rota de compilação (toolchain no PC ou `.exe` pronto) e a sonda wgpu de verdade.
- Script não executado aqui (sem PowerShell nesta máquina); conferido por leitura:
  sem sintaxe de PowerShell 7, sem comandos de instalação ou remoção.

## 2026-12-06 — Sonda do PC recebida (sonda-rust-20261206-162331.zip)

- Windows 11 Pro build 26300, i5-8265U, RAM 7,87 GB (1,71 GB livre no momento da sonda),
  discos com folga (C 329,6 GB, D 890,6 GB livres).
- Intel UHD Graphics 620, driver 31.0.101.2134 (19/11/2024), status OK.
  DirectX 12, feature level 12_1, WDDM 3.1. Vulkan do aparelho 1.3.215
  (instância 1.3.301). Ou seja: os dois caminhos do wgpu existem no PC.
- Node v26.14.0, npm 11.21.3, ffmpeg 9.1, git 2.56.1. Kit presente em
  `D:\Videos & ferramentas\Ferramentas\kit-video-3d-computador`, versão 5.0.0.
- Sem cargo/rustc/rustup no PC. Falta decidir: instalar a oficina Rust no PC
  ou entregar o `.exe` pronto compilado fora.

- Sonda wgpu mínima escrita (`sonda-wgpu/`, wgpu 30 + pollster): tenta DX12 e depois
  Vulkan, desenha fora da tela em 540x960 e 1080x1920 (30 quadros cada), lê o pixel
  de volta e mede ms/quadro. Compilada e conferida fora do PC do criador
  (`cargo check` ok; executável Linux roda e falha sem placa, como esperado aqui).
- Rota escolhida para a sonda: `.exe` pronto para Windows (12.436.181 bytes, só DLLs
  do próprio Windows), entregue em `sonda-wgpu.zip` (3,8 MB). Nada para instalar no PC.
  Aguardando `sonda-wgpu-resultado.txt` de volta.

## 2026-12-06 — Sonda wgpu no PC: DX12 desenha certo, mas processo caiu ao trocar de backend

- Resultado devolvido pelo criador (`sonda-wgpu-resultado.txt`, v3 com saída
  redirecionada pelo .bat — nas v1/v2 o arquivo não nascia porque o processo
  caía antes de gravar no fim).
- DX12 na Intel UHD Graphics 620 (driver 31.0.101.2134): abriu em 470 ms,
  limites textura2d 16384 / buffer 2047 MB / 8 bind groups.
  Pixel lido correto [51,102,153,255] em 540x960 (1,45 ms/quadro) e
  1080x1920 (3,25 ms/quadro), 30 quadros cada, desenho+leitura.
- Porém o código de saída foi -1073741819 (0xC0000005, violação de acesso)
  depois do DX12 e antes de imprimir o Vulkan: queda ao fechar o DX12 ou ao
  abrir o Vulkan no mesmo processo. Vulkan ainda não provado.
- Correção preparada (v4): um backend por processo
  (`sonda-wgpu.exe dx12`, depois `sonda-wgpu.exe vulkan`, .bat junta os dois
  resultados e anota os códigos de saída). Aguardando novo resultado para
  fechar a etapa 2: DX12 confirmado desenhando; falta saída limpa e o Vulkan.

## 2026-12-06 — Sonda v4: DX12 aprovado e limpo; Vulkan caiu ao abrir. Etapa 2 fechada

- Um backend por processo isolou a queda: **DX12 saiu com código 0**,
  pixel correto nos dois tamanhos (1,50 ms/quadro em 540x960;
  3,44 ms/quadro em 1080x1920; abertura 423 ms).
- **Vulkan caiu na abertura** (0xC0000005 antes de achar a placa) nesta
  máquina/driver/build. Conclusão sem chute: caminho principal = **DX12**;
  Vulkan **não** é reserva aqui; a reserva continua sendo o render JS/Chrome,
  intacto. Não perseguir Vulkan agora (revisitar só se o DX12 falhar um dia).
- Estrutura Rust mínima criada em `rust/` (pacote `mundomodelado-render`,
  wgpu 30 + pollster, `cargo check` p/ Windows ok; sem `target/` no kit).
  Nenhum comando npm mudou; nenhum arquivo do kit foi alterado além dos docs.
- Próxima: etapa 3, exportador JS do pacote de cena.

## 2026-12-06 — Etapa 3, primeira fatia: exportador JS sem navegador

- Novo `tools/exportar-cena.mjs`: roda no Node sem Chrome/DOM/WebGL,
  reaproveitando `prepararStoryboard`, `construirCena`/`atualizarCena`,
  `criarCameraEm`, `criarFundos` e os assets originais. Perfil como no render
  (`auto`→`alto` em V4+, lotes ligados); ambiente estático por cena.
- Shim mínimo de canvas documentado no cabeçalho: canvas mudo que só registra
  tamanho e aceita chamadas 2d; textura entra só como descrição e o conteúdo
  é declarado em `naoExportado`, nunca descartado em silêncio.
- Saída: pacote JSON v1 (`mundomodelado-pacote-cena`) por tempos amostrados,
  com câmera, luzes (com sombra), nós (hierarquia + matriz mundo), geometrias
  e materiais deduplicados por hash de conteúdo, contagens e não exportados.
  Dados crus de vértice/instância entram só como hash+contagem (binário: etapa 4).
- Exemplo real (`projects/_cidade-simulacao`, tempos 0/2,5/5/7,5, saída em
  `/tmp`): cena 0 com 493 nós, 229 malhas, 3.186 instâncias, 83 geometrias
  únicas, 47 materiais únicos, 2 luzes; cena 1 com 497 nós, 233 malhas,
  3.350 instâncias, 87 geometrias, 48 materiais. Pacote de 1,4 MB,
  `hashPacote` e886a67135f296213014e240a6ce0a03b034f95ad7b88300aa4c20b4b8b4ea37.
  Rodado 2x: arquivos byte a byte idênticos (sha256 do arquivo
  51b1407eed75ce0c9de806a885281311f1385f41188401bac8ef2f66127acac2).
- Achados no exemplo, declarados no pacote: 31 usos de textura de canvas por
  amostra, 30 escritas/placas, 1 ShaderMaterial (domo do céu), 4–7 materiais
  com `onBeforeCompile`. Fora da fatia: camada 2D/DOM, legendas, efeitos/PiP,
  pós do palco (GTAO/bloom/bokeh/grade/ACES), PMREM, horário dinâmico
  interpolado, pixels de textura e texto desenhado.
- Dependências: nenhuma nova. Para rodar aqui, só o `three@0.187.0` já
  previsto no `package-lock.json` foi extraído do tarball oficial (integridade
  sha512 conferida contra o lock) para `node_modules/three`; sem puppeteer e
  sem baixar navegador. `node_modules` não vai para a entrega e foi removido
  ao fim do teste.
- Não tocados: `projects/`, `AGENTE.md` §7, `config/canal.json`, comandos npm
  e o render JS/Chrome.
- Falta na etapa 3: trilhas amostradas por quadro (hoje são amostras avulsas
  de matriz mundo), especificação de textos/camada 2D, horário dinâmico,
  fixtures V1–V3/V5 e o caminho de cache/incremental. Próximo passo exato:
  amostrar uma cena inteira quadro a quadro e medir tamanho/tempo do pacote
  antes de fechar o formato binário da etapa 4.

## 2026-12-06 — Etapa 3, segunda fatia: trilhas quadro a quadro medidas

- `tools/exportar-cena.mjs --trilhas [--cena N]`: amostra cada cena inteira
  na FPS final do storyboard expandido (`sb.formato.fps`; exemplo = 30,
  padrão de `padroes.js`, quadros `i/fps` com limites de cena como no
  `render.mjs`). Base = amostra cheia do 1º quadro; nó estático fica só na
  base; nó que muda ganha trilha de matriz mundo e, quando mudam,
  visibilidade/materiais/geometria/instâncias. Câmera, luzes, fundo e névoa
  por quadro. Nós que aparecem/somem no meio geram evento registrado
  (exemplo: nenhum). Regressão da fatia 1 conferida: mesmo `hashPacote`
  e886a671… e mesmo sha256 de arquivo.
- Exemplo `_cidade-simulacao` (2 cenas × 5 s, saída em `/tmp`): 300 quadros
  em ~3,6–3,9 s de exportação (processo ~4,4 s), RSS ~398–400 MB, heap
  131 MB, JSON de 19.087.077 B. Determinismo: 2 execuções byte a byte
  idênticas (`cmp` ok; sha256 do arquivo fb1deb41…; `hashPacote` 62ca3c22…).
- Cena 0: 493 nós, 247 animados / 246 estáticos, só 72 com matriz **local**
  animada; visibilidade muda em 2, material em 30, geometria em 0,
  instâncias em 0. Cena 1: 497 nós, 229/268, 58 locais; vis 1, material 30,
  geometria 0, instâncias 1 (158 instâncias mudando todo quadro).
  Matrizes iguais às do quadro anterior: 42.670/73.950 e 46.051/74.550
  (mas só ~6,0–6,1 mil entre os animados — delta/RLE ajuda pouco neles).
- Estimativa binária (premissas no pacote: geometria crua única, matriz
  16×f32/quadro, sem compressão): cena 0 = 15.606.576 B, cena 1 =
  16.992.234 B; trilhas ≈ 16.086 e 14.933 B/quadro. Quem manda é a
  geometria: 12,91/12,95 MB por cena (327.885 vértices únicos na união;
  position 3,93 MB, normal 3,89 MB, color 3,54 MB, skin 1,37 MB, uv
  0,24 MB). União das 2 cenas: só 88 geometrias / 12.989.868 B e 53
  materiais — registry compartilhado entre cenas corta ~12,9 MB do projeto.
- Recomendação para a etapa 4 (com número): (1) pacote por projeto com
  registries de geometria/material compartilhados entre cenas; (2) trilhas
  de matriz **local** + hierarquia (Rust compõe o mundo): 691.200/556.800 B
  por cena contra 2.371.200/2.198.400 B em matriz mundo (~3,5–4× menos);
  (3) geometria quantizada: cor u8 + normal i8 derrubam a união de
  12,99 MB para ~7,42 MB sem tocar position; avaliar indexar vértices
  duplicados (hoje quase tudo não-indexado) antes de compressão genérica;
  (4) instâncias: matrizes da base (203.904/214.400 B) e trilha só do nó
  que muda (1.506.688 B na cena 1 — candidato a matriz local/delta também).
  Riscos: quantização de normal/cor pode mudar o visual facetado (comparar
  na etapa 16); matriz local exige exportar a local da base e compor igual
  ao three; material animado (30 nós/cena) entra como índice u32/quadro.
- Fora ainda (declarado no pacote): textos/2D/legendas/pós/texturas canvas
  (como na fatia 1), dados crus de instância/geometria animada (só hash),
  FPS de prévia, fixtures V1–V3/V5. Dependências: nenhuma nova; só
  `three@0.187.0` do lock (integridade conferida), `node_modules` removido.
  Não tocados: `projects/`, `AGENTE.md` §7, `config/canal.json`, npm, JS.
- Próximo passo exato: etapa 4 — formato binário v1 + manifesto seguindo a
  recomendação acima, com leitor de conferência (round-trip contra o JSON).

## 2026-12-06 — Etapa 4: formato binário v1 (.mmcena) + manifesto, round-trip PASS

- Formato documentado em `docs/FORMATO-PACOTE-V1.md`: cabeçalho de 96 B
  (magic `MMCENA`, versão 1, offset/tamanho do manifesto, sha256 de tudo
  depois do cabeçalho), tabela de seções (tipo/offset/tamanho/count, seções
  alinhadas a 8 B, little-endian) e 4 seções: MANIFESTO (JSON, também gravado
  ao lado como `<saida>.manifesto.json`, bytes idênticos), GEOMETRIA,
  INSTANCIAS e TRILHAS. Offsets do manifesto são relativos à sua seção.
  Princípio v1: volume em binário, estrutura no manifesto (metadata
  autoritativa); como o Rust lê o JSON é decisão da etapa 5, sem dependência
  nova adicionada aqui.
- Escritor: `tools/exportar-cena.mjs --binario [--cena N] --saida x.mmcena`
  (mesma amostragem quadro a quadro das trilhas). Registries de geometria e
  material compartilhados entre cenas (união ordenada por hash). Geometria
  crua de verdade: position f32; normal i8 (escala 127) e cor u8 (escala
  255) quantizadas com erro máximo e clampados medidos por atributo e no
  resumo; demais atributos (uv, skinIndex, skinWeight) crus com tipo
  original; índice u32; morphs só nomes e declarados se existirem. Trilhas
  de matriz **local** exata em f64 + hierarquia (mundo compõe no leitor);
  câmera 7×f64, luzes 16×f64 e fundo/névoa 8×f64 por quadro (NaN = ausente;
  nº de luzes variável por quadro faz o exportador recusar, não exportar
  errado); eventos de visibilidade (u8), materiais (contagem u16 + índices
  u32), geometria (i32) e instâncias (só quadros em que o hash muda).
  `naoExportado` preservado, menos 3 itens que o binário passou a exportar
  (registrados em `naoExportadoRemovidosPorExportacao`).
- Exemplo `_cidade-simulacao` (saída em `/tmp`): binário de **11.613.032 B**
  contra 19.087.077 B do JSON de trilhas (−39%); manifesto 336.745 B;
  seções GEOMETRIA 7.431.464 B, INSTANCIAS 1.054.376 B, TRILHAS 2.790.216 B;
  registry 88 geometrias / 53 materiais. Exportação ~3,5–3,6 s (processo
  ~4,3 s), RSS ~362 MB. Quantização: normal-i8 erro máximo 0,003937
  (teto teórico 0,5/127), cor-u8 erro máximo 0,001956 (teto 0,5/255),
  **zero clampados** nos dois.
- Leitor de conferência novo, `tools/conferir-pacote.mjs` (sem three):
  valida cabeçalho/sha256/tabela, manifesto embutido = arquivo ao lado,
  registries = união do JSON, hashes de 151 atributos crus + índices +
  instâncias base/eventos, e reconstrói o mundo das locais+hierarquia
  comparando os 300 quadros contra o JSON: **PASS**, 148.500 matrizes,
  erro máximo 5,0e-7 (só o arredondamento 1e-6 do JSON; local em f64 é
  exata). Câmera/luzes/fundo/névoa/visibilidade/materiais/geometrias/
  instâncias por quadro também conferidos.
- Determinismo: 2 execuções do binário byte a byte idênticas (`cmp` ok,
  sha256 ba8c0b9f…), manifesto idêntico. Regressão: JSON de trilhas com o
  mesmo `hashPacote` 62ca3c22… e mesmo sha256 de arquivo fb1deb41…; amostras
  da fatia 1 com mesmo `hashPacote` e886a671… e sha256 51b1407e….
  Dependências: nenhuma nova; só `three@0.187.0` do lock (integridade
  sha512 conferida), `node_modules` removido ao fim. Não tocados:
  `projects/`, `AGENTE.md` §7, `config/canal.json`, comandos npm, render JS.
- Riscos/decisões registradas: matriz local/câmera em f64 na v1 (exatidão
  primeiro; f32 é etapa 12 com comparação visual na 16); quantização de
  normal/cor dentro do teto teórico e sem clamp no exemplo, mas efeito
  visual facetado só se prova na etapa 16; manifesto JSON como metadata
  exige parser no Rust (etapa 5 decide subconjunto próprio vs dependência
  com autorização).
- Próximo passo exato: etapa 5 — carregador Rust em `rust/` lendo o
  `.mmcena` v1 (cabeçalho/seções/manifesto/registries/trilhas), com prova de
  leitura contra os mesmos números do conferidor JS, ainda sem desenhar.

## 2026-12-06 — Etapa 5: carregador Rust do .mmcena v1 (sem desenhar, sem crate nova)

- Implementado em `rust/src/`: `pacote.rs` (cabeçalho 96 B, magic/versão,
  sha256 do restante, tabela de seções com alinhamento/sobreposição/limites,
  manifesto, registries de geometria/material, nós+hierarquia, trilhas
  locais, câmera/luzes/fundo por quadro, eventos de
  visibilidade/materiais/geometria/instâncias — todo offset validado dentro
  da sua seção), `json.rs` (parser JSON próprio: escapes, `\uXXXX` com par
  de substituição, números f64; profundidade limitada) e `sha256.rs`
  (SHA-256 próprio, vetores FIPS nos testes). Nenhuma dependência nova:
  continuam só `wgpu`/`pollster` aprovados (ainda não usados; entram na
  etapa 6). `main.rs` ganhou `conferir <pacote.mmcena>`.
- Prova no exemplo regenerado (`--binario`, mesmo sha256 de arquivo da
  etapa 4, `ba8c0b9f…`): Rust imprime os mesmos números do conferidor JS —
  11.613.032 B, seções 336.745/7.431.464/1.054.376/2.790.216 B,
  88 geometrias, 53 materiais, 2 cenas (493 e 497 nós, 72 e 59 trilhas),
  300 quadros, naoExportado=15. Soma de conferência nova dos dois lados
  (sha256 dos bits f64 LE das matrizes mundo reconstruídas, cena→quadro→nó):
  **148.500 matrizes, soma idêntica Rust = JS**
  (`ae7f03a7551b0fe9b41b05d642fc161874adc394f3fc0ca3c73efb7edf6cbeaf`);
  o conferidor JS só ganhou a impressão dessa soma, formato intacto.
- Carga (ler+validar+parsear) ~110 ms no exemplo nesta máquina; processo
  inteiro com a soma ~0,3 s. `cargo test` 6/6 (SHA-256 vetores conhecidos
  incl. fronteira de padding e 1M de 'a'; JSON escapes/unicode/números do
  manifesto; inválidos sem panic), build release Linux ok,
  `cargo check --target x86_64-pc-windows-gnu` ok. `rust/target` removido.
- Entrada inválida sem panic, saída 1 e mensagem clara, testado no binário:
  truncado (sha não bate), magic errado, último byte virado (sha não bate),
  arquivo inexistente. Uso errado sai 2.
- Não tocados: `projects/`, `AGENTE.md` §7, `config/canal.json`, comandos
  npm, render JS, formato v1. `three@0.187.0` do lock só pra regenerar o
  pacote (integridade sha512 conferida), `node_modules` removido ao fim.
- Próximo passo exato: etapa 6 — renderizador wgpu headless desenhando um
  quadro do pacote (DX12; geometria/material do registry, matrizes mundo do
  carregador), ainda sem substituir o render JS.

## 2026-12-06 — Etapa 6, fatia 1: desenhar um quadro (aguardando o PC)

- Novo `rust/src/desenho.rs` + subcomando
  `desenhar <pacote.mmcena> <cena> <quadro> <saida.bmp> [largura altura]`
  (padrão 540x960): wgpu headless, backend **DX12 explícito** (Vulkan fora,
  como provado na etapa 2), sem janela, BMP 24 bits escrito à mão, leitura
  de volta com linhas alinhadas a 256 B como na sonda. Sem crate nova
  (só `wgpu`/`pollster` aprovados).
- Desenha: Mesh/SkinnedMesh do registry (position f32, normal i8/crua, cor
  de vértice quando `vertexColors`), matrizes mundo do carregador no
  quadro pedido (estado por quadro: visibilidade com pai, material,
  geometria e instâncias dos eventos), **instâncias com matriz+cor**
  (o exemplo tem milhares), câmera/fundo/névoa do quadro, luz direcional +
  hemisfério das luzes do pacote, cor do material × vértice/instância,
  emissivo, transparência com blend, `side` front/back/double,
  profundidade, grupos quando há material por grupo. Cor linear→sRGB no
  shader (sem ACES/grade, etapa 11).
- Pula/simplifica **declarado e contado na saída do programa**: Points/
  LineSegments/outros tipos, ShaderMaterial (GLSL não exportado; o domo
  vira a cor de fundo do pacote), SkinnedMesh sem skinning (pose base),
  textura de canvas (desenha sem mapa), `onBeforeCompile` (desenha sem),
  transparente sem ordenação por distância, sem sombras, normal sem matriz
  normal completa. Saída imprime placa/backend, cena/quadro,
  nós/instâncias/triângulos desenhados, pulados/simplificados por motivo,
  ms de desenho+leitura e caminho do BMP. Erro sem panic, código != 0.
- Aqui (sem GPU): `cargo test` 8/8 (incl. BMP e viewProj novos), build
  release Linux ok e `desenhar` falha educado (código 1, "sem placa DX12
  utilizavel: dx12 support not compiled in"); `conferir` segue igual
  (soma das matrizes idêntica). Build release
  `--target x86_64-pc-windows-gnu` ok (PE32+ x86-64, 12.746.545 B, só DLLs
  do Windows). Pacote do exemplo regenerado com o mesmo sha256 da etapa 4
  (`ba8c0b9f…`); `three@0.187.0` do lock com integridade conferida,
  `node_modules` e `rust/target` removidos.
- Entrega `desenho-v1.zip` (5,1 MB, sha256 `5480e2cc…`) fora do kit:
  `mundomodelado-render.exe`, `pacote.mmcena` do exemplo, `RODAR-AQUI.bat`
  (dono do resultado: desenha cena 0 quadro 75 em 540x960 p/ `quadro.bmp`,
  stdout+stderr p/ `desenho-resultado.txt`, anexa código de saída, mostra,
  lista a pasta, pause) e `LEIA-ME.txt` simples. Sem `.env`/segredos.
- Não tocados: `projects/`, `AGENTE.md` §7, `config/canal.json`, comandos
  npm, render JS, formato v1.
- Próximo passo exato: criador extrai o zip, roda o `RODAR-AQUI.bat` e
  devolve `desenho-resultado.txt` + `quadro.bmp`; conferir a imagem e os
  números antes de seguir a etapa 6 (mais quadros/cenas, 1080x1920).

## 2026-12-06 — Primeiro quadro desenhado pelo Rust no PC do criador (etapa 6, fatia 1)

- Criador rodou o desenho-v1.zip e devolveu desenho-resultado.txt + quadro.bmp.
  Saída 0 na UHD 620/DX12: cena 0, quadro 75, 540x960, 166 nós e 440
  instâncias desenhados, 464.712 triângulos, desenho+leitura 31,66 ms,
  total 1.066,68 ms (inclui abertura da placa e carga do pacote).
- Imagem conferida visualmente: cidade reconhecível — casa com telhado,
  rua, personagem de boné roxo sobre cúpula. Sem sombras/pós (etapa 11),
  céu do domo shader virou fundo chapado, texturas de canvas ausentes
  (placas/nuvens brancas), transparência sem ordenação — tudo já declarado
  e contado na saída (1 shader pulado, 31 canvas, 30 transparentes).
- Etapa 6 fatia 1 provada na máquina real. Próximo: sequência de quadros
  (etapa 7, tempo determinístico) e/ou fechar lacunas visuais por etapa.

## 2026-12-06 — Etapa 7: sequência de quadros + determinismo (aguardando o PC)

- Novo subcomando `sequencia <pacote.mmcena> <cena> <quadroInicial>
  <quantidade> [largura altura]` (padrão 540x960). O desenho de um quadro
  virou um `Renderizador` reutilizável: placa DX12, texturas de alvo/
  profundidade/leitura, layouts, shader, pipelines e geometrias do registry
  são abertos uma vez e reaproveitados entre quadros; por quadro só nascem
  buffers pequenos (uniformes e instâncias). `conferir`/`desenhar` intactos
  (conferir segue com a mesma soma de matrizes), formato v1 intacto, sem
  crate nova.
- Prova de determinismo embutida: sha256 dos pixels RGBA de cada quadro da
  sequência; ao fim redesenha último, primeiro e meio fora de ordem e
  confere hash igual, imprimindo `determinismo=PASS/FAIL` e saindo != 0 se
  falhar. Imprime ms/quadro (média/mín/máx de desenho+leitura), total,
  hashes do primeiro/meio/último e vizinhos com hash igual (denunciaria
  quadro congelado). Salva só 3 BMPs de amostra
  (`sequencia-cena<N>-quadro<QQQ>.bmp`: primeiro/meio/último); os demais
  quadros só hash.
- Aqui (sem GPU): `cargo test` 8/8, build release Linux ok e `sequencia`/
  `desenhar` falham educado (código 1, sem placa DX12); quantidade 0 e
  intervalo fora da cena recusados com código 1. Build release
  `--target x86_64-pc-windows-gnu` ok (PE32+ x86-64, 12.771.787 B).
  `rust/target` removido.
- Entrega `sequencia-v1.zip` (5,1 MB, sha256 `4d46c244…`) fora do kit:
  `mundomodelado-render.exe`, `pacote.mmcena` (o mesmo do desenho-v1,
  sha256 `ba8c0b9f…`), `RODAR-AQUI.bat` (dono do resultado: sequência cena 0
  quadros 0..89 em 540x960, stdout+stderr p/ `sequencia-resultado.txt`,
  anexa código de saída, mostra, lista a pasta, pause) e `LEIA-ME.txt`
  simples. Sem `.env`/segredos.
- Não tocados: `projects/`, `AGENTE.md` §7, `config/canal.json`, comandos
  npm, render JS, formato v1.
- Próximo passo exato: criador extrai o zip, roda o `RODAR-AQUI.bat` e
  devolve `sequencia-resultado.txt` (BMPs de amostra só se quiser);
  conferir PASS, ms/quadro e hashes antes de fechar a etapa 7.

## 2026-12-06 — Sequência + determinismo provados no PC (etapa 7)

- Criador devolveu sequencia-resultado.txt + 3 BMPs de amostra.
  90 quadros (cena 0, 0..=89) em 540x960 num processo só:
  desenho+leitura média 16,03 ms/quadro (mín 12,28, máx 29,08),
  total 5.366,73 ms, saída 0.
- determinismo=PASS: redesenho fora de ordem (89, 0, 45) com hash de
  pixels idêntico; vizinhosComHashIgual=0 (nenhum quadro congelado).
- Amostras conferidas visualmente: câmera se move pela cidade,
  personagem acompanha a cúpula. Etapa 7 fechada na máquina real.

## 2026-12-06 — Etapa 8: personagens (auditoria, correção, aguardando o PC)

Auditoria (código + pacote): personagem é hierarquia de grupos sobre
esqueleto único de 17 juntas; corpo/roupa/cabelo/chapéu/óculos/item na mão
são peças Mesh separadas; rosto são peças móveis (olhos, sobrancelhas,
boca linha/arco/aberta, rubor, suor, lágrimas escondidas até a expressão
pedir) mexidas por escala/posição/rotação/visibilidade — tudo isso já
atravessava nas trilhas. Achado central: com lotes ligados,
`engine/lotes.js` funde o corpo numa `SkinnedMesh` `corpo` (cada peça
original vira um "osso", peso 1) e tira as peças originais das camadas de
desenho. O pacote não exportava camadas nem ossos, então o desenho Rust
desenhava as peças originais E o corpo em pose base (duplicidade) —
declarado/contado, mas errado.

Correção (fatia razoável, sem crate nova, formato v1 intacto — campos
aditivos no manifesto, documentados em FORMATO-PACOTE-V1.md):
exportador grava `camadas` (mask ≠ 1) e, em SkinnedMesh, `ossos` +
`matrizLigacao` + `ossosInversas`; conferidor valida os campos e a
presença de skinIndex/skinWeight; carregador Rust lê/valida (pacote
antigo sem os campos continua válido); desenho pula nó fora das camadas
(contado) e faz skinning de verdade (matriz de osso = mundo da peça ×
inversa × ligação; peça escondida zera o osso, como no kit; modelo =
identidade). Saída conta `notas[skinning aplicado...]` e a sequência
agora imprime a contagem do último quadro.

Fixture nova fora de projects/: `tests/fixtures-rust/personagem/`
(storyboard V4 mínimo, guia mundinho com óculos + lupa na mão, câmera
close, wave + expressão surprised + talk com fala em camada head/face,
vida/diretor desligados, 2 s = 60 quadros). Números: 147 nós na cena;
personagem = 75 nós (46 peças Mesh fundidas fora das camadas + 1 corpo
SkinnedMesh com 46 ossos, ligação identidade, inversas identidade);
14 trilhas locais (hips/spine/chest/head/armR/forearmR/handR + grupos do
rosto/boca) e 3 trilhas de visibilidade (boca). Pacote 2.530.976 B,
59 geometrias, 36 materiais, round-trip PASS (60 quadros, 8.820
matrizes, erro máx 5,0e-7), determinístico byte a byte em 2 exportações,
sha256 `11d2fa26…`. Soma de matrizes Rust = JS (`938f0929…`).

Regressão no exemplo _cidade-simulacao: 110 peças fundidas por cena
(corpos de 41 e 69 ossos), pacote 11.616.984 B (+3.952 B pelos campos
novos), round-trip PASS, soma de matrizes idêntica à da etapa 5
(`ae7f03a7…`, 148.500 matrizes).

Aqui: `cargo test` 9/9 (novo teste da matriz de osso visível/escondida),
build release Linux ok (`sequencia` falha educado código 1 sem GPU),
build Windows ok (PE32+ x86-64, 12.791.689 B, só DLLs do Windows).
node_modules e rust/target removidos. Não tocados: projects/,
AGENTE.md §7, config/canal.json, comandos npm, render JS.

Entrega `personagem-v1.zip` (4.425.951 B, sha256 `3c8cfceb…`) fora do
kit: exe Windows atual, pacote da fixture, RODAR-AQUI.bat dono do
resultado (sequência cena 0 quadros 0..59 em 540x960 →
personagem-resultado.txt com código de saída, type, dir /b, pause) e
LEIA-ME.txt simples pedindo de volta o .txt + os 3 BMPs
(sequencia-cena0-quadro000/030/059.bmp). Etapa 8 NÃO fecha sem conferir
imagem e números devolvidos do PC (esperado: determinismo=PASS,
notas[skinning aplicado]=1, pulados fora das camadas=46, personagem
inteiro acenando/falando no close, sem bolo duplicado).

## 2026-12-06 — Personagem de perto provado no PC (etapa 8)

- Criador devolveu personagem-resultado.txt + 3 BMPs. Saída 0,
  determinismo=PASS, skinning aplicado=1, 46 peças originais fora das
  camadas (sem corpo duplicado), média 6,34 ms/quadro em 540x960.
- Amostras conferidas visualmente: personagem inteiro no close, rosto
  completo (olhos/sobrancelhas/nariz/boca), acenando no quadro do meio.
  Etapa 8 fechada na máquina real.

## 2026-12-06 — Etapa 9: cenários e objetos (fixture, auditoria, flatShading; aguardando o PC na entrega 9–11)

Fixture nova fora de projects/: `tests/fixtures-rust/cenario/storyboard.json`
(V4, 3 s = 90 quadros, vida/diretor desligados, fundo campo/dia, câmera fixa
[0,6.5,21]→[0,1.5,-1]). Objetos reais do catálogo: `chao`, `casa_simples`,
`rua_reta` (giro 90), `carro_sedan` andando -6→+6 m na rua (movimentos
0–3 s, rodas pelo movimento), `esteira` escala 0,7 (material instanciado
andando), `engrenagem` (gira sozinha), `arvore_redonda` (seed 2) e
`carvalho` (balança no vento). Mais o que o kit põe sozinho: fundo campo
(morros/cones instanciados/nuvens), detalhes V4 (pedregulho/caixa_madeira/
toco escondido/fardo_feno + plantas instanciadas) e lotes fundidos.

Números: 150 nós (87 Mesh, 56 Group, 2 Points, 1 LineSegments, 2 luzes),
53 geometrias / 30 materiais únicos, 68 nós animados (8 com matriz local
animada; carro/engrenagem/carvalho/nuvens nas trilhas), 1 nó com instâncias
animadas (esteira, 24). Pacote `.mmcena` de 2.481.472 B (manifesto
130.206 B), sha256 `4e24f9e8…`, determinístico byte a byte em 2 exportações,
round-trip PASS (90 quadros, 13.500 matrizes, erro máx 5,0e-7), soma de
matrizes Rust = JS (`8a682d3f…`), carga Rust ~25 ms. Regenerar:
`node tools/exportar-cena.mjs tests/fixtures-rust/cenario --binario --saida <pacote.mmcena>`
(+ `--trilhas` e `tools/conferir-pacote.mjs` p/ o round-trip).

Auditoria do desenho nesta fixture (contagem simulada da lógica do
`desenho.rs`, a conferir na saída do PC): desenharia 81 nós / 366
instâncias / ~53.534 triângulos. Pulados: 1 ShaderMaterial (domo do céu →
cor de fundo do pacote) e 8 invisíveis/pai invisível (2 Points + 1
LineSegments escondidos, 2 Mesh escondidos, grama/flores instanciadas
2.600+300 sob grupo invisível e o lote do toco escondido — igual ao JS).
Simplificados contados: 1 textura de canvas sem mapa (chão do fundo campo,
repeat 90) e 12 usos de onBeforeCompile sem ele (plantas dos detalhes).
Transparentes visíveis: 0 (os 3 materiais transparentes são dos nós
escondidos). Lotes fundidos: 10 nós `lote` (casa 40 peças→2, chão→1,
rua→1, árvore→1, detalhes→5; originais removidos, sem duplicidade);
carro/esteira/engrenagem/carvalho não fundem (mexem) e vão peça a peça.
Instâncias visíveis: nuvens 108, fundo 130, esteira 24, detalhes 38.
Sem morphs, sem drawRange parcial, sem multi-material, alphaTest/
polygonOffset/depthTest-falso: 0. Sombras: 58 cast / 70 receive visíveis
continuam sem sombra no Rust (etapa 11, declarado).

Defeito provado e corrigido (fatia razoável, sem crate nova, formato
intacto): `flatShading` era ignorado em silêncio — 23/30 materiais e 80/81
nós desenhados desta fixture são flat (o visual facetado do kit), mas o
desenho usava a normal suave do vértice (cilindros/esferas/RoundedBox
lisos). Agora o shader calcula a normal da faceta por derivadas da posição
mundo (como o three), orientada pela normal interpolada, com guarda p/
derivada degenerada; saída conta `notas[flatShading aplicado...]`
(esperado 80 nesta fixture). Uniforme por desenho ganhou flags2 (+16 B,
alinhamento de 256 B intacto).

Regressão: fixture personagem idêntica (pacote 2.530.976 B, sha256
`11d2fa26…`, soma `938f0929…`, round-trip PASS) e exemplo
`_cidade-simulacao` idêntico ao da etapa 8 (11.616.984 B, soma
`ae7f03a7…`, 148.500 matrizes, round-trip PASS) — a correção é só no
desenho, pacote não muda. `cargo test` 9/9, build release Linux ok
(`sequencia` falha educado código 1 sem GPU aqui), build Windows
`x86_64-pc-windows-gnu` ok. `three@0.187.0` do lock com integridade
sha512 conferida; `node_modules` e `rust/target` removidos ao fim.
Não tocados: projects/, AGENTE.md §7, config/canal.json, comandos npm,
render JS. Sem entrega zip nesta etapa: prova no PC na entrega única das
etapas 9–11 (esperado: determinismo=PASS, desenhados=81,
notas[flatShading]=80, pulados shader=1/invisível=8, carro atravessando,
engrenagem girando, esteira andando, casa/rua/árvores facetadas).

## 2026-12-06 — Etapa 10: sistemas didáticos (fixture, auditoria, corte/stencil; aguardando o PC na entrega 9–11)

Sintaxe real encontrada (docs/referencia.md, engine/didaticos.js,
engine/por_dentro.js + por_dentro_sb.js, fluxos.js): didáticos em qualquer
objeto (`montagem`, `explodir`, `corte` com tampas por stencil, `raiox`,
`cor`/`matiz`/`brilho`/`piscar`/`contorno`/`rosto`/`murchar`/`crescer`) e
por dentro V5 (40 assets com partes; verbos `dentro`, `rotulos`,
`destacar`, `funcionar`, `fluxo_interno`, `camadas`). Quase tudo já atravessa
pelas trilhas: posição/visibilidade por quadro (montagem/explodir/camadas/
ciclo) e material por quadro (cor/opacidade/emissivo de raiox/dentro/
destacar/brilho — 183 nós com material animado nesta fixture); fluxo é
InstancedMesh animada (2 nós). Rótulos de parte viram etiqueta da camada 2D
(sobreposicao.js) + vinheta: declarados em `naoExportado`, etapa 11.
Contorno é ShaderMaterial: pulado e contado.

Fixture nova fora de projects/: `tests/fixtures-rust/didatico/storyboard.json`
(V5, 3 s = 90 quadros, vida/diretor/detalhe desligados, fundo campo, câmera
fixa [0,3.4,13]→[0,1.4,0]). `descarga` escala 3 com `dentro`
[[0,0],[0.8,1]], `destacar` boia→vedante, `funcionar` [[0,1]],
`fluxo_interno` e `rotulos` [boia, vedante, sifao]; `casa_simples` escala
0,5 com `corte` eixo z abrindo 0,3→1,8 s; `carro_sedan` com `explodir`,
`raiox` e `contorno`. Números: 299 nós (241 Mesh, 51 Group, 2 Points,
1 LineSegments, 2 luzes), 61 geometrias, registry de 1.461 materiais
(plano de corte e opacidade por quadro viram variantes — otimização é a
etapa 12), pacote `.mmcena` de 3.519.800 B (manifesto 1.112.512 B), sha256
`99682214…`, determinístico byte a byte em 2 exportações, round-trip PASS
(90 quadros, 26.910 matrizes, erro máx 5,0e-7), soma de matrizes
Rust = JS (`1f2278fd…`), carga Rust ~60–89 ms. Pacote em
`pacotes-prova/didatico-etapa10.mmcena` (fora do kit). Regenerar:
`node tools/exportar-cena.mjs tests/fixtures-rust/didatico --binario --saida <pacote.mmcena>`
(+ `--trilhas` e `tools/conferir-pacote.mjs` p/ o round-trip).

Defeito provado e corrigido (fatia razoável, sem crate nova, formato v1
intacto — campos aditivos no material, documentados em
FORMATO-PACOTE-V1.md): o `corte` era ignorado em silêncio no desenho — o
exportador só contava os `clippingPlanes` (116 usos nesta fixture) sem a
equação do plano, e `colorWrite`/stencil não eram exportados, então os 76
contadores e as 38 tampas de stencil desenhavam como malha opaca branca
sobre a casa inteira. Agora o exportador grava `planosCorte`
([normal, constante] de mundo; plano que se move vira evento de material
por quadro — 552 materiais, 46 equações distintas aqui), `colorWrite: false`
e os campos de stencil só quando fora do padrão (material comum não muda de
hash); o conferidor valida os campos; o desenho descarta no shader o lado
`normal·p + constante < 0` (como o three), roda cada tampa em passe próprio
com stencil limpo (contadores frente/trás + tampa plana, `renderOrder`
respeitado, alvo Depth24PlusStencil8) e passou a respeitar
`depthTest`/`colorWrite`. Pacote antigo sem equação: simplificado contado,
não some escondido. Saída conta `notas[plano de corte...]`,
`notas[contador de stencil...]` e `notas[tampa de corte...]`.

Auditoria do desenho nesta fixture (contagem simulada da lógica do
`desenho.rs` no quadro 89, a conferir na saída do PC): desenharia 182 nós /
3.413 instâncias / ~90.398 triângulos. Notas: plano de corte 116 faixas,
contador de stencil 76, tampa 5 (das 38 tampas, só 5 cruzam o plano no
quadro final; no quadro 0, 0 — igual ao JS), flatShading 98. Pulados:
24 ShaderMaterial (23 do contorno do carro + domo do céu) e 38 invisíveis/
pai invisível. Simplificados: 44 transparentes sem ordenação por distância
(fantasma da descarga, raiox do carro, água), 2 onBeforeCompile (tinta
`corInterna` das peças de face dupla sem tampa) e 1 textura de canvas.
Rótulos (3 etiquetas + vinheta) ficam na camada 2D declarada (etapa 11);
montagem/camadas/cor/brilho/rosto não estão na fixture, mas usam as mesmas
trilhas já provadas aqui (posição/visibilidade/material por quadro).

Regressão: fixture personagem idêntica (2.530.976 B, sha256 `11d2fa26…`,
soma `938f0929…`, round-trip PASS), fixture cenario idêntica (2.481.472 B,
sha256 `4e24f9e8…`, soma `8a682d3f…`, PASS) e exemplo `_cidade-simulacao`
idêntico (11.616.984 B, soma `ae7f03a7…`, 148.500 matrizes, PASS) — os
campos novos só aparecem fora do padrão. `cargo test` 10/10 (novo teste de
corte/stencil), build release Linux ok (`sequencia` falha educado código 1
sem GPU aqui), build Windows `x86_64-pc-windows-gnu` ok (PE32+ x86-64,
12.806.026 B). `three@0.187.0` do lock com integridade sha512 conferida;
`node_modules` e `rust/target` removidos ao fim. Não tocados: projects/,
AGENTE.md §7, config/canal.json, comandos npm, render JS. Sem entrega zip
nesta etapa: prova no PC na entrega única das etapas 9–11 (esperado:
determinismo=PASS, desenhados=182 no último quadro, notas[plano de
corte]=116, notas[contador]=76, notas[tampa]=5, notas[flatShading]=98,
pulados shader=24/invisível=38, casa aberta ao meio com miolo tampado,
descarga fantasma com boia/vedante acendendo e água fluindo, carro
explodindo translúcido — sem contorno, declarado).

## 2026-12-06 — Etapa 11: textos/placas, ACES+grade, céu e sombra (aguardando o PC na entrega 9–11)

Decisão do texto (fundamentada): as placas/escritas usam fillText/strokeText
com fonte do sistema e o canvas mudo do exportador não guardava pixel. As
fontes pedidas (Montserrat ExtraBold, Arial Black, Comic Sans) não existem
nesta máquina (fc-match cai p/ Noto Sans Regular). Caminho viável sem
dependência: canvas 2D de verdade em Node (`tools/canvas2d.mjs`, novo) —
rasteriza o subconjunto que o kit usa (fillRect/roundRect/caminho/clip/
gradiente radial/destination-out/sombra de neon) e desenha texto com fonte
TrueType real do sistema lida no próprio módulo (cmap/glyf/hmtx, glifos
compostos p/ acentos): peso 900 = NotoSans-Black, 700 = NotoSans-Bold aqui
(Arial Bold/Black no Windows). Arquivo+sha256 da fonte vão no manifesto
(`fontesTexto`); substituição declarada, letra nenhuma inventada — sem
fonte conhecida o exportador lança erro claro. Emoji fora da fonte vira
.notdef (0 caracteres sem glifo nas fixtures). Escritas forçadas p/
resolução cheia do canvas (como perto da câmera no render JS).

Formato v1 aditivo (documentado em FORMATO-PACOTE-V1.md): seção 5
`TEXTURAS` com pixels RGBA8 em deflate cru (zlib do Node; inflate próprio
no Rust, `rust/src/inflate.rs`, sem crate nova) + registry `texturas` no
manifesto; material ganha `pixelsHash`/`flipY` na descrição da textura —
por isso o hash de material com textura mudou e os pacotes de cenario/
didatico/personagem cresceram 85.304 B (textura do chão 512×512: 1 MB cru
→ 84.680 B) sem mudar soma de matrizes. Pacote antigo sem a seção continua
válido no carregador novo (conferido nos pacotes das etapas 9/10).

Desenho: mapa difuso e emissivo aplicados (UV no vértice, repeat/offset/
flipY, wrap, mipmaps gerados na CPU por média 2×2 dos bytes — o three gera
na GPU, diferença só no minificado), alphaTest, ACES do three (exposição
0,88) + grade do palco (saturação 1,2/contraste 1,08/vinheta 0,18) no
shader respeitando toneMapped, céu do domo em degradê (uniforms
topo/horizonte, mesma conta de fundos.js; outro ShaderMaterial segue
pulado/contado) e sombra direcional: passe de profundidade do sol
(câmera/caixa/bias/normalBias/mapa do pacote, mapa limitado a 2048, lado
invertido como o three, corte respeitado) + PCF 3×3 no fragmento, só p/
quem recebe sombra. Tudo contado em notas na saída. Escolha sombra+ACES
(juntos): ACES/grade é conta barata no shader e sem ele a cor não é
comparável à do palco; a sombra é o que mais faltava p/ assentar os
objetos no chão. WGSL validado aqui com naga 30 (parse+validação+HLSL dos
3 shaders) — sem GPU nesta máquina, a prova visual é no PC.

Fixture nova `tests/fixtures-rust/texto` (V5, 90 quadros, fundo campo,
câmera fixa [0,3.4,15.5]→[0,1.7,-1]): ponto_onibus (ÔNIBUS + linha 42),
placa_transito pare, lousa "ÁGUA\nVIVA", casa_simples e escritas CUIDADO
(placa), escrevendo (giz, escrevendo) e ABERTO (neon, pisca). Números:
74 nós, 26 geometrias, 131 materiais, 19 texturas; pacote 1.816.705 B,
sha256 `1fb3b504…`, determinístico byte a byte em 2 exportações,
round-trip PASS (90 quadros, 6.660 matrizes, erro máx 4,9e-7, 19 texturas
conferidas por hash), soma Rust = JS (`8ea3e8f0…`). Texturas extraídas do
pacote e conferidas visualmente aqui: CUIDADO/PARE/ABERTO/ÁGUA VIVA/ÔNIBUS
legíveis com acento. Contagem simulada do desenho no quadro 89:
desenhados=28, instâncias=3.162, triângulos=57.942, notas textura
difuso=8, céu domo=1, flatShading=19, projeta sombra=11, recebe sombra=10,
sombra ativa=1; pulados invisível=5; simplificados transparente=6.

Regressão (round-trip PASS + determinístico + soma igual à anterior em
todos): cenario 2.566.776 B sha `f9eabdcb…` soma `8a682d3f…` (1 textura;
simulado q89: desenhados=81, flat=80, textura=1, céu=1, projeta=57,
recebe=70, pulado invisível=8 — o domo não é mais pulado como shader);
didatico 3.605.104 B sha `9f93d130…` soma `1f2278fd…` (simulado q89:
desenhados=182, plano de corte=116, contador=76, tampa=5, flat=98,
textura=1, céu=1, projeta=85, recebe=88, pulados shader=23/invisível=38);
personagem 2.616.280 B soma `938f0929…`; exemplo _cidade-simulacao
12.512.463 B (antes 11.616.984), 31 texturas (seção de 739.847 B), 227
materiais (variantes de escrita animada), soma `ae7f03a7…` igual à das
etapas 5/8, PASS (300 quadros, 148.500 matrizes). Exportação da cidade
levou ~13 s e RSS ~538 MB (raster do canvas) — otimização é a etapa 12.
`cargo test` 13/13 (novos: inflate do zlib, ACES/sombra/mipmap), build
release Linux ok (`sequencia` falha educado código 1 sem GPU), build
Windows `x86_64-pc-windows-gnu` ok (PE32+ x86-64, 12.886.629 B).
`three@0.187.0` do lock com integridade sha512 conferida; node_modules e
rust/target removidos ao fim. Não tocados: projects/, AGENTE.md §7,
config/canal.json, comandos npm, render JS.

Pendências declaradas da etapa 11 (nada some escondido): camada 2D/
legendas/rótulos (sobreposicao.js/legendas.js, DOM) NÃO feita nesta fatia
— plano concreto: exportador calcula a lista de desenho 2D determinística
por quadro (texto/caixa/cor/fonte/âncora das mesmas regras de tempo de
hoje, sem DOM) numa seção nova do pacote e o Rust desenha retângulos +
texto por atlas de glifos gerado dos pixels; até lá segue em naoExportado
e os rótulos do didatico não aparecem. Também fora: GTAO/bloom/bokeh do
palco, PMREM/RoomEnvironment, ordenação de transparente por distância
(ACES por fragmento em transparente, o JS mistura em linear), sombra sem
alphaTest (placa projeta o retângulo se castShadow; placaTexto não projeta)
e PCFSoft do perfil ultra.

Entrega única `prova-etapas9-11.zip` (5.652.064 B, sha256 `3c40ad78…`)
fora do kit: `mundomodelado-render.exe` atual, `cenario.mmcena`,
`didatico.mmcena`, `texto.mmcena`, `RODAR-AQUI.bat` dono do resultado
(cd /d "%~dp0", sequência cena 0 quadros 0..89 540x960 de cada pacote
anexando stdout+stderr e código de saída em prova-resultado.txt com
separadores, renomeia os BMPs p/ cenario-/didatico-/texto-quadroNNN.bmp
sem colisão, type, dir /b, pause) e `LEIA-ME.txt` simples (extrair, dois
cliques, Mais informações→Executar assim mesmo, devolver
prova-resultado.txt + BMPs). Sem .env/segredos (unzip -l conferido).
Esperado no PC: código 0 e determinismo=PASS nos três, contagens acima,
placas legíveis, sombra no chão, céu em degradê. Etapas 9/10/11 NÃO
fecham sem conferir imagens e números devolvidos do PC.

## 2026-12-06 — Prova 9–11 caiu no PC; causa e conserto (v2)

- Resultado real: os 3 pacotes caíram com panic wgpu Validation Error
  "pipeline desenho-v1 expects a BindGroup at index 3", código 101,
  nenhuma imagem. Causa: na etapa 11 o layout principal ganhou o grupo 3
  (textura), mas o passe principal ligava só 0/1/2; quem ligava o 3 era o
  passe de sombra, cujo layout/shader só usam 0..2. Troca de lugar.
- Conserto na causa: helper único `ligar_grupos_desenho` liga 1/2 sempre e
  3 só no passe principal; sombra não liga mais o 3. Auditoria: 3 sites de
  draw (sombra 0+helper, fundo 0, principal 0+helper) — todos completos.
- Guarda sem GPU: teste estrutural `todo_draw_liga_os_grupos_do_pipeline`
  (shader usa @group(3), um único set do grupo 3 dentro do helper atrás de
  com_textura, os 2 passes chamam o helper com false/true).
- cargo test 14/14; builds Linux e windows-gnu ok (exe 12.886.732 B,
  PE32+ x86-64, só DLLs do Windows). Pacotes inalterados.
- Entrega: prova-etapas9-11-v2.zip. Etapas 9–11 seguem aguardando prova.

## 2026-12-06 — Etapas 9-11 provadas no PC (v2)

- v1 caiu nos 3 pacotes (bind group 3 trocado, código 101); v2 corrigida.
- Números: cenario 12,19 ms, didatico 16,58 ms, texto 11,00 ms/quadro,
  determinismo=PASS nos três.
- Imagens conferidas: ÔNIBUS/42/PARE/CUIDADO legíveis com acento, neon
  ABERTO, sombra no chão, céu degradê; carro explodido em raio X,
  descarga fantasma com fluxo. Etapas 9-11 fechadas na máquina real.
  Pendências declaradas seguem: camada 2D/legendas/rótulos, GTAO/bloom/
  bokeh, ordenação transparente.

## 2026-12-06 — Etapa 12: otimização (oficina; prova no PC na entrega 12–14)

Perfil antes de mudar (cidade, `--cpu-prof`): canvas 2D dominava —
`cobertura` 5,66 s (35,6%) + `#compor` 2,59 s (16,3%) + gradiente 0,68 s;
zlib das texturas (nível 9) 1,49 s; resto pulverizado (hash, material).
Pacote: GEOMETRIA 7.431.464 B de 12.512.463 B, e deflate nível 6 da seção
inteira dava 707.325 B — o alvo honesto era compressão sem perda, não f32.

Baseline (mesmos comandos antes/depois; tempo de parede / interno do
exportador / RSS de pico do processo filho / pacote):
cidade 15,62 s / 13.297 ms / 554.812 KB / 12.512.463 B (seções: MANIFESTO
496.301, GEOMETRIA 7.431.464, INSTANCIAS 1.054.376, TRILHAS 2.790.216,
TEXTURAS 739.847); didatico 3,33 s / 1.365 ms / 209.744 KB / 3.605.104 B
(manifesto 1.113.099, geometria 1.063.688, instâncias 639.924, trilhas
703.448, texturas 84.680; 1.461 materiais); texto 3,73 s / 1.969 ms /
191.660 KB / 1.816.705 B.

Depois: cidade 9,97 s / 8.211 ms / 514.944 KB / **2.021.778 B (−84%)**;
didatico 2,54 s / 1.199 ms / 203.096 KB / **554.664 B (−85%)**; texto
2,22 s / 1.072 ms / 158.732 KB / **546.188 B (−70%)**; cenario
2.566.776 → 518.984 B, personagem 2.616.280 → 461.584 B. Seções da cidade
no arquivo: MANIFESTO 53.994, GEOMETRIA 724.768, INSTANCIAS 380.528,
TRILHAS 156.744, TEXTURAS 705.482 (conteúdo lógico idêntico, exceto
TEXTURAS lógica 739.847 → 778.196 B pelo nível 6 interno, ver abaixo).
Carga Rust (release, aqui): cidade 153,0 ms (pacote antigo) → 144,5 ms
(novo, já com inflate); didatico 68,9 → 66,8 ms. Desenho: números do PC
seguem os da prova v2 (11,00–16,58 ms/quadro); sem GPU aqui, o ganho de
desenho desta etapa é só remoção de alocação óbvia, a provar no PC.

O que mudou, sem mudar pixel (declarado onde muda byte):
1. **Deflate cru nível 6 por seção** (formato aditivo, FORMATO-PACOTE-V1:
   flags bit0 + tamanho descomprimido no reservado da entrada; manifesto
   ganha `compressaoSecoes` e `tamanhoArquivo` por seção). Conteúdo lógico
   byte a byte igual: soma de matrizes idêntica nos 5 pacotes (cidade
   `ae7f03a7…`, didatico `1f2278fd…`, texto `8ea3e8f0…`, cenario
   `8a682d3f…`, personagem `938f0929…`), round-trip PASS nos 5, erro
   máximo de matriz ≤ 5,0e-7 como antes. Pacote antigo lê no leitor novo
   (conferido: soma igual); pacote novo exige leitor novo (o antigo recusa
   pelo tamanho da seção). Nível 6 × 9: cidade +3,3 KB por metade do
   tempo de compressão (290 × 624 ms nas seções).
2. **Canvas 2D** (`tools/canvas2d.mjs`): arestas ativas por sub-linha na
   cobertura (antes todas as arestas em todas as sub-linhas), retângulo
   alinhado direto, gradiente sem alocar array por pixel, cor opaca de
   cobertura cheia escreve direto, cache de cor analisada e de
   glifo/avanço por caractere. Prova: só com isto, o pacote da cidade saiu
   **byte a byte idêntico** ao baseline (sha `f20a4f63…`) em 8.584 ms
   internos (antes 13.297).
3. **Exportador** (`tools/exportar-cena.mjs`): textura comprimida já na
   captura, nível 9 → 6 (não retém mais 60,5 MB de pixels crus da cidade;
   pixels idênticos, bytes comprimidos mudam — seção TEXTURAS lógica
   +5%); contador de canvases sem reter canvas descartado; matrizes locais
   em `Float64Array` pré-alocado; câmera/luzes/fundo tipados; comparação
   de material/instância/local sem `JSON.stringify`/array por nó-quadro;
   cache de hash de descrição de material e de geometria por objeto +
   versões de atributo (a mesma digital que as trilhas já usavam).
4. **Rust** (`pacote.rs`/`desenho.rs`/`main.rs`): carregador infla as
   seções com o inflate próprio (guarda: >256 MB ou >100× recusado),
   guarda só o conteúdo lógico e descarta o arquivo cru; `matrizes_mundo`
   sem HashMap/Vec da base por quadro; `estado_no` sem busca linear de
   trilha nem clone do Vec de materiais (Cow); índice `trilha_por_no`
   montado na carga. Teste novo: pacote cru e comprimido carregam.

Fora, com motivo medido: trilhas/matrizes f64→f32 (deflate já cortou
TRILHAS −94% sem erro; f32 mudaria a soma por pouco ganho no comprimido);
deduplicação de variantes de material do didatico (1.461 materiais,
manifesto lógico 1,11 MB → 114.699 B no arquivo; base+delta não se paga
agora); buffers GPU de instância/uniforme por desenho (cache de malha já
existe; mexer sem GPU aqui é risco p/ etapa 13/17 medir no PC); JSON de
trilhas em memória no modo binário (o `hashPacoteTrilhas` amarra os dois
modos; RSS já caiu sem isso).

Determinismo byte a byte em 2 exportações nos 5 pacotes. `cargo test`
15/15 (novo: pacote cru e comprimido). Builds release Linux e
`x86_64-pc-windows-gnu` ok. `three@0.187.0` do lock com integridade
sha512 conferida; `node_modules` e `rust/target` removidos ao fim. Não
tocados: projects/, AGENTE.md §7, config/canal.json, comandos npm, render
JS. Sem zip nesta etapa (entrega única 12–14 pelo coordenador).
Reproduzir: `node tools/exportar-cena.mjs projects/_cidade-simulacao
--binario --saida /tmp/cidade.mmcena`, idem `--trilhas` +
`node tools/conferir-pacote.mjs /tmp/cidade.mmcena /tmp/cidade-trilhas.json`
e `mundomodelado-render conferir /tmp/cidade.mmcena`.

## 2026-12-06 — Etapa 13: integração FFmpeg (oficina; desenho+pipe só no PC)

Subcomando novo no Rust (`rust/src/video.rs`, sem crate nova, só
`std::process`):

```
mundomodelado-render video <pacote.mmcena> <saida.mp4> [largura altura] [--previa] [--cena N] [--de Q] [--ate Q]
```

Sem tamanho: 1080x1920 no final, 540x960 na prévia (o pacote não guarda
o formato do storyboard; a etapa 14 passa o tamanho explícito). Desenha
todas as cenas/quadros em ordem no mesmo Renderizador
(`desenho::desenhar_quadros`, novo) ou a faixa pedida: `--de/--ate`
inclusivos, globais sem `--cena` e dentro da cena com `--cena`; cenas
com fps diferentes são recusadas com mensagem (usar `--cena`). Comando
ffmpeg exato (programa `ffmpeg` do PATH, saída no parcial, ver abaixo):

```
ffmpeg -y -loglevel error -f rawvideo -pix_fmt rgb24 -s <L>x<A> -r <fps> -i pipe:0 -an -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -r <fps> -movflags +faststart <saida>.parcial.mp4
```

Prévia troca só `-preset veryfast -crf 26` e limita o fps como o
render.mjs (`min(fps, 24)`); como os quadros do pacote já vêm no fps
cheio, a prévia subamostra (90 quadros a 30 fps → 72 a 24, primeiro e
último mantidos) p/ a duração não mudar. Codecs idênticos aos de hoje
(render.mjs: pedaços libx264 medium/18 ou veryfast/26, yuv420p; junção
final com `+faststart` — aqui numa passagem só). Entrada RGB24 crua
(alfa descartado, vídeo opaco como no JPEG de hoje), buffer reusado,
sem imagens intermediárias. **Sem áudio nesta fatia** (`-an` declarado
no relatório do comando): narração/música/efeitos seguem no fluxo atual
e a junção é pendência explícita da etapa 14, junto com legendas/capa/
folha e cache por pedaço do plano.

Erros sem panic, código 1 (uso errado = 2): ffmpeg ausente é conferido
antes de desenhar (`ffmpeg -version`, como o render.mjs) com mensagem
clara; o processo só nasce no primeiro quadro (falha de GPU antes não
cria arquivo e sai código 1 como `sequencia`); stderr do ffmpeg é
drenado em thread; se ele morrer no meio, a escrita para, o erro traz
código + últimas linhas do stderr, o `.parcial.mp4` é apagado e um mp4
anterior fica intacto (grava em parcial e renomeia no fim, como o
render.mjs). Tamanho ímpar é recusado antes (yuv420p exige par).

Prova aqui (sem GPU, ffmpeg 8.1.2 real): `cargo test` 21/21 (6 novos) —
argumentos exatos final/prévia; plano multi-cena/faixas/erros; prévia
30→24 subamostrando; ffmpeg ausente e quadro de tamanho errado sem
panic; ffmpeg morrendo (pasta inexistente) reportado; e pipe com 48
quadros sintéticos gerados em código (64x96, 24 fps, preset final)
gerando mp4 de 3.623 B conferido no ffprobe: h264, 64x96, yuv420p,
24/1 fps, 48 quadros lidos, duração 2,000 s. O caminho desenho→pipe
com GPU NÃO foi provado aqui: prova no PC na entrega única 12–14
(prévia e final completos do exemplo). Builds release Linux e
`x86_64-pc-windows-gnu` ok (exe 12.975.353 B, PE32+ x86-64; único
warning é pré-existente, `eh_nulo` em json.rs); binário conferido:
sem args código 0 com uso novo, pacote ausente código 1 sem criar
mp4/parcial, flag desconhecida e tamanho solto código 2.
`rust/target` removido ao fim. Não tocados: projects/,
AGENTE.md §7, config/canal.json, comandos npm, render JS. Sem zip
nesta etapa.

## 2026-12-06 — Etapa 14: integração npm atrás de --motor rust (oficina; prova no PC na entrega 12–14)

Desenho: o comando de sempre ganha uma opção explícita e nada mais muda.

```
npm run video -- projects/<nome> --motor rust [--previa] --trabalhadores 1
```

`tools/video.mjs` tira o `--motor` dos argumentos antes de tudo (valor
inválido ou ausente = erro claro, código 2; `--motor=rust` também vale) e,
sem a opção ou com `--motor js`, o fluxo é o de hoje byte a byte no
comportamento (mesma validação, inspetor, render.mjs, capa; nem o
relatorio.json ganha campo novo). Com `--motor rust`, depois da MESMA
validação (validar.mjs --corrigir --json), desvia p/ o módulo novo
`tools/render-rust.mjs`, sem Chrome em nenhum passo:

1. exporta o pacote com `tools/exportar-cena.mjs --binario` p/
   `render/cache-rust/pacote.mmcena` (sempre reexporta nesta fatia — sem
   cache de pacote ainda, declarado; cidade ~8 s na etapa 12);
2. acha o exe nesta ordem: variável `MM_RENDER_RUST` (se apontar p/ arquivo
   inexistente, erro claro sem cair p/ o próximo), depois
   `rust/target/release/mundomodelado-render(.exe)`, depois o exe ao lado
   do kit (raiz); não achando, erro listando a ordem e como resolver;
3. roda `mundomodelado-render video <pacote> render/cache-rust/mudo[-previa].mp4
   <L> <A> [--previa]` com os tamanhos do storyboard expandido como o
   render.mjs (final = formato, prévia = metade; 1080x1920/540x960 no
   padrão; fps da prévia min(fps,24) é do subcomando, etapa 13);
4. junta o áudio reaproveitando `tools/som/audio.mjs` (prepararAudio:
   narração + música + efeitos, −14 LUFS) + ffmpeg `-c:v copy -c:a aac
   -b:a 192k -af apad -t <duração> -movflags +faststart`, os mesmos
   argumentos da junção do render.mjs, gravando `render/video.mp4` ou
   `render/previa.mp4` via parcial + renomeia (falha não quebra o anterior;
   `--sem-som` aceito como hoje);
5. `render/legendas.srt` pela mesma regra do render.mjs (só no final, se
   há palavras; blocos de 6 ou pontuação);
6. capa no final: `desenhar` do quadro de `sb.capa` (padrão 1,2 s; cena/
   quadro calculados na FPS cheia) em BMP + ffmpeg BMP→PNG p/
   `render/capa.png` (parcial + renomeia; capa falhando declara e o vídeo
   fica, como hoje).

Pulado e declarado na saída e no relatorio.json (`motor: "rust"`,
`conferencia.pulado`): inspetor/folha/folha-problemas (usam Chrome).
Segue declarado do pacote: camada 2D e legendas queimadas ainda não
entram no vídeo rust (o .srt vai à parte). Opções que esta fatia não sabe
fazer (`--qualidade`, `--perfil`, `--de/--ate`, `--folha` etc.) são
recusadas com mensagem clara apontando o motor padrão, em vez de ignoradas
em silêncio; `--trabalhadores` diferente de 1 avisa e usa 1. Diferença
declarada: o pacote sai no perfil do storyboard/exportador (alto no
padrão V4+), não no equilibrado da prévia JS — vegetação/sombra da prévia
rust podem diferir da prévia de hoje. Sem dependência nova, sem tocar
package.json (o script `video` já existia).

Prova aqui (sem GPU/Chrome, ffmpeg 8.1.2 real):
- `--motor turbo` e `--motor` sem valor: erro claro código 2, nada roda;
  opção desconhecida no render-rust (`--qualidade media`): recusa código 2;
  `MM_RENDER_RUST` p/ arquivo inexistente: erro claro código 1.
- Encanamento JS por script descartável fora do kit importando as funções
  do render-rust: argumentos aceitos/recusados, ordem de busca do exe
  (env > rust/target/release > ao lado do kit, .exe no win32), argumentos
  exatos do subcomando video (1080x1920 final, 540x960 + --previa),
  instante da capa → cena/quadro, regra do .srt, junção com áudio de
  verdade (mudo sintético 540x960 + prepararAudio real da fixture cenario
  → mp4 h264+aac 3,000 s, sem parcial sobrando, resumo "música alegre +
  1 efeitos + -14 LUFS") e conversão capa BMP→PNG de verdade. PASS.
- Caminho npm de verdade numa cópia da cidade fora de projects/:
  `npm run video -- ../teste-etapa14/cidade --motor rust --previa
  --trabalhadores 1` validou (ok), exportou o pacote real p/
  render/cache-rust/ (2.021.762 B; 16 B a menos que o da entrega pelo nome
  do projeto no manifesto), achou o exe em rust/target/release e falhou
  educado sem GPU (código 1, "sem placa DX12 utilizavel"), sem criar
  mudo/parcial e com o previa.mp4 anterior intacto; relatorio.json com
  motor/conferencia pulado. Fixture cenario pela mesma via parou na
  validação (densidade de animação) — a validação continua valendo.
- Sem `--motor`, a mesma cópia seguiu p/ inspetor + render.mjs e parou na
  falta de Chrome desta máquina (fluxo padrão intacto, relatorio sem campo
  motor). Builds release Linux e `x86_64-pc-windows-gnu` ok (exe
  12.975.353 B, PE32+ x86-64, mesmo tamanho da etapa 13 — Rust não mudou
  nesta etapa); `conferir` nos pacotes da entrega: cidade soma
  `ae7f03a7…` e cenario `8a682d3f…`, iguais às etapas anteriores.
  `three@0.187.0` do lock; node_modules e rust/target removidos ao fim.
  Não tocados: projects/ (só leitura), AGENTE.md §7, config/canal.json,
  render JS, comandos npm.

Entrega única `prova-etapas12-14.zip` (6.295.452 B, sha256
`093ac5eb…`) fora do kit: `mundomodelado-render.exe` atual (sha256
`e5ece546…`), `cidade.mmcena` comprimido da etapa 12 (2.021.778 B,
sha256 `f68d6fc4…`, 300 quadros/10 s — a prova forte de vídeo),
`cenario.mmcena` comprimido (518.984 B, sha256 `c3e3080a…`, p/ o
determinismo rápido), `RODAR-AQUI.bat` dono do resultado (cd /d "%~dp0";
where ffmpeg; conferir cidade; `video cidade.mmcena video.mp4 540 960
--previa`; `sequencia cenario.mmcena 0 0 90 540 960`; cada passo anexado
em prova-resultado.txt com código de saída, dir /b, type, pause) e
`LEIA-ME.txt` simples (extrair, dois cliques, devolver prova-resultado.txt
+ video.mp4; e como usar o --motor rust depois, com o exe na raiz do
kit). Sem .env/segredos (unzip -l conferido: 5 arquivos). Esperado no PC:
código 0 nos três passos, video.mp4 prévia da cidade (540x960, 24 fps,
10 s, mudo nesta prova — áudio é do caminho npm, provado aqui na junção)
abrindo com a cidade se mexendo, determinismo=PASS no cenario
(~12 ms/quadro na prova v2; cidade ~16 ms/quadro × 240 quadros da prévia
+ ffmpeg veryfast). Etapas 12/13/14 NÃO fecham sem conferir
prova-resultado.txt + video.mp4 devolvidos do PC; o caminho npm completo
com GPU (exportar → desenhar → áudio → capa num comando só) também só o
PC prova.

## 2026-12-06 — Etapas 12-14 provadas no PC

- Pacote comprimido lido (cidade 2.021.778 B, soma de matrizes igual),
  video.mp4 prévia 540x960/24fps/10s gerado via ffmpeg (638.417 B,
  média 55,56 ms/quadro na cidade), cenario determinismo=PASS.
- Vídeo conferido: personagem de boné roxo andando, placas @inscrito
  legíveis, sombras. Etapas 12-14 fechadas na máquina real.

## 2026-12-06 — Etapas 15-18 na oficina (aguardando prova final no PC)

### 15 Testes V1–V5 (docs/TESTES-V1-V5-RUST.md)
Cobertura completa sem fixture nova: V1 exemplo-casa; V2 vitrine +
fixtures-rust/compat-v2 explícita; V3 dia-e-noite/vitrine-v3; V4 cidade,
exemplo-v4, ônibus, streamer, pais-atualizacao-1 + cenario/personagem;
V5 compat/v5/pais + didatico/texto. Round-trip PASS (trilhas + binário +
conferir-pacote, erro máx. ≤5,0e-7) em tudo que exportou inteiro,
incl. V1 975q, V2 1.560q, V3 1.308q/1.647q, V4 cidade/exemplo-v4/
streamer. Defeito corrigido no exportador: projeto longo (ônibus
158,7 s) morria com RangeError de string do V8 no JSON.stringify
(inclusive --binario); serialização em fluxo byte a byte igual
(compat-v2 idêntico antes/depois) e o ônibus exportou inteiro
(29.796.739 B). Declarado: país inteiro V4/V5 estoura memória aqui
(33 cenas retidas; risco igual no PC 8 GB — exportar cena a cena em
fluxo é fatia maior não feita); cena 0 do país PASS nas duas versões;
round-trip inteiro do ônibus não conferido (JSON > limite V8).
tools/testes.mjs exige Chrome (só PC); node tools/check.mjs 55 ✓,
2 ✗ pré-existentes da cópia parcial.

### 16 Comparação visual (docs/COMPARACAO-VISUAL-RUST.md)
tools/comparar-motores.mjs: JS (Chrome, pixels do canvas 3D) × Rust
(desenhar) nos mesmos tempos, diferença média/máx/%>limiar, folha lado
a lado, veredito VISUALMENTE IGUAL/PERTO/DIFERENTE. Provado aqui com
BMPs sintéticos (iguais=0/PASS, metade +100=DIFERENTE, PNG/PPM/pastas,
erros com código certo) e modo projeto recusando educado sem
Chrome/GPU. Defeitos corrigidos: quadro velho gerava PASS falso,
BMP truncado comparado como lixo, opções inválidas aceitas em
silêncio. JS×Rust real só o PC prova. Camada 2D fora dos dois lados,
declarado.

### 17 RAM/desempenho (docs/MEDICAO-RUST.md)
Exportação medida aqui (2× cada): cidade 300q parede 15,55/16,26 s,
RSS pico 502,2/501,0 MB, pacote 2.021.778 B idêntico; fixtures
60–90q RSS 151–199 MB. Exportador sozinho ≈41% do orçamento da
prévia (≤1,2 GB), antes dos Node pais — parede daqui não prevê o PC.
tools/medir-rust.ps1 revisado por leitura (sem PowerShell aqui):
PS 5.1, BOM/CRLF, dono do resultado, só _teste-*, prévia
≤1228,8 MB/final ≤1740,8 MB, 1 trabalhador. Orçamento só o PC prova.

### 18 Ativação controlada (docs/ATIVACAO-RUST.md)
Padrão NÃO trocado: tools/video.mjs nasce motor='js', Rust só com
--motor rust explícito. Doc cobre uso hoje, ordem de busca do exe
(MM_RENDER_RUST → rust/target/release → raiz do kit), critérios
objetivos ligados a 15–17, checklist completo do que falta (camada
2D/legendas queimadas/rótulos, efeitos DOM, GTAO/bloom/bokeh,
ordenação transparente, PMREM, inspetor/folha, cache de pacote,
opções recusadas, seletor no Studio, fallback automático) e volta
atrás (tirar a opção / --motor js; JS intacto). --motor rust
documentado também no README e docs/referencia.md (ajuda).

Entregas: kit-video-3d-v5-rust.zip (kit inteiro, exe Windows na raiz,
sem .env/node_modules/rust/target/cache de render de projects/) e
prova-final.zip enxuta (exe + RODAR-AQUI.bat + LEIA-ME; extrair na
raiz do kit, roda comparação + medição em projects/_teste-comparacao
e junta tudo em prova-final-resultado.txt). Etapas 15–18 NÃO fecham
sem o resultado do PC conferido.
