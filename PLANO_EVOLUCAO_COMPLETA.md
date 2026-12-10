# Plano de evolução completa do MundoModelado

> Roteiro oficial da evolução pedida em `Prompt_MundoModelado_Evolucao_Total.txt` (2026-12-08).
> Base: kit V5.0.0 em `<pasta-do-kit>`, commit `df3ec91`.
> Legenda de status: ✅ concluído e testado · 🧪 implementado, sem teste · 🔶 parcial · 📋 planejado · ⛔ bloqueado.

## 0. Antes de tudo: o disco

- O volume D: (NTFS, HD Seagate ST1000LM049) está em `Spot Fix Needed`. `.git/objects` e `rust/target` ficaram ilegíveis
  ("arquivo ou pasta corrompido e ilegível"). Por isso o `git log` e o `git diff` falhavam e o histórico antigo se perdeu.
- Feito em 2026-12-08: cópia completa em `C:\Users\<usuario>\Backups\kit-video-3d-2026-12-08` (14.749 arquivos, 2,84 GB, 0 falhas no robocopy),
  cópia de trabalho no C:, Git novo com o estado de hoje (`df3ec91`). Código-fonte conferido: 264 arquivos sem bytes zerados.
- Pendente do criador: `Repair-Volume -DriveLetter D -SpotFix` (PowerShell como administrador). A cópia do D: não é mais editada.

## 1. Diagnóstico (auditoria de 2026-12-08)

Números abaixo foram medidos nesta auditoria, salvo onde diz "relatório V5" (medido em 2026-12-07 e não refeito aqui).

### 1.1 Arquitetura atual (resumo)
- **Motor de cena (JS, three r187):** `engine/` (31 arquivos). `player.js` monta a página; `cena.js` cria e atualiza objetos por tempo
  (`atualizarCena(cena, t)`, função pura do tempo do vídeo); `fundos.js` cuida de céu, chão, nuvens, chuva/neve e cenários;
  `vida.js`, pedestres, carros e animais com rotas; `vegetacao.js`, plantas instanciadas com vento em shader;
  `desempenho.js`, perfis e gerenciador adaptativo; `lotes.js`, instanciamento de peças repetidas.
- **Assets:** `assets/` (personagens com esqueleto único e 222 animações, 1011 objetos procedurais em código).
- **Render:** `tools/video.mjs`. O padrão é o **motor Rust** (`tools/render-rust.mjs` + `tools/exportar-cena.mjs` → `.mmcena` → `rust/`, wgpu DX12).
  A reserva é o **motor JS** (Chrome headless + ffmpeg). O exportador roda o mesmo `cena.js`/`fundos.js`, sem navegador,
  e grava as matrizes quadro a quadro.
- **Testes:** `npm run check` (sem navegador), `npm run testes` (Chrome: capacidade, cenários, memória, adaptativo, celular emulado,
  estresse, antigos, rótulos, inspetor), `npm run desempenho`, `cargo test` em `rust/`.

### 1.2 O que o prompt pede × o que já existe

| Seção do prompt | Situação | Evidência |
|---|---|---|
| 5 Modelos/variação/biblioteca | 🔶 existe: 1011 objetos, famílias paramétricas (casa 48, carro 48…), catálogo com aprovação por miniatura | `catalog/`, `assets/scenery/v5_familias.js` |
| 5.2 Materiais estilizados | 🔶 materiais por objeto, sem biblioteca central de "madeira/metal/vidro…" | `engine/` exporta `MATERIAIS` simples |
| 6.1 Horizonte | ❌ **falta**: o chão é um plano de 1400 m que encontra o céu; não há montanhas ou silhuetas distantes | `fundos.js` (só domo + chão) |
| 6.2 Céu | 🔶 degradê de 2 cores, sol/lua em disco, 700 estrelas; sem halo do sol nem faixa de névoa no horizonte | `fundos.js:763` |
| 6.3 Nuvens | 🔶 18 nuvens instanciadas numa faixa só; **defeito: dão um salto de 80 m a cada ~50 s de vídeo** (`(t*vel) % 80`) | `fundos.js:975` |
| 6.4 Atmosfera | ✅ névoa por clima/horário, chuva, neve, tempestade | `exportar-cena.mjs:341–352` |
| 7 Vegetação | ✅ 76 espécies × 3 formas, instanciadas, vento por shader | `vegetacao.js` |
| 8 Personagens | ✅ 201 presets, gerador de pessoas (400 → 397 combinações), 222 animações, emoção no corpo | `npm run check` |
| 8.4 Navegação | 🔶 rotas, filas, rotinas, "sem invadir sujeito/corredor"; sem desvio entre pedestres | `vida.js` |
| 8.3 Pés sem deslizar | 🔶 velocidade casada com o passo (walk/run/push/carry); sem IK de pé | `animator.js:130` |
| 9 Física | ❌ **falta**: só curvas prontas (`quica`, `cai_do_ceu`, receita `queda`); nada cai, rola, empurra ou colide de verdade | `didaticos.js:316`, `util.js:16` |
| 10 Cenários vivos | ✅ 60 cenários, vida automática, semáforos, luzes à noite, som ambiente | relatório V5 |
| 11 Iluminação/câmera | ✅ sombras, GTAO, bloom, bokeh, câmera com desvio de parede, planos curtos | `palco.js`, `camera.js` |
| 12 Animação ambiental | ✅ vento, água, máquinas, luzes, partículas, dia/noite | `fluxos.js`, `fundos.js` |
| 13 LOD/culling/instancing | ✅ LOD em 3 níveis na vida, lotes instanciados, culling de frustum do three | `lotes.js`, `desempenho.js` |
| 14 Perfis de qualidade | ✅ economico/equilibrado/alto/ultra + auto + gerenciador adaptativo + escolha manual | `desempenho.js` |
| 15 Render de vídeo | ✅ tempo determinístico (redesenho fora de ordem igual), sincronia com a voz, prévia leve | `STATUS-V5-RUST.md` |
| 16 Celular | 🔶 celular **emulado** nos testes; kit do celular separado; sem teste em aparelho real | `tools/testes.mjs` |
| 17 Cenas de estresse | 🔶 `testes` tem grupo "estresse"; faltam cenas permanentes de horizonte/física | — |

### 1.3 Problemas encontrados
1. **Nuvens saltam** (defeito visível em vídeos de mais de 50 s). Causa: `nuvens.position.x = camLook.x + ((t*1,6) % 80) − 40`.
2. **Motor padrão Rust ainda difere do JS:** a comparação JS×Rust do `exemplo-v5` deu DIFERENTE nas 9 cenas (80–97% dos pixels), e
   a prévia ficou sem ganho de tempo (JS 98–110 s, Rust 97,3 s) (`docs/STATUS-V5-RUST.md`). Mesmo assim, `tools/video.mjs` usa o Rust
   por padrão desde 2026-12-07. O Rust **não** desenha: Points (estrelas, neve), o vento da vegetação (`onBeforeCompile`) e ShaderMaterial
   que não seja o domo. **Regra desta evolução:** todo recurso visual novo usa material padrão do three (desenha igual nos dois motores);
   onde precisar de shader, o Rust ganha o equivalente em WGSL.
3. Histórico do Git perdido (ver seção 0).
4. `.gitignore` não cobria zips, logs e `prova-final-resultados/` (corrigido no commit base).

### 1.4 Situação inicial dos testes (2026-12-08, pasta do C:)
- `npm run check`: **Tudo certo** (0 ✗), 13,8 s.
- `npm run voz -- diagnostico`: ffmpeg, navegador, Python 3.11.9 ok; `kokoro_onnx` importa no venv copiado.
- `cargo build --release` em `rust/`: em andamento (o `target/` antigo estava no disco ruim).
- `npm run testes` e `npm run desempenho`: medidos na seção 6 (linha de base antes das mudanças).

## 2. Princípios desta evolução
1. Incremental: nada é reescrito; cada recurso entra num arquivo já dono do assunto ou num módulo novo pequeno.
2. **Compatibilidade de aparência:** recurso que muda o visual liga só com `"versao": 5` ou mais (o `npm run esboco` já cria V5).
   Projetos V1–V4 continuam idênticos. Correção de defeito (nuvens) vale para todos.
3. Tudo é função do tempo do vídeo (`t`), nunca do relógio: o redesenho fora de ordem tem de dar o mesmo quadro.
4. Recurso novo nasce com custo medido: desenhos (draw calls), triângulos, ms por quadro e RAM, antes e depois.
5. PC de referência: i5-8265U, 8 GB, Intel UHD 620, sem placa dedicada. Renders sempre com `--trabalhadores 1`.
6. Recurso visual novo desenha igual no motor JS e no Rust (ver 1.3, item 2).

## 3. Equipe e posse de arquivos

| Agente | Papel | Pode modificar |
|---|---|---|
| 1 Arquiteto/coordenador (sessão principal) | plano, integração, revisão, commits, docs finais, renders | `PLANO_*`, `RELATORIO_*`, `CHANGELOG.md`, `AGENTE.md`, `docs/`, `projects/demo-*` |
| 5 Ambientes e iluminação | céu, horizonte, nuvens | `engine/fundos.js`, `rust/src/desenho.rs` (só o shader do céu) |
| 3 Física | física determinística | `engine/fisica.js` (novo), `engine/cena.js` (só o gancho), `tools/validar.mjs`, `tools/ajuda.mjs`, `tests/v5/fisica.mjs` (novo) |
| 6+7 Desempenho e QA | revisão do plano, medições, regressão | só lê; relata ao coordenador |
| 2 Modelagem, 4 Personagens | rodadas 2 e 3 (seção 5) | — nesta rodada |

Regras: nenhum agente faz commit (o coordenador faz depois de revisar). Ninguém edita arquivo de outro. Só o coordenador abre Chrome
para renders pesados (8 GB de RAM). Os agentes usam `node` puro, `npm run check` e `cargo` com `-j 2`.

## 4. Rodada 1 — tarefas detalhadas

**Status em 2026-12-08:** F1 ✅ · F2 ✅ · F3 ✅ · F4 ✅ · F5 ✅ (concluídas e testadas; números em `RELATORIO_EVOLUCAO.md`).
Achado na integração e corrigido: o GTAO do motor JS escurecia o horizonte (agora `userData.semAO`).

### F1. Nuvens sem salto, em camadas e com cor do horário
1. **Objetivo:** nuvens que andam sem nunca pular, em duas alturas, com formatos variados e cor que acompanha o horário.
2. **Problema atual:** salto de 80 m a cada 50 s; uma faixa só (r 170–280, y 48–88); todas brancas (cinza na chuva).
3. **Solução:** o anel de nuvens **gira** em volta do ponto que a câmera olha (`rotation.y = t·vel/raio`), sem módulo e sem salto.
   Duas camadas: (a) fofas e baixas (as 18 atuais, com 3 formatos: cúmulo, alongada, pequena); (b) altas e achatadas (10 a 14, escala y 0,25).
   Tom pelo horário: amanhecer/tarde, branco quente na base (`#ffe2c4`); noite, azul escuro; chuva/tempestade, cinza (como hoje).
4. **Arquivos envolvidos:** `engine/fundos.js` (bloco "nuvens fofas" e `atualizar`/`aplicar`).
5. **Arquivos novos:** nenhum.
6. **Dependências:** nenhuma.
7. **Implementação:** mesma geometria (icosaedro detalhe 1) e o mesmo material para as duas camadas; `instanciar()` continua juntando tudo.
   A camada alta só aparece com `versao >= 5`; o giro (correção) vale para todos.
8. **Alternativas:** sprites/billboards (o Rust não desenha Points/sprites 3D: descartado); nuvem volumétrica em shader (cara e sem Rust: descartado).
9. **CPU:** zero (só muda `rotation.y` de 1 grupo). 10. **GPU:** +1 desenho no máximo (camada alta instanciada), ~+3 mil triângulos.
11. **Memória:** desprezível (geometria compartilhada). 12. **Celular:** igual ao computador; no `economico` a camada alta fica com metade.
13. **Otimização:** sem sombra, `fog:false`, instanciadas, geometria única.
14. **Testes:** `tests/v5/fundos.mjs` (novo, do coordenador): posição de cada nuvem em `t` e `t+0,01` difere menos de 0,1 m em todo o intervalo de 0 a 600 s.
15. **Aceite:** teste acima passa; prévia do `dia-e-noite` mostra nuvens nas duas alturas; desenhos +≤1.
16. **Complexidade:** baixa. 17. **Riscos:** girar o anel muda a composição atrás do personagem em projetos antigos (aceito: é correção).
18. **Reversão:** voltar o bloco de `fundos.js` (um commit só).

### F2. Horizonte distante
1. **Objetivo:** acabar com a "beira do mundo": montanhas e colinas ao fundo nos cenários abertos, silhueta de prédios na cidade.
2. **Problema atual:** o plano do chão encontra o céu numa linha reta; nada dá escala nem profundidade ao fundo.
3. **Solução:** dois anéis low-poly gerados por semente, **uma malha por anel** (vértices coloridos, `MeshBasicMaterial`/`MeshLambert` com
   `vertexColors`, `fog:false`): anel distante (r ≈ 520, montanhas 40–110 m, cor puxada para a cor do horizonte do céu: perspectiva aérea)
   e anel médio (r ≈ 330, colinas 10–35 m, verde-azulado). Na cidade, o anel médio vira silhueta de prédios (caixas fundidas).
   O horizonte segue a câmera em XZ (como o domo), então nunca é alcançado. A cor é recalculada em `aplicar` e em `misturarCeu`.
4. **Arquivos envolvidos:** `engine/fundos.js`. 5. **Arquivos novos:** nenhum.
6. **Dependências:** F3 (usa a cor do horizonte do céu; sem F3 usa `ceu[1]`).
7. **Implementação:** gerar a geometria uma vez em `criarFundos`; mostrar só em exterior com `versao >= 5`; esconder em interior, espaço,
   fundo de água e cenários "fixos" que já têm relevo próprio (decidir por lista no código). `ambiente.horizonte: false` desliga.
8. **Alternativas:** imagem pintada no domo (não combina com o low poly e precisa de textura; descartado); impostores por cenário (mais trabalho, sem ganho).
9. **CPU:** zero por quadro (só copia a posição da câmera). 10. **GPU:** +2 desenhos, ≤ 6 mil triângulos.
11. **Memória:** < 1 MB. 12. **Celular:** igual; no `economico`, só o anel distante.
13. **Otimização:** malha fundida, sem sombra, sem névoa, sem textura.
14. **Testes:** no `tests/v5/fundos.mjs`: horizonte visível em `campo` V5, invisível em interior/espaço e em V4; triângulos ≤ 6000.
15. **Aceite:** testes passam; folha da prévia dos demos mostra montanhas sem tapar o personagem; desenhos +≤2.
16. **Complexidade:** média. 17. **Riscos:** montanha alta demais aparece atrás do texto; câmera baixa vê a base flutuar (o anel começa abaixo de y=0).
18. **Reversão:** `ambiente.horizonte:false` no projeto, ou reverter o commit.

### F3. Céu atmosférico (3 tons + brilho do sol)
1. **Objetivo:** céu com profundidade: zênite, meio e faixa clara de névoa no horizonte, e brilho em volta do sol no amanhecer e na tarde.
2. **Problema atual:** degradê de 2 cores; o sol é um disco chapado.
3. **Solução:** o shader do domo ganha uniforms opcionais `meio`, `solDir`, `solCor` e `brilhoSol`: 3 paradas de cor e um halo
   `pow(max(dot(dir, solDir), 0), n)`. Sem os novos uniforms (V1–V4), o resultado é idêntico ao de hoje.
   No Rust, o WGSL do céu (`rust/src/desenho.rs`, "Ceu do domo") lê os mesmos uniforms quando existirem.
4. **Arquivos envolvidos:** `engine/fundos.js`, `rust/src/desenho.rs`. 5. **Arquivos novos:** nenhum.
6. **Dependências:** nenhuma. 7. **Implementação:** a 3ª cor sai das duas atuais (`mix` + leve dessaturação), sem mexer na tabela `CEUS`.
8. **Alternativas:** céu físico de Rayleigh (`Sky` do three): caro, realista demais e sem Rust: descartado.
9–11. **Custo:** o mesmo 1 desenho do domo; poucas instruções a mais por pixel do fundo. 12. **Celular:** igual.
14. **Testes:** `cargo test`; pixel do zênite e do horizonte no JS × Rust com diferença média ≤ 8 (via `tools/comparar-motores.mjs`).
15. **Aceite:** V4 com pixels do céu idênticos aos de antes; V5 com halo visível no `dia-e-noite`.
16. **Complexidade:** média (toca o Rust). 17. **Riscos:** o hash de shader muda no `.mmcena` (o Rust acha o domo pelos uniforms, não pelo hash; conferir).
18. **Reversão:** reverter o commit; o Rust sem os novos uniforms cai no degradê antigo.

### F4. Física determinística leve
1. **Objetivo:** objetos que caem, quicam, rolam, deslizam, tombam, são empurrados e batem uns nos outros, sempre iguais em todo render.
2. **Problema atual:** só existem curvas prontas (`quica`), sem colisão nem resposta ao chão ou a outros objetos.
3. **Solução:** `engine/fisica.js`, um simulador próprio e pequeno (sem dependência nova): corpos esfera ou caixa (tamanho tirado do objeto),
   gravidade, chão em y=0, colisão corpo×corpo (esfera×esfera; caixa aproximada por esfera nos pares), quique, atrito e rolamento.
   **Pré-simulado ("assado") uma vez ao montar a cena:** passo fixo de 1/240 s, amostras a 60 Hz guardadas em `Float32Array`. No quadro,
   só interpola. Assim o resultado é função pura de `t` (render fora de ordem igual) e o custo por quadro é ~0.
   Storyboard (objeto): `"fisica": { "de": "+0.5", "vel": [vx,vy,vz], "giro": [gx,gy,gz], "quique": 0.35, "atrito": 0.6, "massa": 1,
   "forma": "auto|esfera|caixa", "empurrao": [["+2", [3,0,0]]] }` e `"fisica": "fixo"` (obstáculo parado, por exemplo uma mesa ou rampa como caixa).
   Antes de `de`, o objeto segue o storyboard normal; a partir de `de`, a física assume, a partir da pose daquele instante.
   Corpo parado "dorme" (para de simular).
4. **Arquivos envolvidos:** `engine/cena.js` (preparar após criar as entidades; aplicar no `atualizarCena`), `tools/validar.mjs`,
   `tools/ajuda.mjs` (tópico `fisica`). 5. **Arquivos novos:** `engine/fisica.js`, `tests/v5/fisica.mjs`.
6. **Dependências:** nenhuma.
7. **Implementação:** (a) integrador e contato com o chão; (b) corpo×corpo; (c) obstáculos fixos; (d) gancho no `cena.js`;
   (e) validação e ajuda; (f) teste.
8. **Alternativas:** cannon-es/rapier (dependência nova de 100 KB a 2 MB; o rapier é WASM e não é determinístico entre máquinas sem cuidado): descartado.
9. **CPU:** custo só no carregamento: 10 corpos × 20 s × 240 passos ≈ 48 mil passos (< 50 ms). Por quadro: interpolação.
10. **GPU:** zero. 11. **Memória:** 60 Hz × 7 floats × 4 B = 1,7 KB por corpo por segundo (20 corpos × 60 s ≈ 2 MB).
12. **Celular:** igual. 13. **Otimização:** sono dos corpos parados; teto de 64 corpos por cena (passou disso, avisa no validador).
14. **Testes:** `tests/v5/fisica.mjs`: (1) caixa e bola caem e param sem atravessar o chão (y mínimo ≥ −1 cm); (2) duas simulações dão
   os mesmos bytes; (3) amostrar fora de ordem dá o mesmo; (4) bola com `vel` rola e para pelo atrito; (5) duas bolas batem e trocam momento.
15. **Aceite:** os 5 testes passam; `npm run check` continua "Tudo certo"; o demo de física renderiza nos dois motores.
16. **Complexidade:** média-alta. 17. **Riscos:** tombamento de caixa pouco natural (limitação documentada); objetos em pilha podem tremer (amortecimento e sono).
18. **Reversão:** sem `fisica` no storyboard, nada muda; reverter o commit remove tudo.

### F5. Cenas de demonstração e de estresse permanentes
- `projects/demo-horizonte` (campo V5: amanhecer → tarde → noite, com nuvens e horizonte): F1, F2 e F3.
- `projects/demo-cidade` (cidade V5 com vida, horizonte urbano e pôr do sol): seção 17 teste A.
- `projects/demo-fisica` (caixas e bolas caindo de uma mesa, empurrão, colisão): F4 e seção 17 teste C.
- Medição antes/depois com `npm run desempenho` e prévia com `--trabalhadores 1` (folha conferida a olho).
- **Aceite:** as três prévias geradas e conferidas; números registrados no `RELATORIO_EVOLUCAO.md`.

## 5. Rodadas seguintes (planejadas, não implementadas nesta)

| # | Recurso | Dono | Aceite verificável |
|---|---|---|---|
| R2.1 | IK de pé (pé preso no chão na passada) | Personagens | deslize do pé de apoio < 2 cm por passo, medido no teste |
| R2.2 | Desvio entre pedestres (separação local nas rotas da `vida.js`) | Personagens | 0 pares a < 0,4 m em 600 quadros do `demo-cidade` |
| R2.3 | Portas e peças articuladas pela física (dobradiça) | Física | porta abre com `empurrao` e para no batente |
| R2.4 | Veículo com suspensão simples (corpo balança na frenagem) | Física | inclinação proporcional à desaceleração |
| R2.5 | Vento no Rust (WGSL equivalente ao de `vegetacao.js`) | Desempenho | comparação JS×Rust da vegetação ≤ 8 de média |
| R2.6 | Estrelas e neve no Rust (Points → quads instanciados) | Desempenho | estrelas visíveis no Rust |
| R2.7 | Menos desenhos no campo V5 (lotes em cercas, animais, decoração) | Desempenho | demo-horizonte ≤ 250 desenhos/quadro no equilibrado |
| R3.1 | Biblioteca de materiais estilizados (madeira, metal, vidro…) | Modelagem | 13 materiais compartilhados, miniaturas aprovadas |
| R3.2 | Nebulosas estilizadas no `espaco` | Ambientes | aparecem no `espaco` V5 e somem no V4 |
| R3.3 | LOD de personagens distantes (menos ossos/partes) | Desempenho | −30% triângulos no estresse sem mudança perceptível |
| R3.4 | Teste em celular real | QA | relatório com o aparelho e os números |

## 6. Linha de base e medições (antes das mudanças, commit `c950337` + câmeras novas das demos)
Medido em 2026-12-08 no PC de referência. `npm run desempenho -- <demo> --perfil equilibrado` (Chrome, 540×960):

| demo | carregamento | quadro médio (p95 / máx) | desenhos/quadro | triângulos/quadro | heap JS |
|---|---|---|---|---|---|
| demo-horizonte | 4.559 ms | 31,6 ms (87,4 / 148,2) | **477** | 340.163 | 19,2 MB |
| demo-cidade | 5.030 ms | 51,7 ms (283,4 / 356,5) | 197 | 209.025 | 36,3 MB |

Prévia (motor Rust, `--trabalhadores 1`): demo-horizonte 24 s, demo-cidade 30 s. Folhas guardadas em `verificacao/evolucao/antes-*-folha.jpg`.
**Achado novo:** o campo V5 do demo-horizonte desenha 477 vezes por quadro, quase o dobro do orçamento do perfil equilibrado (250,
`desempenho.js:18`). Isso já acontecia antes desta evolução e entra na rodada 2 (R2.7).

## 7. Revisão do plano pelos agentes (2026-12-08)
Revisor de Desempenho/QA: 16 achados (5 altos). Decisões do coordenador, repassadas aos agentes antes do fim da implementação:
- **F2:** usar `MeshBasicMaterial` + `vertexColors` (o Rust só desenha Standard e Basic, `desenho.rs:3824`), e não Lambert. Âncora em `camPos`.
  Malha criada no `criarFundos` (global), porque os grupos por cenário são descartados e recriados.
- **F1:** a velocidade das nuvens muda com o clima (`fundos.js:974`), então girar por `t·vel` traria o salto de volta na troca de cena.
  Usar velocidade angular fixa. Métrica: |Δpos| em 1/24 s ≤ vel_máx/24·1,01, de 0 a 600 s, com troca de clima; fora de ordem = mesmos bytes.
- **F3:** o céu do Rust é um fundo por pixel. Os uniforms novos ampliam a struct `Fundo`. `solDir` sai da mesma conta que posiciona o disco do sol.
- **F4:** a cena é montada mais de uma vez (exportador sob demanda ou em partes, página JS reaberta, transições). A simulação é função pura da
  definição da cena; a pose inicial vem das trilhas do storyboard; simula até min(fim, de+60 s) ou até todos dormirem; grava só até o sono;
  fase larga para 64 corpos; teste de montar duas vezes; integrador só com + − × ÷ e sqrt.
- **QA:** os testes novos entram em `tools/check.mjs` (coordenador). Regressão: `npm run check`, `npm run testes -- antigos estresse memoria --rapido`,
  `cargo test`, JS×Rust por região do céu e desempenho antes/depois (seção 6).
- **R3.2 (nebulosas):** usar malha com `MeshBasicMaterial` transparente, não Sprite (o Rust não desenha Sprite).
- Diferença JS×Rust já conhecida (estrelas, neve, vento) fica fora da conta da F1–F3 (R2.5 e R2.6).
- Acrescentada **R2.7:** reduzir os desenhos do campo V5 (477 → ≤ 250 no equilibrado) com lotes nas cercas, animais e decoração.
