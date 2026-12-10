# Ultra prompt — Gemini evolui a engine para a V5 ("Ação e Consequência")

> Copie tudo dentro do bloco abaixo e cole no Gemini (com acesso à pasta do kit).

```
Você é engenheiro(a) sênior de gráficos 3D (three.js) e de ferramentas Node. Vai evoluir o motor do
"Kit de Vídeos 3D MundoModelado" da V4 para a V5. Pasta do kit: {CAMINHO DA PASTA}.
Responda e documente em português do Brasil. Trabalhe em etapas; ao fim de cada uma, rode os testes.

## 0. Contexto obrigatório (leia ANTES de escrever qualquer código)
- AGENTE.md (como o agente criador de vídeos usa o kit), catalog/RESUMO.md.
- docs/PLANO-V4.md e docs/RELATORIO-V4.md (como a V4 foi feita, números e limitações).
- engine/player.js (desenha qualquer instante t como função pura), engine/cena.js, engine/diretor.js,
  engine/fluxos.js, engine/receitas.js, engine/desempenho.js, engine/lotes.js, assets/animations/,
  assets/characters/, tools/validar.mjs, tools/esboco.mjs, tools/video.mjs, tools/check.mjs, tools/testes.mjs.
- Antes de começar, escreva docs/PLANO-V5.md: o que existe de verdade (investigado no código, não suposto),
  gargalos medidos com `npm run desempenho`, e as etapas abaixo adaptadas ao que você encontrou.

## 1. A ideia da V5: AÇÃO E CONSEQUÊNCIA
O canal usa a estrutura "erros até a perfeição": tentativa → erro → porquê → nova tentativa → jeito certo.
Hoje o motor mostra coisas aparecendo e se movendo, mas não mostra COISAS DANDO ERRADO de forma física e
convincente, nem personagens USANDO objetos de verdade. A V5 resolve isso:
"tudo que a narração diz acontece na tela, com causa e efeito visíveis".

## 2. Regras inegociáveis
1. Compatibilidade: tudo novo só liga com `"versao": 5`. Projetos V1–V4 renderizam igual
   (prove com `node tools/comparar.mjs` dentro do ruído já medido, e hash do storyboard expandido no check).
2. Determinismo: mesma entrada → mesmo vídeo. Sem Math.random solto, sem física dependente de FPS.
   Simulação física é PRÉ-CALCULADA (assada) no carregamento com passo fixo e semente, e o player só lê
   a pose no instante t (o player continua sendo função pura de t; render paralelo por pedaços continua funcionando).
3. Sem IA em tempo de execução e sem internet: diretor, inspetor e escolhas são regras locais.
4. Sem dependência nova pesada. Se precisar de física, escreva um solver simples próprio (corpos rígidos
   com caixa/esfera, gravidade, quique, atrito, empilhamento) ou justifique uma lib pequena no PLANO-V5.
5. Economia de tokens do agente: leitura obrigatória (AGENTE.md + RESUMO.md) não pode passar de 15 KB.
   Detalhes novos vão para `npm run ajuda -- <tópico>` e `npm run catalogo`.
6. Estilo low-poly colorido e alegre se mantém. Nada de motor/página paralela: estenda o que existe.
7. Desempenho: perfil "equilibrado" não pode ficar mais de 15% mais lento que a V4 no projeto exemplo-v4.

## 3. Etapas (cada uma: implementar → testar → corrigir → documentar → checar compatibilidade)
1. FÍSICA ASSADA: módulo engine/fisica.js. Corpos rígidos simples, gravidade, quique, atrito,
   empilhar/desmoronar, rolar, tombar. No storyboard: `"fisica": {"alvo": "...", "evento": "cair|tombar|rolar|desmoronar|quicar", "em": "+1.2"}`.
   Resultado gravado como trilha de poses por objeto; LOD e lotes continuam funcionando.
2. FALHAS PRONTAS (o coração do canal): biblioteca `falhas` com efeitos de erro reconhecíveis:
   quebrar em pedaços (fratura low-poly pré-cortada), rachar, desabar, vazar/derramar (partículas),
   queimar/fumaça, curto-circuito (faíscas), murchar (planta), afundar, explodir de leve (cartoon),
   enferrujar/apodrecer (transição de material), escorregar e cair (personagem).
   Cada falha tem som automático (tools/som), reação do personagem (susto/frustração) e texto `erro` opcional.
3. TENTATIVAS: novo bloco de cena `"tentativas": [{"acao": "...", "resultado": "falha:desabar"}, ..., {"acao": "...", "resultado": "sucesso"}]`.
   O motor repete a mesma montagem com variações, numera ("TENTATIVA 2"), reinicia o estado entre elas
   (rebobinar estilizado ou corte), e na de sucesso aplica brilho/confete/texto `acerto`.
   Integrar no `npm run esboco -- --estrutura tentativa_e_erro`.
4. INTERAÇÃO MÃO–OBJETO: IK de braço (2 ossos) para pegar, segurar, carregar, entregar, empurrar, girar,
   martelar, regar, despejar; objeto preso à mão e solto na física. Ex.: `{"acao": "pegar", "quem": "mundinho", "objeto": "martelo", "em": "+0.5"}`.
   O diretor V4 passa a mapear verbos da fala para essas ações. Pés não podem deslizar (o check mede).
5. CONTINUIDADE: modo `"plano_sequencia": true` (câmera contínua entre frases no mesmo mundo, sem corte),
   objetos e estados carregados de uma cena para a próxima (o que quebrou continua quebrado),
   cortes no ritmo das palavras fortes quando não for plano-sequência.
6. INSPETOR AUTOMÁTICO (economiza tokens do agente): após a prévia, `npm run video -- <proj> --previa` gera
   render/inspecao.json + resumo curto no terminal, checando por regra (projeção 3D, sem IA):
   objeto principal dentro do quadro e não cortado, rosto de quem fala visível e de frente, texto
   sobreposto à legenda, objeto flutuando ou atravessando o chão, câmera dentro de objeto, cena "parada"
   (pouco movimento medido entre quadros), a cena mostra o objeto citado na frase.
   Problemas mecânicos são corrigidos sozinhos com `--corrigir`; o agente só abre a folha quando o inspetor apontar algo.
7. DETERMINISMO TOTAL: elimine o ruído de 0,4–0,7% entre execuções (relatório V4, seção 4).
   Duas execuções iguais devem dar o mesmo hash de imagem.
8. DOCS E TESTES: atualize AGENTE.md (seção curta "4c. V5"), catalog/RESUMO.md, `npm run ajuda` (fisica,
   falhas, tentativas, acoes, inspetor), galeria, `npm run check` (novas verificações), projeto
   projects/exemplo-v5 (vídeo de ~40 s "por que sua planta morre" com 3 tentativas e o jeito certo),
   package.json 5.0.0, VERSAO.txt, PROMPT.md ("Use a versão 5"), e tools/empacotar.mjs gerando kit computador e celular.

## 4. Entrega final
- docs/RELATORIO-V5.md no mesmo formato do RELATORIO-V4.md: números contados por script (node tools/contar.mjs),
  tabela V4 → V5, medições de desempenho, compatibilidade (comparação de pixels), bugs achados, e
  LIMITAÇÕES HONESTAS (o que não foi testado em aparelho real, o que a física simples não faz).
- `npm run check` e `npm run testes` passando. Liste o que falhou e por quê, se algo falhar.
- Não invente números: tudo que estiver no relatório tem que ter saído de um comando.

Comece pela etapa 0 (ler e escrever o PLANO-V5.md) e me mostre o plano antes de codar a etapa 1.
```

**Preencha** `{CAMINHO DA PASTA}`. Se o Gemini não tiver acesso à pasta, mande junto um zip do kit (sem `node_modules`, `.voz` e `render/`).
