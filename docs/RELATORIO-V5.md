# Relatório da V5 — MundoModelado (por dentro, conteúdo e mundo vivo)

> Números **contados ou medidos por comando** na pasta original do kit (Windows, 8 GB, `--trabalhadores 1`):
> `node tools/aprovar.mjs`, `node tools/contar.mjs`, `node tools/faltas.mjs`, `npm run desempenho`,
> `npm run check`, `npm run testes` e `npm run video -- … --previa`. Nada aqui é estimado.

## 1. Resumo
- Tudo novo liga com `"versao": 5` (o `npm run esboco` já cria assim, preenchido).
  Projetos V1–V4 expandem idênticos: "9 projetos V1–V4 expandem idênticos" no `npm run check`.
- Leitura obrigatória (AGENTE.md + catalog/RESUMO.md): **13.997 bytes** (meta ≤ 14.000).
- `npm run check`: **tudo certo**. `npm run testes`: **33 ✓, 0 falhas**.
- Tokens: o país de 158 lotes cabe em **9.973 bytes** de storyboard V5 (V4: 79.598).
- Storyboard por minuto: `exemplo-v5` **3,41 KB/min**, país de teste **4,36 KB/min** (meta ≤ 5,2).
- `projects/exemplo-v5`: descarga por dentro, 9 cenas, **45,6 s**, storyboard de **2.654 bytes**;
  prévia com `--trabalhadores 1`: validação ok e inspetor com **0 imagens para abrir**.

## 2. Conteúdo (etapa 6)
Item novo só conta com miniatura aprovada pelo inspetor (`node tools/aprovar.mjs --trabalhadores 1`):
**453 conferidas, 0 reprovadas** → `catalog/aprovacao.json`.

| recurso | contado (`contar.mjs`) | meta |
|---|---|---|
| objetos | 1011 | ≥ 1000 |
| personagens | 201 | ≥ 200 |
| animações | 222 | ≥ 220 |
| animais | 110 | ≥ 110 |
| cenários | 60 (V5 aprovados 14/14) | ≥ 60 |

O que entrou: famílias por tabela (casa 48, prédio 42, loja 45 com letreiro, carro 48,
móvel 45, rocha 42, quadrúpedes 28); 37 profissões brasileiras (74 presets
`<profissao>_homem|mulher` e no gerador); 67 animações (apontar 11, mexer 21,
apresentador 23, corpo 12); 14 interiores V5; elenco fixo do canal; animais em grupo
numa linha. `node tools/faltas.mjs`: **7 narrações, 233 candidatos** em `catalog/faltas.json`.
Galeria e catálogo: **1522 cartões**. RESUMO.md agrupa por família (uma linha por família).

## 3. Mundo vivo (etapa 7)
- Rotinas casa → ponto → trabalho, filas, vendedor, crianças, pares conversando,
  ônibus no ponto, reação a `confete`/`explosao`/`tremor`, folhas, poças, fumaça,
  pássaros, luzes à noite e som ambiente por cenário (LOOPS de `tools/som`).
- `npm run desempenho` (cópia do exemplo-v4, perfil padrão): quadro médio **189,4 ms**
  (meta ≤ 757; p95 1534,1 · máx 3170,4), carregamento 3090 ms, 117 desenhos, 84.049 triângulos.
- Determinismo: o mesmo hash em duas rodadas (20 quadros).
- `npm run check`: "V5 mundo vivo: LOD 3 níveis, rotinas/filas/reação determinísticas,
  sem invadir sujeito/corredor".

## 4. Diretor e entrega (etapa 8)
- Diretor entende "por dentro / como funciona / camada / partes": abre o objeto
  citado com rótulos, destaque, ciclo e fluxo interno. Se o objeto já está no `mundo`,
  abre o do mundo em vez de criar uma cópia (teste no `npm run check`).
- Esboço V5 já preenchido: cenário, objetos citados, câmera curta e receita `por_dentro`.
- AGENTE.md ganhou só a seção curta "4c. V5" (seção 7 preservada).
- `npm run ajuda -- v5 geradores rotulos grupos por_dentro inspetor familias elenco
  animais_grupo cenarios_v5` responde com o conteúdo novo.
- Versão 5.0.0 no `package.json`; `VERSAO.txt` e `PROMPT.md` atualizados; o kit do celular não muda.

## 5. Pendências
1. Opcional da etapa 3: uma textura só para textos com o mesmo texto e estilo.
2. O disco D: pede reparo do Windows ("Scan Needed"); `.git/corrompidas/` fica como está até lá.
