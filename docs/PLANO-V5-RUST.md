# Plano da V5 Rust — MundoModelado (diagnóstico, sem código)

> Etapa 1 de 18. Nenhum código foi escrito, nenhuma dependência instalada e o render JS
> continua sendo o oficial. Este plano só avança com aprovação explícita do criador.
> Leitura feita: `docs/PLANO-V5.md`, `AGENTE.md`, `package.json` e o código do caminho
> de render (`tools/video.mjs`, `tools/render.mjs`, `engine/player.js`, `engine/palco.js`
> e os módulos que eles chamam). `AGENTE.md` §7 e `config/canal.json` intactos.

## 1. Reconstrução recebida (Parte A)

| parte | bytes do ZIP | arquivos | conteúdo |
|---|---|---|---|
| parte1 | 20.780.906 | 301 | código, docs, config, `package.json`/lock, catálogo sem galeria |
| parte2 | 24.144.039 | 1.533 | só JPGs de `catalog/galeria/` |
| exemplo.zip | 9.553.996 | 37 | `projects/_cidade-simulacao/` (storyboard V4, 2 cenas, 10 s, `render/previa.mp4` + cache) |

- Formato 1 (ZIPs independentes), mesma raiz `kit-video-3d-computador/`; o exemplo entrou
  em `projects/_cidade-simulacao/`. **1.871 arquivos únicos, 66.486.472 bytes, 0 conflitos,
  0 inválidos** (CRC de cada ZIP + SHA-256 de cada arquivo conferidos depois de extrair).
- Manifesto completo (caminho, tamanho, SHA-256, parte de origem, status) gerado fora da
  pasta do kit, junto da reconstrução: `manifesto-reconstrucao.json` / `.csv`.
- Fora por decisão do criador: `.env` (só `.env.example` veio) e os outros projetos.
  `node_modules` não veio e não precisa: nasce do `npm ci`. Sem `.git` nas partes.
- Os 49 JSON do kit são válidos. Estrutura íntegra: `assets/` 43, `catalog/` 1.616,
  `engine/` 33, `tools/` 45, `tests/` 37, `web/` 8, `docs/` 20, `config/` 3, `projects/` 37.
- Limite conhecido: só há **um** projeto de exemplo (V4). Compatibilidade V1–V3 e V5 terá
  de usar os fixtures de `tests/compat/` e, na validação final, cópias `_teste-*` no PC do
  criador. Nada de declarar compatibilidade total com um projeto só.

## 2. Como o render funciona hoje (mapa real)

```
npm run video -- projects/<nome> [--previa] --trabalhadores 1
  tools/video.mjs   valida/corrige → inspetor (--conferir) → render → capa → legendas
  tools/render.mjs  puppeteer-core abre Chrome headless, serve o kit (tools/serve.mjs),
                    chama window.renderAt(t) por quadro, screenshot JPEG → pipe → ffmpeg
                    (pedaços por cena com cache em render/cache/, concat + áudio)
  engine/player.js  função pura de t: cena ativa, ambiente/horário, câmera, fundos,
                    sobreposições 2D (DOM/CSS/SVG), efeitos (CSS + PiP), legendas (DOM)
  engine/padroes.js prepararStoryboard: storyboard curto → expandido (receitas, diretor,
                    mundo clonado em cada cena, narrador, vida, créditos) — JS puro,
                    roda igual no Node e no navegador
  engine/cena.js    constrói/atualiza a cena three.js: objetos, personagens, fluxos,
                    didáticos, por dentro, escritas, lotes/instâncias, vida
  engine/palco.js   WebGLRenderer + sombras PCF + ACES + pós (GTAO, bloom, bokeh,
                    grade contraste/saturação/vinheta) conforme qualidade/perfil
  assets/           registro paramétrico: makeScenery(id, params/variant), personagens
                    por config/preset, clips de animação amostrados por pose
```

Saídas e formatos a preservar: prévia 540×960 até 24 fps; final 1080×1920 no fps do
storyboard; `render/video.mp4`, `previa.mp4`, `capa.png`, `legendas.srt`, `folha.jpg`,
`folha-problemas.jpg`, `inspecao.json`, `relatorio.json`; cache por pedaço de cena;
áudio (narração + música + efeitos, −14 LUFS) montado em `tools/som/audio.mjs` + ffmpeg.

### O que torna a migração difícil (medido no código, não é opinião)

1. **Assets são programas, não modelos.** `register(id, { make, params, variants })` gera a
   geometria na hora, com parâmetros e famílias (`casa_<estilo>_<cor>`…). Não existe um
   conjunto finito de malhas para exportar uma vez: o exportável é a **instância concreta**
   que um projeto usa.
2. **Animação procedural por closures:** 146 atribuições de `userData.update`, 47 de
   `setProgress`, mais `andar` (rodas), ciclos de máquinas e partes "por dentro". glTF/GLB
   não representa isso; exportar só a malha parada perderia o comportamento.
3. **Personagem é hierarquia de grupos** (sem `SkinnedMesh` de verdade; `lotes.js` funde
   por junta), com rosto por peças móveis, clips amostrados e misturados por camadas
   (`animator.js`: `sampleClip`, `blendPoses`, `overlayPose`, linha do tempo, lábios).
4. **Texto é canvas:** placas/escritas/fundos usam `CanvasTexture` (8 usos) desenhados com
   fonte do sistema; sobreposições, legendas e efeitos são **DOM/CSS/SVG** (player,
   `sobreposicao.js` 491 linhas, `efeitos.js`, `legendas.js`), incluindo lupa/janela/
   tela dividida com câmeras extras.
5. **Materiais three.js:** quase tudo `MeshStandardMaterial` facetado (177 usos), básicos,
   pontos/linhas/sprites, 3 `ShaderMaterial`, `onBeforeCompile` (contorno e vento na
   vegetação), planos de corte com tampas por stencil (`didaticos.js`, `lotes.js`).
6. **Pós-processamento é parte do visual:** GTAO (com ruído semeado na V5), bloom, bokeh
   opcional, ACES 0,88, grade. Sem reproduzir isso, a imagem muda mesmo com a cena igual.
7. **Gargalo atual é o Chrome, não o three.js:** no PC do criador (PLANO-V5 §2), a prévia
   do projeto dos 158 lotes chegou a 3.347 MB de pico na V4 (Chrome 3.203 MB) e 1.442 MB
   já otimizada na V5; o screenshot JPEG por quadro e as texturas de placa são os custos
   que o Rust elimina primeiro.

## 3. wgpu na Intel UHD 620 (i5-8265U, 8 GB, ~3 GB livres)

- A Intel lista a UHD 610/620/630 com **DirectX 12 e Vulkan 1.3** (com driver adequado):
  https://www.intel.com/content/www/us/en/support/articles/000005524/graphics.html
- O wgpu tem backends DX12 e Vulkan de primeira linha no Windows e renderiza **sem janela
  nem superfície**, para textura fora de tela com leitura de volta (readback) — é o modo
  headless que este projeto precisa.
- **Proposta: DX12 primeiro, Vulkan como reserva.** No Windows o driver D3D da Intel é o
  caminho mais exercitado (o Chrome já usa ANGLE/Direct3D nessa máquina); Vulkan entra se
  o DX12 falhar. Sem GPU utilizável, o render volta para o JS/Chrome atual (nunca quebra
  o comando) e avisa em uma linha.
- **Não declarado compatível ainda:** compatibilidade real só com uma sonda rodando no PC
  do criador (adaptador, backend, limites, um quadro fora de tela + readback + tempo).
  Nesta máquina de trabalho não há GPU nem toolchain Rust; compilar e medir será em
  rodadas no PC, como na verificação da V5, ou com instalação autorizada.
- Memória compartilhada: GPU integrada usa a mesma RAM. Orçamento do render Rust:
  **pico total (Node + Rust + ffmpeg) ≤ 1,2 GB na prévia e ≤ 1,7 GB no final** no projeto
  pesado de referência — abaixo dos 1.442 MB/2.095 MB atuais e com folga nos ~3 GB livres.
  Quadro 1080×1920 RGBA = 8,3 MB; readback com 2 buffers reaproveitados, sem fila longa.

## 4. Arquitetura proposta (a decisão principal)

Reescrever de uma vez o avaliador inteiro (cena, vida, didáticos, diretor, câmera,
sobreposições) em Rust é o caminho de maior risco de mudar o vídeo. Proposta em duas
fases, com o mesmo formato intermediário servindo de contrato e de oráculo de teste:

**Fase 1 — avaliador JS sem navegador + renderizador Rust (elimina o Chrome).**
O Node roda o que já é JS puro ou quase: `prepararStoryboard`, construção da cena
three.js **sem WebGL** (geometria/material/hierarquia são objetos JS), atualização por
`t` (closures, clips, vida, didáticos, câmera) e exporta um **pacote de cena** binário.
O Rust recebe o pacote, desenha com wgpu headless e entrega quadros crus por pipe ao
ffmpeg. Some: Chrome, Puppeteer, DOM, screenshot JPEG. Fica: todo o comportamento atual,
provável por comparação quadro a quadro.

**Fase 2 — portar o avaliador sistema a sistema para Rust**, usando o pacote da fase 1
como referência: câmera → clips/poses → didáticos/por dentro → vida/fluxos → fundos →
sobreposições. Cada sistema portado precisa gerar o mesmo pacote (ou a mesma imagem)
que o JS antes de o JS daquele sistema ser desligado. No fim, Node fica só com comandos,
validação, catálogo, galeria, voz/áudio e Render Studio.

Alternativa rejeitada por ora: Rust interpretando o storyboard expandido desde o início
(exportar os 1.011 objetos/201 personagens/222 animações como modelos). Esbarra nos itens
1–4 da seção 2: parâmetros, closures e DOM não cabem num export estático sem perda.

### Módulos Rust (um binário, sem abstração sobrando)

- `core`: tempo determinístico, cena/hierarquia, transformações, câmera, luzes/ambiente.
- `assets`: leitor do pacote binário + manifesto, cache de geometrias/materiais/texturas
  por hash, carga sob demanda por cena (só a cena atual e a próxima).
- `renderer`: wgpu headless, sombras, materiais (padrão facetado, básico, pontos, linhas,
  sprites, contorno, vento), corte com stencil, instanciamento, texto/atlas, camada 2D,
  pós (grade → bloom → GTAO → bokeh, nessa ordem de custo/benefício), readback.
- `bridge`: entrada do pacote (arquivo ou pipe), saída de quadros crus para o ffmpeg,
  capa/folha/quadros como quadros avulsos, métricas por quadro em JSON.
- O comando não muda: `tools/video.mjs`/`render.mjs` ganham a escolha do motor
  (`--motor rust|js`, padrão JS até a ativação controlada da etapa 18).

## 5. Exportador e formato

- Exportador JS novo reutilizando os módulos originais (nada de reconstruir asset à mão),
  rodando no Node, sem navegador: para cada cena do storyboard expandido, instancia os
  objetos/personagens concretos e grava:
  - geometrias deduplicadas por hash (posição, normal, cor de vértice, UV, índices),
  - materiais deduplicados (cor, rugosidade, metal, emissivo, lado, transparência,
    textura, plano de corte, flags de contorno/vento/sem-AO),
  - hierarquia com nomes, partes "por dentro" (nome, camada, ciclo) e âncoras,
  - **trilhas amostradas** do que é closure: transformações e parâmetros animados por
    quadro (ou por chave com redução de erro medido) — é assim que `userData.update`,
    `setProgress`, rodas, rosto e lábios atravessam sem perda,
  - câmera, sol/hemisfério, céu/fundo, névoa e exposição por quadro ou por chave,
  - textos como **especificação** (texto, fonte, estilo, tamanho) para atlas no Rust —
    não como 164 texturas soltas; fundos de canvas como comandos de desenho ou textura
    única por fundo,
  - camada 2D como lista de desenho determinística (texto, formas, linhas-guia, ícones,
    legenda, marca, cartão, progresso) calculada a partir das mesmas regras de tempo e
    âncora de hoje.
- Formato **binário próprio versionado + manifesto JSON** (ids originais → hashes →
  arquivos), com exportação incremental por hash: cena que não mudou não reexporta, e o
  cache de pedaços do render continua valendo. glTF/GLB fica só como saída de depuração
  opcional, não como formato principal (não carrega closures, stencil, 2D nem pós).
- Determinismo: pacote é função pura de (storyboard, perfil, versão do motor); sementes
  explícitas onde já existem; nada de relógio real nem estado entre quadros no Rust.
  Igualdade lógica (mesmo pacote, mesma lista de desenhos) é exigível sempre; igualdade
  pixel a pixel vale na mesma GPU/driver e será medida, não prometida entre máquinas.

## 6. O que fica em JavaScript

Comandos npm, validação/correção, expansão do storyboard e diretor (fase 1), catálogo e
galeria, criação de projetos, voz e áudio, Render Studio, inspetor (lógica de projeção
pode migrar depois), integração com ffmpeg e o exportador. O render JS/Chrome permanece
instalado e selecionável até a etapa 18.

## 7. FFmpeg e saídas

Rust escreve `rawvideo` RGB24 (ou RGBA, a medir) no pipe do ffmpeg, no lugar do JPEG por
screenshot: sem compressão intermediária, sem milhares de imagens. Mesmos codecs/CRF de
hoje (prévia veryfast/CRF 26, final medium/CRF 18, yuv420p), mesmos pedaços com cache,
mesma junção com áudio e −14 LUFS, mesmas saídas e nomes. Capa, folha e folha-problemas
são quadros avulsos do mesmo caminho (folha continua montada pelo ffmpeg).

## 8. Dependências (nada sem autorização)

| dependência | função | impacto | alternativa |
|---|---|---|---|
| toolchain Rust (rustup) no PC | compilar o binário | ~1–2 GB em disco, só para compilar; binário final roda sem ele | compilar fora e entregar só o `.exe` |
| crate `wgpu` | GPU headless DX12/Vulkan | binário maior (dezenas de MB), RAM conforme orçamento | DirectX/Vulkan na mão: muito mais código e risco |
| crates pequenas de apoio (`pollster`, `bytemuck` ou equivalentes) | esperar futures, converter bytes | mínimas | escrever à mão onde for trivial |

Sem crate de imagem/fonte/serialização no início: pacote binário e manifesto são formato
próprio simples; fonte do sistema é lida no Windows. Se um atlas de fonte exigir crate,
volta para aprovação com números. `three` e `puppeteer-core` continuam enquanto o motor
JS existir; removê-los é decisão da etapa 18, não desta.

## 9. Etapas, complexidade e aceite

Complexidade: P pequena, M média, G grande, XG muito grande (várias rodadas).

| # | etapa | complexidade | aceite mensurável |
|---|---|---|---|
| 1 | Diagnóstico e plano (este documento) | M | plano aprovado |
| 2 | Sonda wgpu no PC + estrutura Rust mínima | M | adaptador/backend/limites reais da UHD 620; 1 quadro fora de tela com readback e tempo |
| 3 | Exportador JS (pacote de cena) | G | pacote do `_cidade-simulacao` e de fixtures; manifesto confere; reexportar sem mudança = mesmo hash |
| 4 | Formato binário + manifesto versionados | M | leitor rejeita versão errada; incremental só regrava o que mudou |
| 5 | Carregador Rust | M | contagens do pacote (geometrias, materiais, nós, trilhas) iguais às do exportador |
| 6 | Renderizador wgpu headless (cena parada) | G | quadro 540×960 e 1080×1920 lado a lado com o JS; diferença média e pior quadro registradas |
| 7 | Tempo determinístico (trilhas, câmera, luz) | G | duas execuções, mesmo hash de pacote e de quadros na mesma máquina |
| 8 | Personagens e animações (rosto, lábios, clips) | G | cenas de personagem dos fixtures dentro do limiar visual combinado |
| 9 | Cenários, fundos, vida, fluxos | G | idem, incluindo noite/clima e multidão |
| 10 | Didáticos e por dentro (corte/stencil, rótulos) | G | 40 objetos por dentro renderizados; nenhum rótulo sobre a legenda |
| 11 | Textos, camada 2D, legendas e pós | XG | folha de comparação por perfil (econômico→ultra); GTAO/bloom/grade conferidos |
| 12 | Otimização (instâncias, caches, atlas, buffers) | M | desenhos/triângulos e pico de RAM dentro do orçamento da seção 3 |
| 13 | Pipe para ffmpeg + cache por pedaço | M | prévia e final completos do exemplo, áudio e legendas iguais aos de hoje |
| 14 | Integração npm (`--motor rust`, mesmos comandos) | P | `npm run video -- projects/_cidade-simulacao --previa --trabalhadores 1` sem Chrome aberto |
| 15 | Testes V1–V5 (fixtures + cópias `_teste-*`) | G | check/testes do kit passando; hashes de expansão inalterados |
| 16 | Comparação visual sistemática | M | relatório por projeto: diferença média/pior quadro, imagens lado a lado |
| 17 | RAM e desempenho no PC do criador | M | tempos (início, carga, média/p95/máx por quadro, total) e pico de RAM medidos, JS × Rust |
| 18 | Ativação controlada | P | padrão vira Rust só com 15–17 aprovados; JS continua como reserva |

Métricas em todas as etapas de render: inicialização, carga, quadro médio/p95/máximo,
total, pico de RAM (Node + Rust + ffmpeg), desenhos, triângulos, texturas, geometrias,
materiais e tamanho do pacote exportado. Comparação sempre na mesma máquina e perfil,
com `--trabalhadores 1` e um render por vez.

## 10. Riscos principais

1. **Driver da UHD 620** — mitigação: sonda na etapa 2, DX12 primeiro, Vulkan reserva,
   JS como último recurso; nenhuma etapa seguinte começa sem a sonda passar.
2. **Visual do pós (GTAO/bloom/bokeh/ACES)** — é o que mais pode afastar a imagem do
   atual; mitigação: ordem da etapa 11, comparação por perfil, limiar combinado antes.
3. **Texto e camada 2D** — fonte, quebra e medição do navegador não existem no Rust;
   mitigação: especificação + atlas, medição própria conferida contra a folha atual.
4. **Tamanho das trilhas amostradas** em cenas com muita vida; mitigação: chaves com
   erro medido, instanciamento e pacote por cena (descartar cena antiga da memória).
5. **Compilação no PC fraco** — mitigação: binário entregue pronto quando possível;
   compilar é tarefa de desenvolvimento, não do render.
6. **Compatibilidade V1–V5** — mitigação: fixtures congelados, motor JS intacto até o
   fim, ativação só na etapa 18.

## 11. Decisões aguardando aprovação

1. Arquitetura em duas fases (avaliador JS sem navegador → portar sistema a sistema).
2. DX12 primeiro, Vulkan reserva, JS/Chrome como último recurso.
3. Formato binário próprio + manifesto (glTF só para depuração).
4. Orçamento de RAM e limiares de comparação visual a combinar na etapa 6.
5. Dependências da seção 8 (toolchain no PC ou só o `.exe` pronto; crate `wgpu`).

Aprovado o plano, a próxima etapa é a 2 (sonda wgpu + estrutura mínima), ainda sem
tocar no render atual.
