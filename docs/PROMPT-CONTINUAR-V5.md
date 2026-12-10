# Prompt — continuar a V5 do Kit de Vídeos 3D (fazer SÓ o que falta)

Você é engenheiro sênior de three.js + Node (ESM) e de "experiência do agente". Este kit gera vídeos 3D explicativos (canal MundoModelado). A V5 está **pela metade**: as etapas 1 a 5 estão prontas e testadas, a 6 está em andamento. Sua tarefa é terminar **só o que falta** do plano, sem refazer nada pronto. Responda em português do Brasil, com mensagens curtas.

## Leia primeiro (só isto)
1. `docs/PLANO-V5.md`, seção 5: a tabela das etapas, com o aceite e o STATUS de cada uma (✅ = pronta, ⬜ = falta).
2. `docs/PROMPT-V5.md`: o pedido original e as regras.
3. `AGENTE.md`: só para saber o que o criador lê. A §7 dele e o `config/canal.json` ficam **intocados**.

Não abra o código dos assets inteiro. Use `npm run ajuda -- <tópico>` e `npm run catalogo -- buscar|ver <nome>`.

## Estado atual (medido com `node tools/contar.mjs`)
Objetos 1011 · personagens 201 · animações 222 · animais 110 · cenários 60 · leitura obrigatória ≈ 13,7 KB.

Esses números **ainda não contam como feitos**: as miniaturas dos itens novos não foram aprovadas e a etapa 6 não passou em `check`/`testes`.

**Já feito na etapa 6** (commit "V5 etapa 6 (em andamento)"):
- `assets/scenery/v5_familias.js`: famílias por tabela, cada item com o campo `familia`.
  - casa 48, prédio 42, loja 45 (com letreiro), carro 48, móvel 45, rocha 42;
  - mais 28 animais quadrúpedes.
- `assets/characters/presets_v5.js`: 37 profissões brasileiras novas. Funcionam no gerador (`{"preset":"pessoa","profissao":"carteiro"}`) e como 74 personagens prontos (`<profissao>_homem` e `<profissao>_mulher`).
- `assets/animations/clips_v5.js`: 67 animações em 4 grupos (apontar, mexer em partes, apresentador, corpo).
- `engine/interiores_v5.js`: 14 cenários internos. Só funcionam com `"versao": 5`, e o validador já bloqueia nas versões anteriores.
  - Lista: sala_de_estar, consultorio, farmacia, padaria, academia, salao_beleza, oficina, garagem, lavanderia, quarto_crianca, estudio, museu, cinema, loja_roupas.
  - Eles ainda não entram no "cenário pela fala" automático; isso é opcional.
- `tools/aprovar.mjs`: monta uma cena por item novo e roda o inspetor (`render --conferir`). Reprova o item que sai do quadro, flutua ou deixa a tela vazia. O resultado vai para `catalog/aprovacao.json`. **Ele ainda não foi rodado até o fim.**

## O que falta (nesta ordem; um commit por etapa concluída)

### Etapa 6, terminar
1. Rode `node tools/aprovar.mjs --trabalhadores 1`. São cerca de 450 cenas e demora: rode em segundo plano. Conserte os itens reprovados e rode de novo até ficarem 0, ou só os que não têm conserto, anotados.
2. Faça `tools/contar.mjs` contar os itens novos da V5 (objetos com `familia`, clips com `v5`, `PRESETS_V5` e `FUNDOS_V5_NOMES`) **só se estiverem aprovados** em `catalog/aprovacao.json`. Se o arquivo não existir, os itens novos não contam.
   - Aceite: objetos ≥ 1000 · personagens ≥ 200 · animações ≥ 220 · animais ≥ 110 · cenários ≥ 60.
3. Crie `catalog/faltas.json` a partir das narrações reais (`projects/*/narracao.txt`): substantivos citados que não têm asset nem receita, com contagem.
4. Dê suporte a `"elenco"` no `config/canal.json` (personagens fixos do canal), lido pelo esboço e pelo diretor. Mexa só no código: **não altere o canal.json do criador**; documente o formato.
5. Animais em grupo: um jeito curto de pôr bando ou rebanho (por exemplo `"grupo": {"asset":"vaca","n":6,"area":[...]}`), com fase variada. Documente.
6. Atualize o catálogo e a galeria: `npm run catalog` e `npm run galeria -- --trabalhadores 1`.
   - O `catalog/RESUMO.md` agrupa por **família**, em uma linha por família com o padrão de nome (ex.: `casa_<estilo>_<cor>`), em vez de listar centenas de nomes.
   - A leitura obrigatória (`AGENTE.md` + `RESUMO.md`) fica **≤ 14 KB**.
7. Escreva `docs/referencia.md` e `npm run ajuda`: famílias, profissões novas, grupos de animação, cenários V5 e grupos de animais.
8. Rode `npm run check` e `npm run testes`. A seção 2 dos testes renderiza todos os `FUNDOS_NOMES`, então os 14 novos precisam passar. Depois atualize o STATUS da etapa 6 com os números dos comandos e faça o commit "V5 etapa 6: mais conteúdo".

### Etapa 7 (Mundo vivo)
Faça o que está na linha 7 do plano, no essencial. Aceite:
- quadro médio do `exemplo-v4` **≤ 757 ms** (medido com `npm run desempenho`);
- teste automático garantindo que nada da vida entra no sujeito nem no corredor da câmera;
- render determinístico (mesmo hash em duas rodadas);
- LOD em 3 níveis.

### Etapa 8 (Diretor V5 e entrega)
- O diretor entende "por dentro / como funciona / camada / partes".
- O esboço V5 já vem preenchido.
- Crie `projects/exemplo-v5`, com cerca de 45 s mostrando a descarga por dentro.
- `AGENTE.md`: só uma seção curta "4c. V5". A §7 fica intacta.
- `npm run ajuda -- v5 geradores rotulos grupos por_dentro inspetor` funcionando.
- `package.json` na versão 5.0.0, `VERSAO.txt` e `PROMPT.md` atualizados.
- `docs/RELATORIO-V5.md`, no mesmo formato de `docs/RELATORIO-V4.md`. **Todos os números saem de comando** (`contar.mjs`, `desempenho`, `testes`). Nada inventado.
- Limites: leitura obrigatória ≤ 14 KB e storyboard ≤ 5,2 KB por minuto.
- Nada muda no kit do celular.

**Etapa 9 (bônus): pule.**

### Limpeza final e grafo
- Apague só as cópias de teste que você criar (`projects/_teste-*`, `projects/_aprovar`, `projects/_miniaturas`).
- Opcional, pendente da etapa 3: uma textura só para textos com o mesmo texto e estilo.
- **Por último**, com tudo commitado, atualize o grafo do código com `graphify update .`. É só código, roda local, sem LLM e sem chave, e atualiza `graphify-out/` (graph.json, graph.html e GRAPH_REPORT.md). Confira no `GRAPH_REPORT.md` se os arquivos novos da V5 entraram, por exemplo `v5_familias.js`, `clips_v5.js` e `interiores_v5.js`. Faça commit de `graphify-out/` (menos `cache/`).
  - Se `graphify` não estiver instalado, **não instale sem permissão**: avise o criador e pule.

## Regras (obrigatórias)
- **PC do criador: Windows, 8 GB de RAM.** Render, galeria, aprovação e testes **sempre com `--trabalhadores 1`**. Nunca rode dois Chromes pesados juntos.
- **Nunca apague nem reescreva os projetos do criador** em `projects/`. Testes usam CÓPIAS em `projects/_teste-*`.
  - Este .zip veio **sem** a pasta `projects/`. Os testes que copiam `projects/exemplo-v4` (inspetor, desempenho) precisam dela: trabalhe na pasta original do kit, ou peça ao criador para copiar `projects/exemplo-v4` para dentro.
- Git: a pasta original tem `.git`; faça um commit por etapa, terminando com a linha de coautoria. Se você estiver só com o .zip (sem `.git`), rode `git init`, crie o `.gitignore` (node_modules, .voz, projects/*/render, graphify-out/cache, *.wav, *.mp4, .env) e faça o commit "V5 parcial".
  - Não tente consertar `.git/corrompidas/`: é do disco D: (precisa de reparo do Windows).
- Dependência nova só com justificativa no plano e permissão do criador. Nada pode precisar de internet no render.
- Pare e pergunte só para: instalar algo, apagar algo do criador ou gastar crédito pago.
- **Nunca marque como feito o que não passou no teste.** Projetos antigos (V1–V4) precisam continuar idênticos: o teste "antigos" compara o hash.
- Não escreva motor novo: reaproveite os construtores (`register`, `comodo`, `quadrupede`, `gerarPessoa`, `registrarClipsV4/V5`) e as tabelas.
- Chaves de API nunca no chat nem em arquivos. O `.env` nunca entra em commit nem em .zip.
- **Economia de tokens**:
  - mensagens curtas, relatando só ao fim de cada etapa;
  - comandos em lote;
  - abra imagem só quando um teste falhar ou para uma folha de conferência;
  - testes completos uma vez por etapa;
  - conteúdo novo sempre por tabela.

## Entrega final no chat (5–8 linhas)
O que mudou na V5, um exemplo de storyboard V5 de até 6 linhas e o que ficou pendente.
