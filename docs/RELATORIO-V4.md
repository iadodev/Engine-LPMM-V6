# Relatório da V4 — MundoModelado (expansão e desempenho)

> Números **contados pelo código** (`node tools/contar.mjs`) e **medidos** (`npm run testes`, `npm run desempenho`, `node tools/comparar.mjs`).
> Ambiente de medição: máquina na nuvem, 4 núcleos, **sem placa de vídeo** (Chromium com SwiftShader, que desenha na CPU).
> O "celular" foi **emulado** (tela 390×700 ou 540×960, toque, agente de usuário Android, CPU 4× mais lenta). **Nenhum teste foi feito em celular ou PC com placa de vídeo reais.**

## 1. Resumo
- Tudo novo liga com `"versao": 4` (o `npm run esboco` já cria assim). Projetos V1–V3 continuam saindo iguais.
- Leitura obrigatória do agente (AGENTE.md + RESUMO.md no kit empacotado): **13.969 bytes ≈ 13,6 KiB** (V3: 14.054 bytes ≈ 13,7 KiB), mesmo com o catálogo 2,3× maior.
- `npm run check`: 57 verificações, todas passando. `npm run testes`: resultados na seção 6.

## 2. O que mudou, em números (V3 → V4)
| recurso | V3 | V4 | novos |
|---|---|---|---|
| personagens prontos | 50 | **127** | +77 (22 categorias: crianças, adolescentes, adultos, idosos, professores, saúde, ciência, engenharia, escritório, construção, trabalhadores, agricultores, mecânicos, cozinheiros, comerciantes, policiais, bombeiros, entregadores, transporte, passageiros, turistas, atletas) |
| gerador de pessoas | idade, gênero, profissão | + **20 profissões** e **8 contextos** (casual, praia, frio, escritório, escola, esporte, festa, viagem) | 400 sorteios → 398 combinações diferentes |
| peças de roupa | camiseta (manga curta/longa) | **11 tipos** de parte de cima, **6 calçados**, **21 acessórios**, **+11 penteados**, **+12 chapéus** (23 no total), **69 itens de mão** | — |
| animações | 61 | **155** | +94: locomoção 11, básicas 13, interações 26, profissões 15, cotidiano 12, emoção 1, **combinações 16** |
| expressões (nomes aceitos) | 26 | **69** | 15 expressões novas + apelidos em português (substantivos e adjetivos) |
| objetos | 291 (19 categorias) | **673** (23 categorias) | +382: vegetação 74, alimentos 65, casa por dentro +40, transporte +31, ferramentas 22, natureza +24, urbano 19, obra +18, tecnologia +17… |
| animais | 36 | **82** | +46 (terrestres, aves, aquáticos e insetos) com andar, pastar/comer, descansar, voar, nadar |
| espécies de plantas (sistema de vegetação) | 21 | **76** | +55, 3 formas cada, crescimento de muda a adulta, vento em shader, plantio automático por bioma |
| cenários | 29 | **46** | +17 novos; 5 antigos ganharam versão V4 (industrial, deserto, montanhas, polar, fundo do mar) |
| perfis de desempenho | — | **4** (economico, equilibrado, alto, ultra) + `auto` | — |
| receitas | 47 | 47 | — |

**Os 28 cenários pedidos:** 16 novos (centro, bairro, comunidade, rua_comercial, shopping, escola, universidade, biblioteca, aeroporto, estacao_trem, porto, plantacao, floresta_temperada, savana, fundo_rio, estacao_espacial) + auditório (extra); 4 refeitos (deserto, montanhas, polar, fundo_do_mar); 8 já existiam (supermercado, hospital, restaurante, fábrica, fazenda, selva = floresta tropical, espaço, laboratório). Todos com variação (`"variacao": 0..3`).

**Os 27 animais citados no pedido** existem (5 raças novas de cachorro; cabras, bois e águias são novos).

## 3. Sistemas novos
- **Diretor de cena** (`engine/diretor.js`): regras locais, sem IA e sem internet. Completa só o que a cena não tem: objetos citados na fala (entram ao lado do narrador na hora da palavra, pelo tamanho), gestos por verbos, emoção (rosto + postura, sem tirar a boca da fala), câmera e transição. O validador mostra o que ele fez.
- **Detalhamento automático** (`engine/detalhes.js`): objetos secundários, vegetação rasteira e luz noturna por tipo de cenário, com intensidade `0..1.5`; respeita a composição (nada perto do assunto, no corredor da câmera nem na frente dele) e some à distância (LOD).
- **Desempenho** (`engine/desempenho.js`, `engine/lotes.js`): perfis, detecção do aparelho, carga e descarte de cenas sob demanda, descarte de cenários antigos (LRU), poda do cache de peças, fusão de peças paradas em lotes (com placa de vídeo), instanciamento (nuvens, plantas, figurantes), LOD de detalhes, partículas e população escaladas pelo perfil, gerenciador adaptativo (FPS → 6 degraus de redução) com painel ⚙ e controle manual.
- **Qualidade visual** (configurável): bloom calibrado (não estoura interiores claros), profundidade de campo no ultra (`"visual": {"profundidade": true}`), sombras por perfil, luz de poste e janelas à noite.
- **Lip-sync V4** (`engine/labios.js`): visemas suaves, fecha nas pausas, não treme em palavras curtas.
- **Galeria** (`catalog/galeria.html`): 1029 cartões (673 objetos, 127 personagens, 46 cenários, 155 animações, 28 expressões) com imagem, descrição, animações, parâmetros, exemplo, compatibilidade e custo; busca e filtros por tipo, categoria, custo e "só novidades".
- **Catálogo** (`npm run catalogo`): `lista personagens <categoria>`, `lista animacoes <grupo>`, `lista pecas`, `lista expressoes`, `lista cenarios`, `ver perfis`, custo por objeto (malhas, triângulos, desenhos).

## 4. Compatibilidade com projetos antigos
- Tudo novo é condicionado a `"versao": 4` (ou opção explícita). `pessoaAleatoria`, `bocaNaFala`, fundos e assets antigos não mudaram.
- **Expansão do storyboard:** 5 projetos antigos (vitrine, vitrine-v3, dia-e-noite, exemplo-casa, exemplo-asfalto) geram exatamente o mesmo storyboard expandido da V3 (hash conferido no `npm run check`).
- **Imagem:** comparação quadro a quadro com a V3 original (`node tools/comparar.mjs projects/<nome> --raizB <kit-v3>`):

| projeto | quadros | pior quadro V4 × V3 | mesmo quadro V3 × V3 (ruído da própria V3) |
|---|---|---|---|
| vitrine-v3 | 11 | 0,367% dos pixels | 0,385% |
| dia-e-noite | 14 | 0,393% | 0,410% |
| exemplo-casa | 8 | 0,637% | 0,689% |

  A V3 não é 100% repetível (duas execuções dela mesma diferem ~0,4–0,7% dos pixels); a V4 fica dentro desse ruído.
- Otimizações sem perda (carga sob demanda, lotes, poda do cache) foram conferidas com a cena montada, liberada e montada de novo: **mesmo hash de imagem**.

## 5. Bugs encontrados e corrigidos durante a V4
1. **Vazamento de memória em vídeos longos** (já existia na V3, que guardava tudo): o cache de peças usa as medidas como chave, e cada figurante tem medidas sorteadas → o cache crescia sem fim; além disso, cenas liberadas continuavam presas na memória. Agora a cena liberada volta a ser só o esboço e o cache é podado. Em 36 cenas: memória JS 64 → 87 → 111 MB **antes**; 29 → 31 → 32 MB **depois**; geometrias na GPU estáveis (~400).
2. **Regressão em interiores V3** (o tamanho do cômodo ligava a vida em projetos antigos; 7% dos pixels diferentes) → corrigida.
3. **Bloom estourava interiores claros** (já na V3 em "alta") → limiar novo só na V4.
4. **Lotes sem placa de vídeo** não aceleravam e aumentavam a memória → arrays liberados após o envio; lotes ligam sozinhos só com placa.
5. **Ciclo de importação** (vegetação ↔ assets) quebrava o carregamento → corrigido.
6. **Pés afundando/deslizando** nas marchas novas (walk_fast, march, walk_happy) → recalibradas; o check mede pés e deslize.
7. **Comida e insetos invisíveis** (menores que o plano próximo da câmera) → escala de exibição automática.
8. **Material compartilhado alterado** por um asset (afetava outros) → removido.
9. **Cenários:** câmera dentro do terminal do aeroporto, morro cobrindo casas na comunidade, poste na frente no porto, chão cinza no polar, câmera dentro da montanha → layouts corrigidos.
10. **"Industrial" quase vazio** (galpões a 90 m, herdado da V3) → versão V4 com galpões, tubulação, chaminés com fumaça, contêineres e caminhões.
11. **Diretor:** câmera enquadrava objetos pequenos demais e o narrador ficava de costas na transição contínua → objetos ao lado do narrador pelo tamanho, câmera mira o narrador, vira para a câmera depois de ~1 s.
12. **Empacotamento:** o kit recebido não tinha os marcadores `<!-- ALVO -->` → o zip do computador sairia com as instruções do celular. Restaurados.

## 6. Testes e desempenho medidos
Tudo abaixo foi medido na nuvem sem placa de vídeo (SwiftShader), 540×960 salvo indicação. Variação entre execuções: a **mesma V3** mediu 683 ms/quadro na vitrine-v3 no início do projeto e 851 ms nesta bateria — compare números da mesma tabela, não entre tabelas.

### 6.1 Bateria `npm run testes` (todos passaram)
| grupo | resultado |
|---|---|
| detecção do aparelho (6 casos simulados) | PC com placa → alto · notebook simples → equilibrado · nuvem sem placa → econômico · celular topo → equilibrado · celular de entrada → econômico · iPhone → econômico |
| 46 cenários (V4, 270×480) | nenhum vazio (mín. 650 cores e 75 desenhos por quadro), nenhum erro no console; montagem média 92 ms (mais lento: cidade 460 ms) |
| memória (24 cenas, 12 cenários, ida e volta) | no máximo 2 cenas montadas ao mesmo tempo; memória JS 28,8 MB na cena 12 → 30 MB na cena 24; pico **35,6 MB** (tudo carregado como na V3: **95,1 MB**); cena liberada e remontada sai com o mesmo hash de imagem |
| ajuste automático (FPS simulado) | FPS baixo → desce os 6 degraus (até resolução 60%); FPS alto → volta ao perfil completo; nível manual fica fixo |
| celular emulado (390×700) | perfil `auto` escolhe econômico; botões ≥ 44 px; abre em 3,5 s; **122 ms por quadro (~8 FPS)** — otimista, ver limitações |
| `npm run check` | 57 verificações (personagens, poses, pés, animações, expressões, 76 espécies × 3 formas, assets, receitas, diretor, compatibilidade, som, Studio) |

### 6.2 Perfis (projeto `exemplo-v4`: 10 cenas, 46 s, 16 quadros espalhados)
| perfil | quadro médio | p95 | desenhos/quadro | triângulos/quadro | carga | memória JS |
|---|---|---|---|---|---|---|
| econômico | **303 ms** | 989 ms | 301 | 58 mil | 2,2 s | 26,1 MB |
| equilibrado | 539 ms | 1306 ms | 318 | 61 mil | 2,7 s | 27,4 MB |
| alto | 786 ms | 1733 ms | 651 | 125 mil | 3,2 s | 28,0 MB |
| ultra | 1240 ms | 2188 ms | 985 | 191 mil | 3,8 s | 28,3 MB |
| econômico, celular emulado | 417 ms | 1365 ms | 301 | 58 mil | 1,6 s | 26,1 MB |
O p95 inclui os quadros em que uma cena nova é montada. Do ultra ao econômico: 4× mais rápido, 3,3× menos desenhos.

### 6.3 Estresse (cidade + fazenda com chuva, 24 personagens, multidão de 60, 50 objetos, vida 150%; só recursos da V3)
| caso | quadro médio | p95 | desenhos/quadro | triângulos/quadro | memória JS | carga |
|---|---|---|---|---|---|---|
| V3 original | 1694 ms | 1819 ms | 13.931 | 2,87 mi | 51,1 MB | 5,3 s |
| V4 com o projeto V3 | 1682 ms | 1845 ms | 13.931 | 2,87 mi | 55,8 MB | 5,3 s |
| V4 alto (detalhe 1) | 1780 ms | 2736 ms | 14.060 | 2,92 mi | 58,1 MB | 5,6 s |
| V4 alto + lotes | 1755 ms | 3102 ms | **9.004 (−36%)** | 3,04 mi | 64,0 MB | 6,3 s |
| V4 econômico | **673 ms (−60%)** | 802 ms | 6.882 (−51%) | 1,41 mi | 55,1 MB | 3,6 s |
| V4 econômico, celular emulado | 933 ms | 1331 ms | 6.882 | 1,41 mi | 55,1 MB | 5,7 s |
- Lotes cortam 36% dos desenhos, mas **sem placa de vídeo o tempo não muda** (o SwiftShader gasta com pixels, não com chamadas); por isso ficam ligados só quando há placa. Com peças juntas, o descarte do que está fora da tela fica menos preciso (+4% de triângulos).

### 6.4 Projetos antigos (mesmo storyboard, V3 × V4, mesma bateria)
| projeto | quadro médio | desenhos/quadro | malhas na memória | memória JS | carga |
|---|---|---|---|---|---|
| vitrine-v3 | 851 → 910 ms | 1049 = 1049 | 6895 → 1914 (−72%) | 56,8 → 29,5 MB (−48%) | 3,9 → 4,2 s |
| dia-e-noite | 779 → 824 ms | 548 = 548 | 6043 → 614 (−90%) | 49,7 → 23,5 MB (−53%) | 2,9 → 2,8 s |
| exemplo-casa | 579 → 572 ms | 349 = 349 | 1109 → 307 (−72%) | 15,2 → 13,4 MB (−12%) | 3,3 → 3,4 s |
- O desenho é idêntico (mesmos desenhos e triângulos). A V4 monta cada cena quando ela aparece, então esse custo sai da abertura e entra no 1º quadro da cena: o quadro médio variou de −1% a +7%, dentro da variação entre execuções (com tudo montado no início, a vitrine-v3 mediu 880 ms na V4). Em troca, metade da memória — o que importa em vídeos longos e no celular.

## 7. Limitações (honestas)
- **Sem aparelhos reais:** nenhum número vem de celular ou PC com placa de vídeo. Sem placa, a GPU é emulada na CPU (SwiftShader). No celular emulado, a lentidão de CPU 4× afeta o JavaScript, mas o desenho (SwiftShader, em outro processo) não é desacelerado: os tempos de quadro do "celular" são otimistas.
- **Lotes** (menos chamadas de desenho) foram medidos só por contagem de desenhos; o ganho de tempo depende de placa de vídeo real, que não havia.
- **iPhone** não informa a memória ao navegador: a detecção escolhe "economico" por segurança (o ajuste automático sobe/desce a qualidade conforme o FPS).
- O **diretor** usa palavras-chave: pode errar (ex.: "planta" do pé × planta da casa). O que for escrito à mão sempre vence; `"diretor": false` desliga.
- Estilo low-poly de propósito: expressões e animais são estilizados; animais têm ciclos procedurais simples (andar, comer, descansar, voar, nadar), sem interação física entre eles.
- A V3 não é totalmente determinística (ruído de ~0,4–0,7% dos pixels entre execuções); isso continua na V4.
- A galeria mostra um quadro por animação (pose no meio do movimento), não o movimento inteiro.
