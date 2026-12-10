# Plano da V4 — MundoModelado (expansão e desempenho)

> Documento de engenharia (não faz parte da leitura obrigatória do agente criador de vídeos).
> **Status: todas as etapas concluídas.** Resultados, números e limitações: `docs/RELATORIO-V4.md`.

## 1. O que existe de verdade na V3 (investigado no código, dez/2026)
- **Versão real:** `package.json` 3.0.0; o zip recebido é o kit **celular** (o kit computador sai do MESMO código por `tools/empacotar.mjs`, que só troca o bloco `<!-- ALVO -->` do AGENTE.md e do PROMPT.md).
- **"Celular" ≠ renderizar no celular:** a IA roda numa máquina da nuvem **sem placa de vídeo** (Chromium + SwiftShader). O celular só recebe o MP4 e pode abrir o player/galeria/Render Studio no navegador.
- **Motor:** `engine/player.js` desenha qualquer instante `t` (função pura). Todas as cenas são montadas no carregamento e ficam na memória (só alternam visibilidade). Render paralelo por pedaços com cache (`tools/render.mjs`).
- **Personagens:** 50 presets sobre um esqueleto único de 17 juntas; 8 cabelos, 10 chapéus, 23 itens de mão; `pessoaAleatoria` gera figurantes (V3).
- **Animações:** 61 clips (funções puras), camadas com máscara e transição de 0,3 s; 13 expressões (+ nomes em pt).
- **Cenário:** 291 assets em 19 categorias (+370 variantes); 29 fundos (8 "mundos vivos" V3 + 13 cômodos + fundos simples); 21 espécies de vegetação instanciadas com vento em shader.
- **Vida:** população automática com LOD (personagem completo perto, figurante instanciado longe).
- **Contexto:** palavras‑chave escolhem o fundo e um ator para cenas vazias.
- **Testes:** `npm run check` (presets, poses, pés, assets, receitas, som, Studio) — todos passavam.

## 2. Gargalos medidos (V3, 540×960, SwiftShader, 4 núcleos) — `npm run desempenho`
| projeto | quadro médio | chamadas de desenho | malhas na memória | heap |
|---|---|---|---|---|
| vitrine-v3 | 683 ms | 998 | 6.895 | 75 MB |
| vitrine | 628 ms | 538 | 3.030 | 45 MB |
| dia-e-noite | 618 ms | 582 | 6.486 | 55 MB |
| exemplo-casa | 571 ms | 355 | 1.109 | 22 MB |
| vitrine-v3 1080p | 2.035 ms | 1.129 | — | — |
- Cada peça de cada objeto é uma malha → centenas de chamadas de desenho; a oclusão (GTAO) desenha a cena de novo (≈ dobro de chamadas).
- Todas as cenas na memória desde o início (carregamento e heap crescem com a duração do vídeo).
- Sem perfis de desempenho, sem detecção de capacidade, sem ajuste adaptativo.

## 3. Regras da V4
- **Compatibilidade:** tudo novo só liga com `"versao": 4` (ou opção explícita). Projetos V1–V3 renderizam como antes; `pessoaAleatoria`, `bocaNaFala`, fundos e assets antigos não mudam. Otimizações sem perda (lotes, carregamento sob demanda) são verificadas por comparação de pixels.
- **Sem IA em tempo de execução:** diretor, detalhamento e escolhas automáticas são regras locais determinísticas (mesma entrada → mesmo vídeo).
- **Economia de tokens:** leitura obrigatória (AGENTE.md + RESUMO.md) perto de 13 KB; detalhes sob demanda (`ajuda`, `catalogo`).

## 4. Etapas (cada uma: implementar → testar → corrigir → documentar → checar compatibilidade)
0. Ferramenta de medição + números da V3 (este documento).
1. Infraestrutura de desempenho: perfis `economico|equilibrado|alto|ultra`, carregamento/descarte de cenas sob demanda, fusão de malhas estáticas em lotes, instanciamento, LOD de distância, controle de partículas, detecção de capacidade, gerenciador adaptativo (FPS no preview; orçamento determinístico no render).
2. Personagens: novas peças (cabelos, chapéus, roupas, calçados, acessórios, itens), presets por idade e profissão, gerador por combinação (`gerarPessoa`).
3. Animações (locomoção, interações, profissões, cotidiano), combinações por camadas, transições V4, expressões novas com assimetria e postura, lip‑sync com consoantes.
4. Objetos por famílias (cidade, transporte, construção, interiores, ciência, natureza, alimentos), vegetação (espécies, estágios, vento), animais (raças, espécies, comportamentos).
5. Cenários novos e variações por semente; detalhamento automático com intensidade e respeito à composição.
6. Diretor inteligente (assunto, cenário, objetos, elenco, composição, câmera, animações, expressões, transições, sincronia com a fala) e qualidade visual (profundidade de campo, luz noturna e interna, sombras suaves, reflexos) — tudo configurável.
7. Catálogo/galeria (custo, compatibilidade, filtros, imagens), docs compactas, testes completos (incl. estresse, memória, celular emulado, compatibilidade antiga), relatório final com números contados por script.
