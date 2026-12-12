# Catálogo (resumo)

> Detalhes: `npm run catalogo -- ver|buscar|lista <nome>` · imagens: `catalog/galeria.html`. Marcas: * etapa · ~ mexe sozinho · > anda/rodas.

## Personagens (201) — mesmo esqueleto; qualquer animação serve
construtor, engenheiro, engenheira, servente, homem, mulher, velhinho, velhinha, crianca, menina, motorista, mundinho, professor, professora, aluno, aluna, cientista, medico, medica, cozinheiro, cozinheira, bombeiro, policial, agricultor, agricultora, astronauta, piloto, eletricista, encanador, mecanico, empresario, empresaria, atleta, idosa_jardineira, adolescente, adolescente_menina, estudante, enfermeira, enfermeiro, atendente, garcom, carteiro, recepcionista, programadora, veterinaria, faxineiro, vendedor, idoso_bengala, bebe, ciclista
+77 da V4 (`lista personagens <categoria>`): criancas 6, adolescentes 4, adultos 6, idosos 4, professores 3, saude 7, ciencia 3, engenharia 2, escritorio 5, construcao 1, trabalhadores 5, agricultores 3, mecanicos 2, cozinheiros 3, comerciantes 4, policiais 2, bombeiros 2, entregadores 3, transporte 2, passageiros 2, turistas 3, atletas 5.
+74 da V5: `<profissao>_homem|mulher` (carteiro, motorista_onibus, frentista, feirante, vigilante, agente_transito, salva_vidas, garcom…; lista pecas) ou `{"preset":"pessoa","profissao":"carteiro"}`.
Gente comum: `{"preset":"pessoa","idade","genero","profissao","contexto"}` · roupas/acessórios/itens: `lista pecas`.

## Animações (239)
idle, walk, run, wave, point, talk, hammer, carry, push, dig, cheer, surprised, think, look_around, nod, shake_head, shrug, crouch, sit, read_clipboard, jump, fall, type, write_board, stir, drive, swim, climb, throw, pick_up, clap, dance, phone, lift, pull, paint, water, cry, laugh, kneel, lie_down, sleep, present, facepalm, shiver, scared, walk_dog, jog, walk_slow, stairs, stand_up, open_door, saw, drill, eat, sweep, browse, sit_type, sit_talk, sit_eat, play
V4/V5/V7 por grupo (`lista animacoes <grupo>`): locomocao 11 · basicos 13 · interacoes 26 · profissoes 15 · cotidiano 12 · emocao 1 · combinacoes 16 · apontar 11 · mexer 21 · apresentador 23 · corpo 12 · reacoes 7 · situacoes 10.
Expressões PT e emoção no corpo (`ver emocao`): `{"emocao":"..."}` (`ver emocao`).

## Objetos (1070)
- **Casas (66):** casa_simples, casa_colonial, sobrado, … (+15: lista casas)
- **Prédios e pontes (100):** predio_apartamentos, arranha_ceu, loja, … (+10: lista predios)
- **Em construção (animáveis) (30):** casa_obra*, predio_estrutura*, rua_camadas*, … (+27: lista obra)
- **Árvores e plantas (6):** arvore_redonda, arvore_frutifera, arvore_pinheiro, … (+3: lista arvores)
- **Ruas e terreno (8):** rua_reta, cruzamento, chao, … (+5: lista ruas)
- **Veículos (58):** carro_sedan>, carro_hatch>, onibus>, … (+7: lista veiculos)
- **Objetos de rua e obra (32):** cone, barreira, pilha_tijolos, … (+29: lista objetos)
- **Formas e peças livres (para montar qualquer coisa) (2):** forma, tubo
- **Máquinas e processos animados (9):** engrenagem~, helice~, esteira~, … (+6: lista maquinas)
- **Animais (andam sozinhos ao se mover) (112):** cachorro~>, gato~>, vaca~>, … (+81: lista animais)
- **Natureza e terreno (89):** montanha, rio~, lago~, … (+44: lista natureza)
- **Escola (16):** lousa, carteira, estante_livros, … (+13: lista escola)
- **Ciência e laboratório (27):** bequer*, erlenmeyer*, tubo_ensaio*, … (+24: lista ciencia)
- **Corpo humano (14):** coracao~, pulmao~, cerebro, … (+11: lista corpo)
- **Espaço (11):** planeta~, sol~, sistema_solar~, … (+8: lista espaco)
- **Casa por dentro (166):** mesa, cadeira, geladeira*, … (+118: lista interior)
- **Transporte (50):** trem>, trilho, metro>, … (+47: lista transporte)
- **Tecnologia (34):** celular, notebook*, computador, … (+31: lista tecnologia)
- **Energia (9):** turbina_eolica~, painel_solar, hidreletrica~, … (+6: lista energia)
- **Vegetação (espécies, com crescimento) (76):** carvalho*~, mangueira*~, ipe_amarelo*~, … (+73: lista vegetacao)
- **Alimentos e bebidas (68):** maca, maca_verde, laranja, … (+65: lista alimentos)
- **Ferramentas e segurança (26):** martelo, serrote, trena, … (+23: lista ferramentas)
- **Cidade e urbanismo (V4) (21):** poste_duplo, poste_solar, outdoor, … (+18: lista urbano)
- **Por dentro (partes com nome, ciclo e receita) (40):** descarga, parede_por_dentro, tijolo_por_dentro, … (+37: lista pordentro)
Famílias V5 (variantes por tabela; nome exato: `buscar <palavra>`):
- família **casa (48):** `casa_<estilo>_<cor>` (lista casas)
- família **predio (42):** `predio_<altura>_<cor>` (lista predios)
- família **loja (45):** `loja_<ramo> (com letreiro)` (lista predios)
- família **carro (48):** `carro_<modelo>_<cor>` (lista veiculos)
- família **movel (45):** `<movel>_<material>` (lista interior)
- família **rocha (42):** `rocha_<forma>_<pedra>` (lista natureza)
- família **quadrupede (28):** `animais novos (tatu, quati, cutia…)` (lista animais)

## Cenários (66): `lista cenarios` (campo, cidade, fazenda, praia, floresta, espaco, interiores…)
V5 (interiores, `"versao": 5`): sala_de_estar, consultorio, farmacia, padaria, academia, salao_beleza, oficina, garagem, lavanderia, quarto_crianca, estudio, museu, cinema, loja_roupas.
V7 (cômodos, `"versao": 7`): sala_de_jantar, home_office, consultorio_dentista, sala_de_jogos, quarto_casal, mercadinho.
## Receitas (52): npm run catalogo -- lista receitas
## Partículas (fluxos): pedra, brita, areia, terra, concreto, asfalto, agua, fumaca, vapor, poeira, ar, bolha… (ajuda -- fluxos)
