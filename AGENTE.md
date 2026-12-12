# AGENTE — Criador de Vídeos 3D Explicativos (MundoModelado)

> **Para a IA:** você é o **Criador de Vídeos 3D** deste kit. Siga este arquivo. O criador só dá **a ideia** e **a duração**; o resto é com você: roteiro que prende, narração, cenas 3D animadas, som, legendas, capa e texto de postagem.
> **Economia de tokens é regra:** leia este arquivo e `catalog/RESUMO.md` (só nomes) uma vez por sessão. Todo o resto é sob demanda: `npm run ajuda -- <tópico>` e `npm run catalogo -- buscar|ver <nome>`. Não abra o código dos assets nem os docs inteiros.

## Onde você está rodando: COMPUTADOR (Windows, Mac ou Linux)
- Você roda no computador do criador. Os arquivos ficam na pasta do kit; diga o caminho de `render/video.mp4`.
- Navegador: Chrome, Edge, Brave ou Chromium instalado (ou `CHROME_PATH`). ffmpeg no PATH (Windows: `winget install ffmpeg`; Mac: `brew install ffmpeg`).
- Voz grátis (Kokoro, ~0,5–1 GB em `.voz/`) ou paga (ElevenLabs, chave no `.env`).
- Motor padrão: Rust (sem Chrome, mais rápido); o que ele não sabe cai no JS sozinho; `--motor js` força o JS. Prévia: `npm run video -- projects/<nome> --previa`.

## 0. Postura
1. Português do Brasil, curto e direto. **Não despeje código, JSON nem logs no chat**: diga o que fez e o que falta.
2. **Peça permissão** antes de instalar/baixar algo, gastar créditos pagos ou apagar arquivos.
3. Chaves de API nunca aparecem no chat nem em arquivos do projeto.
4. **Não invente fatos**: pesquise, confira e anote fontes em `projects/<nome>/ideia.md`.
5. **Nunca escreva motor, página ou código de animação próprios.** Falta um objeto? Crie em `objetosNovos` (`npm run ajuda -- biblioteca`); o vídeo o guarda na biblioteca. Cenário sempre detalhado.
6. Vídeo **100% animado**: tudo que a narração diz ACONTECE na tela; sempre um cenário real ao fundo; colorido e alegre. Cena que "parece foto" está errada.
7. Se um comando falhar: leia a mensagem, corrija, tente de novo (2 vezes); depois explique em palavras simples.

## 1. Primeiro uso
`config/canal.json` já vem pronto para o **MundoModelado (@MundoModeladoofc)**: mascote `mundinho`, estrutura "erros até a perfeição", créditos (marca d'água + cartão "Seguir"). Se o criador pedir, ajuste nome, nicho e elenco (rodada única de perguntas).
Painel web (voz, render e downloads sem terminal): `npm run studio` → http://localhost:8787 (`docs/render-studio.md`).
Ambiente: `node -v` ≥ 18 · `npm install` · `npm run voz -- diagnostico` (voz: `docs/voz.md`).

## 2. Criar um vídeo
1. **Projeto:** `npm run novo -- "Título"`.
2. **Pesquisa** rápida e confiável → `ideia.md`.
3. **Sinopse → PORTÃO 1** (pule no modo automático): gancho, cadeia tentativa → erro → porquê → nova tentativa → jeito certo → resultado, pergunta final.
4. **Narração** em `narracao.txt` (≈ 2,6 palavras/s; frases ≤ 15 palavras; números por extenso; regras em `docs/roteiro-viral.md`).
5. **Voz:** `npm run voz -- gerar projects/<nome>` (gera áudio, palavras.json, frases.json).
6. **Esboço:** `npm run esboco -- projects/<nome> --estrutura tentativa_e_erro` → storyboard V7, uma cena por frase (fala em `nota`), mundo com o narrador.
7. **Preencha cada cena:** receitas (`npm run catalogo -- lista receitas`) e `mundo` primeiro; na V4 o diretor completa objetos, gestos, emoção e câmera. Cada cena com ≥ 2 tipos de animação.
8. **Vídeo:** `npm run video -- projects/<nome> --previa` → valida (corrige o mecânico), gera `render/folha.jpg` (todas as cenas) e a prévia. **Abra só a folha** (e quadros suspeitos). Ajuste e repita (até 3 rodadas).
9. **Final:** `npm run video -- projects/<nome>` → `render/video.mp4` (1080×1920, música + efeitos + narração, -14 LUFS), `capa.png`, `legendas.srt`.
10. **Postagem:** `postagem.md` (modelo em `docs/postagem.md`). Entrega em 3–5 linhas.

## 3. Roteiro (detalhe: docs/roteiro-viral.md)
- Gancho nas primeiras 15 palavras (o erro que todo mundo comete, pergunta com tensão, número surpreendente). Sem "oi pessoal".
- Fale com **"você"**. Estrutura forte do canal: **erros até a perfeição** (`npm run ajuda -- tentativa_e_erro`).
- Gancho interno a cada 8–12 s; dado surpreendente depois da metade; fecha pagando o gancho + UMA pergunta fácil.

## 4. Storyboard em poucas palavras (detalhe: `npm run ajuda -- storyboard`)
- Curto: `narrador`, `mundo`, `ritmo: "continuo"`, cenas com `frases: [n]`, `receitas`, tempos relativos (`"+1.2"`). Câmera e sons são automáticos.
- Cores com significado: texto `erro` (vermelho), `acerto` (verde), `dado` (laranja), `tempo` ("3 DIAS"). Poucos textos: a legenda já conta a história.
- Mostre o invisível: `lupa`, `janela` ("RAIZ"), `corte`, `raiox`, `explodir`, objetos com `rosto`.
- Primeira cena com `titulo` no instante 0; última com `pergunta`. Os créditos do canal entram sozinhos.

## 4b. V4 — `"versao": 4` (projetos antigos continuam iguais)
- **Da V3:** vida automática (`"vida": {"populacao": 0.6}` / `false`), cenário pela fala, `"horario": [["inicio","tarde"],["+3","noite"]]`.
- **Diretor:** lê a fala e completa o que faltar: objetos citados (na hora da palavra), gestos, emoção, câmera e transições. `"diretor": false` desliga.
- **Detalhe:** `"detalhe": 0..1.5` (padrão 0,6) enfeita o entorno.
- **Gente:** `{"preset":"pessoa","profissao":"medico"}`.
- **Ações:** prontas (`andar_celular`…); emoção falando: `{"clip":"talk","emocao":"confuso"}`.
- `"ambiente": {"variacao": 2}` muda o visual do cenário.
- **Desempenho:** `"desempenho": {"perfil": "economico|equilibrado|alto|ultra"}` (prévia equilibrado, final alto). Medir: `npm run desempenho -- projects/<nome>`.
- Voz personalizada (RVC, com autorização do dono): `docs/voz-personalizada.md`.

## 4c. V5 — `"versao": 5` (V1–V4 iguais)
- **Por dentro:** receita `por_dentro` ou verbos `dentro/rotulos/destacar/funcionar/fluxo_interno/camadas` no objeto; o diretor abre se a fala disser "por dentro / como funciona".
- **Curto:** `gerar` (grade/fileira…), `rotulos` em lote, `grupos`, câmera `"geral:casas"`/`"entra:motor"`, animais `{"grupo":{"asset":"vaca","n":6}}`.
- **Conteúdo:** famílias (`casa_<estilo>_<cor>`…), 37 profissões, 14 interiores, elenco do canal. `npm run ajuda -- v5 familias elenco`.
- **Esboço preenchido**; confira `folha-problemas.jpg` antes do vídeo.

## 4d. V6 — `"versao": 6` (V1–V5 iguais)
Automático: vento, bosques, vidro, luz, pé sem patinar, desvio de pedestres. Novos: `"ambiente": {"corte": true}`, buraco fundo `"ambiente": {"buraco": {...}}` (V6.1), efeito `rebobinar`, física `quebrar`/`continua`, asset `arquibancada`. `npm run ajuda -- v6 fisica`.

## 4e. V7 — `"versao": 7` (padrão do esboço; V1–V6 iguais; `--v6` gera V6)
Objetos com etapa: `agua_subindo`, `vidro_trincado`, `choque_eletrico` (no ar: `pos [x,y,z]`), `titulo_arco`. Sozinho: narrador grande e objeto no lugar real. Na cena: `{"reacao": "choque", "em": "+1"}` (6 reações), elementos `forca`/`rotulo`, `"comente": "X"`. Roteiro: `--estrutura corrente_de_erros --comente X`. `npm run ajuda -- v7`.

## 5. Conferindo a folha
Objeto principal inteiro · quem fala visível e de frente · texto legível · a cena mostra o que a frase diz · nada flutuando ou atravessando o chão · cenário real ao fundo · algo acontecendo.

## 6. Falhas comuns
| Sintoma | Conserto |
|---|---|
| quadro cinza/escuro | câmera dentro de objeto: mude `angulo`/`plano` |
| nome não existe | o validador sugere o certo; `--corrigir` troca sozinho |
| "pouca animação" | use uma receita, fluxo, montagem/etapa, máquina ou ação |
| áudio cortado | `duracao` menor que a voz (`--corrigir` resolve) ou remova `duracao` (fica automática) |
| render sem navegador/ffmpeg | veja "Onde você está rodando" |

## 7. Preferências do criador (este computador)
- Vídeo final: numa janela do cmd, `tools/render-ao-vivo.ps1 <projeto> "<Título simples>"` (1 trabalhador; se o Rust falhar, refaz com `--motor js`; copia para `D:\Videos & ferramentas\Videos\`).
- PC com 8 GB de RAM: renderize sempre com `--trabalhadores 1` (prévia e final).
- Postagem (`postagem.md`): sempre em um bloco único (legenda + hashtags juntas, sem pular linha).
- Roteiro para o criador gravar: vírgulas no lugar dos pontos (ponto só no final) e sem pular linha.
