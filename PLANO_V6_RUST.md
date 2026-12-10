# Plano da V6 Rust — rodada 2 (baseada nas referências)

> Base: kit 5.1.0 (commit `3352ca3`). Referências: `REFERENCIAS_V6.md`. Rodada 1: `RELATORIO_EVOLUCAO.md`.
> "V6 Rust" **não** abandona o motor JS: tudo novo tem de sair igual (ou documentado como diferente) nos dois motores.
> Legenda: ✅ concluído e testado · 🧪 sem teste · 🔶 parcial · 📋 planejado · ⛔ bloqueado.

## 1. Auditoria (o que foi conferido no código, não só nos documentos)
- Rodada 1 conferida em `RELATORIO_EVOLUCAO.md`:
  - `npm run check` e `npm run testes` passam;
  - física, céu, horizonte e nuvens têm teste próprio;
  - JS×Rust "PERTO" nas demos.
- **Arquitetura que importa para a V6**
  - Tudo é função pura do tempo `t`. A cena é montada mais de uma vez (sob demanda, em partes, transição).
  - O exportador (`tools/exportar-cena.mjs`) roda o mesmo `cena.js`/`fundos.js` no Node e grava as matrizes quadro a quadro. O Rust desenha esse pacote.
  - O Rust só desenha `MeshStandardMaterial` e `MeshBasicMaterial` (com `vertexColors`) e `InstancedMesh`. Ignora Points, Sprite e ShaderMaterial (exceto o domo).
  - Ignora também `onBeforeCompile`, e é por isso que hoje o vento das plantas não aparece no Rust.
  - A camada 2D (legendas, rótulos, efeitos de tela) é exportada do DOM e desenhada pelo Rust.
- **Tempo visual:** `engine/efeitos.js: tempoVisual()` já remapeia o tempo (câmera lenta, acelerado, congelar). A câmera segue o tempo visual. É o lugar natural do **rebobinar**.
- **Gate de versão:** visual novo liga só com `"versao": 6`. V1–V5 ficam idênticos (o `check` confere a expansão V1–V4 por hash).
  O validador hoje aceita 1–5 (`tools/validar.mjs:124`). O esboço cria V5 (`tools/esboco.mjs:59`). O coordenador passa os dois para 6 na integração.

## 2. Linha de base (V5.1, antes da V6)
Medida em 2026-12-08: `verificacao/v6/base-*`.
- `npm run check`: 1 falha, a do tempo da física (308 ms > 200 com o PC ocupado; parado dá 90–111 ms).
  Corrigido antes da V6: o teste agora mede o melhor de 3 rodadas (80 ms).
- `npm run testes -- antigos estresse memoria --rapido`: 12/12.
- `npm run desempenho` (perfil equilibrado):

| Demo | Desenhos/quadro | Triângulos/quadro | Quadro médio | p95 |
|---|---|---|---|---|
| demo-horizonte | 480 | 347.177 | 23,4 ms | 66,3 ms |
| demo-cidade | 200 | 216.375 | 34,2 ms | 159,8 ms |
| demo-fisica | 260 | 205.886 | 31,8 ms | 121,3 ms |

- `cargo test`: 42/42 (`base-cargo.txt`).

## 3. Equipe e posse de arquivos (cada agente numa worktree Git isolada; o coordenador revisa e junta)
| Agente | Recursos | Pode modificar (só isto) |
|---|---|---|
| A1 Coordenador | plano, integração, validador, ajuda, check, esboço V6, docs, demos finais | `tools/validar.mjs`, `tools/ajuda.mjs`, `tools/check.mjs`, `tools/esboco.mjs`, `docs/`, `AGENTE.md`, `*.md` da raiz |
| A2 Ambientes | V6.1 chão em corte · V6.2 fundo povoado · V6.3 raios de sol | `engine/fundos.js`, `engine/terreno.js` (novo), linha `fundos.aplicar(...)` e linha `const chave = JSON.stringify(...)` em `engine/player.js` e `tools/exportar-cena.mjs`, `tests/v6/ambiente.mjs`, `projects/demo-ambiente/` |
| A3 Vegetação | V6.4 vento com rajadas · V6.5 bosques e variação | `engine/vegetacao.js`, `engine/especies_v4.js`, `engine/detalhes.js`, `tests/v6/vegetacao.mjs`, `projects/demo-vegetacao/` |
| A4 Personagens | V6.6 pés sem deslizar · V6.7 desvio entre pedestres · V6.8 plateia instanciada | `assets/animations/*`, `engine/vida.js`, `engine/cena.js` (só `criarMultidao` e a parte de andar da pose), `assets/scenery/v6_plateia.js` (novo) + 1 linha em `assets/scenery/index.js`, `tests/v6/personagens.mjs`, `projects/demo-personagens/` |
| A5 Física | V6.9 caixa×caixa e pilha estável · V6.10 escombros · V6.11 personagem empurra · V6.12 física entre cenas | `engine/fisica.js`, `engine/cena.js` (menos `criarMultidao` e a pose de andar), `engine/receitas.js`, `tests/v6/fisica.mjs`, `projects/demo-fisica-v6/` |
| A6 Iluminação, materiais e efeitos | V6.13 rebobinar · V6.14 vidro com reflexo · V6.15 cone de luz à noite | `engine/efeitos.js`, `tools/camada2d.mjs` (réplica sem DOM para o Rust), `engine/palco.js`, `engine/sobreposicao.js`, `engine/player.css`, `tools/som/*`, `assets/scenery/v4_cidade.js`, `assets/scenery/buildings.js`, `tests/v6/efeitos.mjs`, `projects/demo-rebobinar/`, `projects/demo-iluminacao/` |
| A7 Desempenho, QA e paridade Rust | V6.16 menos desenhos no campo · V6.17 estrelas e neve no Rust · V6.18 vento no Rust | `rust/src/*`, `tools/exportar-cena.mjs` (menos as 2 linhas do A2), `engine/lotes.js`, `engine/mundos.js`, `engine/mundos_v4.js`, `tests/v6/desempenho.mjs` |

Regras:
- Nenhum agente faz commit nem edita arquivo de outro.
- Campo novo do storyboard é relatado ao coordenador, que integra no validador e na ajuda.
- Só o A7 compila Rust. Os outros usam o exe da pasta principal (`MM_RENDER_RUST`).
- No máximo 1 prévia Rust por vez, sempre `--trabalhadores 1`.
- Ninguém roda Chrome; o coordenador roda testes no navegador e a comparação JS×Rust.

## 4. Funcionalidades (14 campos cada, na forma curta)

### V6.13 Rebobinar — prioridade máxima (A6)
1. **Problema:** o canal conta "erro → nova tentativa", mas o kit não tem como desfazer o erro na tela.
2. **Resultado:** no fim da cena do erro, entra `{"tipo":"rebobinar","de":"-1.4","velocidade":3}`:
   - a cena volta para trás no tempo (objetos, personagens, física e câmera);
   - preto e branco, listras horizontais de fita e "◀◀";
   - a cor volta perto do fim; som de fita rebobinando.
3. **Referência:** v4 (123–125 s), v7 (37–39 s), v1, v6.
4. **Arquitetura:** `tempoVisual()` ganha o tipo `rebobinar`: tv = de − (t − de)·velocidade, preso em ≥ início da cena.
   Listras e ícone entram na camada 2D (`sobreposicao.js`/CSS), que o Rust já desenha. O cinza reaproveita o `pretoebranco`.
5. **Sistemas:** efeitos, sobreposição, som. 6. **Arquivos:** `engine/efeitos.js`, `engine/sobreposicao.js`, `engine/player.css`, `tools/som/*`.
7. **Novos módulos:** nenhum. 8. **Dependências:** nenhuma.
9. **Motores:** o tempo é o mesmo nos dois (o exportador chama `tempoVisual`); conferir se o filtro cinza é exportado para o Rust.
10. **Otimização:** custo zero de GPU; a física já é amostrada por t, então voltar no tempo é só ler outra amostra.
11. **Testes:** tv(t) decrescente dentro do efeito e contínuo nas bordas; quadro no tempo visual X igual ao quadro normal em X (hash de matrizes).
12. **Aceite:** demo-rebobinar renderiza nos dois motores; JS×Rust "PERTO"; a terra ou a caixa volta à posição inicial.
13. **Riscos:** áudio de fala continua em tempo real (desejado). 14. **Dificuldade:** baixa.

### V6.1 Chão em corte com camadas de solo (A2)
1. **Problema:** canos, fundações e porões não têm onde aparecer; o `corte_terreno` é um bloco solto.
2. **Resultado:** `"ambiente": {"corte": {"eixo":"z","em":2,"camadas":["grama","terra","argila","areia","rocha"],"profundidade":6}}`. O mundo vira uma fatia:
   - a parte da frente do chão some;
   - a face cortada mostra as camadas com pedrinhas;
   - objetos com y < 0 (canos, estacas, porão) ficam visíveis.
3. **Referência:** v1, v7, v6, v2. 4. **Arquitetura:** `engine/terreno.js` gera a placa do chão com espessura, a face de corte em faixas com cor por vértice
   e as pedrinhas instanciadas. O chão infinito some atrás do corte. Só material padrão.
5–7. `engine/fundos.js` chama `terreno.js`. 9. **Motores:** malhas padrão, desenha igual. 10. **Otimização:** 1 malha + 1 instanciada (≤ 2 desenhos, ≤ 4 mil triângulos).
11. **Testes:** fatia some em V5; camadas na ordem; 0 vértice abaixo da profundidade. 12. **Aceite:** demo-ambiente com cano e estaca visíveis sob a casa.
13. **Riscos:** vida e personagens andando por cima do buraco (o corte só remove a parte da frente, onde ninguém anda). 14. **Dificuldade:** média.

### V6.2 Fundo povoado (A2)
- Morros médios (r 120–300 m) com **casas** (bairro), **prédios** (cidade) ou **pinheiros** (campo, montanha), escolhidos pelo cenário. É uma InstancedMesh por tipo,
  com cor por instância e semente fixa. `"ambiente": {"povoado": false|0..1}`. Referência: v2, v3, v6.
- **Custo:** ≤ 4 desenhos e ≤ 40 mil triângulos no perfil alto; no econômico, metade das instâncias.
- **Aceite:**
  - nada a menos de 100 m da câmera, para não tapar quem explica;
  - prévia mostra os morros cheios;
  - JS×Rust "PERTO".

### V6.3 Raios de sol (A2)
- Leque de raios (malha `MeshBasicMaterial` transparente com cor por vértice) em volta do disco do sol, girando devagar por t. Só na V6, só de dia ou à tarde, com o sol visível.
- Referência: v5 (57 s). **Custo:** 1 desenho. **Aceite:** aparece no demo-ambiente e no Rust.

### V6.4 Vento com rajadas (A3)
- O vento deixa de ser igual em todo lugar: uma rajada atravessa o campo, deslocamento = f(posição, t). A fórmula fica numa função só, documentada para o A7 portar ao Rust.
- **Aceite:** as plantas balançam fora de fase pela posição, e os mesmos t dão os mesmos vértices.

### V6.5 Bosques e variação (A3)
- Vegetação em manchas (bosques) em vez de espalhada por igual; variação de escala, cor e giro por instância; grama mais densa perto da câmera (LOD).
- Referência: v6 e v2. **Custo:** ≤ +2 desenhos. **Aceite:** demo-vegetacao.

### V6.6 Pés sem deslizar (A4)
- Na caminhada, o pé de apoio fica parado no chão: passo casado com a velocidade real do trajeto, e IK simples de perna (2 ossos) só no pé de apoio.
- **Aceite:** deslize do pé de apoio < 2 cm por passo, medido no teste a partir das matrizes dos ossos.

### V6.7 Desvio entre pedestres (A4)
- Separação local entre pedestres da vida, determinística: o desvio lateral sai da posição dos vizinhos no mesmo t.
- **Aceite:** 0 pares a menos de 0,4 m em 600 quadros do demo-personagens.

### V6.8 Plateia instanciada (A4)
- Asset `arquibancada` (degraus) com torcida instanciada: corpo simples, 2 cores de time e balanço leve.
- No Rust, a matriz por quadro pesa no pacote, então o balanço é de baixa frequência ou só no JS (decidir e documentar).
- Referência: v5. **Custo:** ≤ 3 desenhos para 2 mil pessoas. **Aceite:** demo-personagens.

### V6.9–V6.12 Física 2 (A5)
- **V6.9:** caixa×caixa de verdade (separação por eixos, contato por cantos e arestas): pilha de 5 caixas fica de pé.
- **V6.10:** `"quebrar": {"em": "+1", "pedacos": 12}` (ou receita `desmoronar`): o objeto some e vira pedaços com física. Referência: v6 e v7.
- **V6.11:** personagem como obstáculo que se mexe (caixa no corpo e nas mãos): empurra caixas e bolas.
- **V6.12:** objeto em `mundo` ou com `permanece` continua da pose final da cena anterior.
- **Aceite:**
  - pilha de 5 caixas parada sem tremer (< 1 mm/s depois de 1 s);
  - 12 pedaços sem atravessar o chão;
  - continuidade entre cenas com erro < 1 mm;
  - o teste de determinismo da rodada 1 continua valendo.

### V6.14 Vidro com reflexo (A6)
- Vidro das fachadas e janelas reflete o céu (env map do palco no JS). O Rust desenha pelo menos o tom equivalente. Só V6. Referência: v3.
- **Aceite:** JS×Rust "PERTO" na demo-iluminacao. Se o reflexo não couber no Rust, documentar a diferença.

### V6.15 Cone de luz à noite (A6)
- Postes, holofotes e faróis ganham um cone transparente (`MeshBasicMaterial`, aditivo se o Rust aceitar; senão transparente comum) e um disco claro no chão.
  Só V6, só à noite. Referência: v2 (151 s).

### V6.16–V6.18 Desempenho e paridade (A7)
- **V6.16:** o campo V5 desenha cerca de 480 vezes por quadro. Achar quem desenha (por nome de malha) e instanciar ou fundir as malhas, sem mudar a imagem.
  Meta: ≤ 250 no equilibrado.
- **V6.17:** estrelas e neve no Rust (Points viram quads instanciados no exportador ou no Rust).
- **V6.18:** vento no Rust, com a fórmula nova do A3 portada para WGSL.
- **Aceite:**
  - contagem de desenhos medida antes e depois;
  - JS×Rust no campo à noite (estrelas) e com vento;
  - `cargo test` passa.

## 5. Ordem e dependências
- Começam juntos: A2, A3, A4, A5 e A6. O A7 começa pela V6.16 e V6.17.
- A V6.18 (vento no Rust) espera a fórmula do A3.
- Integração em ordem de menor risco: A6 (rebobinar) → A2 → A3 → A5 → A4 → A7. Depois de cada merge: `npm run check`.
- No fim: `npm run testes`, `cargo test`, JS×Rust em todas as demos, prévias com folha conferida e desempenho antes e depois.

## 6. Riscos gerais
- **Merge:** `player.js` e `exportar-cena.mjs` são tocados por A2 (2 linhas) e A7 (exportador). Em conflito, o coordenador resolve à mão.
- **RAM de 8 GB:** agentes em paralelo. Só o A7 compila; prévias uma por vez.
- **Pacote do Rust:** tudo o que anima matriz por quadro (plateia, rajada em CPU) aumenta o `.mmcena`. Medir o tamanho do pacote antes e depois.

## 7. Medições (preenchido pelo coordenador)
(linha de base e resultados em `RELATORIO_V6_RUST.md`)
