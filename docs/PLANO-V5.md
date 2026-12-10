# Plano da V5 — MundoModelado ("Por Dentro e Vivo")

> Documento de engenharia (não faz parte da leitura obrigatória do agente criador de vídeos).
> **Para retomar:** leia a coluna STATUS da seção 5 e siga a próxima etapa pendente. Cada etapa termina com
> `npm run check` → `npm run testes` → compatibilidade (`comparar.mjs`) → docs → commit.
> Pedido original: `docs/PROMPT-V5.md`. Ideias antigas ("ação e consequência"): `docs/PROMPT-GEMINI-V5.md` → etapa 9 (bônus).

## 1. O que existe de verdade na V4 (investigado no código, dez/2026)

**Máquina do criador (onde tudo foi medido):** Windows 11, Intel i5‑8265U (4 núcleos/8 threads, 1,6 GHz), **7,9 GB de RAM
(~3 GB livres com o uso normal)**, placa **integrada Intel UHD 620** (o Chrome usa ANGLE/Direct3D 11 → `capacidade.nivel = alto`,
os lotes ligam sozinhos). Node 26, ffmpeg 9.1, Chrome instalado. Ou seja: há placa de vídeo, mas fraca, e pouca memória livre.

| área | o que o código faz hoje | consequência para a V5 |
|---|---|---|
| expansão (`engine/padroes.js`) | `prepararStoryboard` (JS puro, roda no Node e no navegador) transforma o storyboard curto no completo: tempos, receitas, diretor (V4), mundo → **copiado em todas as cenas**, narrador, câmera automática, vida, detalhe, créditos. | Geradores, rótulos em lote, grupos e câmera curta entram **aqui**, como açúcar que vira o mesmo storyboard expandido da V4 → "mesmo vídeo" fica provável por comparação do expandido + `comparar.mjs`. |
| mundo | objetos, personagens, fluxos, escritas e luzes do `mundo` são clonados em cada cena; o player monta cada cena por conta própria (sob demanda, até 2 montadas). | No projeto dos 158 lotes, **cada cena** monta 179 objetos + 164 placas. |
| escritas/placas (`engine/escritas.js`) | cada placa = 1 `<canvas>` + 1 `CanvasTexture` própria, largura ≈ 150 px por letra (ex.: "Dudu 237" → 1440×256 ≈ 1,5 MB + mipmaps), sem cache entre placas nem entre cenas. | **Maior gargalo de memória**: 164 placas × 2 cenas montadas. Atlas/cache compartilhado é o ganho nº 1 de RAM. |
| lotes (`engine/lotes.js`) | `fundirEstatico` junta as peças paradas **de um objeto** (1–3 desenhos por casa); `instanciar` junta peças iguais **dentro de um grupo**; `fundirPersonagem`. | **Não há instanciamento entre objetos**: 158 casas de 4 modelos = 158 lotes separados. Instanciar os membros de um `gerar` é o caminho para −70% de desenhos. |
| câmera (`engine/camera.js`) | tipos `enquadrar` (padrão), `fixa`, `travelling`, `chaves`, `segue`, `drone`, `revela`; alvo = **um** id ou coordenadas; desvio automático de paredes. | "geral:casas" precisa de alvo **grupo** (caixa que envolve os membros). |
| multidões (`cena.js`) | `multidoes`: até 60 pessoas numa área, ação `idle/walk/run/mix`, sem destino nem formação. | Grupos (A3) estendem isso com destino e formação. |
| vida (`engine/vida.js`) | figurantes, carros e animais pelos caminhos do cenário; **carros já seguem faixas e param no semáforo** (`estadoSemaforo`); LOD de 2 níveis (completo perto, lote barato longe). | D2 já está meio pronto; faltam ônibus no ponto, pedestre na faixa, rotinas com destino e o 3º nível de LOD. |
| didáticos (`engine/didaticos.js`) | `montagem, explodir, corte, cor, matiz, brilho, contorno, raiox, rosto, murchar/crescer, entrada/saida` — atuam nas "peças" = filhos diretos do grupo do asset. | Nenhum asset tem **partes com nome** nem camadas. Os verbos novos (dentro, rotulos, destacar, funcionar, camadas…) precisam de `userData.partes`. |
| assets (`assets/scenery/*.js`) | `register(id, { make, params, variants })`, peças anônimas (`bx`, `cyl`…); alguns têm ciclo próprio em `userData.update` (ex.: `motor_combustao` com 4 pistões). | A biblioteca "por dentro" usa um ajudante declarativo de partes (nome, camada, ciclo) — conteúdo gerado por tabela, não à mão. |
| diretor (`engine/diretor.js`) | regras locais: `SINONIMOS` (palavra → asset), verbos → gestos, emoções, vagas de composição, câmera por papel da cena. | V5 acrescenta "por dentro / como funciona / camada / nome de parte" e registra palavras sem objeto (`catalog/faltas.json`). |
| render (`tools/render.mjs`) | **já manda JPEG por pipe ao ffmpeg** (sem PNG no disco), pedaços de 90 quadros com cache, prévia 540×960 a 24 fps, `--conferir` acha tela cinza/escura/vazia, `folha.jpg`. | E4 "pipe" já existe; o que falta é não redesenhar quadros idênticos e a saída enxuta. |
| ruído entre execuções | o motor não usa `Math.random`. A causa está no three.js: `GTAOPass._generateNoise()` cria `new SimplexNoise()` com `Math.random` → **textura de ruído da oclusão diferente a cada abertura**. | E5 tem correção direta: semear essa textura (mesma imagem em toda execução). |
| saída para o agente | validador: 9 linhas no projeto dos 158 lotes (`--tudo` mostra mais); `catalogo buscar`: 1 linha/item; `ver`: 5 linhas. **`video --previa` imprime ~75 atualizações de progresso (4,5 KB)**. | A9 já está quase cumprido; A7 é cortar o progresso quando quem chama não é um terminal. |
| compactar | move itens repetidos para o `mundo`, tempos relativos; confere que a expansão não muda. Não detecta grades. | A6 estende (formato de uma linha por item + "parece uma grade → use gerar"). |
| check/compatibilidade | hash da expansão de 5 projetos V1–V3 (`tests/compat/expansao_v3.json`); **nenhum projeto V4 tem hash**; o "exemplo-asfalto" listado não existe mais na pasta. | Antes de mudar a expansão: congelar cópias dos storyboards V1–V4 em `tests/compat/projetos/` + hashes gerados pelo código V4 (commit `9bfc890`) — **feito na etapa 2** (9 projetos). |

## 2. Linha de base medida NESTA máquina (V4, `--trabalhadores 1`)

Comandos: `npm run desempenho -- <proj> --perfil equilibrado` (540×960), `npm run video -- <cópia> [--previa] --trabalhadores 1`.
Pico de RAM = soma do *working set* do Node + todos os processos do Chrome filhos dele (amostra a cada ~0,7 s).

| medida | exemplo-v4 (10 cenas, 46 s) | cópia do projeto dos 158 lotes (33 cenas, 134 s) |
|---|---|---|
| quadro médio, equilibrado, 540×960 | **757 ms** (p95 5126 ms = montagem de cena) | **1087 ms** (p95 2491 ms) |
| desenhos por quadro (equilibrado, lotes ligados) | 184 | **286** |
| triângulos por quadro | 86 mil | **860 mil** |
| malhas / geometrias / materiais na memória | 312 / 241 / 114 | 3077 / 1075 / 549 |
| carregamento | 2,6 s | 3,8 s |
| pico de RAM (desempenho) | 1010 MB (Chrome 938) | **2607 MB (Chrome 2535)** ⚠ |
| prévia completa (`video --previa`, 540×960, 24 fps) | **133 s** (1106 quadros) · pico **1230 MB** | **442 s** (3228 quadros) · pico **3347 MB (Chrome 3203)** ⚠ |
| vídeo final 1080×1920, 30 fps, perfil alto | **292 s** (1383 quadros + capa) · pico **2095 MB** | trecho de 20 s: **224 s** · pico **3449 MB** → vídeo inteiro ≈ 25 min (estimado pelo trecho) |
| ruído entre execuções (`comparar.mjs --a X --b X`) | equilibrado (sem oclusão): **0%** · alto (com GTAO): **0,568%** | dia-e-noite (V3): **0,426%** |

O ruído só aparece com a oclusão (GTAO, perfis alto/ultra) — confirma a causa da seção 1.
O PC tem ~3 GB livres: a prévia e o final do projeto dos 158 lotes passam disso (risco real de travar/usar disco).

**Testes da V4 nesta pasta:** `npm run check` **não passa**: 52 ✓, 1 ✗ ("arquivos faltando: projects/exemplo-asfalto/storyboard.json" — o projeto não existe mais aqui) e depois **trava** na compatibilidade (mesmo projeto), então as verificações seguintes nem rodam. `npm run testes -- --rapido` (165 s, pico 1286 MB): **26 ✓, 1 ✗** — "celular emulado: perfil equilibrado" (o teste supõe a nuvem sem placa; aqui o celular emulado herda os 8 threads e a GPU real do PC, então a detecção escolhe equilibrado). Montagem de cenário mais lenta: cidade 2,25 s.
Medições brutas guardadas em `tests/linha-de-base/` (`medidas-v4.jsonl`, `desemp-*.json`, `testes-rapido-v4.json`; medidor de RAM: `medir.ps1`).

**Tokens (bytes):**
| medida | V4 |
|---|---|
| leitura obrigatória (AGENTE.md 7.709 + RESUMO.md 6.106) | **13.815 bytes** |
| storyboard do projeto dos 158 lotes | **79.598 bytes** (47 KB sem formatação; 158 casas = 13,5 KB; 164 placas = 19 KB; 16 "movimentos" iguais; câmeras com coordenadas = 2,9 KB) |
| storyboard por minuto de vídeo (projetos reais V4) | fim-do-ônibus 34,0 KB/158 s = 12,9 KB/min · casa-do-streamer 14,1 KB/80 s = 10,6 KB/min · 158 lotes 35,6 KB/min → **mediana 12,9 KB/min** |
| saída do `video --previa` sem problemas | 3 linhas finais + **~75 atualizações de progresso (4.480 bytes)**; no projeto dos 158 lotes **12.712 bytes** |
| saída do validador (158 lotes) | 9 linhas, 573 bytes |
| imagens abertas por rodada | a folha inteira (1 imagem com todas as cenas) |

## 3. Gargalos (em ordem de impacto)
1. **Memória das placas**: 164 texturas de ~1,5–2 MB por cena, sem cache, 2 cenas montadas → Chrome passa de 2,5 GB numa prévia 540×960. Num PC com ~3 GB livres, é o que trava.
2. **Mundo clonado em cada cena**: cada troca de cena remonta 179 objetos e 164 placas (custo de montagem e de pico de memória durante a troca).
3. **Sem instanciamento entre objetos**: 158 casas de 4 modelos viram 158 lotes; o mesmo vale para árvores/postes/placas repetidos.
4. **Tokens por elemento**: o agente descreve grades, placas e grupos item a item (≈ 25 mil tokens num único storyboard).
5. **Saída do render**: ~75 linhas de progresso a cada prévia.
6. **Ruído do GTAO**: impede provar "mesmo vídeo" por hash.

## 4. Regras (resumo das inegociáveis, como vão ser cumpridas)
- Tudo novo só liga com `"versao": 5`. Otimizações sem perda (cache de textura idêntica, carga sob demanda) podem valer para todas as versões **só se** o `comparar.mjs` mostrar imagem igual (como a V4 fez com os lotes).
- Determinismo: geradores por semente; simulações (rotinas, trânsito, física do bônus) **assadas** no carregamento com passo fixo; o player continua função pura de `t`.
- Sem IA nem internet em tempo de execução. **Nenhuma dependência nova prevista** (three.js já tem `InstancedMesh`, `mergeGeometries` e `SimplexNoise` com gerador próprio).
- Conteúdo repetitivo gerado por tabela. Item novo só conta se a miniatura passa no check (não vazio, não cinza, inteiro, apoiado, dentro do quadro) e tem custo registrado.
- Testes em cópias `projects/_teste-*`; render sempre com `--trabalhadores 1`; nunca dois Chromes pesados juntos.

## 5. Etapas, critérios de aceite e STATUS

| # | etapa | entrega principal | aceite (medido por comando) | STATUS |
|---|---|---|---|---|
| 1 | Linha de base + plano | este documento; git com commit "V4 original" | números da seção 2 | ✅ feito e aprovado |
| 2 | Tokens | geradores (`gerar`: grade, fileira, circulo, espalhar, ao_longo, pilha, prateleira; membros `casas[3]`, `casas[0..9]`, `casas.ultima`), rótulos em lote (lista, `arquivo:nomes.txt`, molde `"Casa {n}"`), grupos com uma ação (`ir_para` + formação), câmera curta (`"geral:casas"`, `"segue:guia"`, `"sobrevoo:bairro"`, `"entra:motor"`), `compactar` V5 (1 item por linha + dica de grade), saída enxuta do `video`, `render/relatorio.json`, `--detalhes`. Antes de tudo: consertar o check (fixtures de compatibilidade dentro de `tests/compat/`, sem depender de `projects/`) e congelar os hashes da expansão V4. | `_teste-v5-pais/storyboard.json` **≤ 10 KB** expandindo para os mesmos objetos/posições/placas da V4 (diferenças listadas) e `comparar.mjs` dentro do ruído; `video --previa` sem problemas **≤ 12 linhas**; V1–V4 com o mesmo hash de expansão | ✅ feito: storyboard **9.973 B** (V4 79.598; + `nomes.txt` 2.033 B) expande igual (congelado no check); `compactar --v5` automático chega a 10.254 B com expansão idêntica; `comparar` 33 quadros, pior 0,399% (ruído do GTAO, etapa 3); `video --previa` **5 linhas**; avisos do `validar` agrupados (39 → 4 linhas); 9 projetos V1–V4 com o mesmo hash; check e testes (27 ✓) passando. Consertados de passagem: câmera anti-parede caía ao bater em lote já enviado à placa; ffmpeg 9.1 caía no número da folha sem fonte |
| 3 | Desempenho | instanciamento dos membros de `gerar` (e de objetos estáticos iguais), cache/atlas de textos (texto+estilo iguais = 1 textura; resolução pela largura real), orçamento por perfil em 1 linha, teto de memória, ruído do GTAO semeado | desenhos/quadro no projeto dos 158 lotes **≤ 86 (−70%)**; pico de RAM da prévia dos 158 lotes **≤ 1,7 GB** (V4: 3,3 GB) e do exemplo-v4 **≤ 1230 MB**; quadro médio equilibrado no exemplo-v4 **≤ 757 ms**; duas execuções → **mesmo hash de imagem** | ✅ feito (medido; brutos em `tests/linha-de-base/medidas-v5.jsonl`): desenhos/quadro no projeto dos 158 lotes **67** (V4 hoje 309, −78%); prévia dos 158 lotes **1442 MB / 201 s** (V4 3347 MB / 442 s); prévia do exemplo-v4 **1227 MB** (meta 1230: folga pequena) / 141 s (V4 133 s); quadro médio equilibrado no exemplo-v4 **224 ms**; perfil alto (com oclusão) duas execuções **12/12 quadros idênticos pixel a pixel**; V5 × V4 sem oclusão: pior quadro 0,76% (visualmente igual; com oclusão a diferença é o ruído aleatório que a V4 tinha). Como: objetos iguais instanciados (corte pela câmera e pela sombra), personagens em 1 malha por material (ossos rígidos), placas com resolução pelo tamanho na tela, GTAO semeado, linha de orçamento por perfil no `video` e teto de memória JS (reabre a página; vídeo idêntico com 4 reaberturas forçadas), aviso de "muitos objetos" conta só os diferentes. Consertados: câmera da transição "continua" dependia do histórico da página (vinha da V4; mudava quadros ao usar o cache) e montava todas as cenas anteriores; textura de ossos não era liberada. Estresse dos testes: 8939 → 2012 desenhos. **Não feito:** textura única para texto+estilo iguais (com a resolução pela tela, placas repetidas já custam ~128 px cada; fica pendente). Nota: nesta máquina a V4 mede hoje 309 desenhos (não 286) e 182 ms no exemplo-v4 (não 757); metas mantidas como escritas. |
| 4 | Por dentro | `userData.partes` (nome, camada casca/estrutura/miolo, ciclo); verbos `dentro`, `rotulos` (linha-guia, entra na palavra, sem cobrir legenda), `destacar`, `funcionar`, `fluxo_interno`, `camadas`, `escala`, `comparar` (dois lados certo × errado com divisória), `passos`; 10 primeiros objetos (casa e cidade), depois até ≥ 40 | **≥ 40 objetos com partes + ciclo + receita**, cada miniatura passa no check e tem custo; teste de rótulo: nenhum cobre a legenda nem outro rótulo | ✅ feito: **40 objetos** por dentro (14 casa, 9 cidade, 8 máquinas, 9 corpo humano), todos com 3+ partes, roteiro, ciclo e fluxo; `npm run check` confere cada um (partes não vazias, roteiro, ciclo sem NaN e sem "explodir" o objeto, fluxos dentro, receita `por_dentro` sem aviso): **40/40**; custo no catálogo (33 médio, 4 baixo, 3 alto; 892 a 37.276 triângulos); galeria `catalog/galeria/pordentro.jpg` mostra o miolo dos 40. Teste `npm run testes -- rotulos`: 6 objetos com mais partes, 36 quadros em 270×480 e 540×960, até 6 rótulos — **nenhum cobre outro nem a legenda nem sai da tela**. Check e testes (31 ✓) passando; 9 projetos V1–V4 com o mesmo hash de expansão. Consertados: rótulos largos cruzavam a coluna do outro lado (largura máx. 44%, fonte medida reaproveitada a cada quadro); altura da legenda lida uma vez (agora a posição base fixa). Validador não conta rótulos de partes nem a vinheta como "elementos demais". `catalogo ver` mostra partes, roteiro e uso. Limites: objeto largo (rua, metrô) fica pequeno no quadro vertical; `fluxo_interno` segue a posição/giro/escala iniciais do objeto. |
| 5 | Inspetor | checagens por projeção 3D no `--conferir` (principal no quadro e inteiro, rosto de quem fala de frente, texto sobre a legenda, flutuando/atravessando, câmera dentro de objeto, cena parada, objeto citado ausente); `render/inspecao.json`; `folha-problemas.jpg` só com as suspeitas; `--corrigir` mecânico | projeto de teste com 7 defeitos plantados → **7 detectados**; projeto limpo → **0 imagens** a abrir | ✅ feito: teste `npm run testes -- inspetor`: 7 defeitos plantados (principal fora, de costas, texto sobre a legenda, flutuando, câmera dentro da casa, cena parada, objeto citado ausente) → **7 detectados, 0 a mais**; `--corrigir` conserta os 4 mecânicos (câmera, ângulo/giro, texto, chão) e sobram só as cenas 5–7; projeto limpo (cópia do exemplo-v4, 10 cenas) → **0 imagens** para abrir. Cópias de projetos reais: exemplo-v4, exemplo-casa e corpo → 0 imagens; dia-e-noite 1 e país 3 (suspeitas reais: texto no topo, tela uniforme, cena parada, guia de lado). `npm run video` roda o inspetor com `--corrigir`, confere de novo e diz "abra só folha-problemas.jpg (N)" ou "0 imagens". Check e testes (33 ✓) passando. Calibrado: caixa no espaço do objeto (casa girando não vira "cortada"), sem checar enquadramento durante transição contínua, nuvens ignoradas na cena parada, "citado" só em cena sem objetos próprios e contando o cenário. |
| 6 | Mais conteúdo | famílias paramétricas (casa, prédio, loja, carro, móvel, rocha — contam como variantes); `catalog/faltas.json` a partir das narrações reais; presets por tabela (corpos, cadeirante, muleta, uniformes brasileiros, clima); `"elenco"` no canal.json; animações de mexer em partes/apresentador; animais em grupo | objetos **≥ 1000** · personagens **≥ 200** · animações **≥ 220** · animais **≥ 110** · cenários **≥ 60** (contados por `contar.mjs`, só itens com miniatura aprovada) | ✅ `aprovar.mjs`: 453 miniaturas conferidas, 0 reprovadas; `contar.mjs`: objetos 1011 · personagens 201 · animações 222 · animais 110 · cenários 60 (metas atingidas); `faltas.mjs`: 7 narrações, 233 candidatos; galeria 1522 cartões; leitura obrigatória 13.997 B; check ok; testes 33 ✓ |
| 7 | Mundo vivo | rotinas assadas (casa → ponto → trabalho, filas, pares conversando, crianças brincando, vendedor), ônibus no ponto, pedestre na faixa, reação a eventos (olhar/fugir/aplaudir), ambiente (vento, folhas, poças, pássaros, fumaça, luzes à noite, som ambiente por cenário com os LOOPS de `tools/som`), LOD em 3 níveis (impostor) | quadro médio no exemplo-v4 continua **≤ 757 ms**; nada no assunto nem no corredor da câmera (teste automático); render repetível (mesmo hash) | ✅ `npm run desempenho` (cópia do exemplo-v4): quadro médio 189,4 ms (≤ 757); mesmo hash em duas rodadas (20 quadros); check: LOD 3 níveis, rotinas/filas/reação determinísticas, sem invadir sujeito/corredor |
| 8 | Diretor V5 e entrega | diretor entende "por dentro / como funciona / camada / partes"; esboço V5 já preenchido (cenário, objetos citados, câmera, receita; `nota` intocada); `projects/exemplo-v5` (~45 s, descarga por dentro); AGENTE.md seção "4c. V5" (seção 7 preservada), RESUMO por famílias, `npm run ajuda -- v5 geradores rotulos grupos por_dentro inspetor`, galeria, `npm run catalog`, 5.0.0, VERSAO.txt, PROMPT.md, `RELATORIO-V5.md` | leitura obrigatória **≤ 14 KB**; storyboard por minuto no exemplo-v5 e no `_teste-v5-pais` **≤ 5,2 KB/min (−60%)**; check + testes passando | ✅ `exemplo-v5`: 45,6 s, 2.654 B (3,41 KB/min), prévia com 0 imagens para abrir; diretor abre o objeto do mundo em vez de duplicar (check); AGENTE 4c; ajuda V5; 5.0.0; RELATORIO-V5; check ok; testes 33 ✓ |
| 9 | Bônus: ação e consequência | física assada simples (caixas/esferas, gravidade, quique, atrito, tombar, desmoronar), falhas prontas (quebrar, desabar, vazar, curto-circuito, murchar), bloco `tentativas`, interação mão–objeto (IK de 2 ossos) | só se 1–8 passaram; mesmo hash em duas execuções; pés sem deslizar (check) | ⏭️ pulada por instrução do criador |

## 6. Metas de aceite (V4 medida aqui → meta V5)
| métrica | V4 (medido) | meta V5 |
|---|---|---|
| leitura obrigatória | 13.815 bytes | ≤ 14 KB |
| storyboard do projeto dos 158 lotes | 79.598 bytes | ≤ 10 KB, mesmo vídeo |
| storyboard por minuto (mediana dos projetos reais) | 12,9 KB/min | ≤ 5,2 KB/min (−60%) |
| saída de `video --previa` sem problemas | ~78 linhas / 4,5 KB | ≤ 12 linhas |
| imagens abertas por rodada | 1 folha inteira | 0 se o inspetor passar |
| objetos / com partes "por dentro" | 673 / 0 | ≥ 1000 / ≥ 40 |
| personagens / animações / animais / cenários | 127 / 155 / 82 / 46 | ≥ 200 / ≥ 220 / ≥ 110 / ≥ 60 |
| desenhos por quadro, projeto dos 158 lotes (equilibrado) | 286 | ≤ 86 (−70%) |
| quadro médio no equilibrado (exemplo-v4, 540×960) | 757 ms | ≤ 757 ms |
| pico de RAM da prévia (`--trabalhadores 1`) | exemplo-v4 1230 MB · 158 lotes 3347 MB | ≤ V4 em ambos; 158 lotes ≤ 1,7 GB (cabe nos ~3 GB livres com folga) |
| pico de RAM do final | exemplo-v4 2095 MB · 158 lotes 3449 MB (trecho) | ≤ V4 em ambos |
| ruído entre execuções (perfil alto) | 0,43–0,57% | 0 (mesmo hash) |
| `npm run check` / `npm run testes` | check: 52 ✓ + 1 ✗ + trava · testes rápidos: 26 ✓ + 1 ✗ | tudo passando + verificações V5 (os 2 testes quebrados consertados na etapa 2) |

## 7. Riscos e limites conhecidos (antes de começar)
- **Volume da etapa 6** (+327 objetos, +73 personagens, +65 animações, +28 animais, +14 cenários com miniatura aprovada) é o maior trabalho da V5 e vai levar várias sessões; o que não passar no check fica fora da contagem e vai para o relatório como pendente.
- "Mesmo vídeo" na prova de tokens: conferido que as 156 casas são **duas grades exatas** (2 fileiras × 34 com passo 5 e 2 × 44, 4 modelos alternados, giro 0/180 por fileira, escala 0,5) — o gerador reproduz sem perda. As 23 peças soltas (ruas, placas, árvores, terrenos, 2 casas "yt") continuam escritas à mão e entram na conta dos 10 KB.
- `comparar` com tela dividida de verdade (duas câmeras) exige mexer no pós-processamento; a V5 faz "dois lados no mesmo mundo + divisória", mais barato e compatível com o render por pedaços.
- A placa de vídeo do criador é integrada (UHD 620): os números de desenho valem para ela; outras placas vão variar.
