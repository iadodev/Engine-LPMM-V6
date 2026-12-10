# Relatório da V6 Rust — rodada 2

> Base: kit 5.1.0 (`3352ca3`). Fim: `master` depois de `e00fdc4` (26 commits). Plano: `PLANO_V6_RUST.md`. Referências: `REFERENCIAS_V6.md` (7 vídeos, todos analisados).
> Medido em 2026-12-09 no PC do criador (i5-8265U, 8 GB, UHD 620). Dados crus em `verificacao/v6/`.

## 1. O que entrou (tudo só com `"versao": 6`; V1–V5 iguais)
| # | Recurso | Quem | Situação | JS | Rust |
|---|---|---|---|---|---|
| V6.1 | Chão em corte com camadas de solo, canos e estacas (`"ambiente": {"corte": ...}`) | A2 | ✅ testado (41 casos) e visto na prévia | sim | sim |
| V6.2 | Fundo povoado: morros com casas, prédios ou pinheiros | A2 | ✅ visto na prévia | sim | sim |
| V6.3 | Raios de sol | A2 | 🔶 funciona, mas fraco na tarde (ver limitações) | sim | sim |
| V6.4 | Vento com rajadas pelo clima | A3 | ✅ testado | sim | sim (novo: `fn vento_v6`) |
| V6.5 | Bosques e clareiras, grama densa perto da câmera | A3 | ✅ testado | sim | sim |
| V6.6 | Pé de apoio cravado no chão (IK de 2 ossos) | A4 | ✅ testado | sim | sim (é pose) |
| V6.7 | Pedestres da vida desviam uns dos outros | A4 | ✅ testado | sim | sim |
| V6.8 | Arquibancada com até 2000 torcedores (asset `arquibancada`) | A4 | ✅ testado e visto na prévia | sim | sim |
| V6.9 | Pilha de caixas estável (caixa×caixa com SAT) | A5 | ✅ testado e visto | sim | sim |
| V6.10 | `quebrar` em pedaços e receita `desmoronar` | A5 | ✅ testado e visto (muro quebrando) | sim | sim |
| V6.11 | Personagem empurra objeto com física | A5 | ✅ testado e visto | sim | sim |
| V6.12 | Física `continua` entre cenas | A5 | ✅ testado (erro < 1 mm); o exportador passa as cenas | sim | sim |
| V6.13 | Efeito `rebobinar` (preto e branco, listras de fita, ◀◀, som) | A6 | ✅ testado e visto no vídeo Rust (caixas voltam a subir) | sim | sim |
| V6.14 | Vidro que reflete o céu | A6 | 🔶 reflexo de verdade só no JS; o Rust usa tom de céu | sim | parcial |
| V6.15 | Cones de luz e mancha no chão à noite | A6 | ✅ visto nos dois motores | sim | sim |
| V6.16 | Menos desenhos: bichos, carros, cães e objetos animados do mundo fundidos | A7 + A1 | ✅ medido (abaixo) | sim | sim |
| V6.17 | Estrelas e neve no Rust | A7 | ✅ testado | sim | sim (novo) |
| V6.18 | Vento V6 no Rust | A7 | ✅ teste Rust contra a fórmula do JS | sim | sim (novo) |

Também: validador aceita V6 e avisa campo V6 em projeto antigo; `npm run ajuda -- v6 fisica`; esboço cria V6 por padrão (`--v5` volta); AGENTE.md seção 4d.

## 2. Números medidos
### Desenhos e tempo por quadro (`npm run desempenho`, perfil equilibrado, 540×960)
O PC estava ~2× mais lento hoje que ontem: a 5.1 antiga, medida hoje com `--raiz`, deu 85 ms na demo-cidade (ontem 34 ms).
Por isso só vale comparar medidas feitas uma logo depois da outra.

| Medida | Antes (5.1, hoje) | Depois (V6) |
|---|---|---|
| demo-horizonte em V6 — desenhos por quadro | 480 | **152** (meta ≤ 250) |
| demo-horizonte em V6 — triângulos | 347 mil | 378 mil (+9%: povoado, bosques) |
| demo-horizonte — quadro médio, pares em seguida | V5: 81 e 88 ms | V6: 72 e 64 ms |
| demo-cidade (V5) — quadro médio, em seguida | 84,9 ms | 71,7 ms |
| demo-horizonte (V5) — quadro médio, em seguida | 63,9 ms | 55,0 ms |

Projetos V5 não mudam de desenhos (cidade 200, física 260); a horizonte V5 cai de 480 para 468 (objetos animados do mundo).

### Física (`tests/v6/fisica.mjs`)
- 20 corpos × 30 s: V6 125–206 ms contra V5 121–180 ms na mesma rodada (de 1,0 a 1,3 vez o tempo da V5).
- O teste exige no máximo 1,5 vez a V5 e menos de 400 ms: o absoluto oscilava 2× com o PC ocupado.
- Pior caso, 64 corpos × 60 s: 1,16–1,5 s para montar (meta era ~1 s; ver limitações). Por quadro é só interpolação.

### Pés e pedestres (`tests/v6/personagens.mjs --medir`)
| Caso | Deslize do pé, V5 | V6 |
|---|---|---|
| Andar reto | 4,1 cm | 0,15 cm |
| Acelerando | 13,1 cm | 0,15 cm |
| Curva | 14,1 cm | 1,32 cm |
| Correndo | 8,9 cm | 0,05 cm |

Pedestres (79 pessoas, 600 quadros): de 3501 encontros a menos de 0,4 m para 0 (menor distância 0,434 m).
Arquibancada com 2000 torcedores: 3 desenhos, ~161 mil triângulos, atualiza em 0,3–0,5 ms por quadro.

### Prévias Rust (540×960, 24 fps, 20,6 s, `--trabalhadores 1`)
ambiente 33 s · vegetação 24 s · personagens 39 s · física V6 25 s (25,6 s de vídeo) · rebobinar 22 s · iluminação 31 s · interiores 21 s · câmera 34 s.

### JS × Rust (`tools/comparar-motores.mjs`, % de pixels com diferença > 8 no pior quadro)
| Demo | % | Veredito | Por quê |
|---|---|---|---|
| demo-rebobinar | 2,0 | perto | — |
| demo-cidade (V5) | 4,0 | perto | — |
| demo-fisica-v6 | 4,6 | perto | — |
| demo-vegetacao | 7,6 | diferente | água do riacho e leve tom da grama |
| horizonte em V6 | 7,8 | diferente | contornos finos |
| demo-interiores | 9,9 | diferente | painéis de vidro (reflexo só no JS) e riscas do piso |
| demo-personagens | 15,0 | diferente | tom do asfalto (já existia na V5) |
| demo-iluminacao | 19,3 | diferente | reflexo do vidro só no JS (documentado) |
| demo-camera | 22,6 (era 32,7) | diferente | asfalto + câmera que segue com pequeno desvio; a mesma cena em V5 dá 20,8 |
| demo-ambiente | 25,9 | diferente | tom das camadas de solo e água transparente no cano |

No olho as duas imagens mostram as mesmas coisas, nos mesmos lugares; nenhuma diferença troca o que a cena conta.

## 3. Testes
- `npm run check`: tudo certo (inclui os 6 arquivos `tests/v6/*.mjs`: ambiente, efeitos, física, personagens, vegetação, desempenho).
- `cargo test`: 44/44 (eram 42; novos: `vento_v6_igual_ao_js_e_so_com_formula_v6`, `pontos_viram_quadrados_instanciados`).
- Expansão V1–V4 conferida por hash no `check`: igual.
- Determinismo: montar 2 vezes dá os mesmos bytes (física); desenhar fora de ordem dá as mesmas poses (física, pés, pedestres, torcida).
- Regressão de projetos antigos, estresse e memória: ver seção 6.

## 4. Erros achados e corrigidos na integração
- **Rust quebrava na troca de cena** (`write_buffer` estourando o buffer de ossos): o buffer era reaproveitado pelo número do nó entre cenas. Bug antigo; a fusão V6 criou mais malhas com ossos e o expôs em 3 demos. Corrigido em `e00fdc4`.
- **Luz que pisca congelaria** com a fusão do A7 (sirene, LED, lava): material que muda no `update` agora fica fora da fusão. Teste novo com a ambulância.
- **demo-camera:** a câmera que segue o carro atravessava uma árvore. Ângulo trocado.
- **Leitura obrigatória** (AGENTE.md + RESUMO.md) passou de 14 KB com a seção V6: texto enxugado (13.987 bytes).

## 5. Limitações (não escondidas)
- Raios de sol quase somem na tarde (branco sobre o halo claro). De dia com `"sol": true` aparecem mais.
- Vidro V6: reflexo do céu só no JS.
- Vento V3–V5 continua parado no Rust (só o vento V6 foi portado).
- Ponto do Rust (estrela, neve) é um quadrado sem textura; neve deixa o pacote grande (7,2 MB para 10,6 s).
- Asfalto um pouco diferente e câmera `segue` com pequeno desvio entre os motores — já existia na V5.
- Física: pior caso 64 corpos × 60 s monta em 1,16–1,5 s.
- Pés: correndo, só o pé que alcança o chão fica cravado; multidão simples (`criarMultidao`) ainda desliza; desvio é lateral (o corpo não gira).
- Arquibancada não segue o perfil economico; animação da torcida reenvia todas as instâncias a cada passo (use `hz` menor ou `parada`).
- Fusão em projetos V5 (objetos animados do mundo): imagem igual de dia (diferença 0 em 6 tempos); à noite só a regra da luz que pisca protege.
- Tempos absolutos deste PC variam 2× de um dia para o outro; só comparações em seguida valem.

## 6. Regressão, estresse e memória
`npm run testes -- antigos estresse memoria --rapido`: **12/12, tudo certo** (igual à linha de base).
- Memória: 24 cenas indo e voltando, no máximo 2 montadas; 48,6 MB na cena 12 → 39,3 MB na cena 24; cena remontada com o mesmo hash de imagem.
- Estresse (24 personagens + multidão de 60 + 50 objetos + chuva): passa em todos os perfis; econômico 905 desenhos.
- Projetos antigos (vitrine-v3, dia-e-noite, exemplo-casa): abrem e desenham. Os tempos em ms são do PC lento de hoje.
- Saída completa: `tests/resultados-v4.json`.
