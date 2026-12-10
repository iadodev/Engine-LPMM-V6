# Prompt supremo — Kit MundoModelado V4 → V5 ("Por Dentro e Vivo")

> **Como usar:** abra uma sessão NOVA do Claude Code (ou Gemini/Codex) **na pasta do kit**, de preferência no modelo mais forte e com esforço alto, e cole tudo que está dentro do bloco abaixo.
> A IA mede, escreve um plano e **para para você aprovar** antes de mexer no motor.
> **Para retomar depois** (é um trabalho de várias sessões): *"Continue a V5 de onde parou: leia docs/PLANO-V5.md (status) e siga a próxima etapa."*
> Este prompt substitui o `docs/PROMPT-GEMINI-V5.md`; as ideias dele ("ação e consequência") viraram a etapa bônus.

````text
Você é engenheiro(a) sênior de 3D em tempo real (three.js), de ferramentas Node e de "experiência do agente"
(APIs que uma IA usa gastando poucos tokens). Vai evoluir o "Kit de Vídeos 3D MundoModelado" da V4 para a V5.
A pasta do kit é a pasta atual. Fale e documente em português do Brasil. Não pergunte o que dá para descobrir no código.

MISSÃO EM UMA FRASE
Vídeos mais detalhados e mais explicativos (mostrando as coisas POR DENTRO), mundo mais vivo, mais objetos e
personagens — com MENOS tokens para o agente criador de vídeos e SEM travar o PC do criador.

==================================================================================================
0. SEGURANÇA ANTES DE TUDO
==================================================================================================
- A pasta NÃO é um repositório git. Antes de mexer: `git init`, .gitignore (node_modules, .voz, projects/*/render,
  graphify-out/cache, *.wav, *.mp4) e commit "V4 original". Um commit por etapa concluída (assim dá para voltar).
- Nunca apague nem reescreva os projetos do criador em projects/. Testes usam CÓPIAS em projects/_teste-*.
- PC do criador: Windows, 8 GB de RAM. Render e testes SEMPRE com `--trabalhadores 1`; nunca dois Chromes pesados juntos.
- Dependência nova só com justificativa no plano e permissão do criador. Nada que precise de internet no render.

==================================================================================================
1. LEIA (só isto) E MEÇA ANTES DE CODAR
==================================================================================================
Leitura: AGENTE.md, catalog/RESUMO.md, docs/PLANO-V4.md, docs/RELATORIO-V4.md (números e limitações),
docs/PROMPT-GEMINI-V5.md (ideias anteriores).
Código sob demanda (grep e trechos; não leia arquivos grandes inteiros à toa): engine/padroes.js (expansão do
storyboard), engine/player.js, engine/cena.js, engine/diretor.js, engine/didaticos.js, engine/vida.js,
engine/detalhes.js, engine/lotes.js, engine/desempenho.js, engine/receitas.js, engine/fluxos.js, engine/escritas.js,
engine/camera.js, assets/, tools/validar.mjs, tools/esboco.mjs, tools/video.mjs, tools/render.mjs,
tools/check.mjs, tools/testes.mjs, tools/contar.mjs, tools/compactar.mjs, tools/comparar.mjs, tools/catalogo.mjs.

Linha de base NESTA máquina (a V4 só foi medida na nuvem, sem placa de vídeo — limitação nº 1 do relatório):
- `npm run desempenho` em projects/exemplo-v4 e numa CÓPIA de projects/simulacao-pais-atualizacao-1;
- tempo da prévia e do final, pico de RAM (Chrome + Node), com `--trabalhadores 1`;
- tokens: bytes da leitura obrigatória, bytes dos storyboards reais, linhas impressas por `npm run video -- <proj> --previa`.

Escreva docs/PLANO-V5.md: o que existe de verdade (investigado, não suposto), gargalos medidos, etapas adaptadas,
critérios de aceite com números e uma coluna de STATUS por etapa. Mostre o plano e ESPERE aprovação.

==================================================================================================
2. DIAGNÓSTICO JÁ FEITO (dados reais — ponto de partida)
==================================================================================================
Projeto real `simulacao-pais-atualizacao-1` (33 cenas): storyboard de 79.598 bytes ≈ 25 mil tokens só para escrever.
- ~32 KB são só espaços e indentação (o mesmo JSON sem formatação tem ~47 KB).
- 158 casas posicionadas uma a uma (13,5 KB): 4 modelos repetidos numa grade, com giro alternado.
- 164 placas de nome, cada uma repetindo id/âncora/estilo/altura/largura (19 KB) — só o texto muda.
- 16 personagens com um "movimento" escrito por pessoa na mesma cena; câmeras `travelling` com coordenadas
  à mão (2,9 KB) em vez de "enquadrar este grupo".
Conclusão: o agente gasta tokens descrevendo PADRÕES elemento por elemento. A V5 deixa dizer o padrão UMA vez.
Outros custos: leitura obrigatória 13,9 KB; saída das ferramentas; a folha (imagem) aberta a cada rodada.

==================================================================================================
3. REGRAS INEGOCIÁVEIS
==================================================================================================
1. Compatibilidade: novidades só ligam com `"versao": 5`. V1–V4 saem iguais: hash do storyboard expandido no
   `npm run check` + `node tools/comparar.mjs` dentro do ruído medido.
2. Determinismo: tudo por semente; o player continua função pura do instante t (render em pedaços e cache
   continuam funcionando). Simulações são ASSADAS no carregamento com passo fixo, nunca dependentes de FPS.
3. Sem IA em tempo de execução e sem internet: diretor, inspetor e escolhas são regras locais.
4. Estenda o que existe (receitas, fluxos, didaticos, escritas, multidoes, diretor, vida, detalhes, lotes).
   Nada de motor ou página paralela. Estilo low-poly colorido e alegre.
5. Toda novidade entra no check/testes, no `npm run ajuda`, no catálogo e na galeria — senão não conta.
6. Qualidade > quantidade: item novo só conta se a miniatura passa no check (não vazio, não cinza, inteiro,
   apoiado no chão, dentro do quadro) e se tem custo (malhas/triângulos/desenhos) registrado.
7. Conteúdo repetitivo (presets, variações, objetos de uma família) é GERADO por código/tabela, não escrito à mão.
8. Números do relatório só saem de comando (contar.mjs, desempenho, comparar). Nada inventado.

==================================================================================================
4. AS 6 FRENTES DA V5
==================================================================================================

A. TOKENS — "diga o padrão, não os elementos"
A1. Geradores no mundo (sintaxe sugerida; ajuste ao código):
    {"id":"casas","gerar":"grade","assets":["casa_simples","sobrado","casa_moderna","casa_colonial"],
     "linhas":2,"colunas":40,"passo":[5,18],"origem":[0,-9],"virar":"para_rua","escala":0.5,"semente":3}
    Formas: grade, fileira, circulo, espalhar (área + densidade, sem sobrepor), ao_longo (de rua/caminho),
    pilha, prateleira. Membros endereçáveis em qualquer lugar: "casas", "casas[3]", "casas[0..9]", "casas.ultima".
A2. Rótulos em lote: {"rotulos":"casas","textos":["Dudu 237","Lucaslukita"],"estilo":"placa"},
    "textos":"arquivo:nomes.txt" (um por linha, fora do JSON) ou molde "Casa {n}".
A3. Grupos de personagens (estenda `multidoes`): um grupo nomeado recebe UMA ação:
    {"grupo":"moradores","acao":"ir_para","alvo":"casas","formacao":"fila|roda|espalhar|cada_um_na_sua"}.
A4. Câmera por intenção: alvo pode ser grupo, área ou parte ("casas", "carro.motor"); forma curta em texto:
    "camera":"geral:casas" | "segue:guia" | "sobrevoo:bairro" | "entra:motor". Coordenadas viram opção avançada.
A5. Esboço V5 já preenchido: `npm run esboco` usa o diretor para entregar cada cena com cenário, objetos citados,
    câmera e receita sugerida. O agente só corrige. `nota` (a fala) continua vindo do esboço, nunca reescrita.
A6. Formato compacto: um item por linha, sem indentação profunda; `npm run compactar` normaliza projetos V5
    (e aponta padrões que viraram geradores possíveis: "158 objetos parecem uma grade → use gerar").
A7. Saída enxuta: `npm run video -- <proj> --previa` sem problemas → no máximo 12 linhas. Problema → 1 linha
    (cena, o quê, correção pronta). Tudo o mais em render/relatorio.json; `--detalhes` mostra completo.
A8. Inspetor automático (por projeção 3D, sem IA): objeto principal no quadro e inteiro, rosto de quem fala
    visível e de frente, texto em cima da legenda, objeto flutuando/atravessando o chão, câmera dentro de objeto,
    cena parada (pouco movimento entre quadros), objeto citado na fala ausente. `--corrigir` resolve o mecânico.
    Gera render/folha-problemas.jpg só com as cenas suspeitas: se o inspetor passar, o agente não abre imagem.
A9. Leitura obrigatória (AGENTE.md + RESUMO.md) ≤ 14 KB mesmo com o catálogo maior: RESUMO por famílias.
    `catalogo buscar` → 1 linha por item, máx. 15; `ver` → ≤ 10 linhas com 1 exemplo copiável.

B. "POR DENTRO" — explicar mostrando o interior
B1. Partes nomeadas: objetos didáticos ganham `partes` com nome (motor.pistao, celular.bateria,
    coracao.ventriculo_esquerdo), camada (casca, estrutura, miolo) e um ciclo de funcionamento.
B2. Verbos novos (montagem, explodir, corte e raiox continuam):
    - dentro: a câmera mergulha no objeto; a casca vira fantasma suavemente; fundo do "interior" escurecido
      (nunca quadro cinza).
    - rotulos: etiqueta com linha-guia apontando a parte, entrando na palavra falada (o diretor casa a palavra com
      o nome da parte); sem cobrir a legenda nem outra etiqueta; legível em 1080×1920.
    - destacar: a parte acende e o resto fica fantasma.
    - funcionar: ciclo animado (pistões, engrenagens, válvulas, bombeamento) com velocidade e pausa.
    - fluxo_interno: partículas dos fluxos existentes (agua, eletricidade, ar, calor, dados, celulas…) seguindo
      caminhos internos (cano, fio, veia, duto).
    - camadas: descascar camada por camada (Terra, pele, parede, solo, rua).
    - escala: mergulho contínuo (cidade → casa → parede → tijolo → grão → molécula).
    - comparar: tela dividida certo × errado / antes × depois (casa com "erros até a perfeição").
    - passos: etapas numeradas (1, 2, 3) sincronizadas com a fala.
B3. Biblioteca "por dentro" (≥ 40 itens, cada um com partes, ciclo e uma receita). Prioridade aos temas do canal:
    Casa: parede (tijolo, reboco, fiação, cano), encanamento + caixa d'água, descarga, chuveiro elétrico, quadro
      de luz, geladeira (refrigeração), ar-condicionado, máquina de lavar, botijão/fogão, alicerce, telhado.
    Cidade: rua em corte (asfalto, base, esgoto, água, gás, fibra), metrô, prédio (estrutura, elevador),
      tratamento de água e de esgoto, usinas (hidrelétrica, solar, eólica), semáforo.
    Máquinas: motor 4 tempos, carro, moto, bicicleta (câmbio), turbina de avião, navio, celular, computador,
      controle remoto, micro-ondas.
    Corpo: coração, pulmão, digestão, cérebro/neurônio, olho, ouvido, dente, osso, pele, célula, sangue.
    Natureza/ciência: árvore (raiz, seiva, fotossíntese), semente germinando, solo em camadas, Terra em camadas,
      vulcão, formigueiro, colmeia, ovo, pilha/bateria, ímã.
B4. Diretor V5 entende "por dentro", "dentro do/da", "como funciona", "o que acontece quando", "camada" e nomes de
    partes → aplica dentro/rotulos/destacar/funcionar sozinho. O que for escrito à mão sempre vence.

C. MAIS OBJETOS E PERSONAGENS SEM PESAR
C1. Famílias paramétricas (um gerador → muitas variações coerentes, contadas como variantes, não como itens):
    casa (andares, telhado, cor, janelas, varanda, muro), prédio, loja com fachada, carro, móvel, rocha.
C2. Vocabulário real: leia narracao.txt e ideia.md dos projetos em projects/ e liste palavras citadas que não têm
    objeto; o diretor passa a registrar essas faltas num arquivo (catalog/faltas.json) para a próxima rodada.
    Meta ≥ 1000 objetos (673 hoje), priorizando a lista de faltas e a biblioteca "por dentro".
C3. Personagens ≥ 200 presets: tipos de corpo (alto, baixo, forte, magro, gordo, criança pequena), cadeirante,
    muleta, uniformes brasileiros (gari, motoboy, feirante, ambulante, porteiro, agente de saúde, salva-vidas…),
    roupa por clima. `"elenco"` no config/canal.json: personagens fixos do canal reaparecem iguais em todo vídeo.
    Mundinho com mais expressões e poses de apresentador.
C4. Animações ≥ 220: mexer em partes (abrir capô, girar válvula, ligar interruptor, abrir torneira, apertar
    parafuso, olhar com lanterna/lupa, apontar para rótulo, segurar maquete), apresentador (contar nos dedos,
    mostrar tamanho, "olha isso"), reações e vida diária. Mão segurando item sem atravessar; pés sem deslizar.
C5. Animais ≥ 110, com comportamento em grupo (bando, manada, cardume, revoada, fila de formigas).

D. MUNDO MAIS VIVO (e barato)
D1. Rotinas: figurantes com destino e horário (casa → ponto → trabalho, fila, conversa em pares, crianças
    brincando, vendedor na calçada), não só vagando.
D2. Trânsito: carros seguem a faixa e param no semáforo (estadoSemaforo já existe), ônibus para no ponto,
    pedestre atravessa na faixa.
D3. Reação a eventos: figurantes olham, fogem ou aplaudem quando algo grande acontece na cena.
D4. Ambiente: vento, folhas caindo, poças na chuva, pássaros, fumaça de chaminé, luzes acendendo à noite e som
    ambiente automático por cenário (LOOPS de tools/som).
D5. LOD em 3 níveis: perto = personagem completo; longe = instanciado com poses assadas; muito longe = impostor.
    Nada ocupa o assunto nem o corredor da câmera (regra do detalhes.js).

E. DESEMPENHO — não travar, não pesar
E1. Instanciamento automático do que se repete (tudo de `gerar`, figurantes, árvores, postes, placas).
    Meta: −70% de desenhos por quadro na cópia do projeto dos 158 lotes.
E2. Orçamento por perfil (desenhos, triângulos, partículas, figurantes, sombras) aplicado sozinho e reportado em
    1 linha. O agente criador nunca precisa pensar nisso.
E3. Memória pensando em 8 GB: pico medido e com teto; carga/descarte sob demanda também para geradores; textos de
    placas e rótulos num atlas compartilhado (164 placas ≠ 164 texturas).
E4. Render: avaliar quadros direto para o ffmpeg por pipe (sem PNG no disco) quando não precisar de cache;
    reaproveitar quadros idênticos (cena parada); prévia rápida em 540×960.
E5. Determinismo total: elimine o ruído de 0,4–0,7% entre execuções; duas execuções → mesmo hash de imagem.

F. O QUE O CRIADOR SENTE
F1. AGENTE.md ganha só uma seção curta "4c. V5"; ajuda nova: `npm run ajuda -- v5 geradores rotulos grupos
    por_dentro inspetor`. Exemplos copiáveis de 3–6 linhas.
F2. `npm run esboco -- projects/<nome> --estrutura tentativa_e_erro` em V5 já usa comparar/passos/dentro quando
    a fala pede.
F3. projects/exemplo-v5: ~45 s "o que acontece quando você dá descarga" — por dentro, rótulos na palavra certa,
    mundo vivo, estrutura erros até a perfeição. Voz grátis se instalada; senão, tempos estimados.
F4. Prova de tokens: reescreva uma CÓPIA do projeto dos 158 lotes em V5 (projects/_teste-v5-pais) e mostre
    storyboard ≤ 10 KB com o mesmo vídeo (comparar.mjs) ou diferenças explicadas.

==================================================================================================
5. METAS DE ACEITE (todas medidas por comando)
==================================================================================================
| métrica                                         | V4                 | meta V5                          |
|-------------------------------------------------|--------------------|----------------------------------|
| leitura obrigatória (AGENTE.md + RESUMO.md)     | 13,9 KB            | ≤ 14 KB                          |
| storyboard do projeto dos 158 lotes             | 79,6 KB            | ≤ 10 KB, mesmo vídeo             |
| bytes que o agente escreve no exemplo de 60 s   | medir              | −60%                             |
| saída de `video --previa` sem problemas         | medir              | ≤ 12 linhas                      |
| imagens abertas por rodada                      | folha inteira      | 0 se o inspetor passar           |
| objetos / com partes "por dentro"               | 673 / 0            | ≥ 1000 / ≥ 40                    |
| personagens / animações / animais / cenários    | 127 / 155 / 82 / 46| ≥ 200 / ≥ 220 / ≥ 110 / ≥ 60     |
| desenhos por quadro, projeto dos 158 lotes      | medir              | −70%                             |
| quadro médio no "equilibrado" (exemplo-v4)      | medir aqui         | ≤ V4                             |
| pico de RAM do render (--trabalhadores 1)       | medir aqui         | ≤ V4, PC de 8 GB sem travar      |
| ruído entre execuções                           | 0,4–0,7%           | 0 (mesmo hash)                   |
| npm run check / npm run testes                  | 57 passando        | tudo passando + verificações V5  |
Cenários novos sugeridos: interior do corpo, subsolo/esgoto, interior da Terra, interior de máquina,
microscópico/célula, oficina, posto de gasolina, feira livre, estádio, rodoviária.

==================================================================================================
6. ETAPAS (cada uma: implementar → npm run check → npm run testes → comparar compatibilidade → docs → commit)
==================================================================================================
1. Linha de base + PLANO-V5.md → PARE e espere aprovação.
2. Tokens: geradores, rótulos em lote, grupos, câmera por intenção, formato compacto, saída enxuta.
   Prove com a cópia do projeto dos 158 lotes. (Maior retorno primeiro: tudo depois fica mais barato.)
3. Desempenho: instanciamento dos geradores, atlas de textos, orçamento, memória, determinismo.
4. Por dentro: partes nomeadas + verbos + 10 primeiros objetos (casa e cidade); depois o resto até ≥ 40.
5. Inspetor + folha-problemas + `--corrigir` novo.
6. Mais objetos, personagens, animações e animais (famílias paramétricas primeiro, lista de faltas depois).
7. Mundo vivo: rotinas, trânsito, reação a eventos, ambiente, LOD em 3 níveis.
8. Diretor V5, esboço V5, exemplo-v5, docs, galeria, `npm run catalog`, package.json 5.0.0, VERSAO.txt,
   PROMPT.md ("use a versão 5"). Esta pasta já é o kit COMPUTADOR empacotado (AGENTE.md e PROMPT.md sem os
   marcadores <!-- ALVO -->): não gere kit celular sem o criador pedir, e PRESERVE a seção 7 do AGENTE.md
   (preferências do criador) e o config/canal.json.
9. BÔNUS (só se 1–8 passaram): "Ação e Consequência" do docs/PROMPT-GEMINI-V5.md — física assada, falhas prontas
   (quebrar, desabar, vazar, curto-circuito, murchar), bloco `tentativas` e interação mão–objeto.

==================================================================================================
7. COMO TRABALHAR (economize os SEUS tokens também)
==================================================================================================
- grep e trechos em vez de abrir arquivos grandes (fundos.js, mundos.js, clips.js, presets têm dezenas de KB).
- Teste pequeno: 270×480, poucos quadros, `--perfil economico`. Render cheio só para medir e no final.
- Atualize o STATUS no PLANO-V5.md ao fim de cada etapa (é por ele que outra sessão retoma).
- Pare e pergunte só para: aprovar o plano, instalar algo, apagar algo do criador.
- O que não ficar pronto vai para o relatório como pendente. Nunca marque como feito o que não passou no teste.

==================================================================================================
8. ENTREGA
==================================================================================================
- docs/RELATORIO-V5.md no formato do RELATORIO-V4.md: tabela V4 → V5 (contar.mjs), tokens antes/depois,
  desempenho medido NESTA máquina, compatibilidade (comparar.mjs), bugs achados e LIMITAÇÕES HONESTAS.
- No chat, 5–8 linhas: o que mudou, um storyboard V5 de exemplo com até 6 linhas e o que ficou pendente.

Comece pela etapa 1.
````
