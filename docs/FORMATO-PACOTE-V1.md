# Formato do pacote de cena binário v1 (`.mmcena`)

Etapa 4 da V5 Rust. É a caixa que o exportador JS
(`tools/exportar-cena.mjs --binario`) entrega para o renderizador Rust
(etapa 5: carregador; etapa 6: wgpu headless). Conferência de ida-e-volta:
`tools/conferir-pacote.mjs <pacote.mmcena> <pacote-trilhas.json>`, que
reconstrói as matrizes mundo das locais + hierarquia e compara contra o JSON
de trilhas da etapa 3.

Princípio da v1: **dados volumosos em binário, estrutura em manifesto JSON**.
O manifesto vai dentro do pacote (seção `MANIFESTO`) e também ao lado do
arquivo (`<saida>.manifesto.json`, bytes idênticos). Ele é a metadata
autoritativa da v1: registries, nós, hierarquia, descrições de material,
descritores de trilha (offset/tamanho/formato) e a lista do que **não** foi
exportado. O carregador Rust da etapa 5 decide como lê-lo (parser do subconjunto
gerado ou dependência nova com autorização — nenhuma foi adicionada aqui).

Tudo **little-endian**. Sem relógio nem aleatoriedade: mesmo projeto e mesmos
argumentos geram arquivo byte a byte idêntico.

## Cabeçalho (96 bytes)

| offset | tamanho | campo |
|---|---|---|
| 0 | 8 | magic `MMCENA\0\0` |
| 8 | 4 | versão do formato (u32) = 1 |
| 12 | 4 | tamanho do cabeçalho (u32) = 96 |
| 16 | 4 | flags (u32; bit0 = há seção em deflate cru, etapa 12; outros bits = erro) |
| 20 | 4 | número de seções (u32) |
| 24 | 8 | offset absoluto da seção MANIFESTO (u64) |
| 32 | 8 | tamanho da seção MANIFESTO (u64) |
| 40 | 8 | reservado (zero) |
| 48 | 32 | sha256 de tudo depois do cabeçalho (tabela + seções + padding) |
| 80 | 16 | reservado (zero) |

## Tabela de seções (logo após o cabeçalho)

Uma entrada de 32 bytes por seção: `tipo` u32, reservado u32
(etapa 12: tamanho descomprimido da seção, 0 = seção crua),
`offset` u64 (absoluto), `tamanho` u64 (bytes **no arquivo**), `count` u64 (itens lógicos:
MANIFESTO = 1, GEOMETRIA = nº de geometrias do registry, INSTANCIAS = nº de
blobs base+eventos, TRILHAS = nº de nós com trilha em todas as cenas).
Cada seção começa alinhada a 8 bytes; padding é zero. Seções não se
sobrepõem e cabem no arquivo (o conferidor valida).

| tipo | nome | conteúdo |
|---|---|---|
| 1 | `MANIFESTO` | JSON UTF-8 (ver abaixo) |
| 2 | `GEOMETRIA` | blobs de atributos/índice do registry compartilhado |
| 3 | `INSTANCIAS` | matrizes/cores de instância da base e dos eventos |
| 4 | `TRILHAS` | matrizes locais, trilhas por nó, câmera/luzes/fundo por quadro |
| 5 | `TEXTURAS` | pixels RGBA8 das texturas de canvas em deflate cru (etapa 11, aditiva; ausente se não há textura) |

**Todos os `offset` dentro do manifesto são relativos ao início da sua
seção** (GEOMETRIA/INSTANCIAS/TRILHAS). Offsets absolutos só na tabela.

### Compressão de seção (etapa 12, aditiva, sem perda)

Cada seção pode ir em **deflate cru nível 6** (zlib do Node no exportador;
inflate próprio no Rust, o mesmo das texturas) quando encolhe; seção que
não encolhe vai crua. O conteúdo lógico é byte a byte o de antes — nenhum
offset interno muda, nenhuma soma de matrizes muda, nenhum pixel muda.
Sinalização: flags bit0 do cabeçalho + campo reservado da entrada da seção
= tamanho descomprimido (0 = crua). No manifesto, `secoes[].tamanho`
continua sendo o conteúdo lógico (descomprimido) e a seção comprimida
ganha `codificacao: "deflate-cru"` + `tamanhoArquivo`; o campo
`compressaoSecoes` registra a regra. O manifesto ao lado do arquivo é
idêntico ao conteúdo **descomprimido** da seção MANIFESTO. Pacote antigo
(flags 0) continua lendo no leitor novo; pacote novo **exige leitor novo**
(o antigo recusa pelo tamanho da seção — não lê errado em silêncio).
Guarda no leitor: tamanho descomprimido > 256 MB ou > 100× o tamanho no
arquivo é recusado antes de alocar. Medido na cidade: 12.512.463 B →
2.021.778 B (−84%); didatico 3.605.104 → 554.664 B (−85%).

## Manifesto

Campos principais: `formato`, `versaoFormato`, `etapa`, `projeto`,
`storyboard` (versão/duração/formato/perfil/lotes), `hashPacoteTrilhas`
(sha256 do pacote JSON de trilhas equivalente — amarra binário e JSON),
`endianness`, `secoes`, `quantizacao`, `geometrias`, `materiais`, `cenas`,
`naoExportado`, `naoExportadoRemovidosPorExportacao`, `exportadoNestaEtapa`.

### Registry de geometrias (compartilhado entre cenas)

Uma entrada por geometria única do projeto inteiro (deduplicada por hash de
conteúdo, ordenada por hash; o índice na lista é a referência usada pelos
nós). Cada entrada: `hash`, `tipo`, `vertices`, `indices`, `grupos`,
`drawRange`, `morphs` (só nomes), `atributos` e `indice`.

Atributo: `itemSize`, `count`, `tipoOriginal`, `normalizado`, `hashOriginal`
(sha256 do array original, igual ao do JSON da etapa 3), `codificacao`,
`offset`, `tamanho` e, quando quantizado, `erroMaximo` e `clampados`
(medidos na escrita contra o original).

Codificações:

- `normal` (Float32, itemSize 3) → `normal-i8`: `round(clamp(v,-1,1)*127)`,
  volta dividindo por 127. Teto teórico do erro sem clamp: 0,5/127 ≈ 0,00394.
- `color` (Float32) → `cor-u8`: `round(clamp(v,0,1)*255)`, volta dividindo
  por 255. Teto teórico sem clamp: 0,5/255 ≈ 0,00196.
- qualquer outro atributo (`position`, `uv`, `skinIndex`, `skinWeight`, …)
  → `cru`: bytes do array tipado original, sem perda. Atributo fora do
  esquema nunca é descartado em silêncio: vai cru e declarado no manifesto.
- índice → `u32` sempre (conversão sem perda de u16/u32; `tipoOriginal` e
  `hashOriginal` permitem reconstruir e conferir).
- `morphAttributes`: só os nomes; os dados entram em `naoExportado` quando
  existirem (no exemplo, nenhuma geometria tem morph).

Blobs de atributo/índice começam alinhados a 8 bytes dentro da seção.

### Registry de materiais (compartilhado entre cenas)

Uma entrada por material único (hash de conteúdo, ordenado por hash), com a
mesma descrição do JSON da etapa 3: tipo, cores, parâmetros numéricos,
texturas como descrição + `pixelsHash` (etapa 11: sha256 dos pixels RGBA;
os pixels vão na seção `TEXTURAS`), uniforms de ShaderMaterial (GLSL só
como hash) e `onBeforeCompile` só como hash. Nós e trilhas referenciam o
material pelo índice. Como o `pixelsHash` entra na descrição, material cuja
textura muda (escrita escrevendo) vira variante por quadro, e o hash de
material com textura mudou em relação aos pacotes das etapas 9/10 — de
propósito, sem isso duas placas diferentes colidiriam no registry.

Campos aditivos da etapa 10 (pacote antigo sem eles continua válido;
material comum não os ganha, então o hash dele não muda): `planosCorte`
(lista de `[nx, ny, nz, constante]` em coordenadas de mundo, um por
`clippingPlanes` do three, junto da contagem `planosDeCorte`; mantém-se o
lado `normal·p + constante >= 0`; plano que se move muda o hash e vira
evento de material por quadro, como cor/opacidade), `colorWrite: false`
(só quando falso) e, quando `stencilWrite` é verdadeiro, `stencilRef`,
`stencilFunc`, `stencilFail`, `stencilZFail`, `stencilZPass` (valores do
three). São os campos das tampas de corte por stencil (`didaticos.js`:
contadores frente/trás + tampa plana com `renderOrder` próprio no nó).

### Registry de texturas (etapa 11, aditivo)

`texturas` no manifesto (ausente em pacote antigo/sem textura): uma entrada
por textura de canvas única referenciada por algum material, ordenada por
hash: `{hash, largura, altura, formato: "RGBA8", codificacao:
"deflate-cru", offset, tamanho, tamanhoDescomprimido}` — offset relativo à
seção `TEXTURAS`, `tamanho` comprimido, `tamanhoDescomprimido =
largura*altura*4`, `hash` = sha256 dos pixels crus (o mesmo `pixelsHash`
do material). A compressão é deflate cru (zlib do Node no exportador;
inflate próprio no Rust, sem crate nova). Etapa 12: nível 9 → 6 e
compressão já na captura (sem reter os pixels crus na RAM do exportador);
os pixels são os mesmos, só os bytes comprimidos mudam (seção TEXTURAS
lógica da cidade: 739.847 → 778.196 B, +5%, compensado pelo deflate da
seção inteira: 705.482 B no arquivo). A descrição da textura no
material ganha também `flipY` e `conteudoExportado: true` quando há
pixels. `fontesTexto` registra a fonte TrueType do sistema usada p/
desenhar o texto das placas/escritas (`peso`, `arquivo`, `sha256`,
`caracteresSemGlifo`) — as fontes pedidas pelo kit não existem na máquina
do exportador; a substituição fica declarada, e os pixels já vão prontos
no pacote (o Rust não precisa da fonte).

### Cenas

Por cena: identificação (`cena`, `fps`, `quadroInicial`,
`quadroFinalExclusivo`, `tempos`), `ambiente`, `cameraBase`, `fundoBase`,
`nevoaBase`, `luzesBase`, `contagens`, `achados`, `eventosNos`,
`contagensTrilha`, `matrizesLocaisBase`, `nos`, `trilhasNos`, `camera`,
`luzes`, `fundoNevoa`.

- `matrizesLocaisBase`: `{offset, quantidade, formato}` na seção TRILHAS —
  16×f64 por nó, coluna-maior (ordem do three), a matriz **local** exata do
  primeiro quadro. A matriz mundo se compõe no leitor:
  `mundo(nó) = mundo(pai) * local(nó)`, pais sempre antes dos filhos.
- `nos`: `i`, `pai` (-1 = raiz), `nome`, `tipo`, `visivel`, flags quando
  presentes (`renderOrder`, `frustumCulled`, `castShadow`, `receiveShadow`,
  `userData` escalar, `apareceuNoQuadro`), `geometriaIndice` (ou null),
  `materiaisIndices` (ou null) e `instancias` (ou null):
  `{count, matrizesOffset, matrizesTamanho, coresOffset, coresTamanho,
  matrizesHash, coresHash}` na seção INSTANCIAS — matrizes f32 coluna-maior
  (16 por instância) e cores f32 (3 por instância) quando existem, bytes
  exatos do three.
  Campos aditivos da etapa 8 (pacote antigo sem eles continua válido;
  cabeçalho/seções v1 intactos): `camadas` (mask de desenho do three,
  só quando ≠ 1 — peça original fundida no corpo tem 0 e não desenha),
  e em `SkinnedMesh`: `ossos` (índices dos nós-osso, na ordem do
  `skinIndex`), `matrizLigacao` (bindMatrix, 16 números) e
  `ossosInversas` (16 números por osso, ou null = identidade).
- `trilhasNos`: só nós que mudam. `{no, inicioOrdem, matrizLocal,
  visibilidade, materiais, geometrias, instanciasEventos}`; `inicioOrdem` é
  o quadro (ordem na cena) em que a trilha começa — nó que aparece no meio
  começa ali, e antes disso vale a base.
  - `matrizLocal`: 16×f64 por quadro na seção TRILHAS. Só nós cuja local
    muda; filho de pai que se mexe não precisa de trilha própria.
  - `visibilidade`: u8 por quadro.
  - `materiais`: contagem u16 por quadro (65535 = sem material) + índices
    u32 no registry, achatados na ordem dos quadros.
  - `geometrias`: i32 por quadro (-1 = sem geometria), índice no registry
    (cobre geometria animada: cada versão é uma entrada do registry).
  - `instanciasEventos`: lista `{ordem, count, matrizesOffset,
    matrizesTamanho, coresOffset, coresTamanho, matrizesHash, coresHash}` —
    só quadros em que o hash das instâncias mudou; entre eventos vale o
    último estado (base ou evento anterior).
- `camera`: 7×f64 por quadro na seção TRILHAS — posição(3), alvo(3), fov.
  Aspecto/near/far vão em `cameraBase`.
- `luzes`: 16×f64 por luz/quadro — cor(3), intensidade, posição(3), alvo(3),
  câmera de sombra(6); campo ausente = NaN. `tipos` dá o tipo de cada luz e
  `porQuadro` é fixo na cena (se o número de luzes mudasse por quadro, o
  exportador recusa em vez de exportar errado). Detalhes estáticos (mapa de
  sombra, bias, cor do chão) vão em `luzesBase`.
- `fundoNevoa`: 8×f64 por quadro — fundo(3), cor da névoa(3), near, far;
  ausente = NaN.

Matrizes locais e câmera/luzes/fundo vão em f64 de propósito na v1: é o
valor exato que o three calculou (JS), e o round-trip contra o JSON (que
arredonda a 1e-6) fica em ≤ 5e-7. A etapa 12 mediu e **não** compactou
para f32: com o deflate de seção, TRILHAS da cidade caiu de 2.790.216 B
para 156.744 B no arquivo (−94%) sem erro nenhum; f32 economizaria pouco
a mais no comprimido e mudaria a soma de matrizes — não vale o risco.

### Camada 2D e legendas queimadas (aditivo)

`cenas[].camada2d` (ausente em pacote antigo/cena sem 2D): `{largura,
altura, estados, quadros}` — `quadros[ordem]` é o índice do estado do
quadro em `estados` (deduplicados) ou `null`. Cada estado é a lista de
elementos 2D do quadro **na ordem do DOM do player** (holofote/molduras de
PiP, vinheta, linhas-guia, elementos, textos, legenda, `#fx`,
marca/cartão/progresso, explosões e confete), já resolvidos pelo exportador
(`tools/camada2d.mjs`, réplica sem DOM de `sobreposicao.js` + `legendas.js`
+ overlays de `efeitos.js` + `player.css`): texto, posição, estilo,
escala/rotação/opacidade são função pura de `t` e da câmera do quadro.
Primitivas, em pixels do quadro exportado (`largura`×`altura`; o leitor
escala p/ a saída):

- `imagem`: `{textura: <hash>, x, y, largura, altura, rotacao, opacidade,
  papel, texto?, estilo?}` — sprite RGBA rasterizado no exportador com
  `tools/canvas2d.mjs` (fonte do sistema, registrada em `fontesTexto`),
  deduplicado por hash no registry `texturas`/seção `TEXTURAS` já existente.
  É o caminho simples escolhido: o Rust não tem fonte nem layout, só
  desenha o quad texturizado por cima do 3D (blend alfa, sem profundidade).
- `retangulo` `{x, y, largura, altura, raio, cor: [r,g,b,a], opacidade,
  papel, rotacao?}` (rotação em graus ao redor do centro; usada no confete),
  `linha` `{pontos, largura, cor, opacidade, papel}`, `circulo`
  `{x, y, raio, cor, opacidade, papel}`, `poligono` `{pontos, cor,
  opacidade, papel}` e `anel` `{x, y, largura, altura, raio, espessura, cor,
  opacidade, papel}` — guias/cotas/curvas, progresso, divisória, molduras de
  lupa/janela e as partes animadas de lista/gráfico (sem sprite por quadro).

`papel` diz a origem (`legenda`, `texto`, `etiqueta`, `contador`, `balao`,
`lista`, `grafico`, `seta`, `icone`, `cota`, `seta_curva`, `janela_rotulo`,
`guia`, `vinheta`, `divisoria`, `marca`, `cartao`, `progresso`, `holofote`,
`moldura`, `fx`, `explosao`, `confete`). No JSON de trilhas a mesma
`camada2d` vai por cena (sprites só como hash, pixels só no binário); o
`conferir-pacote.mjs` confere manifesto = JSON, cobertura de quadros e
sprites no registry. Diferenças declaradas vs o DOM: fonte do sistema, sem
letter-spacing, sombras aproximadas e gradientes radiais (vinheta, holofote
e transição em círculo) em sprite de 1/4 da resolução, com centro/raio
quantizados.

### Efeitos do player (aditivo)

`cenas[].efeitos` (ausente em pacote antigo/cena sem efeito de canvas/PiP):
`{largura, altura, estados, quadros}`, com a mesma deduplicação da camada
2D. Cada estado é `{canvas, dividida, pips}`:

- `canvas`: `{cinza, blur, zoom, tx, ty, rot}` — filtro/transformação CSS
  do canvas inteiro (preto-e-branco, desfoque em px da referência, escala,
  deslocamento em px e rotação em graus ao redor do centro), já combinando
  efeitos e transição do quadro.
- `dividida`: tela dividida ativa no tempo real; o leitor limpa o canvas
  para preto e compõe as duas metades de `pips` no lugar da câmera
  principal.
- `pips`: lista de `{tipo: "lupa"|"janela"|"metade", x, y, largura, altura,
  alfa, circulo, camera: {posicao, alvo, fov}}`, em pixels da referência.
  O leitor renderiza a cena de novo com a câmera do PiP (near/far
  0,3/900, como o `renderPips`), compõe o quad com alfa e máscara circular
  na lupa, aplica o filtro/transformação do canvas sobre 3D+PiP e só então
  desenha a camada 2D por cima — a ordem do player. Moldura/rótulo do PiP
  e os demais overlays (holofote, flash/`#fx`, explosão, confete,
  relâmpago) já vão como elementos da `camada2d`, na posição do DOM.

Tempo visual (`camera_lenta`/`acelerado`/`congelar`) e o giro da transição
`deslize` **não** vão no pacote: já estão aplicados na amostragem da cena e
da câmera principal; legenda/textos/elementos e `canvas` usam o tempo real,
e a lista de PiPs usa o tempo visual, como no player. Aproximações
declaradas: blur CSS por gaussiana 9×9 no shader, sombra projetada da
moldura aproximada, ordenação de transparência do PiP reutilizando a
distância da câmera principal e PiP fora do grade do composer (só ACES +
sRGB na composição, como o quad do player).

Ordenação de transparência no leitor Rust: como o three — grupo (opaco,
tampa de stencil, transparente), `renderOrder` e distância à câmera
(transparente de trás p/ frente; opaco de frente p/ trás), desempate pela
ordem dos nós. A distância é a da origem do nó (matriz mundo), como no three.

## Não exportados

`naoExportado` preserva a lista da etapa 3 (PMREM, GLSL e
`onBeforeCompile` só como hash, FPS de prévia etc. — pixels de textura de
canvas e texto de placas saíram da lista na etapa 11; camada 2D, legendas,
efeitos do player e config do pós do palco também saíram, com as
aproximações declaradas nas seções acima), menos os itens que o binário
passou a exportar de verdade — esses ficam registrados em
`naoExportadoRemovidosPorExportacao`, e `exportadoNestaEtapa` diz o que
entrou. Quantização com clamp e morphs também são declarados quando ocorrem.

## Exemplo medido (`_cidade-simulacao`, 2 cenas, 300 quadros a 30 fps)

- Binário: 11.613.032 B contra 19.087.077 B do JSON de trilhas (−39%).
  Seções: MANIFESTO 336.745 B, GEOMETRIA 7.431.464 B, INSTANCIAS
  1.054.376 B, TRILHAS 2.790.216 B. Registry compartilhado: 88 geometrias,
  53 materiais.
- Quantização: normal-i8 erro máximo 0,003937 (teto 0,003937), cor-u8 erro
  máximo 0,001956 (teto 0,001961), zero clampados nos dois.
- Round-trip (`conferir-pacote.mjs`): PASS — 300 quadros, 148.500 matrizes
  mundo reconstruídas das locais, erro máximo 5,0e-7 (só o arredondamento
  do JSON); 151 atributos crus e todos os hashes de instância conferidos.
- Determinismo: 2 execuções byte a byte idênticas
  (sha256 ba8c0b9f94330534ef3ea8b78d0799da33f646774d35a1233a4293c4a7e52f59).
