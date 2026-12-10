# Changelog

## 6.1.0 — 2026-12-10 (buraco fundo)

- `"ambiente": {"buraco": {"x","z","largura","comprimento","profundidade","camadas"}}` (só V6): buraco retangular de verdade no chão,
  em qualquer cenário externo (cidade inclusive): chão furado, 4 paredes com as camadas de solo, fundo; o cenário em volta
  é tirado ou recortado no shader (JS e Rust) e a vida não anda na borda. Física: o que cai dentro vai até o fundo e bate nas paredes.
- Rust: recorte retangular (4 planos com `clipIntersection`) no desenho e na sombra.
- Câmera: alvo dentro do buraco → ela sobe o ângulo até olhar pela boca (pode descer dentro do buraco; nunca fica na terra em volta).
- Inspetor: no buraco o chão é o fundo (não acusa "enfiado no chão" nem conserta a posição sozinho).
- Validador, ajuda (`npm run ajuda -- buraco`), autotestes (ambiente e física) e demo `projects/demo-buraco`.

## 6.0.0 — 2026-12-09 (V6 Rust, rodada 2)

### Novos recursos (só com `"versao": 6`; V1–V5 continuam iguais)
- Chão em corte com camadas de solo, canos e estacas (`"ambiente": {"corte": ...}`); morros com casas (`povoado`); raios de sol.
- Vento com rajadas pelo clima, bosques e clareiras; o vento V6 sai igual no motor Rust.
- Pé de apoio cravado no chão ao andar; pedestres da vida desviam uns dos outros; asset `arquibancada` (até 2000 torcedores em 3 desenhos).
- Física 2: pilha de caixas estável, `quebrar` em pedaços, receita `desmoronar`, personagem empurra, `continua` entre cenas.
- Efeito `rebobinar` (volta no tempo em preto e branco, com listras de fita, ◀◀ e som).
- Vidro que reflete o céu (reflexo completo só no JS) e cones de luz à noite.
- Rust: estrelas e neve (Points), vento V6.
- Esboço cria V6 por padrão (`--v5` volta). Ajuda: `npm run ajuda -- v6 fisica`. 8 demos novas.

### Desempenho
- Bichos, carros, cães e objetos animados do mundo fundidos: demo-horizonte em V6 com 152 desenhos por quadro (eram 480).
- Material que muda no `update` (pisca-pisca, LED) fica fora da fusão.

### Correções
- Rust: o buffer de ossos estourava na troca de cena quando o nó seguinte tinha mais ossos.
- Teste de tempo da física: relativo à V5 na mesma rodada (o absoluto oscilava 2× com o PC ocupado).

### Testes
- `tests/v6/*.mjs` (ambiente, efeitos, física, personagens, vegetação, desempenho) no `npm run check`; `cargo test` 44/44.
- Relatório completo com números e limitações: `RELATORIO_V6_RUST.md`.

## 5.1.0 — 2026-12-08 (evolução, rodada 1)

### Novos recursos (só com `"versao": 5`; V1–V4 continuam iguais)
- Horizonte distante: montanhas a 520 m com neve nos picos, colinas a 330 m e silhueta de prédios nos cenários urbanos.
  Usa perspectiva aérea pela cor do céu. `"ambiente": {"horizonte": false}` desliga.
- Céu em 3 tons, com faixa de névoa no horizonte e brilho em volta do sol (amanhecer e tarde). O sol aparece também na tarde.
  Sai igual no motor JS e no Rust.
- Nuvens: camada alta achatada, formatos novos e cor pelo horário (amanhecer e tarde quentes, noite azulada).
- Física determinística (`engine/fisica.js`): `"fisica": true | "fixo" | {...}` no objeto e `"gravidade"` na cena.
  Objetos caem, quicam, rolam, tombam, são empurrados e batem, sempre iguais em todo render. Ajuda: `npm run ajuda -- fisica`.
- Demos permanentes: `projects/demo-horizonte`, `projects/demo-cidade` e `projects/demo-fisica`.

### Correções
- As nuvens saltavam 80 m a cada ~50 s de vídeo. Agora o anel gira em velocidade fixa (vale para todas as versões).
- O GTAO do motor JS escurecia o horizonte distante quase até o preto. O horizonte agora fica fora da oclusão.
- O ambiente é reaplicado quando só `horizonte` muda entre cenas.

### Desempenho
- F1–F3: +3 desenhos e ~+7 mil triângulos por quadro no campo V5, sem quadro mais lento.
- Física: custo só ao montar a cena (20 corpos × 30 s em 61–134 ms); por quadro é só uma interpolação.

### Testes
- `tests/v5/fundos.mjs` (15 verificações) e `tests/v5/fisica.mjs` (9 casos) entram no `npm run check`.
- Rust: teste `ceu_v5_so_liga_com_os_uniforms_novos` (42/42).

### Incompatibilidades
- Projetos V1–V4: só o movimento das nuvens mudou (correção do salto). Vento e tempestade não aceleram mais as nuvens.
- Repositório: Git recriado no C: em 2026-12-08 (o histórico antigo ficou no disco D: danificado).
