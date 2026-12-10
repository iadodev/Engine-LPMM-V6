# Relatório da evolução — rodada 1 (2026-12-08)

> Números **medidos** no PC do criador (i5-8265U, 8 GB, Intel UHD 620, sem placa dedicada), `--trabalhadores 1`.
> Plano e decisões: `PLANO_EVOLUCAO_COMPLETA.md`. Provas (folhas, comparações, JSON): `verificacao/evolucao/`.

## 1. O que existia antes
O kit V5.0.0 já tinha boa parte do que o prompt pede: 201 personagens, 222 animações, 1011 objetos, 60 cenários,
vida automática, vegetação instanciada com vento, perfis de qualidade (economico/equilibrado/alto/ultra + auto +
gerenciador adaptativo), lotes instanciados, LOD na vida, tempo determinístico e dois motores de render (JS/Chrome e Rust/wgpu).
Lacunas reais encontradas na auditoria: nuvens que saltavam 80 m a cada ~50 s, nenhum horizonte (o chão terminava numa
linha reta), céu de 2 cores sem brilho do sol e nenhuma física de verdade.

## 2. Disco e Git
- O volume D: está com o sistema de arquivos danificado (`Spot Fix Needed`); `.git/objects` e `rust/target` ilegíveis.
- O kit foi copiado para `<pasta-do-kit>` (SSD), com Git novo. O histórico antigo se perdeu.
  Cópia intocada em `C:\Users\<usuario>\Backups\kit-video-3d-2026-12-08`.
- **Pendente do criador:** `Repair-Volume -DriveLetter D -SpotFix` (PowerShell como administrador).

## 3. Equipe
| Agente | Fez |
|---|---|
| 1 Coordenador (sessão principal) | auditoria, plano, demos, linha de base, integração, testes no navegador, comparação JS×Rust, correção do GTAO, docs |
| 5 Ambientes e iluminação | F1 nuvens, F2 horizonte, F3 céu (JS + Rust), `tests/v5/fundos.mjs` |
| 3 Física | F4 física determinística, validador, ajuda, `tests/v5/fisica.mjs`, `projects/demo-fisica` |
| 6+7 Desempenho e QA | revisão do plano (16 achados, 5 altos), todos repassados antes do fim da implementação |
Cada agente trabalhou numa worktree Git isolada (`.claude/worktrees/`); o coordenador revisou o diff e juntou por merge.

## 4. Funcionalidades
| # | Recurso | Situação |
|---|---|---|
| F1 | Nuvens sem salto (todas as versões); 2ª camada alta e tom pelo horário (V5) | ✅ concluído e testado |
| F2 | Horizonte distante: montanhas 520 m, colinas 330 m, prédios nos urbanos (V5) | ✅ concluído e testado |
| F3 | Céu em 3 tons, faixa de névoa e halo do sol, igual no JS e no Rust (V5) | ✅ concluído e testado |
| F4 | Física determinística: cair, quicar, rolar, tombar, empurrar, colidir, obstáculo "fixo" | ✅ concluído e testado |
| F5 | Demos permanentes: `demo-horizonte`, `demo-cidade`, `demo-fisica` | ✅ renderizadas e conferidas |
| — | Correção: o GTAO do motor JS escurecia o horizonte quase até o preto | ✅ corrigido e testado |
| R2.x / R3.x | Pés sem deslizar, desvio entre pedestres, portas, suspensão, vento/estrelas no Rust, menos desenhos no campo, materiais, nebulosas, celular real | 📋 planejado (seção 5 do plano) |

Campos novos do storyboard: `"ambiente": {"horizonte": false}`; `"fisica": true | "fixo" | {de, vel, giro, quique, atrito, massa, forma, empurrao}`
no objeto; `"gravidade"` na cena. Ajuda: `npm run ajuda -- fisica` e `npm run ajuda -- v5`.

## 5. Resultados dos testes
| Teste | Antes | Depois |
|---|---|---|
| `npm run check` | Tudo certo | Tudo certo (+2 grupos: céu/horizonte/nuvens e física) |
| `npm run testes -- antigos estresse memoria --rapido` | 12/12 (137 s) | 12/12 (103 s); desenhos dos projetos antigos iguais (2014, 2077, 904) |
| `tests/v5/fundos.mjs` | — | 15/15; pior passo das nuvens 0,1219 m (limite 0,1231 m) em 0–600 s, com troca de clima |
| `tests/v5/fisica.mjs` | — | 9/9; queda para em +1,1 mm (nunca abaixo do chão); 2 montagens e fora de ordem dão os mesmos bytes |
| `cargo test --release` (rust/) | — | 42/42 na pasta principal, depois do merge |
| Validador das 3 demos | — | OK |

## 6. Desempenho (perfil equilibrado, Chrome, 540×960, `npm run desempenho`)
| demo | desenhos/quadro | triângulos/quadro | quadro médio | heap JS |
|---|---|---|---|---|
| demo-horizonte antes → depois | 477 → 480 | 340.163 → 347.177 | 31,6 → 27,8 ms | 19,2 → 19,7 MB |
| demo-cidade antes → depois | 197 → 200 | 209.025 → 216.375 | 51,7 → 45,0 ms | 36,3 → 36,7 MB |
- Custo de F1–F3: +3 desenhos e ~+7 mil triângulos. O quadro não ficou mais lento: a diferença está dentro do ruído de medição.
- Física (medida pelo agente): pré-simular 20 corpos × 30 s leva 61–134 ms; o pior caso (64 corpos × 60 s, sem dormir) leva 764–892 ms.
  A memória é de 1,64 KB por corpo por segundo ativo. Por quadro, o custo é só uma interpolação.
- Prévia com o motor Rust (uma rodada só de cada lado; o tempo varia entre rodadas): demo-horizonte 24 s → 33 s, demo-cidade 30 s → 26 s, demo-fisica 23 s.

## 7. Comparação JS × Rust (`tools/comparar-motores.mjs`, 4 quadros por demo)
| demo | % de pixels com diferença > 8 | média |
|---|---|---|
| demo-horizonte, antes da correção do GTAO | 9,5–14,8% | 3,4–13,3 |
| demo-horizonte, depois | **0,5–4,4%** (PERTO) | 1,1–3,0 |
| demo-fisica, antes da correção | 5,0–10,4% | 6,4–12,6 |
| demo-fisica, depois | **1,8–2,0%** (PERTO) | 2,6–2,7 |
- Só o céu: diferença média de 0,06 a 2,07 nas faixas de 1–6% do quadro (meta ≤ 8).
- Na física, cada objeto ocupa o mesmo lugar nos dois motores: a simulação é a mesma no Node do exportador e no Chrome.
- Para comparar: o relatório V5 Rust anterior media 80–97% de pixels diferentes no `exemplo-v5`, que é outra cena.

## 8. Limitações conhecidas e o que não foi verificado
- **Motor Rust:** não desenha estrelas, neve (Points) nem o vento das plantas (planejado: R2.5 e R2.6). O horário dinâmico
  dentro de uma cena não é exportado: o céu, o horizonte e o tom das nuvens ficam no primeiro horário da cena (já era assim antes).
- **Nuvens:** a velocidade agora é fixa; vento e tempestade não aceleram mais as nuvens. Foi o preço de acabar com o salto.
- **Horizonte:** na `demo-cidade` atual, os prédios próximos tapam o céu, então a silhueta urbana só aparece com câmera alta.
- **Física:**
  - entre dois corpos, a caixa conta como esfera, e uma pilha de caixas não fica estável;
  - o "fixo" é a caixa inteira do objeto (a mesa vira um bloco);
  - um objeto muito rápido atravessa um fixo fino;
  - personagens não colidem com objetos;
  - a câmera não segue o corpo;
  - a física não passa de uma cena para a outra;
  - não dá para soltar com física um objeto segurado.
- **Achado da linha de base (anterior a esta rodada):** o campo V5 desenha cerca de 480 vezes por quadro, quase o dobro do orçamento
  do perfil equilibrado (250). Planejado como R2.7.
- **Celular:** só emulado (`npm run testes`, grupo de estresse). Não foi testado em aparelho real.
- **Render final:** nenhum `video.mp4` final foi gerado nesta rodada, só prévias.

## 9. Próximas evoluções recomendadas (em ordem)
1. **R2.7:** menos desenhos no campo V5. É ganho direto de tempo de render em quase todo vídeo.
2. **R2.5 e R2.6:** vento e estrelas no Rust, para os dois motores ficarem iguais também na vegetação e à noite.
3. **R2.1 e R2.2:** pés sem deslizar e desvio entre pedestres.
4. **Física 2:**
   - a câmera seguir o corpo;
   - soltar da mão (`segura`);
   - a física continuar na cena seguinte;
   - pilha de caixas estável (caixa × caixa de verdade).
