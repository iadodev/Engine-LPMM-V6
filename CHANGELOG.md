# Changelog

## 7.0.0 — 2026-12-11 (V7)

### Rodada 8 — mais objetos, cômodos, animações e deformações
- Biblioteca (`assets/biblioteca/*.json`, usados pelo nome no storyboard) com 54 objetos: 43 novos de cozinha, banheiro,
  sala, escritório/escola, oficina, jardim/rua/praia e móveis dos cômodos novos, mais 4 casas (`casa_sobrado`, `casa_vila`,
  `kitnet`, `casas_geminadas`, categoria casas); muitos com `"variante"` de cor e partes nomeadas animáveis
  (`node tools/biblioteca.mjs lista`).
- 6 cômodos novos, só com `"versao": 7` (`engine/interiores_v7.js`; o validador recusa versão menor): `sala_de_jantar`,
  `home_office`, `consultorio_dentista`, `sala_de_jogos`, `quarto_casal`, `mercadinho`.
- 10 animações do mascote no grupo `situacoes` (`assets/animations/clips_v7.js`): desentupir, tampar_nariz, espiar_dentro,
  carregar_balde, segurar_vazamento, tropecar, pular_susto, escovar_dentes, tacada_sinuca, jogar_fliperama.
- `"deformar"` ganha `derreter` (topo desce, base escorre; `quanto`, `espalhar`), `inflar` (`fator`, `arredondar`; base no
  chão), `amassar` (`forca`) e `entortar` (`graus`, `lado`; negativo dobra para o outro lado); validador confere os parâmetros.
- Detalhamento automático V7: nada em cima dos móveis do cômodo, objetos altos encostados na parede virados para dentro,
  cômodos e cenários abertos (praia, campo/rural, cidade, obra) com objetos da biblioteca. V6 não muda.
- Otimização: objetos da biblioteca montados com menos malhas (geometria compartilhada e peças fundidas por material):
  os 54 objetos passam de 448 para 321 malhas (−28%) e de 89.542 para 75.142 triângulos (−16%), com o mesmo tamanho e as
  mesmas partes nomeadas. Objeto com `montagem`/`explodir`/`etapa` é montado peça a peça (`"pecasSeparadas": true`).
  A caixa (`sceneryBox`) de objeto da biblioteca é medida pelos vértices: telhado em losango não infla mais o enquadramento.
- Correções do teste no Windows: `npm run testes` pula projeto privado ausente (`projects/dia-e-noite`) com aviso;
  teste de tempo da física (V6) mede mais rodadas e aceita até 1,8× (teto de 400 ms mantido); inspetor não acusa mais
  `titulo_arco` de flutuar (marca `noAr` no asset, ou `"noAr": true` no objeto); `package-lock.json` com o nome e a versão certos.
- Demo `projects/demo-v7-rodada8` (casas, sala de jogos, consultório, derreter, inflar, amassar, entortar).
- Ajuda `npm run ajuda -- v7` (e `derreter`, `entortar`, `sinuca`, `mercadinho`, `comodos`...); RESUMO lista os cenários V7.

### Novos recursos (só com `"versao": 7`; V1–V6 continuam iguais)
- Assets `agua_subindo` (variantes enchente/aquario/tanque), `vidro_trincado` (janela/vitrine), `choque_eletrico` (amarelo/fraco)
  e `titulo_arco` (verde/vermelho/reto): animados pela `etapa`, função pura do tempo, poucos desenhos (instanciados ou fundidos).
- Raios de sol à tarde mais fortes e dourados (JS e Rust, via exportador).
- Arquibancada no perfil `economico`: metade dos torcedores e metade da taxa de atualização da torcida.
- Esboço cria V7 por padrão (`--v6` volta); validador aceita `"versao"` de 1 a 7; ajuda `npm run ajuda -- v7`.

### Estilo dos shorts explicativos (só com `"versao": 7`)
- Câmera: em plano médio/close o personagem fica maior no 9:16; objetos e grupos são medidos pela caixa projetada;
  o diretor monta câmera objeto + narrador em plano médio com `anguloAuto` (melhor ângulo sem pular durante a cena).
- Diretor põe o objeto no lugar real (água pequena → banheiro; choque e vidro trincado → sala de estar); `"lugar": false` desliga.
- Reações do personagem (`engine/reacoes.js`, clips em `assets/animations/clips_v7.js`): choque, afundar, cair, lancado,
  soterrado, escorregar (+ tonto depois), com partículas presas no personagem, tremor e som.
- `engine/estilo_v7.js`: elementos `forca` (seta na cor da força + pílula) e `rotulo`, painel `"comente"`, chaves da legenda
  pelo sentido da fala (também sem voz, pelo texto das frases).
- Esboço `--estrutura corrente_de_erros` e `--comente`; seção "Corrente de erros" em docs/roteiro-viral.md.
- Validador aceita o título em arco como gancho e o painel COMENTE como chamada final.
- Água sem tamanho (ou variante `comodo`) enche o cômodo inteiro até o teto; câmera abaixo do nível fica submersa
  (`engine/submerso.js`, névoa e fundo na cor da água, igual no JS e no Rust); reação `nadar`; tomada, interruptor e
  quadros soltos no cômodo vão para a parede. Autoteste `tests/v7/agua_comodo.mjs`.
- Fluxo que corre num cano fica dentro do cano: gotas e dispersão limitadas ao raio do tubo/veia, tubo opaco vira corte
  transparente, `"dentro": "id"` usa os pontos do cano (`engine/fluxo_cano.js`); vale também para as receitas
  agua_no_cano, tanque_enchendo, coracao_batendo e vento_energia. Autoteste `tests/v7/fluxo_cano.mjs`.
- Enchente mais opaca e brilhante (não parece mais chão de terra). Autoteste `tests/v7/estilo.mjs`.
- `"deformar"` em qualquer objeto (`engine/deformar.js`): `torcer` (espiral, divide a malha para não virar ampulheta),
  `esticar` (com `ancora` e volume) e `quebrar` (a própria malha se parte em pedaços que voam e pousam no chão; para os
  lados, não para a câmera). Função pura do tempo; Rust recebe a malha de cada quadro.
- Rachaduras em PNG (`assets/texturas/rachaduras/`, geradas por `tools/gerar-rachaduras.mjs`): `"rachadura"` cola um
  decalque na face do objeto (4 estágios, cresce com `de`/`ate`), aceita PNG do próprio projeto; leitor de PNG puro
  (`engine/png.js`, `engine/imagens.js`) no player e no exportador. O `vidro_trincado` passou a usar a teia em PNG.
  Validador confere `deformar` e `rachadura`. Demo `projects/demo-v7-deformar`, autoteste `tests/v7/deformar.mjs`.
- Cano de verdade (`assets/scenery/cano_geo.js`): o `tubo` deixou de ser um cilindro por trecho com uma esfera em cada
  ponto (parecia esferas juntas, pior quando transparente) e vira uma malha contínua com curvas nos cantos, luvas nas
  curvas e porcas sextavadas nas pontas (`params.modelo: "cano"`, ligado sozinho na V7); líquido dentro ganha uma
  coluna de água e o fluxo segue as mesmas curvas. Fio com faísca fica liso (`conexoes: false`). `casa_corte` ganha
  canos e fios contínuos (`canoReal`). Demo `projects/demo-v7-cano`.
- Objetos criados para o vídeo: `"objetosNovos"` no storyboard descreve em peças (caixa, cilindro, cone, esfera, toro,
  tubo, placa; cor, giro, brilho, opacidade, metal, repetir) o objeto que a engine não tem (`assets/scenery/objetos_novos.js`);
  ele vira asset comum e `npm run video` o guarda em `assets/biblioteca/<id>.json` (`tools/biblioteca.mjs`; módulo gerado
  `assets/scenery/v7_biblioteca.js`) para os próximos vídeos. Não troca asset da engine com o mesmo nome; o `--corrigir`
  não troca o nome novo por um parecido. Biblioteca inicial com 11 objetos (desentupidor, balde, rodo, vassoura,
  cesto_roupa, pilha_toalhas, papel_higienico, tapete_banheiro, caixa_papelao, cabideiro, escada_dobravel).
- Cenário sempre detalhado: `"detalhe"` padrão 1 e mínimo 0.8 (false ou menos sobe para 0.8, com aviso); cada cômodo
  ganha os objetos dele (banheiro, cozinha, lavanderia, quarto, sala, escritório, escola, oficina, loja).
  AGENTE.md regra 5 atualizada; ajuda `npm run ajuda -- biblioteca`; demo `projects/demo-v7-biblioteca`;
  autoteste `tests/v7/biblioteca.mjs`.

### Motor Rust
- Backend por sistema (DX12 no Windows, Metal no Mac, Vulkan/GL no Linux), `MM_RUST_BACKEND` força um,
  e adaptador de software como última reserva. `COMPILAR-RUST.sh` para Linux/Mac.

### Verificação e documentação
- `npm run check` não quebra mais num clone público: fixtures privadas ausentes são puladas com aviso.
- Autoteste `tests/v7/explicativos.mjs` (variantes, etapa, determinismo, custo, perfil econômico), carregado pelo check.
- Opção `semSombra` em `userData` para malhas que não devem projetar sombra (água, faíscas, vidro).
- AGENTE.md com a seção V7; leitura obrigatória de volta abaixo de 14 KB.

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
