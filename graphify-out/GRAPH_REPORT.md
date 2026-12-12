# Graph Report - pub  (2026-12-11)

## Corpus Check
- 367 files · ~891,394 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 5, .jsonl 2, .example 1)

## Summary
- 3251 nodes · 7661 edges · 168 communities (142 shown, 26 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 216 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `4161a82c`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- updateScenery
- previa.mjs
- mesh
- app.js
- player.js
- validar.mjs
- Referência do storyboard (leia por tópico: `npm run ajuda -- <tópico>`)
- render.mjs
- tools/desempenho.mjs
- kokoro_tts.py
- kit.js
- animator.js
- contar.mjs
- studio/servidor.mjs
- v3_mundo.js
- ball
- rvc.mjs
- gerar.mjs
- mundos.js
- assets/index.js
- clamp
- register
- cena.js
- fundos.js
- clips.js
- presets.js
- vida.js
- padroes.js
- comparar-motores.mjs
- miniaturas.mjs
- compactar.mjs
- check.mjs
- lotes.js
- rodada8.mjs
- tarefas.mjs
- esboco.mjs
- v5_por_dentro.js
- vegetacao.js
- cenario.js
- wheel
- v5_familias.js
- efeitos.js
- fluxos.js
- faltas.mjs
- anatomia.js
- ref_node_fs
- util.js
- AGENTE — Criador de Vídeos 3D Explicativos (MundoModelado)
- diretor.js
- Como escrever um roteiro que prende (e faz comentar)
- fisica.js
- video.rs
- Kit de Vídeos 3D Explicativos — MundoModelado (v4)
- inspetor.js
- Voz personalizada (Applio/RVC) e app do celular
- labios.js
- video.mjs
- MundoModelado Render Studio
- Catálogo (resumo)
- makeScenery
- v6/efeitos.mjs
- render-rust.mjs
- ambiente.mjs
- elevenlabs.mjs
- Voz da narração: grátis ou paga
- vegetacao.mjs
- Plano da V5 Rust — MundoModelado (diagnóstico, sem código)
- Capa e texto de postagem
- Relatório da V4 — MundoModelado (expansão e desempenho)
- contexto.js
- Prompt — continuar a V5 do Kit de Vídeos 3D (fazer SÓ o que falta)
- objetos_novos.js
- Catálogo de assets — Kit de vídeo 3D simples
- {Título interno do vídeo}
- Estratégias que funcionam (aprendidas de vídeos de referência — sem copiar personagem nem canal)
- AGENTS.md
- alvo-celular.md
- alvo-computador.md
- processos.md
- PROMPT-GEMINI-V5.md
- storyboard.md
- ref_node_fs
- Lote
- PROMPT.md
- desenho.rs
- prompt-video-v6.md
- Plano da V5 — MundoModelado ("Por Dentro e Vivo")
- Relatório da V5 — MundoModelado (por dentro, conteúdo e mundo vivo)
- exportar-cena.mjs
- makeScenery
- PROMPT-V5.md
- criarCamada2D
- .submeter
- pos.rs
- Valor
- Pacote
- pacote.rs
- Contexto2D
- Relatório da V5 Rust
- conferir-pacote.mjs
- terreno.js
- 4. Funcionalidades (14 campos cada, na forma curta)
- inflate.rs
- .vista_textura
- .novo
- .aplicar
- Pos
- Manifesto
- comparar-motores.mjs
- PROVA-FINAL.ps1
- canvas2d.mjs
- v6/fisica.mjs
- prepararQuadro
- cobertura
- Plano de evolução completa do MundoModelado
- Renderizador
- amostrar
- medir-rust.ps1
- CLIPS
- escreverPacoteBinario
- FonteTTF
- CommandEncoder
- COMPILAR-RUST.ps1
- ConfigPos
- Comparação visual JS × Rust (etapa 16)
- Testes V1–V5 do motor Rust (etapa 15)
- exportarParte
- Gradiente
- descreverGeometria
- Medição Rust — etapa 17 (RAM/desempenho)
- simular
- palco.js
- Status da V5 Rust
- Pacote
- .#poligonosTexto
- check.mjs
- mundomodelado-render
- semente
- folha-rust.mjs
- 2. Ficha por vídeo
- 5.1.0 — 2026-12-08 (evolução, rodada 1)
- v5/fisica.mjs
- Relatório da V6 Rust — rodada 2
- efeitos_quadro
- Relatório da evolução — rodada 1 (2026-12-08)
- cano_geo.js
- escritas.js
- atualizarCena
- comparar.mjs
- instalar.mjs
- fundos.mjs
- aprovar.mjs
- Ativação controlada do motor Rust (etapa 18)
- agua_comodo.mjs
- explicativos.mjs
- v7_explicativos.js
- fluxo_cano.js
- fluxo_cano.mjs
- makeScenery
- interiores_v5.js
- Relatório da V7 (Engine LPMM 7.0.0)
- COMPILAR-RUST.sh script

## God Nodes (most connected - your core abstractions)
1. `three` - 84 edges
2. `mesh()` - 73 edges
3. `bx()` - 71 edges
4. `cyl()` - 55 edges
5. `Contexto2D` - 55 edges
6. `rbox()` - 53 edges
7. `makeScenery()` - 50 edges
8. `Referência do storyboard (leia por tópico: `npm run ajuda -- <tópico>`)` - 48 edges
9. `construirCena()` - 47 edges
10. `prepararStoryboard()` - 46 edges

## Surprising Connections (you probably didn't know these)
- `6. Expressões` --references--> `playClip()`  [INFERRED]
  catalog/CATALOG.md → assets/animations/animator.js
- `Regras (obrigatórias)` --references--> `gerarPessoa()`  [INFERRED]
  docs/PROMPT-CONTINUAR-V5.md → assets/characters/presets_v4.js
- `5. Exportador e formato` --references--> `setProgress()`  [INFERRED]
  docs/PLANO-V5-RUST.md → assets/scenery/kit.js
- `Rodada 8 — mais objetos, cômodos, animações e deformações` --references--> `sceneryBox()`  [INFERRED]
  CHANGELOG.md → assets/scenery/kit.js
- `3. Equipe e posse de arquivos (cada agente numa worktree Git isolada; o coordenador revisa e junta)` --references--> `criarMultidao()`  [INFERRED]
  PLANO_V6_RUST.md → engine/cena.js

## Import Cycles
- 1-file cycle: `rust/src/main.rs -> rust/src/main.rs`

## Communities (168 total, 26 thin omitted)

### Community 0 - "updateScenery"
Cohesion: 0.16
Nodes (29): rollWheels(), setProgress(), updateScenery(), 7. Cenário, Alimentos e bebidas, Animais (andam sozinhos ao se mover), Casa por dentro, Casas (+21 more)

### Community 1 - "previa.mjs"
Cohesion: 0.09
Nodes (48): colocar(), hashStr(), ICONE_SOM, MAQUINAS, prepararAudio(), TRANS, brilhos(), E (+40 more)

### Community 2 - "mesh"
Cohesion: 0.14
Nodes (49): cached(), cylinder(), dome(), geoCache, ico(), mat(), matCache, mesh() (+41 more)

### Community 3 - "app.js"
Cohesion: 0.15
Nodes (43): abrirPasta(), aoMudarTarefa(), atualizarBotoes(), cancelarTarefa(), carregarBase(), contarRoteiro(), desenharAudio(), desenharPreparacao() (+35 more)

### Community 4 - "player.js"
Cohesion: 0.05
Nodes (40): setEnvironmentTime(), ALIAS, criarGerenciador(), detectarCapacidade(), montarPerfil(), NIVEIS, normalizarPerfil(), PERFIS (+32 more)

### Community 5 - "validar.mjs"
Cohesion: 0.05
Nodes (41): CHAO, HORARIOS, ICONES_NOMES, A(), ANIM, args, avisos, avisosExp (+33 more)

### Community 6 - "Referência do storyboard (leia por tópico: `npm run ajuda -- <tópico>`)"
Cohesion: 0.04
Nodes (48): ambiente, animais_grupo, camera, cena, cenarios_v4, cenarios_v5, comandos, combinacoes (+40 more)

### Community 7 - "render.mjs"
Cohesion: 0.07
Nodes (28): formatarCompacto(), abrirPagina(), args, ate, bruto, comValor, corrigirStoryboard(), de (+20 more)

### Community 8 - "tools/desempenho.mjs"
Cohesion: 0.12
Nodes (13): aqui, args, celular, comValor, destProj, H, N, navegador (+5 more)

### Community 9 - "kokoro_tts.py"
Cohesion: 0.11
Nodes (7): main(), norm(), dividir(), main(), separar(), transformar(), curva()

### Community 10 - "kit.js"
Cohesion: 0.12
Nodes (42): COR_PAL_VIDRO, folhaDaPorta(), make(), marcarVidro(), matsVidroV6, matsVidroVertice, VIDRO_V6, VIDROS (+34 more)

### Community 11 - "animator.js"
Cohesion: 0.10
Nodes (41): _A, alcancar(), ang(), animate(), applyPose(), _B, blendFace(), blendPoses() (+33 more)

### Community 12 - "contar.mjs"
Cohesion: 0.07
Nodes (28): SCENERY, DESC, make(), NAO_PLANTA, ESPECIES_NOMES, geometriasEspecie(), animacoesC, animaisC (+20 more)

### Community 13 - "studio/servidor.mjs"
Cohesion: 0.13
Nodes (31): acharNavegador(), arquivoDoProjeto(), audioUsado(), cacheDur, duracaoMidia(), erroHttp(), info(), inspecionarProjeto() (+23 more)

### Community 14 - "v3_mundo.js"
Cohesion: 0.10
Nodes (21): brilha(), m3(), make(), porta(), veiculoBase(), vidro(), placaTexto(), brilha() (+13 more)

### Community 15 - "ball"
Cohesion: 0.14
Nodes (26): AVES, make(), MAR, olhos(), QUAD, quadrupede(), brilha(), cl() (+18 more)

### Community 16 - "rvc.mjs"
Cohesion: 0.20
Nodes (22): [cmd, ...resto], raiz, ambiente(), apagarVoz(), APPLIO_COMMIT, APPLIO_REPO, applioInstalado(), baixar() (+14 more)

### Community 17 - "gerar.mjs"
Cohesion: 0.23
Nodes (18): etapa(), duracaoAudio(), frasesDePalavras(), gerarNarracao(), lerConfigVoz(), estimarPalavras(), importarNarracao(), trechosDeFala() (+10 more)

### Community 18 - "mundos.js"
Cohesion: 0.15
Nodes (18): assetParado(), cacheMat, circulo(), fita(), mat(), matLampada, matsPredio, morrosLonge() (+10 more)

### Community 19 - "assets/index.js"
Cohesion: 0.09
Nodes (29): EXPRESSIONS, DEFAULT_CONFIG, HAIR_STYLES, HAT_TYPES, HELD_ITEMS, ACCESSORIES, SHOE_TYPES, TOP_TYPES (+21 more)

### Community 20 - "clamp"
Cohesion: 0.12
Nodes (38): buracoDa(), camBase(), criarCameraEm(), CX, desviar(), distCaixa(), enquadrar(), grupoEnt() (+30 more)

### Community 21 - "register"
Cohesion: 0.11
Nodes (26): escalaAuto(), register(), apoiar(), B3, EMB, especial(), make(), P (+18 more)

### Community 22 - "cena.js"
Cohesion: 0.12
Nodes (26): makePreset(), ehVidroV6(), tomCeu(), tomCeuV6(), iluminacaoV6(), 2026-12-06 — Etapa 3, primeira fatia: exportador JS sem navegador, aplicarToon(), cacheToon (+18 more)

### Community 23 - "fundos.js"
Cohesion: 0.06
Nodes (32): CEUS, CLIMAS, comodo(), CONSTRUTORES, copas(), criarHorizonte(), faixaAnel(), FUNDOS_V3 (+24 more)

### Community 24 - "clips.js"
Cohesion: 0.11
Nodes (22): groundOffset(), ARM_DIRS, armsRest(), calibrate(), clamp01(), curve(), CURVE_BOUNCE(), EXPRESSOES_V4_NOMES (+14 more)

### Community 25 - "presets.js"
Cohesion: 0.08
Nodes (28): CABELOS, CALCAS, makeRandomPerson(), PELES, pessoaAleatoria(), PRESET_NAMES, PRESETS_V4_NOMES, ROUPAS (+20 more)

### Community 26 - "vida.js"
Cohesion: 0.14
Nodes (24): agendaRotina(), comCor(), desviarPedestres(), distSeg(), Figurantes, geometriasFigurante(), juntarSimples(), LIMITE_DETALHADOS (+16 more)

### Community 27 - "padroes.js"
Cohesion: 0.17
Nodes (21): registrarObjetoNovo(), aplicarNarrador(), cameraAuto(), CHAVES_T, clone(), congelar(), expandirReceitas(), frasesDePalavras() (+13 more)

### Community 28 - "comparar-motores.mjs"
Cohesion: 0.06
Nodes (33): dependencies, puppeteer-core@^24.43.1, three@^0.187.0, description, engines, node, license, name (+25 more)

### Community 29 - "miniaturas.mjs"
Cohesion: 0.12
Nodes (16): argv, cartao(), cat, cats, destino, esc(), EXPRESSOES_PT, extras (+8 more)

### Community 30 - "compactar.mjs"
Cohesion: 0.06
Nodes (53): arquivosCitados(), arquivoSeguro(), CAMERAS_CURTAS, clone(), criarSeletor(), DO_GERADOR, DO_GRUPO, ehSeletor() (+45 more)

### Community 31 - "check.mjs"
Cohesion: 0.12
Nodes (17): moveSpeed(), camera, chars, controls, frame(), grid, ground, group (+9 more)

### Community 32 - "lotes.js"
Cohesion: 0.09
Nodes (34): COMPARTILHADOS, compartilhar(), podarCacheGeo(), 1. O que existe de verdade na V4 (investigado no código, dez/2026), assinatura(), cacheCorpo, cacheFusao, compartilhado() (+26 more)

### Community 33 - "rodada8.mjs"
Cohesion: 0.07
Nodes (54): REACOES_CLIPS, registrarClipsV7(), SITUACOES_CLIPS, caixaDe(), cl(), dividirCaixa(), EIXO, FORMAS_V7 (+46 more)

### Community 34 - "tarefas.mjs"
Cohesion: 0.22
Nodes (6): Cancelada, ETAPAS, matarArvore(), semAnsi(), Tarefas, ultimasLinhas()

### Community 35 - "esboco.mjs"
Cohesion: 0.10
Nodes (18): args, audio, canal, COM_VALOR, comente, destino, ehProblema(), estrutura (+10 more)

### Community 36 - "v5_por_dentro.js"
Cohesion: 0.13
Nodes (30): matDouble(), RX, RZ, bola(), DELG, pulso(), RX, CEL (+22 more)

### Community 37 - "vegetacao.js"
Cohesion: 0.12
Nodes (19): BIOMAS, registrarEspeciesV4(), cacheGeo, chanceV6(), COR, densidadeBosque(), ESPECIES, ESPECIES_NOMES_V3 (+11 more)

### Community 38 - "cenario.js"
Cohesion: 0.11
Nodes (18): SCENERY_IDS, applyEnvironment(), build(), camera, camIndex, clearTags(), controls, ground (+10 more)

### Community 39 - "wheel"
Cohesion: 0.32
Nodes (11): wheel(), caminhaoCabine(), carro(), casco(), helice(), make(), onibusBase(), carro() (+3 more)

### Community 40 - "v5_familias.js"
Cohesion: 0.08
Nodes (26): ANIMAIS, cap(), CORES_CARRO, CORES_CASA, CORES_PREDIO, ESTILOS_CASA, ESTILOS_MOVEL, ESTILOS_PREDIO (+18 more)

### Community 41 - "efeitos.js"
Cohesion: 0.16
Nodes (12): criarEfeitos(), posicaoLivre(), retangulosImportantes(), EFEITOS_NOMES, FAIXAS_VHS, ICONE_REBOBINAR, recuoRebobinar(), SVG_REBOBINAR (+4 more)

### Community 42 - "fluxos.js"
Cohesion: 0.15
Nodes (13): COR, D, E, formaPlana(), GEO, geometria(), h(), M (+5 more)

### Community 43 - "faltas.mjs"
Cohesion: 0.12
Nodes (22): SINONIMOS, FUNDOS_NOMES, D(), D3(), gerar(), P3(), R, RECEITAS (+14 more)

### Community 44 - "anatomia.js"
Cohesion: 0.16
Nodes (18): brilha(), corVert(), elipsoide(), inverter(), LOBOS, make(), ossoLongo(), solido() (+10 more)

### Community 45 - "ref_node_fs"
Cohesion: 0.07
Nodes (16): FUNDOS_V4_NOMES, dist, FORA, pedidas, raiz, root, startServer(), types (+8 more)

### Community 46 - "util.js"
Cohesion: 0.13
Nodes (27): adicionarContorno(), B, contornoMat(), criarRosto(), EIXO_Z, entradaSaida(), ESF, EXPR (+19 more)

### Community 47 - "AGENTE — Criador de Vídeos 3D Explicativos (MundoModelado)"
Cohesion: 0.13
Nodes (14): 0. Postura, 1. Primeiro uso, 2. Criar um vídeo, 3. Roteiro (detalhe: docs/roteiro-viral.md), 4. Storyboard em poucas palavras (detalhe: `npm run ajuda -- storyboard`), 4b. V4 — `"versao": 4` (projetos antigos continuam iguais), 4c. V5 — `"versao": 5` (V1–V4 iguais), 4d. V6 — `"versao": 6` (V1–V5 iguais) (+6 more)

### Community 48 - "diretor.js"
Cohesion: 0.14
Nodes (24): aplicarDiretor(), DIM_COMODO7, ehLugar7(), emocaoDoTexto(), EMOCOES, GRANDES7, IGNORAR, indiceObjetos() (+16 more)

### Community 49 - "Como escrever um roteiro que prende (e faz comentar)"
Cohesion: 0.15
Nodes (12): Checklist antes de aprovar o roteiro, Como escrever um roteiro que prende (e faz comentar), Corrente de erros (V7, ritmo rápido de shorts explicativos), Escrevendo para ser falado (TTS), Estrutura (adapte ao tempo pedido), Estrutura "erros até a perfeição" (a mais forte para o canal), Fechamento que gera comentário, Gancho: fórmulas que funcionam (escolha uma e adapte ao tema) (+4 more)

### Community 50 - "fisica.js"
Cohesion: 0.07
Nodes (38): A3, AUX, B3, C3, contatosFace(), continua(), coresDosPedacos(), CT (+30 more)

### Community 51 - "video.rs"
Cohesion: 0.07
Nodes (45): args(), carregar(), conferir(), desenhar(), desenhar_varios(), main(), sem_2d_em_qualquer_posicao_e_ausente(), separar_sem_2d() (+37 more)

### Community 52 - "Kit de Vídeos 3D Explicativos — MundoModelado (v4)"
Cohesion: 0.14
Nodes (13): Comandos úteis, Como usar (3 passos), Duas versões, Engine LPMM V7, Kit de Vídeos 3D Explicativos — MundoModelado (v4), Limites conhecidos, MundoModelado Render Studio (painel web, sem terminal), Novidades da V3 (+5 more)

### Community 53 - "inspetor.js"
Cohesion: 0.16
Nodes (17): apoiado(), B, BB, caixa(), curto(), dentroDe(), inspecionar(), INV (+9 more)

### Community 54 - "Voz personalizada (Applio/RVC) e app do celular"
Cohesion: 0.20
Nodes (9): 1. Instalação no notebook (Windows), 2. Importar o áudio de demonstração, 3. Treinar (CPU), 4. Usar nos vídeos, 5. Pelo celular: Render Studio na rede Wi-Fi, Como funciona, Limitações honestas, Problemas comuns (+1 more)

### Community 55 - "labios.js"
Cohesion: 0.36
Nodes (9): bocaNaFalaV4(), cache, FECHADA, formaNaPalavra(), mix(), PESO(), sm(), V (+1 more)

### Community 56 - "video.mjs"
Cohesion: 0.10
Nodes (14): args, arqInsp, conf, detalhes, extras, jl, orcamento, projeto (+6 more)

### Community 57 - "MundoModelado Render Studio"
Cohesion: 0.22
Nodes (8): Arquivos que o painel produz (os mesmos da engine), Fluxo (as cinco seções da página), Iniciar, MundoModelado Render Studio, Resolução de problemas, Segurança, Validação: erros técnicos × regras de qualidade, Vozes

### Community 58 - "Catálogo (resumo)"
Cohesion: 0.25
Nodes (7): Animações (239), Catálogo (resumo), Cenários (66): `lista cenarios` (campo, cidade, fazenda, praia, floresta, espaco, interiores…), Objetos (1070), Partículas (fluxos): pedra, brita, areia, terra, concreto, asfalto, agua, fumaca, vapor, poeira, ar, bolha… (ajuda -- fluxos), Personagens (201) — mesmo esqueleto; qualquer animação serve, Receitas (52): npm run catalogo -- lista receitas

### Community 59 - "makeScenery"
Cohesion: 0.26
Nodes (14): instanteDe(), caixaFoco(), ehChaves(), encaixe(), expandirPorDentro(), falada(), FOCO, janela() (+6 more)

### Community 60 - "v6/efeitos.mjs"
Cohesion: 0.13
Nodes (29): ehVidro(), materialVidroV6(), vidroV6(), prepararObjetoV6(), casosCena(), casosEfeitosV6(), casosLuz(), casosTempo() (+21 more)

### Community 61 - "render-rust.mjs"
Cohesion: 0.14
Nodes (28): analisarArgs(), argsConcatFfmpeg(), argsVideoExe(), avisoTrabalhadores(), cachePacoteValido(), cachePartesValido(), concatenarPartes(), converterBmpPng() (+20 more)

### Community 62 - "ambiente.mjs"
Cohesion: 0.19
Nodes (21): criarFundos(), corteDe(), chaveCorte(), densidadePovoado(), errosBuraco(), errosCorte(), geometriaChaoCortado(), ladoCaixa() (+13 more)

### Community 63 - "elevenlabs.mjs"
Cohesion: 0.52
Nodes (6): cabecalho(), erroApi(), gerarElevenLabs(), listarVozes(), MODELO_PADRAO, palavrasDoAlinhamento()

### Community 64 - "Voz da narração: grátis ou paga"
Cohesion: 0.33
Nodes (5): Caminho A — voz paga (ElevenLabs), Caminho B — voz grátis (Kokoro + Whisper), Gerar a narração de um vídeo, Problemas comuns, Voz da narração: grátis ou paga

### Community 65 - "vegetacao.mjs"
Cohesion: 0.21
Nodes (14): MUNDOS_V4, definirVento(), ventoV6(), assinatura(), ASSINATURA_V5, casosVegetacao(), CENARIOS, custo() (+6 more)

### Community 66 - "Plano da V5 Rust — MundoModelado (diagnóstico, sem código)"
Cohesion: 0.14
Nodes (13): 10. Riscos principais, 11. Decisões aguardando aprovação, 1. Reconstrução recebida (Parte A), 2. Como o render funciona hoje (mapa real), 3. wgpu na Intel UHD 620 (i5-8265U, 8 GB, ~3 GB livres), 4. Arquitetura proposta (a decisão principal), 5. Exportador e formato, 6. O que fica em JavaScript (+5 more)

### Community 67 - "Capa e texto de postagem"
Cohesion: 0.40
Nodes (4): Boas práticas, Capa, Capa e texto de postagem, Estrutura do `postagem.md`

### Community 68 - "Relatório da V4 — MundoModelado (expansão e desempenho)"
Cohesion: 0.17
Nodes (11): 1. Resumo, 2. O que mudou, em números (V3 → V4), 3. Sistemas novos, 5. Bugs encontrados e corrigidos durante a V4, 6.1 Bateria `npm run testes` (todos passaram), 6.2 Perfis (projeto `exemplo-v4`: 10 cenas, 46 s, 16 quadros espalhados), 6.3 Estresse (cidade + fazenda com chuva, 24 personagens, multidão de 60, 50 objetos, vida 150%; só recursos da V3), 6.4 Projetos antigos (mesmo storyboard, V3 × V4, mesma bateria) (+3 more)

### Community 69 - "contexto.js"
Cohesion: 0.21
Nodes (12): aplicarContexto(), ATORES, ATORES_V4, ATORES_V5, inferirCenario(), PLANETAS, pontuar(), REGRAS_CENARIO (+4 more)

### Community 70 - "Prompt — continuar a V5 do Kit de Vídeos 3D (fazer SÓ o que falta)"
Cohesion: 0.18
Nodes (10): Entrega final no chat (5–8 linhas), Estado atual (medido com `node tools/contar.mjs`), Etapa 6, terminar, Etapa 7 (Mundo vivo), Etapa 8 (Diretor V5 e entrega), Leia primeiro (só isto), Limpeza final e grafo, O que falta (nesta ordem; um commit por etapa concluída) (+2 more)

### Community 71 - "objetos_novos.js"
Cohesion: 0.12
Nodes (21): chaveDaGeo, conferirObjetoNovo(), _e, FORMAS, fundir(), geoFundidas, geoPecas, guardada() (+13 more)

### Community 72 - "Catálogo de assets — Kit de vídeo 3D simples"
Cohesion: 0.22
Nodes (8): 1. Como usar, 2. Convenções, 3. Personagens prontos, 4. Opções para criar/ajustar personagens (`makeCharacter` / overrides de `makePreset`), 5. Animações, 6. Expressões, 8. Limites conhecidos (seja honesto no roteiro), Catálogo de assets — Kit de vídeo 3D simples

### Community 73 - "{Título interno do vídeo}"
Cohesion: 0.50
Nodes (3): Fontes e fatos a conferir, Sinopse (para aprovação), {Título interno do vídeo}

### Community 81 - "ref_node_fs"
Cohesion: 0.09
Nodes (26): temaV7(), copia(), FRASES, prep(), REGADOR, sb(), testarBibliotecaV7(), vertices() (+18 more)

### Community 87 - "desenho.rs"
Cohesion: 0.06
Nodes (41): ALINHAMENTO_UNIFORME, atributo(), atributo_vec2(), atributo_vec3(), atributo_vec4(), bytes_f32(), ceu_v5_so_liga_com_os_uniforms_novos(), CeuV5 (+33 more)

### Community 89 - "Plano da V5 — MundoModelado ("Por Dentro e Vivo")"
Cohesion: 0.25
Nodes (7): 2. Linha de base medida NESTA máquina (V4, `--trabalhadores 1`), 3. Gargalos (em ordem de impacto), 4. Regras (resumo das inegociáveis, como vão ser cumpridas), 5. Etapas, critérios de aceite e STATUS, 6. Metas de aceite (V4 medida aqui → meta V5), 7. Riscos e limites conhecidos (antes de começar), Plano da V5 — MundoModelado ("Por Dentro e Vivo")

### Community 90 - "Relatório da V5 — MundoModelado (por dentro, conteúdo e mundo vivo)"
Cohesion: 0.29
Nodes (6): 1. Resumo, 2. Conteúdo (etapa 6), 3. Mundo vivo (etapa 7), 4. Diretor e entrega (etapa 8), 5. Pendências, Relatório da V5 — MundoModelado (por dentro, conteúdo e mundo vivo)

### Community 91 - "exportar-cena.mjs"
Cohesion: 0.04
Nodes (44): args, bruto, bytesTipo, cacheChaveJson, cacheDescricaoMaterial, cacheGeometriaObjeto, cacheHashDescricao, cacheNomesAtributos (+36 more)

### Community 92 - "makeScenery"
Cohesion: 0.33
Nodes (8): fundirAnimado(), RIGIDEZ_V6, desenhaveis(), exportar(), M, raiz, testarDesempenhoV6(), verticesMundo()

### Community 95 - "criarCamada2D"
Cohesion: 0.08
Nodes (50): abreviar(), criarCamada2D(), arrumarRotulos(), caminhoSvg(), cartao2d(), desenharLinhas(), desenharSvg(), efeitosEm() (+42 more)

### Community 96 - ".submeter"
Cohesion: 0.12
Nodes (20): aces_cpu(), aces_e_sombra_e_mipmap(), base_camera(), Caixa, caixa_transformada(), Contagem, Esfera, esfera_da_caixa() (+12 more)

### Community 97 - "pos.rs"
Cohesion: 0.07
Nodes (44): amostras_msaa_so_1_ou_4_sem_feature_especifica(), amostras_poisson(), BLOOM_LARGURA_SUAVE, BLOOM_RAIO, BOKEH_ABERTURA, BOKEH_DESFOQUE_MAX, coeficientes_gaussianos(), config() (+36 more)

### Community 98 - "Valor"
Cohesion: 0.11
Nodes (21): ambiente_da_cena(), ambiente_e_exposicao_da_cena(), buraco_vira_retangulo(), estado_2d(), lista4(), retangulo_buraco(), analisar(), basico_e_aninhado() (+13 more)

### Community 99 - "Pacote"
Cohesion: 0.13
Nodes (21): agregar_tempos_partes(), backends_da_plataforma(), bmp_cabecalho_e_padding(), desenhar(), desenhar_async(), desenhar_quadros(), desenhar_quadros_async(), desenhar_varios() (+13 more)

### Community 100 - "pacote.rs"
Cohesion: 0.16
Nodes (25): EstadoNo, Atributo, campo(), campo_lista(), campo_texto(), campo_usize(), carregar(), dentro() (+17 more)

### Community 102 - "Relatório da V5 Rust"
Cohesion: 0.07
Nodes (28): 15 Testes V1–V5 (docs/TESTES-V1-V5-RUST.md), 16 Comparação visual (docs/COMPARACAO-VISUAL-RUST.md), 17 RAM/desempenho (docs/MEDICAO-RUST.md), 18 Ativação controlada (docs/ATIVACAO-RUST.md), 2026-12-06 — Etapa 11: textos/placas, ACES+grade, céu e sombra (aguardando o PC na entrega 9–11), 2026-12-06 — Etapa 12: otimização (oficina; prova no PC na entrega 12–14), 2026-12-06 — Etapa 13: integração FFmpeg (oficina; desenho+pipe só no PC), 2026-12-06 — Etapa 14: integração npm atrás de --motor rust (oficina; prova no PC na entrega 12–14) (+20 more)

### Community 103 - "conferir-pacote.mjs"
Cohesion: 0.08
Nodes (21): bufF64, [caminhoBin, caminhoJson], conferir(), dentro(), falhas, flags, geoJsonPorHash, IDENTIDADE (+13 more)

### Community 104 - "terreno.js"
Cohesion: 0.09
Nodes (24): Registry de materiais (compartilhado entre cenas), 2026-12-06 — Etapa 10: sistemas didáticos (fixture, auditoria, corte/stencil; aguardando o PC na entrega 9–11), grupo(), BURACO_PADRAO, COR_PEDRA, CORES_POVOADO, CORTE_PADRAO, criarPovoado() (+16 more)

### Community 105 - "4. Funcionalidades (14 campos cada, na forma curta)"
Cohesion: 0.09
Nodes (21): 1. Auditoria (o que foi conferido no código, não só nos documentos), 2. Linha de base (V5.1, antes da V6), 3. Equipe e posse de arquivos (cada agente numa worktree Git isolada; o coordenador revisa e junta), 4. Funcionalidades (14 campos cada, na forma curta), 5. Ordem e dependências, 6. Riscos gerais, 7. Medições (preenchido pelo coordenador), Plano da V6 Rust — rodada 2 (baseada nas referências) (+13 more)

### Community 106 - "inflate.rs"
Cohesion: 0.21
Nodes (13): bloco_comprimido(), bloco_guardado_e_truncado(), COMPRIMENTO_BASE, COMPRIMENTO_EXTRA, deflate_do_zlib(), descomprimir(), DISTANCIA_BASE, DISTANCIA_EXTRA (+5 more)

### Community 107 - ".vista_textura"
Cohesion: 0.32
Nodes (5): hex(), K, Sha256, sha256(), vetores_conhecidos()

### Community 108 - ".novo"
Cohesion: 0.21
Nodes (9): Alvo, criar_alvo(), entrada_amostragem(), entrada_textura(), entrada_uniforme(), layout(), modulo(), pipeline_cena() (+1 more)

### Community 109 - ".aplicar"
Cohesion: 0.37
Nodes (7): buffer_uniforme(), bytes_f32(), entrada_buffer(), entrada_sampler(), entrada_vista(), grupo(), uniforme_reutilizado()

### Community 110 - "Pos"
Cohesion: 0.22
Nodes (3): LIMPO, passe_fs(), Pos

### Community 111 - "Manifesto"
Cohesion: 0.15
Nodes (12): Cabeçalho (96 bytes), Camada 2D e legendas queimadas (aditivo), Cenas, Compressão de seção (etapa 12, aditiva, sem perda), Efeitos do player (aditivo), Exemplo medido (`_cidade-simulacao`, 2 cenas, 300 quadros a 30 fps), Formato do pacote de cena binário v1 (`.mmcena`), Manifesto (+4 more)

### Community 112 - "comparar-motores.mjs"
Cohesion: 0.22
Nodes (19): analisarArgs(), conferirTamanho(), diferenca(), escreverBmp(), folhaTripla(), gravarFolha(), lerBmp(), lerImagem() (+11 more)

### Community 113 - "PROVA-FINAL.ps1"
Cohesion: 0.29
Nodes (11): CompararEncoders(), CopiarParaResultados(), DescreverArquivo(), EscreverFases(), EscreverResultado(), FormatarMB(), FormatarNumero(), GerarZip() (+3 more)

### Community 114 - "canvas2d.mjs"
Cohesion: 0.18
Nodes (10): achatarContorno(), analisarCor(), analisarCorSemCache(), cacheCor, CANDIDATAS, CORES_NOME, curvaQuadratica(), desfocar() (+2 more)

### Community 115 - "v6/fisica.mjs"
Cohesion: 0.18
Nodes (20): ang(), ASSINATURA_V5, BOLA, casosFisicaV6(), cenasEntre(), corpo(), ctx(), CX (+12 more)

### Community 116 - "prepararQuadro"
Cohesion: 0.33
Nodes (7): anguloDeslize(), aplicarAmbiente(), cameraEm, cameraPip2d(), cenaEm(), garantir(), prepararQuadro()

### Community 118 - "Plano de evolução completa do MundoModelado"
Cohesion: 0.11
Nodes (17): 0. Antes de tudo: o disco, 1.1 Arquitetura atual (resumo), 1.2 O que o prompt pede × o que já existe, 1.3 Problemas encontrados, 1.4 Situação inicial dos testes (2026-12-08, pasta do C:), 1. Diagnóstico (auditoria de 2026-12-08), 2. Princípios desta evolução, 3. Equipe e posse de arquivos (+9 more)

### Community 119 - "Renderizador"
Cohesion: 0.15
Nodes (6): buffer_reutilizado(), buffer_reutilizado_cresce(), criar_buffer(), Desenho, ligar_grupos_desenho(), Renderizador

### Community 120 - "amostrar"
Cohesion: 0.23
Nodes (17): amostrar(), cor(), cruInstancias(), descreverMaterial(), descreverTextura(), estimarBinario(), exportarTrilhasCena(), fotoIgualMaterial() (+9 more)

### Community 121 - "medir-rust.ps1"
Cohesion: 0.33
Nodes (7): AmostrarArvore(), EscreverResultado(), FalharValidacao(), FormatarNumero(), MostrarNovos(), ParaMB(), RodarPasso()

### Community 122 - "CLIPS"
Cohesion: 0.16
Nodes (17): CLIPS, aplicarEstiloV7(), chavesDaFala(), FORCAS, limpa(), PONTE, r2(), VAZIAS (+9 more)

### Community 124 - "escreverPacoteBinario"
Cohesion: 0.39
Nodes (5): fontesUsadas(), bufferCru(), escreverPacoteBinario(), quantizar(), SecaoBinaria

### Community 127 - "COMPILAR-RUST.ps1"
Cohesion: 0.32
Nodes (4): DescreverExe(), EscreverResultado(), FormatarMB(), Terminar()

### Community 128 - "ConfigPos"
Cohesion: 0.29
Nodes (4): BloomCfg, ConfigPos, fundir_mistura_saida(), GtaoCfg

### Community 129 - "Comparação visual JS × Rust (etapa 16)"
Cohesion: 0.29
Nodes (6): Como ler os números, Comparação visual JS × Rust (etapa 16), Diferenças já esperadas (declaradas, não são regressão), O que já foi provado fora do PC (2026-12-06, sem Chrome/GPU), O que só o PC prova e o que devolver, Passo a passo no PC

### Community 130 - "Testes V1–V5 do motor Rust (etapa 15)"
Cohesion: 0.29
Nodes (6): Comandos, Defeito achado e corrigido no exportador, Inventário e cobertura, Limites honestos (declarados, não escondidos), Resultado por fixture, Testes V1–V5 do motor Rust (etapa 15)

### Community 131 - "exportarParte"
Cohesion: 0.33
Nodes (7): escreverJsonIndentado(), exportarEmPartes(), exportarParte(), hashJsonCompacto(), liberarEntrePartes(), medirFase(), serializarJson()

### Community 133 - "descreverGeometria"
Cohesion: 0.40
Nodes (6): capturarGeometriaCrua(), descreverGeometria(), digitalGeometria(), digitalIgual(), hashArray(), sha()

### Community 134 - "Medição Rust — etapa 17 (RAM/desempenho)"
Cohesion: 0.40
Nodes (4): Como mede (e o que não mede), Linha de base da oficina: só a exportação (2026-12-06), Medição Rust — etapa 17 (RAM/desempenho), Roteiro no PC

### Community 135 - "simular"
Cohesion: 0.20
Nodes (18): aplicar(), dentro(), esferaCaixa(), impulso(), invI(), kEf(), matriz(), nascer() (+10 more)

### Community 136 - "palco.js"
Cohesion: 0.36
Nodes (7): setupEnvironment(), CEU_V6, criarMapaCeuV6(), criarPalco(), GRADE, QUALIDADES, saidaComGrade()

### Community 137 - "Status da V5 Rust"
Cohesion: 0.50
Nodes (3): Prova no PC + qualidade/velocidade 2026-12-07, Revisão 2026-12-07 (medido na oficina, sem GPU), Status da V5 Rust

### Community 138 - "Pacote"
Cohesion: 0.22
Nodes (8): estado_no(), f64le(), fundo_nevoa_quadro(), luzes_quadro(), Cena, Pacote, Secao, Textura

### Community 140 - "check.mjs"
Cohesion: 0.12
Nodes (6): CLIP_NAMES, JOINTS, box, chars, LOCO, valid

### Community 142 - "semente"
Cohesion: 0.17
Nodes (15): COMODO_DO_FUNDO, COMODOS_V7, DETALHE_PADRAO, distSeg(), EXTRAS_FORA_V7, montar(), P, TEMA_DO_FUNDO (+7 more)

### Community 144 - "folha-rust.mjs"
Cohesion: 0.22
Nodes (15): achadosCamada2d(), achadosCitados(), agruparLotesFolha(), argsDesenharVarios(), caixaElemento2d(), FOLHA_ALTURA, FOLHA_LARGURA, gerarFolhaEInspecao() (+7 more)

### Community 145 - "2. Ficha por vídeo"
Cohesion: 0.14
Nodes (13): 0. Ficha técnica (medida), 1. Linguagem comum dos 7 vídeos (o que vale para todos), 2. Ficha por vídeo, 3. Recursos genéricos (servem a muitos tipos de cena), 4. O que não vamos copiar, Referências da V6 — análise dos 7 vídeos do ZIP, v1 — Encanamento da casa, v2 — Poste de energia (+5 more)

### Community 146 - "5.1.0 — 2026-12-08 (evolução, rodada 1)"
Cohesion: 0.11
Nodes (18): 5.1.0 — 2026-12-08 (evolução, rodada 1), 6.0.0 — 2026-12-09 (V6 Rust, rodada 2), 6.1.0 — 2026-12-10 (buraco fundo), 7.0.0 — 2026-12-11 (V7), Changelog, Correções, Correções, Desempenho (+10 more)

### Community 147 - "v5/fisica.mjs"
Cohesion: 0.27
Nodes (11): amostrar(), HZ, baixo(), casosFisica(), corpo(), ctx(), giroEntre(), MESA (+3 more)

### Community 148 - "Relatório da V6 Rust — rodada 2"
Cohesion: 0.15
Nodes (12): 1. O que entrou (tudo só com `"versao": 6`; V1–V5 iguais), 2. Números medidos, 3. Testes, 4. Erros achados e corrigidos na integração, 5. Limitações (não escondidas), 6. Regressão, estresse e memória, Desenhos e tempo por quadro (`npm run desempenho`, perfil equilibrado, 540×960), Física (`tests/v6/fisica.mjs`) (+4 more)

### Community 149 - "efeitos_quadro"
Cohesion: 0.17
Nodes (13): CanvasEfeito, cor_elemento_2d(), efeitos_do_manifesto_e_anel(), efeitos_quadro(), efeitos_sem_2d(), EfeitosQuadro, Elemento2d, elementos_2d() (+5 more)

### Community 150 - "Relatório da evolução — rodada 1 (2026-12-08)"
Cohesion: 0.18
Nodes (10): 1. O que existia antes, 2. Disco e Git, 3. Equipe, 4. Funcionalidades, 5. Resultados dos testes, 6. Desempenho (perfil equilibrado, Chrome, 540×960, `npm run desempenho`), 7. Comparação JS × Rust (`tools/comparar-motores.mjs`, 4 quadros por demo), 8. Limitações conhecidas e o que não foi verificado (+2 more)

### Community 151 - "cano_geo.js"
Cohesion: 0.32
Nodes (10): add(), alinhar(), caminhoDoCano(), curvasDoCano(), escurecer(), Linha, montarCano(), norm() (+2 more)

### Community 152 - "escritas.js"
Cohesion: 0.32
Nodes (7): criarEscrita(), desenhar(), ESTILOS, EW, PW, DEG, popBack()

### Community 153 - "atualizarCena"
Cohesion: 0.31
Nodes (13): atualizarCena(), criarVida(), assinaturaPoses(), CASOS_PE, casosPersonagens(), ctxCena(), deslizePe(), malhasDe() (+5 more)

### Community 154 - "comparar.mjs"
Cohesion: 0.14
Nodes (10): aqui, args, comValor, H, pa, pb, projeto, raizA (+2 more)

### Community 155 - "instalar.mjs"
Cohesion: 0.32
Nodes (10): acharPython(), diagnosticar(), nomeGpu(), relatorio(), rodar(), ARQUIVOS, baixar(), instalarVozGratis() (+2 more)

### Community 157 - "aprovar.mjs"
Cohesion: 0.15
Nodes (11): aprovados, argv, insp, iT, itens, proj, r, raiz (+3 more)

### Community 158 - "Ativação controlada do motor Rust (etapa 18)"
Cohesion: 0.17
Nodes (11): Ativação controlada do motor Rust (etapa 18), Checklist do que falta antes de virar padrão, Como usar o motor Rust hoje, Compilar no PC e prova final, Critérios objetivos para um dia virar padrão, O que explicitamente NÃO foi feito, Onde o exe é procurado (nesta ordem), Saídas (+3 more)

### Community 159 - "agua_comodo.mjs"
Cohesion: 0.33
Nodes (9): aguaNaCamera(), aguasDa(), aplicarSubmerso(), V, visivel(), BASE, copia(), FRASES (+1 more)

### Community 160 - "explicativos.mjs"
Cohesion: 0.31
Nodes (9): paramsDoPerfil(), assinatura(), casosExplicativos(), desenhos(), NO_AR, NOVOS, pose(), SEM_TEMPO (+1 more)

### Community 161 - "v7_explicativos.js"
Cohesion: 0.33
Nodes (6): juntarGeo(), make(), malha(), placaLetra(), semSombra(), Verificação e documentação

### Community 162 - "fluxo_cano.js"
Cohesion: 0.43
Nodes (7): abaixo(), ajustarFluxosNoCano(), distLinha(), distSeg(), LIQUIDOS, pontosNoMundo(), r3()

### Community 163 - "fluxo_cano.mjs"
Cohesion: 0.43
Nodes (7): alcance(), cena(), copia(), FRASES, prep(), SIFAO, testarFluxoCanoV7()

### Community 164 - "makeScenery"
Cohesion: 0.38
Nodes (7): makeScenery(), sceneryBox(), tamanhoAsset(), citadosAusentes(), tamanhoAsset(), lugar(), scenery

### Community 165 - "interiores_v5.js"
Cohesion: 0.29
Nodes (5): CHAO_V5, DIM_V5, FUNDOS_V5_NOMES, registrarInterioresV5(), TAB

### Community 166 - "Relatório da V7 (Engine LPMM 7.0.0)"
Cohesion: 0.33
Nodes (5): Limites conhecidos, Números medidos (contêiner Linux, sem placa de vídeo, Vulkan por software "lavapipe"), O que mudou, Relatório da V7 (Engine LPMM 7.0.0), Rodada 8

## Knowledge Gaps
- **9 isolated node(s):** `mundomodelado-render`, `Nulo`, `Bool`, `Numero`, `Auto` (+4 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1321 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **26 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `three` connect `v5_por_dentro.js` to `mesh`, `player.js`, `palco.js`, `kit.js`, `animator.js`, `contar.mjs`, `check.mjs`, `v3_mundo.js`, `ball`, `semente`, `mundos.js`, `v5/fisica.mjs`, `clamp`, `register`, `cena.js`, `cano_geo.js`, `escritas.js`, `fundos.js`, `vida.js`, `atualizarCena`, `comparar-motores.mjs`, `fundos.mjs`, `agua_comodo.mjs`, `lotes.js`, `v7_explicativos.js`, `rodada8.mjs`, `check.mjs`, `explicativos.mjs`, `vegetacao.js`, `cenario.js`, `wheel`, `v5_familias.js`, `efeitos.js`, `fluxos.js`, `anatomia.js`, `util.js`, `diretor.js`, `fisica.js`, `inspetor.js`, `makeScenery`, `v6/efeitos.mjs`, `ambiente.mjs`, `vegetacao.mjs`, `objetos_novos.js`, `ref_node_fs`, `makeScenery`, `assets/index.js`, `terreno.js`, `v6/fisica.mjs`?**
  _High betweenness centrality (0.128) - this node is a cross-community bridge._
- **What connects `mundomodelado-render`, `Nulo`, `Bool` to the rest of the system?**
  _9 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `previa.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.08821548821548822 - nodes in this community are weakly interconnected._
- **Why does `prepararStoryboard()` connect `padroes.js` to `lotes.js`, `rodada8.mjs`, `Plano da V5 Rust — MundoModelado (diagnóstico, sem código)`, `fluxo_cano.js`, `player.js`, `contexto.js`, `fluxo_cano.mjs`, `render.mjs`, `validar.mjs`, `diretor.js`, `ref_node_fs`, `cena.js`, `CLIPS`, `makeScenery`, `v6/efeitos.mjs`, `render-rust.mjs`, `compactar.mjs`, `agua_comodo.mjs`?**
  _High betweenness centrality (0.022) - this node is a cross-community bridge._
- **Should `mesh` be split into smaller, more focused modules?**
  _Cohesion score 0.1448051948051948 - nodes in this community are weakly interconnected._
- **Should `player.js` be split into smaller, more focused modules?**
  _Cohesion score 0.04897959183673469 - nodes in this community are weakly interconnected._
- **Should `validar.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.05179704016913319 - nodes in this community are weakly interconnected._