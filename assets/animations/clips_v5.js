// Animações da V5 por TABELA (mesmo esqueleto de todos os personagens; braço direito por padrão).
//   apontar      — apontar para cada direção (mostrar onde está a peça)
//   mexer        — mexer em partes de máquinas e objetos (manivela, botão, alavanca, tampa, gaveta, parafuso...)
//   apresentador — gestos de quem explica (tamanho, comparar, apresentar, pare, ideia, ênfase...)
//   corpo        — reações do corpo (espreguiçar, calor, frio, coçar a cabeça, comemorar...)
// Clips de "uma vez" sobem suave até a pose e seguram; clips em laço repetem o gesto.

export function registrarClipsV5(CLIPS, U) {
  const { R, smooth, clamp01, scalePose } = U;
  const TAU = Math.PI * 2;
  let G = 'apontar';
  const add = (nome, def) => { if (!CLIPS[nome]) CLIPS[nome] = { params: {}, ...def, v5: true, grupo: G }; };
  const BR = ['arms', 'head', 'torso', 'face'];
  // uma vez: pose alvo (com face separada, que não escala) + um "toque" de ênfase opcional enquanto segura
  const uma = (nome, desc, alvo, face = null, dur = 0.6) => add(nome, {
    description: `${desc} Uma vez só (sobe e segura).`, loop: false, duration: dur, affects: BR,
    pose(ph, t) { const k = smooth(clamp01(ph)); const q = scalePose(alvo(t), k); if (face) q.face = face; return q; },
  });
  // laço: gesto repetido; recebe s = seno e c = cosseno da fase
  const laco = (nome, desc, dur, fn) => add(nome, {
    description: `${desc} Repete enquanto durar.`, loop: true, duration: dur, affects: BR,
    pose(ph, t) { return fn(Math.sin(ph * TAU), Math.cos(ph * TAU), ph, t); },
  });
  const toque = (t) => 6 * Math.max(0, Math.sin(t * 5)); // ênfase leve do antebraço ao segurar

  // =================== apontar ===================
  const AP = {
    apontar_frente: ['Apontar para a frente (para a câmera ou objeto à frente).', [-90, 0, -4], [0, 0, 0]],
    apontar_cima: ['Apontar para cima (céu, teto, andar de cima).', [-170, 0, -8], [-14, 0, 0]],
    apontar_baixo: ['Apontar para baixo (chão, buraco, raiz).', [-35, 0, -6], [14, 0, 0]],
    apontar_lado: ['Apontar para o lado (fora do corpo).', [0, 0, -88], [0, -22, 0]],
    apontar_diagonal_cima: ['Apontar na diagonal para cima (prédio alto, placa).', [-130, 0, -40], [-10, -15, 0]],
    apontar_diagonal_baixo: ['Apontar na diagonal para baixo (peça no chão ao lado).', [-50, 0, -40], [10, -15, 0]],
  };
  for (const [nome, [desc, braco, cab]] of Object.entries(AP)) uma(nome, desc, (t) => ({ armR: R(...braco), forearmR: R(-toque(t)), armL: R(0, 0, 4), forearmL: R(-6), head: R(...cab) }));
  uma('apontar_esquerda', 'Apontar para a esquerda com o braço esquerdo.', (t) => ({ armL: R(0, 0, 88), forearmL: R(-toque(t)), armR: R(0, 0, -4), head: R(0, 22, 0) }));
  uma('apontar_tras', 'Apontar para trás de si (o que ficou para trás, a causa).', () => ({ armR: R(-20, 0, -80), chest: R(0, -30, 0), head: R(0, -40, 0), armL: R(0, 0, 4) }));
  uma('apontar_si_mesmo', 'Apontar para o próprio peito ("eu", "comigo").', () => ({ armR: R(-40, 0, 20), forearmR: R(-110), head: R(8, 0, 0) }), { smile: 0.5 });
  uma('apontar_duas_maos', 'Apontar com as duas mãos para a frente (é ISSO aqui!).', (t) => ({ armL: R(-90, 0, 4), armR: R(-90, 0, -4), forearmL: R(-toque(t)), forearmR: R(-toque(t)), spine: R(6, 0, 0) }), { smile: 0.7, browRaise: 0.4 });
  uma('apontar_voce', 'Apontar para quem assiste ("você!").', (t) => ({ armR: R(-88, 0, 8), forearmR: R(-toque(t)), head: R(4 * Math.sin(t * 5), 0, 0), spine: R(5, 0, 0) }), { smile: 0.6, browRaise: 0.4 });

  // =================== mexer em partes ===================
  G = 'mexer';
  const frente = (a = -60, b = -50) => ({ armR: R(a, 0, -6), forearmR: R(b) }); // mão na altura da barriga à frente
  laco('girar_manivela', 'Girar uma manivela (moedor, poço, máquina antiga).', 1, (s, c) => ({ armR: R(-55 + 18 * s, 0, -8 + 8 * c), forearmR: R(-55 + 18 * c), armL: R(-20, 0, 8), spine: R(6, 0, 0), head: R(10, 0, 0) }));
  laco('apertar_botao', 'Apertar um botão à frente (ligar máquina, elevador).', 0.8, (s) => ({ ...frente(-75 - 6 * Math.max(0, s), -40 + 30 * Math.max(0, s)), head: R(6, 0, 0) }));
  laco('puxar_alavanca', 'Puxar uma alavanca para baixo (descarga, máquina, trilho).', 1.2, (s) => ({ armR: R(-110 + 50 * (s * 0.5 + 0.5), 0, -10), forearmR: R(-20), armL: R(-20, 0, 6), spine: R(4 + 6 * (s * 0.5 + 0.5), 0, 0) }));
  laco('abrir_tampa', 'Levantar uma tampa com as duas mãos (caixa, motor, baú).', 1.6, (s) => { const k = s * 0.5 + 0.5; return { armL: R(-50 - 50 * k, 0, 10), armR: R(-50 - 50 * k, 0, -10), forearmL: R(-50 + 30 * k), forearmR: R(-50 + 30 * k), spine: R(14 - 8 * k, 0, 0), head: R(12, 0, 0) }; });
  laco('abrir_gaveta', 'Puxar uma gaveta e empurrar de volta.', 1.4, (s) => ({ armR: R(-45 + 15 * s, 0, -6), forearmR: R(-40 - 25 * s), spine: R(10, 0, 0), head: R(14, 0, 0) }));
  laco('apertar_parafuso', 'Apertar um parafuso girando a mão (chave de fenda).', 0.6, (s) => ({ ...frente(-70, -45), handR: R(0, 0, 50 * s), head: R(12, 0, 0), spine: R(8, 0, 0) }));
  laco('encaixar_peca', 'Encaixar uma peça com as duas mãos (montagem, quebra-cabeça).', 1.2, (s) => { const k = Math.max(0, s); return { armL: R(-60 - 10 * k, 0, 6), armR: R(-60 - 10 * k, 0, -6), forearmL: R(-60 + 25 * k), forearmR: R(-60 + 25 * k), spine: R(10 + 6 * k, 0, 0), head: R(16, 0, 0) }; });
  laco('ligar_interruptor', 'Ligar e desligar um interruptor na parede.', 1, (s) => ({ armR: R(-95, 0, -10), forearmR: R(-40 - 15 * s), handR: R(20 * s, 0, 0), head: R(-4, 0, 0) }));
  laco('conectar_cabo', 'Conectar um cabo/plugue (as mãos se aproximam).', 1.2, (s) => { const k = s * 0.5 + 0.5; return { armL: R(-65, 0, 20 - 14 * k), armR: R(-65, 0, -20 + 14 * k), forearmL: R(-55), forearmR: R(-55), head: R(14, 0, 0) }; });
  laco('medir_regua', 'Medir com as mãos afastadas (régua, trena, tamanho da peça).', 1.6, (s) => { const k = s * 0.5 + 0.5; return { armL: R(-75, 0, 20 + 25 * k), armR: R(-75, 0, -20 - 25 * k), forearmL: R(-15), forearmR: R(-15), head: R(10, 0, 0) }; });
  laco('girar_registro', 'Girar um registro ou torneira (abrir/fechar a água).', 0.9, (s) => ({ ...frente(-65, -35), handR: R(0, 70 * s, 0), spine: R(10, 0, 0), head: R(14, 0, 0) }));
  laco('virar_pagina', 'Virar páginas de um livro ou manual.', 1.4, (s, c, ph) => ({ armL: R(-50, 0, 8), forearmL: R(-70), armR: R(-50, 0, -12 + 30 * smooth(ph)), forearmR: R(-70), head: R(18, 0, 0) }));
  laco('girar_volante', 'Girar um volante grande (navio, válvula, carro).', 1.6, (s, c) => ({ armL: R(-70 + 15 * s, 0, 12 + 8 * c), armR: R(-70 - 15 * s, 0, -12 + 8 * c), forearmL: R(-35), forearmR: R(-35), chest: R(0, 6 * s, 0) }));
  laco('digitar_rapido', 'Digitar no teclado com as duas mãos (computador, caixa).', 0.4, (s) => ({ armL: R(-45, 0, 8), armR: R(-45, 0, -8), forearmL: R(-60 + 8 * s), forearmR: R(-60 - 8 * s), head: R(14, 0, 0) }));
  laco('mexer_panela', 'Mexer uma panela em círculos (cozinha, mistura).', 1, (s, c) => ({ armR: R(-50 + 10 * s, 0, -10 + 10 * c), forearmR: R(-60), armL: R(-20, 0, 6), spine: R(8, 0, 0), head: R(18, 0, 0) }));
  laco('bombear', 'Bombear com as duas mãos (bomba de ar, bomba d\'água).', 0.9, (s) => { const k = s * 0.5 + 0.5; return { armL: R(-40 - 40 * k, 0, 6), armR: R(-40 - 40 * k, 0, -6), forearmL: R(-60 + 20 * k), forearmR: R(-60 + 20 * k), spine: R(20 - 14 * k, 0, 0) }; });
  laco('examinar_peca', 'Segurar uma peça perto do rosto e examinar girando.', 2, (s) => ({ armR: R(-70, 0, 14), forearmR: R(-95), handR: R(0, 40 * s, 0), head: R(6, -8 + 8 * s, 6 * s) }));
  laco('desmontar', 'Separar duas partes com as mãos (desmontar, abrir por dentro).', 1.4, (s) => { const k = Math.max(0, s); return { armL: R(-70, 0, 12 + 30 * k), armR: R(-70, 0, -12 - 30 * k), forearmL: R(-40), forearmR: R(-40), head: R(10, 0, 0) }; });
  laco('martelar_leve', 'Bater de leve com a mão fechada (ajustar, testar a peça).', 0.5, (s) => ({ armR: R(-60 - 20 * Math.max(0, s), 0, -8), forearmR: R(-70 + 30 * Math.max(0, s)), head: R(16, 0, 0) }));
  laco('limpar_superficie', 'Passar um pano numa superfície (limpar a peça, a mesa).', 1, (s) => ({ armR: R(-55, 0, -14 + 22 * s), forearmR: R(-40), spine: R(14, 0, 0), head: R(16, 0, 0) }));
  laco('regar_planta', 'Regar uma planta inclinando o regador.', 1.6, (s) => ({ armR: R(-55, 0, -12), forearmR: R(-30), handR: R(20 + 15 * s, 0, 0), head: R(18, 0, 0) }));

  // =================== apresentador ===================
  G = 'apresentador';
  for (const [nome, abre, desc] of [['mostrar_pequeno', 8, 'Mostrar com as mãos que é pequeno (um tiquinho).'], ['mostrar_medio', 28, 'Mostrar com as mãos um tamanho médio.'], ['mostrar_grande', 70, 'Mostrar com os braços que é ENORME.']]) {
    uma(nome, desc, () => ({ armL: R(-70, 0, abre), armR: R(-70, 0, -abre), forearmL: R(-25), forearmR: R(-25), handL: R(0, 0, -90), handR: R(0, 0, 90) }), { smile: 0.5, browRaise: abre > 50 ? 0.8 : 0.2 });
  }
  laco('comparar_maos', 'Comparar duas coisas com as mãos (uma sobe, a outra desce: balança).', 1.6, (s) => ({ armL: R(-60 - 15 * s, 0, 18), armR: R(-60 + 15 * s, 0, -18), forearmL: R(-35), forearmR: R(-35), handL: R(0, 0, -90), handR: R(0, 0, 90), head: R(0, 0, 5 * s) }));
  uma('apresentar_direita', 'Apresentar algo à direita com a mão aberta ("olha só isso").', () => ({ armR: R(-50, 0, -55), forearmR: R(-15), handR: R(0, 0, 70), head: R(0, -18, 0), chest: R(0, -8, 0) }), { smile: 0.8, browRaise: 0.3 });
  uma('apresentar_esquerda', 'Apresentar algo à esquerda com a mão aberta.', () => ({ armL: R(-50, 0, 55), forearmL: R(-15), handL: R(0, 0, -70), head: R(0, 18, 0), chest: R(0, 8, 0) }), { smile: 0.8, browRaise: 0.3 });
  uma('palma_pare', 'Palma para a frente: "pare!", "espera aí".', () => ({ armR: R(-85, 0, -6), forearmR: R(-60), handR: R(-70, 0, 0), head: R(-4, 0, 0) }), { browTilt: 0.5 });
  laco('convidar', 'Chamar com a mão ("vem cá", "vem ver").', 0.9, (s) => ({ armR: R(-70, 0, -10), forearmR: R(-60 - 30 * Math.max(0, s)), handR: R(-30 * Math.max(0, s), 0, 90), head: R(0, 0, 6) }));
  laco('explicar_maos', 'Explicar com as duas mãos abertas se mexendo.', 1.4, (s, c) => ({ armL: R(-55 + 8 * s, 0, 16), armR: R(-55 - 8 * c, 0, -16), forearmL: R(-50), forearmR: R(-50), handL: R(0, 0, -80), handR: R(0, 0, 80), head: R(3 * s, 4 * c, 0) }));
  laco('enumerar', 'Contar itens batendo um dedo na outra mão (primeiro, segundo...).', 0.9, (s) => ({ armL: R(-55, 0, 10), forearmL: R(-75), armR: R(-58 - 6 * Math.max(0, s), 0, -4), forearmR: R(-80), head: R(10, 0, 0) }));
  uma('pensar_queixo', 'Mão no queixo pensando.', () => ({ armR: R(-30, 0, 18), forearmR: R(-140), armL: R(-35, 0, -20), forearmL: R(-90), head: R(-6, -10, 6) }), { browTilt: 0.3, eyeOpen: 0.8 });
  uma('ideia', 'Dedo para cima: "tive uma ideia!".', () => ({ armR: R(-40, 0, -14), forearmR: R(-120), head: R(-8, 0, 0), spine: R(-3, 0, 0) }), { smile: 0.8, browRaise: 0.9, mouthOpen: 0.25 });
  laco('enfase', 'Bater a mão no ar para dar ênfase ("isso é IMPORTANTE").', 0.7, (s) => ({ armR: R(-70 + 25 * Math.max(0, s), 0, -10), forearmR: R(-55), handR: R(0, 0, 90), head: R(6 * Math.max(0, s), 0, 0) }));
  uma('ta_da', 'Abrir os braços: "tcharam!" (resultado pronto).', () => ({ armL: R(-30, 0, 70), armR: R(-30, 0, -70), forearmL: R(-10), forearmR: R(-10), spine: R(-6, 0, 0), head: R(-6, 0, 0) }), { smile: 1, mouthOpen: 0.4, browRaise: 0.6 });
  laco('cochichar', 'Mão do lado da boca contando um segredo.', 2, (s) => ({ armR: R(-40, 0, 25), forearmR: R(-130), handR: R(0, -40, 0), head: R(4, -14, 8 + 2 * s), spine: R(6, 0, 0) }));
  laco('negar_dedo', 'Balançar o dedo dizendo "não, não, não".', 0.6, (s) => ({ armR: R(-45, 0, -12), forearmR: R(-115), handR: R(0, 0, 25 * s), head: R(0, 10 * s, 0) }));
  uma('joinha', 'Joinha: braço à frente, positivo.', () => ({ armR: R(-60, 0, -10), forearmR: R(-70), handR: R(0, 0, 90), head: R(-4, 0, 4) }), { smile: 1, browRaise: 0.3 });
  laco('mostrar_relogio', 'Bater no pulso: "olha a hora", "o tempo passa".', 0.8, (s) => ({ armL: R(-55, 0, 6), forearmL: R(-80), armR: R(-55 - 4 * Math.max(0, s), 0, -2), forearmR: R(-85), head: R(14, 6, 0) }));
  laco('anunciar', 'Mãos em volta da boca anunciando (megafone).', 1.2, (s) => ({ armL: R(-50, 0, -30), forearmL: R(-130), armR: R(-50, 0, 30), forearmR: R(-130), head: R(-6 + 4 * s, 0, 0), spine: R(-4, 0, 0) }));
  uma('mao_no_peito', 'Mão no peito (sinceridade, "de coração").', () => ({ armR: R(-30, 0, 26), forearmR: R(-115), head: R(4, 0, -4) }), { smile: 0.6, eyeOpen: 0.7 });
  uma('apresentar_produto', 'Duas palmas para cima apresentando algo à frente.', () => ({ armL: R(-55, 0, 14), armR: R(-55, 0, -14), forearmL: R(-35), forearmR: R(-35), handL: R(0, 0, -160), handR: R(0, 0, 160), head: R(8, 0, 0) }), { smile: 0.8 });
  uma('apontar_cabeca', 'Dedo na têmpora: "pense", "use a cabeça".', () => ({ armR: R(-25, 0, -30), forearmR: R(-150), head: R(0, 0, -6) }), { browRaise: 0.4, smile: 0.4 });
  laco('chamar_atencao', 'Acenar com os dois braços chamando atenção.', 0.9, (s) => ({ armL: R(-160, 0, 20 + 15 * s), armR: R(-160, 0, -20 - 15 * s), forearmL: R(-10), forearmR: R(-10), head: R(-8, 0, 0) }));

  // =================== corpo ===================
  G = 'corpo';
  laco('espreguicar', 'Espreguiçar com os braços para cima (acordar, cansaço).', 2.4, (s) => { const k = s * 0.5 + 0.5; return { armL: R(-120 - 50 * k, 0, 10), armR: R(-120 - 50 * k, 0, -10), forearmL: R(-30 * (1 - k)), forearmR: R(-30 * (1 - k)), spine: R(-8 * k, 0, 0), head: R(-12 * k, 0, 0), face: { eyeOpen: 0.3, mouthOpen: 0.5 * k } }; });
  laco('bocejar', 'Bocejar com a mão na boca.', 2.2, (s) => { const k = s * 0.5 + 0.5; return { armR: R(-40, 0, 20), forearmR: R(-125), head: R(-10 * k, 0, 0), face: { mouthOpen: 0.9 * k, eyeOpen: 0.3 } }; });
  laco('cocar_cabeca', 'Coçar a cabeça (dúvida, "e agora?").', 0.7, (s) => ({ armR: R(-150, 0, -30), forearmR: R(-80 + 10 * s), head: R(0, 0, 10), face: { browTilt: 0.6, smile: -0.1 } }));
  laco('limpar_testa', 'Passar a mão na testa (ufa, calor, trabalho pesado).', 1.6, (s) => ({ armR: R(-110, 0, 10), forearmR: R(-110), handR: R(0, 20 * s, 0), head: R(-6, 0, 0), face: { eyeOpen: 0.6, smile: 0.2 } }));
  laco('abanar_calor', 'Abanar o rosto com a mão (calor!).', 0.4, (s) => ({ armR: R(-60, 0, 10), forearmR: R(-110), handR: R(0, 0, 40 * s), head: R(-6, 0, 0), face: { eyeOpen: 0.6, mouthOpen: 0.2 } }));
  laco('tremer_frio', 'Tremer de frio abraçando o corpo.', 0.15, (s) => ({ armL: R(-40, 30, -30), armR: R(-40, -30, 30), forearmL: R(-100), forearmR: R(-100), chest: R(0, 2 * s, 0), head: R(6, 0, 2 * s), face: { eyeOpen: 0.7 } }));
  laco('comemorar_punho', 'Comemorar socando o ar ("isso!").', 0.8, (s) => ({ armR: R(-120 - 40 * Math.max(0, s), 0, -10), forearmR: R(-60 + 50 * Math.max(0, s)), armL: R(-30, 0, 10), forearmL: R(-90), face: { smile: 1, mouthOpen: 0.5 } }));
  laco('espiar_lado', 'Inclinar o corpo para espiar de lado (curiosidade).', 2.4, (s) => ({ spine: R(4, 0, 12 + 6 * s), chest: R(0, 0, 8), head: R(0, -10, 10), armL: R(-10, 0, 4), armR: R(-10, 0, -4), face: { browRaise: 0.5, eyeOpen: 1.1 } }));
  laco('maos_joelhos', 'Mãos nos joelhos, cansado e ofegante.', 0.9, (s) => ({ spine: R(38, 0, 0), chest: R(8 + 2 * s, 0, 0), armL: R(-45, 0, 4), armR: R(-45, 0, -4), forearmL: R(-5), forearmR: R(-5), head: R(-30, 0, 0), face: { mouthOpen: 0.5 + 0.2 * s, eyeOpen: 0.6 } }));
  laco('danca_leve', 'Dancinha leve balançando os ombros (alegria, música).', 0.8, (s, c) => ({ chest: R(0, 10 * s, 0), spine: R(0, 0, 4 * c), armL: R(-35 + 10 * s, 0, 14), armR: R(-35 - 10 * s, 0, -14), forearmL: R(-80), forearmR: R(-80), head: R(0, -6 * s, 5 * c), face: { smile: 1 } }));
  laco('nao_sei', 'Ombros e mãos para cima: "não sei".', 1.6, (s) => { const k = Math.max(0, s); return { armL: R(-20, 0, 30 * k), armR: R(-20, 0, -30 * k), forearmL: R(-70 * k), forearmR: R(-70 * k), handL: R(0, 0, -90 * k), handR: R(0, 0, 90 * k), head: R(0, 0, 8 * k), face: { browRaise: 0.8 * k, smile: -0.2 } }; });
  laco('respirar_fundo', 'Respirar fundo e soltar (calma, alívio).', 3, (s) => ({ chest: R(-6 * s, 0, 0), spine: R(-2 * s, 0, 0), head: R(-6 * s, 0, 0), armL: R(-6, 0, 6 + 4 * s), armR: R(-6, 0, -6 - 4 * s), face: { eyeOpen: 0.4 + 0.3 * s, smile: 0.3 } }));
}
