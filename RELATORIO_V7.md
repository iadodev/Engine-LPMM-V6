# Relatório da V7 (Engine LPMM 7.0.0)

A V7 é uma evolução da V6: tudo o que existia continua igual (V1–V6 só mudam com `"versao": 7`).

## O que mudou

| Área | Mudança |
|---|---|
| Motor Rust | Backend por sistema: DX12 no Windows (igual à V6), Metal no Mac, Vulkan/GL no Linux; `MM_RUST_BACKEND` força um; sem placa, cai no adaptador de software. `COMPILAR-RUST.sh` para Linux/Mac. |
| Objetos novos | `agua_subindo`, `vidro_trincado`, `choque_eletrico`, `titulo_arco` (com variantes), animados pela `etapa`. |
| Visual | Raios de sol da tarde mais fortes e dourados (só V7). |
| Desempenho | Arquibancada com metade dos torcedores e da taxa da torcida no perfil `economico` (só V7). |
| Verificação | `npm run check` passa num clone público (fixtures privadas ausentes são puladas com aviso); autoteste `tests/v7`. |
| Estilo shorts | Câmera com o narrador grande e `anguloAuto`; objeto no lugar real; 7 reações do mascote (inclui nadar); água que enche o cômodo com câmera submersa; tomada e quadros presos na parede; cano contínuo de verdade (curvas, luvas, porcas) com água dentro; fluxo dentro do cano; torcer, esticar e quebrar qualquer objeto; rachaduras em PNG coladas na superfície; objetos que faltam criados em peças (`objetosNovos`) e guardados na biblioteca `assets/biblioteca`; cenário sempre detalhado (detalhe ≥ 0.8, objetos próprios de cada cômodo); setas de força, pílulas, painel COMENTE; chaves da legenda pelo sentido; esboço `corrente_de_erros` (só V7). |
| Docs | AGENTE.md (seção 4e), docs/roteiro-viral.md (Corrente de erros), ajuda `v7`, README, CHANGELOG, ATIVACAO-RUST; esboço gera V7 por padrão (`--v6` volta). |

## Rodada 8

| Área | Mudança |
|---|---|
| Biblioteca | 54 objetos em `assets/biblioteca` (43 novos: cozinha, banheiro, sala, escritório/escola, oficina, jardim/rua/praia, móveis dos cômodos novos) e 4 casas (`casa_sobrado`, `casa_vila`, `kitnet`, `casas_geminadas`); variantes de cor e partes nomeadas animáveis. |
| Cenários | 6 cômodos só V7 (`engine/interiores_v7.js`): `sala_de_jantar`, `home_office`, `consultorio_dentista`, `sala_de_jogos`, `quarto_casal`, `mercadinho`; o validador recusa versão menor que 7. |
| Animações | 10 clips do grupo `situacoes` (desentupir, tampar_nariz, espiar_dentro, carregar_balde, segurar_vazamento, tropecar, pular_susto, escovar_dentes, tacada_sinuca, jogar_fliperama). |
| Deformar | `derreter`, `inflar`, `amassar` e `entortar` (função pura do tempo), conferidos pelo validador. |
| Detalhamento | Só V7: nada em cima dos móveis do cômodo, objetos altos na parede virados para dentro, objetos da biblioteca nos cômodos e nos cenários abertos (praia, campo/rural, cidade, obra). V6 igual. |
| Otimização | Objetos da biblioteca: 448 → 321 malhas (−28%) e 89.542 → 75.142 triângulos (−16%), mesmo tamanho e partes nomeadas. |
| Correções | `npm run testes` pula projeto privado ausente; teste de tempo da física mais estável; `titulo_arco` não é mais acusado de flutuar (`noAr`); `package-lock.json` com o nome certo. |
| Docs | Ajuda `v7` com os tipos novos e apelidos (derreter, entortar, sinuca, mercadinho, comodos...); RESUMO lista os cenários V7. |

## Números medidos (contêiner Linux, sem placa de vídeo, Vulkan por software "lavapipe")

- `npm run check`: tudo certo (inclui V6 e os autotestes V7 explicativos, estilo, agua_comodo, fluxo_cano e deformar; leitura obrigatória 13.968 bytes ≤ 14.000).
- `cargo test --release` (rust/): 45 testes passaram.
- Prévia `projects/demo-v7` (35,2 s, 7 cenas, 540×960, 24 fps) no motor Rust, 1 trabalhador: 63–68 s.
- Regressão V6: `projects/demo-fisica-v6` renderizado antes e depois de todas as mudanças da V7 (incluindo câmera, diretor e estilo): 614 de 614 quadros idênticos.
- Prévia `projects/demo-v7-deformar` (15,2 s, 4 cenas: torcer, esticar, quebrar, rachadura PNG) no motor Rust: 39–40 s.
- Custo dos objetos novos (etapa 1, desenhos visíveis / triângulos):

| Objeto | Desenhos | Triângulos |
|---|---|---|
| agua_subindo (padrão / enchente / aquário / tanque) | 4 / 3 / 10 / 4 | 836 / 356 / 320 / 204 |
| vidro_trincado (padrão / janela / vitrine), trinca em PNG | 8 | 86 |
| choque_eletrico (padrão / fraco) | 6 / 4 | 592 / 376 |
| titulo_arco (qualquer variante, "TÍTULO") | 6 | 12 (+ 2 por letra) |

## Limites conhecidos

- Não foi possível rodar o motor JS (Chrome) neste ambiente: `npm run testes`, `npm run desempenho`, a comparação JS×Rust e as miniaturas da galeria ficaram sem rodar. Precisam ser conferidos num PC com Chrome/Edge.
- O backend Metal (Mac) e o DX12 com o código novo não foram testados aqui; o DX12 continua sendo o escolhido no Windows, como na V6.
- `titulo_arco` sem `document` (render puro em Node) usa letras de uma cor só; com navegador ou exportador as letras têm contorno.
- O `package-lock.json` ainda tem o nome antigo do kit (`kit-video-3d` 4.0.0), como já estava na V6.
- A prévia da demo usa tempos de fala estimados (`palavras.json` gerado pelo texto, sem voz), porque a voz grátis não foi instalada aqui; com `npm run voz -- gerar` as legendas e o ritmo saem da voz de verdade.
- O título da LICENSE passou de "Engine LPMM V6" para "Engine LPMM V7"; os termos não mudaram.
