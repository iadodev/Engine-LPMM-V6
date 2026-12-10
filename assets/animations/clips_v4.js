// Animações da V4 (servem para QUALQUER personagem, mesmo esqueleto). Registradas no mesmo dicionário CLIPS.
// Convenções de eixo: ver characters/skeleton.js. Clips de um lado são escritos para o braço DIREITO.
//
// Também aqui:
//  - COMBINAÇÕES: um clip novo feito de outros por camadas (ex.: andar_celular = walk nas pernas + text nos braços),
//    sem duplicar código — a pose é calculada na hora a partir dos clips originais.
//  - "emocao": postura do corpo para cada emoção (cabeça baixa na tristeza, inclinada na dúvida…), combinável com
//    qualquer outra ação numa camada de cima.
//  - expressões novas (confuso, curioso, concentrado, dúvida, alívio, desconfiança…) com sobrancelhas e olhos assimétricos.

export function registrarClipsV4(CLIPS, U) {
  const { R, curve, smooth, clamp01, scalePose, gait, speechMouth, EXPRESSIONS, HIP_HEIGHT } = U;
  const TAU = Math.PI * 2;
  const sit = (p) => ({ legL: R(-90, 0, 3), legR: R(-90, 0, -3), shinL: R(90), shinR: R(90), hipsPos: R(0, p.seatHeight + 0.045 - HIP_HEIGHT, 0) });
  const SEAT = { seatHeight: { default: 0.34, description: 'Altura do assento (m)' } };
  const SIDE = { side: { default: 'R', description: "'R' ou 'L': qual braço" } };
  const um = (ph) => smooth(clamp01(ph)); // entrada suave em clips de uma vez só
  let G = 'locomocao';
  const add = (nome, def) => { CLIPS[nome] = { params: {}, ...def, v4: true, grupo: G }; };
  const loco = (nome, desc, dur, g, extra = null) => add(nome, {
    description: desc, loop: true, duration: dur, affects: ['torso', 'head', 'arms', 'legs'], locomocao: true,
    pose(ph, t, p) { const q = gait(ph, g); if (extra) Object.assign(q, extra(ph, q, t, p)); return q; },
  });

  // =================== locomoção (velocidade calibrada para os pés não patinarem) ===================
  loco('walk_fast', 'Andar rápido (pressa, atrasado). Passos curtos e rápidos, braços mais soltos.', 0.78, { A: 21, K: 64, B: 26, E: 20, twist: 6 }, () => ({ spine: R(5, 0, 0) }));
  loco('stroll', 'Passear devagar e tranquilo, olhando em volta (parque, praia, vitrine).', 1.25, { A: 18, K: 45, B: 12, E: 12, twist: 3 }, (ph) => ({ head: R(0, 14 * Math.sin(ph * Math.PI), 0) }));
  loco('tiptoe', 'Andar na ponta dos pés, devagar e em silêncio (não acordar ninguém).', 1.1, { A: 13, K: 50, B: 6, E: 50, twist: 2 }, () => ({ spine: R(8, 0, 0), armL: R(-30, 0, 18), armR: R(-30, 0, -18), forearmL: R(-70), forearmR: R(-70), head: R(4, 0, 0) }));
  loco('sneak', 'Andar agachado e escondido (espiar, surpresa).', 1.2, { A: 18, K: 62, B: 8, E: 40, twist: 2 }, (ph, q) => ({ shinL: R(q.shinL[0] + 32), shinR: R(q.shinR[0] + 32), legL: R(q.legL[0] - 22), legR: R(q.legR[0] - 22), spine: R(26, 0, 0), chest: R(8, 0, 0), head: R(-24, 0, 0) }));
  loco('march', 'Marchar (desfile, soldado, brincadeira): braços retos e joelhos altos.', 0.85, { A: 24, K: 85, B: 40, E: 2, twist: 1 }, () => ({ spine: R(-2, 0, 0) }));
  loco('limp', 'Mancar (machucou a perna): passo curto de um lado e o corpo cai.', 1.3, { A: 18, K: 40, B: 10, E: 14, twist: 3 }, (ph, q) => ({ legR: R(q.legR[0] * 0.5), shinR: R(4), hips: R(0, 0, 4 * Math.sin(ph * TAU)), spine: R(6, 0, -3 * Math.sin(ph * TAU)), face: { smile: -0.4, browTilt: -0.6 } }));
  loco('sprint', 'Correr a toda velocidade (corrida, fuga, pressa extrema).', 0.5, { A: 55, K: 100, B: 55, E: 85, twist: 9 }, (ph) => ({ spine: R(16, 0, 0), hipsPos: R(0, 0.12 * Math.sin(ph * TAU) ** 2, 0) }));
  loco('walk_happy', 'Andar saltitante e feliz.', 0.72, { A: 21, K: 62, B: 30, E: 30, twist: 5 }, (ph) => ({ hipsPos: R(0, 0.018 * Math.abs(Math.sin(ph * TAU)), 0), head: R(-4, 0, 5 * Math.sin(ph * TAU)), face: { smile: 0.9, browRaise: 0.3 } }));
  loco('walk_sad', 'Andar cabisbaixo e devagar (tristeza, cansaço).', 1.4, { A: 14, K: 36, B: 6, E: 8, twist: 2 }, () => ({ spine: R(10, 0, 0), chest: R(8, 0, 0), head: R(18, 0, 0), face: { smile: -0.5, browTilt: -0.8, eyeOpen: 0.7 } }));
  loco('push_cart', 'Empurrar carrinho de compras ou carrinho de bebê.', 1.1, { A: 20, K: 42, B: 0, E: 0, twist: 2 }, () => ({ armL: R(-62, 0, -8), armR: R(-62, 0, 8), forearmL: R(-30), forearmR: R(-30), spine: R(8, 0, 0) }));
  loco('walk_back', 'Andar para trás devagar (recuar com cuidado). Use "vira": false no movimento.', 1.3, { A: 14, K: 40, B: 8, E: 12, twist: 2 }, (ph, q) => ({ legL: R(-q.legL[0]), legR: R(-q.legR[0]), spine: R(-4, 0, 0) }));

  // =================== básicos ===================
  G = 'basicos';
  add('jump_high', {
    description: 'Pulo alto (prepara, sobe e cai). Uma vez só.', loop: false, duration: 1.1, affects: ['torso', 'head', 'arms', 'legs'], grounded: false,
    pose(ph) {
      const agacha = curve(ph, [[0, 0], [0.25, 1], [0.38, 0], [0.75, 0], [0.88, 0.8], [1, 0]]);
      const sobe = Math.max(0, Math.sin(clamp01((ph - 0.32) / 0.5) * Math.PI));
      return { legL: R(-35 * agacha - 10 * sobe), legR: R(-35 * agacha - 10 * sobe), shinL: R(70 * agacha + 20 * sobe), shinR: R(70 * agacha + 20 * sobe), spine: R(20 * agacha, 0, 0),
        armL: R(40 * agacha - 160 * sobe, 0, 10), armR: R(40 * agacha - 160 * sobe, 0, -10), hipsPos: R(0, -0.2 * agacha + 0.55 * sobe, 0), face: { mouthOpen: 0.4 * sobe, browRaise: 0.6 * sobe } };
    },
  });
  add('hop', {
    description: 'Pulinhos no lugar (ansiedade, alegria, aquecimento).', loop: true, duration: 0.5, affects: ['torso', 'arms', 'legs'], grounded: false,
    pose(ph) { const s = Math.abs(Math.sin(ph * Math.PI)); return { legL: R(-8 * s), legR: R(-8 * s), shinL: R(16 * (1 - s)), shinR: R(16 * (1 - s)), armL: R(-20, 0, 12), armR: R(-20, 0, -12), forearmL: R(-50), forearmR: R(-50), hipsPos: R(0, 0.12 * s - 0.02, 0) }; },
  });
  add('sit_down', {
    description: 'Sentar (vai de em pé para sentado). Depois use "sit" ou outra pose sentada.', loop: false, duration: 1, affects: ['torso', 'head', 'arms', 'legs'], grounded: false, params: SEAT,
    pose(ph, t, p) {
      const k = smooth(clamp01(ph * 1.1)); const sitY = p.seatHeight + 0.045 - HIP_HEIGHT; const inclina = Math.sin(clamp01(ph) * Math.PI) * 26;
      return { legL: R(-90 * k, 0, 3 * k), legR: R(-90 * k, 0, -3 * k), shinL: R(90 * k), shinR: R(90 * k), spine: R(inclina, 0, 0), armL: R(-25 * k, 0, -6), armR: R(-25 * k, 0, 6), forearmL: R(-60 * k), forearmR: R(-60 * k), hipsPos: R(0, sitY * k, 0) };
    },
  });
  add('sit_floor', {
    description: 'Sentado no chão de pernas cruzadas (roda de conversa, piquenique, ouvir história).', loop: true, duration: 4, affects: ['torso', 'head', 'arms', 'legs'], grounded: false,
    pose(ph) { const b = Math.sin(ph * TAU); return { legL: R(-80, -30, 55), legR: R(-80, 30, -55), shinL: R(140, 0, 0), shinR: R(140, 0, 0), armL: R(-35, 0, 8), armR: R(-35, 0, -8), forearmL: R(-40), forearmR: R(-40), spine: R(4 + b, 0, 0), head: R(0, 4 * b, 0), hipsPos: R(0, 0.13 - HIP_HEIGHT, 0) }; },
  });
  add('sit_relaxed', {
    description: 'Sentado relaxado, encostado, braços abertos (sofá, descanso).', loop: true, duration: 4, affects: ['torso', 'head', 'arms', 'legs'], grounded: false, params: SEAT,
    pose(ph, t, p) { const b = Math.sin(ph * TAU); return { ...sit(p), legL: R(-80, 0, 8), legR: R(-80, 0, -8), shinL: R(70), shinR: R(70), spine: R(-12, 0, 0), chest: R(-4 + b, 0, 0), armL: R(10, 0, 30), armR: R(10, 0, -30), forearmL: R(-20), forearmR: R(-20), head: R(-4, 0, 3 * b) }; },
  });
  add('squat', {
    description: 'Agachamento de exercício (desce e sobe).', loop: true, duration: 1.6, affects: ['torso', 'head', 'arms', 'legs'],
    pose(ph) { const k = 0.5 - 0.5 * Math.cos(ph * TAU); return { legL: R(-85 * k), legR: R(-85 * k), shinL: R(110 * k), shinR: R(110 * k), spine: R(30 * k, 0, 0), armL: R(-80 * k, 0, 0), armR: R(-80 * k, 0, 0), head: R(-20 * k, 0, 0) }; },
  });
  for (const [nome, desc, cab, olho] of [
    ['look_left', 'Olhar para a esquerda (da pessoa).', [0, 55, 0], [0.9, 0]], ['look_right', 'Olhar para a direita (da pessoa).', [0, -55, 0], [-0.9, 0]],
    ['look_up', 'Olhar para cima (céu, avião, prédio alto).', [-35, 0, 0], [0, 0.9]], ['look_down', 'Olhar para baixo (chão, algo pequeno, celular).', [32, 0, 0], [0, -0.8]],
  ]) {
    add(nome, { description: `${desc} Uma vez só (segura a pose).`, loop: false, duration: 0.5, affects: ['head', 'torso', 'face'],
      pose(ph) { const k = um(ph); return { head: R(cab[0] * k, cab[1] * k, 0), neck: R(cab[0] * 0.2 * k, cab[1] * 0.25 * k, 0), chest: R(0, cab[1] * 0.15 * k, 0), face: { look: [olho[0] * k, olho[1] * k] } }; } });
  }
  add('turn_look', { description: 'Virar o tronco para olhar para trás (ouviu algo).', loop: false, duration: 0.7, affects: ['head', 'torso', 'face'],
    pose(ph) { const k = um(ph); return { hips: R(0, 25 * k, 0), spine: R(0, 20 * k, 0), chest: R(0, 25 * k, 0), head: R(0, 45 * k, 0), face: { look: [0.8 * k, 0], browRaise: 0.4 * k } }; } });
  add('stretch', { description: 'Espreguiçar (acordar, cansaço, alongar).', loop: true, duration: 3, affects: ['torso', 'head', 'arms', 'face'],
    pose(ph) { const k = curve(ph, [[0, 0], [0.35, 1], [0.65, 1], [1, 0]]); return { armL: R(-170 * k, 0, 10), armR: R(-170 * k, 0, -10), forearmL: R(-10), forearmR: R(-10), spine: R(-10 * k, 0, 0), chest: R(-8 * k, 0, 0), head: R(-14 * k, 0, 0), face: { eyeOpen: 1 - 0.85 * k, mouthOpen: 0.6 * k } }; } });
  add('yawn', { description: 'Bocejar com a mão na boca (sono, tédio).', loop: true, duration: 3, affects: ['armR', 'head', 'face'],
    pose(ph) { const k = curve(ph, [[0, 0], [0.3, 1], [0.6, 1], [0.85, 0]]); return { armR: R(-70 * k, 0, -10), forearmR: R(-125 * k), head: R(-12 * k, 0, 0), face: { eyeOpen: 1 - 0.9 * k, mouthOpen: 0.9 * k, browRaise: 0.3 * k } }; } });

  // =================== interações ===================
  G = 'interacoes';
  add('handshake', { description: 'Aperto de mão (cumprimentar, fechar negócio). Fique de frente para a outra pessoa a ~0,8 m.', loop: true, duration: 0.6, affects: ['armR', 'head', 'face'], mirrorable: true, params: SIDE,
    pose(ph) { const s = Math.sin(ph * TAU); return { armR: R(-48 + 6 * s, 0, 8), forearmR: R(-30 + 6 * s), handR: R(0, 0, 90), armL: R(0, 0, 4), head: R(4, 0, 0), face: { smile: 0.8, browRaise: 0.2 } }; } });
  add('bow', { description: 'Reverência / agradecer curvando o corpo. Uma vez só.', loop: false, duration: 1.2, affects: ['torso', 'head', 'arms'],
    pose(ph) { const k = curve(ph, [[0, 0], [0.45, 1], [0.7, 1], [1, 0.1]]); return { spine: R(30 * k, 0, 0), chest: R(15 * k, 0, 0), head: R(10 * k, 0, 0), armL: R(-8 * k, 0, 2), armR: R(-8 * k, 0, -2) }; } });
  add('hug', { description: 'Abraçar (braços envolvendo alguém à frente).', loop: true, duration: 2, affects: ['arms', 'torso', 'head', 'face'],
    pose(ph) { const b = Math.sin(ph * TAU) * 3; return { armL: R(-75, -20, -25), armR: R(-75, 20, 25), forearmL: R(-75, 0, 0), forearmR: R(-75, 0, 0), chest: R(4, b, 0), head: R(6, 20, 8), face: { smile: 0.9, eyeOpen: 0.4 } }; } });
  add('give', { description: 'Entregar um objeto com as duas mãos (presente, pacote, documento). Uma vez só.', loop: false, duration: 1, affects: ['arms', 'torso', 'head', 'face'],
    pose(ph) { const k = um(ph); return { armL: R(-45 - 30 * k, 0, -10), armR: R(-45 - 30 * k, 0, 10), forearmL: R(-80 + 60 * k), forearmR: R(-80 + 60 * k), spine: R(8 * k, 0, 0), face: { smile: 0.6 } }; } });
  add('receive', { description: 'Receber/pegar algo que alguém oferece (estende e traz para o peito). Uma vez só.', loop: false, duration: 1.2, affects: ['arms', 'torso', 'face'],
    pose(ph) { const k = curve(ph, [[0, 0], [0.45, 1], [1, 0.35]]); return { armL: R(-45 - 30 * k, 0, -10), armR: R(-45 - 30 * k, 0, 10), forearmL: R(-80 + 60 * k), forearmR: R(-80 + 60 * k), spine: R(6 * k, 0, 0), face: { smile: 0.7, browRaise: 0.3 } }; } });
  add('put_down', { description: 'Abaixar e colocar algo no chão. Uma vez só.', loop: false, duration: 1.2, affects: ['torso', 'head', 'arms', 'legs'],
    pose(ph) { const k = curve(ph, [[0, 0], [0.5, 1], [0.7, 1], [1, 0]]); return { legL: R(-60 * k), legR: R(-60 * k), shinL: R(90 * k), shinR: R(90 * k), spine: R(30 * k, 0, 0), armL: R(-60 - 10 * k, 0, -8), armR: R(-60 - 10 * k, 0, 8), forearmL: R(-40 + 30 * k), forearmR: R(-40 + 30 * k), head: R(15 * k, 0, 0) }; } });
  add('close_door', { description: 'Fechar uma porta empurrando com a mão.', loop: false, duration: 1.2, affects: ['armR', 'torso', 'head'], mirrorable: true, params: SIDE,
    pose(ph) { const k = curve(ph, [[0, 0], [0.35, 1], [0.7, 1], [1, 0]]); return { armR: R(-80 * k, 0, -8 * k), forearmR: R(-30 + 25 * k), handR: R(-40 * k, 0, 0), chest: R(6 * k, -6 * k, 0), spine: R(6 * k, 0, 0) }; } });
  add('knock', { description: 'Bater na porta.', loop: true, duration: 0.8, affects: ['armR', 'head'], mirrorable: true, params: SIDE,
    pose(ph) { const s = Math.max(0, Math.sin(ph * TAU * 2)); return { armR: R(-95, 0, -6), forearmR: R(-60 - 25 * s), handR: R(30 * s, 0, 0), head: R(-4, 0, 0) }; } });
  add('push_button', { description: 'Apertar um botão (elevador, máquina, campainha).', loop: true, duration: 1.4, affects: ['armR', 'head', 'torso'], mirrorable: true, params: SIDE,
    pose(ph) { const k = curve(ph, [[0, 0], [0.3, 1], [0.4, 1.12], [0.5, 1], [0.8, 0]]); return { armR: R(-85 * k, 0, -4), forearmR: R(-30 * (1 - k)), handR: R(0), chest: R(4 * k, -6 * k, 0), head: R(0, -6 * k, 0) }; } });
  add('pull_lever', { description: 'Puxar uma alavanca para baixo (máquina, trilho, interruptor grande).', loop: true, duration: 1.8, affects: ['arms', 'torso', 'head'],
    pose(ph) { const k = curve(ph, [[0, 0], [0.4, 1], [0.6, 1], [1, 0]]); return { armR: R(-140 + 90 * k, 0, -6), forearmR: R(-20), armL: R(-130 + 85 * k, 0, 6), forearmL: R(-25), spine: R(18 * k, 0, 0), legL: R(-10 * k), shinL: R(15 * k) }; } });
  add('use_tool', { description: 'Usar uma ferramenta (aparafusar, apertar, ajustar) com o braço direito à frente.', loop: true, duration: 0.9, affects: ['arms', 'torso', 'head'], mirrorable: true, params: SIDE,
    pose(ph) { const s = Math.sin(ph * TAU); return { armR: R(-70, 0, -4), forearmR: R(-45), handR: R(0, 70 * s, 0), armL: R(-55, 0, 10), forearmL: R(-60), spine: R(10, 0, 0), head: R(14, 0, 0) }; } });
  add('beckon', { description: 'Chamar alguém com a mão ("vem cá!").', loop: true, duration: 0.8, affects: ['armR', 'head', 'face'], mirrorable: true, params: SIDE,
    pose(ph) { const s = Math.sin(ph * TAU); return { armR: R(-70, 0, -14), forearmR: R(-60 - 30 * s), handR: R(-30 - 20 * s, 0, 0), head: R(-4, 0, 6), face: { smile: 0.6, browRaise: 0.3 } }; } });
  add('stop_sign', { description: 'Sinal de "pare!" com a palma da mão aberta à frente.', loop: false, duration: 0.4, affects: ['armR', 'head', 'face'], mirrorable: true, params: SIDE,
    pose(ph) { const k = um(ph); return { armR: R(-85 * k, 0, -6), forearmR: R(-15 * k), handR: R(-70 * k, 0, 0), head: R(-4 * k, 0, 0), face: { browTilt: 0.5 * k, smile: -0.2 * k } }; } });
  add('thumbs_up', { description: 'Joinha (aprovação, deu certo!).', loop: false, duration: 0.45, affects: ['armR', 'head', 'face'], mirrorable: true, params: SIDE,
    pose(ph) { const k = um(ph); return { armR: R(-60 * k, 0, -10), forearmR: R(-80 * k), handR: R(0, 0, 80 * k), head: R(0, 0, -6 * k), face: { smile: 0.9, browRaise: 0.3 } }; } });
  add('fist_pump', { description: 'Comemorar com o punho ("isso!").', loop: true, duration: 0.7, affects: ['armR', 'torso', 'head', 'face'], mirrorable: true, params: SIDE,
    pose(ph) { const s = Math.max(0, Math.sin(ph * TAU)); return { armR: R(-40 - 50 * s, 0, -12), forearmR: R(-100 + 20 * s), chest: R(-4 * s, 0, 0), head: R(-6 * s, 0, 0), face: { smile: 1, mouthOpen: 0.4 * s, browRaise: 0.4 } }; } });
  add('arms_crossed', { description: 'Braços cruzados (esperando, desconfiado, sério).', loop: true, duration: 4, affects: ['arms', 'torso', 'head'],
    pose(ph) { const b = Math.sin(ph * TAU); return { armL: R(-40, 10, -20), armR: R(-40, -10, 20), forearmL: R(-100, -40, 0), forearmR: R(-100, 40, 0), handL: R(0), handR: R(0), chest: R(-2 + b * 0.8, 0, 0), head: R(0, 6 * b, 0) }; } });
  add('hands_hips', { description: 'Mãos na cintura (confiante, bravo, "e agora?").', loop: true, duration: 4, affects: ['arms', 'torso', 'head'],
    pose(ph) { const b = Math.sin(ph * TAU); return { armL: R(0, 0, 38), armR: R(0, 0, -38), forearmL: R(-75, 60, 0), forearmR: R(-75, -60, 0), chest: R(-3, 0, 0), head: R(-2, 5 * b, 0) }; } });
  add('scratch_head', { description: 'Coçar a cabeça (confusão, dúvida, "hmm…").', loop: true, duration: 1.6, affects: ['armR', 'head', 'face'], mirrorable: true, params: SIDE,
    pose(ph, t) { const s = Math.sin(t * 14); return { armR: R(-150, 0, -30), forearmR: R(-110 + 8 * s), handR: R(10 * s, 0, 0), head: R(4, 0, -10), face: { ...EXPRESSIONS.confused } }; } });
  add('check_watch', { description: 'Olhar o relógio no pulso (horário, atraso, tempo passando).', loop: false, duration: 0.7, affects: ['armL', 'head', 'face'],
    pose(ph) { const k = um(ph); return { armL: R(-55 * k, 0, -10 * k), forearmL: R(-95 * k, -40 * k, 0), head: R(24 * k, 12 * k, 0), face: { look: [0.2, -0.7 * k], browRaise: 0.2 } }; } });
  add('listen', { description: 'Ouvir com atenção (cabeça inclinada, concorda de vez em quando).', loop: true, duration: 3, affects: ['head', 'torso', 'face'],
    pose(ph) { const n = curve(ph, [[0, 0], [0.55, 0], [0.62, 1], [0.7, 0], [0.77, 1], [0.85, 0]]); return { head: R(4 + 10 * n, 0, 8), chest: R(3, 0, 0), face: { browRaise: 0.25, smile: 0.2 } }; } });
  add('explain', { description: 'Explicar com as duas mãos abertas, gesticulando (aula, apresentação).', loop: true, duration: 2.2, affects: ['arms', 'head', 'torso', 'face'],
    pose(ph, t, p) { const a = Math.sin(ph * TAU); const b = Math.sin(ph * TAU * 2 + 1); return { armR: R(-40 + 12 * a, 0, -24 + 6 * b), forearmR: R(-55 + 12 * b), handR: R(0, 0, -30), armL: R(-40 - 12 * a, 0, 24 - 6 * b), forearmL: R(-55 - 12 * b), handL: R(0, 0, 30), head: R(2, 6 * a, 0), chest: R(0, 3 * a, 0), face: { mouthOpen: p.mouthOpen ?? speechMouth(t), smile: 0.3, browRaise: 0.2 + 0.1 * b } }; },
    params: { mouthOpen: { default: null, description: 'Opcional 0..1 (lip-sync)' } } });
  add('whisper', { description: 'Cochichar (segredo): inclina e põe a mão perto da boca.', loop: true, duration: 2, affects: ['armR', 'head', 'torso', 'face'], mirrorable: true, params: SIDE,
    pose(ph, t) { return { armR: R(-70, 0, -30), forearmR: R(-120), handR: R(0, 0, -30), spine: R(8, 0, 6), head: R(6, -20, 10), face: { mouthOpen: 0.1 + 0.15 * Math.abs(Math.sin(t * 9)), browRaise: 0.3, look: [-0.6, 0] } }; } });
  add('shout', { description: 'Gritar/chamar de longe com as mãos em volta da boca.', loop: true, duration: 1.2, affects: ['arms', 'head', 'torso', 'face'],
    pose(ph) { const s = 0.5 + 0.5 * Math.sin(ph * TAU); return { armL: R(-75, 0, 25), armR: R(-75, 0, -25), forearmL: R(-120, 40, 0), forearmR: R(-120, -40, 0), chest: R(-6, 0, 0), head: R(-8, 0, 0), face: { mouthOpen: 0.6 + 0.3 * s, browRaise: 0.6, eyeOpen: 1.1 } }; } });
  add('selfie', { description: 'Tirar selfie com o celular no alto (use o item "celular").', loop: true, duration: 2.5, affects: ['armR', 'head', 'torso', 'face'],
    pose(ph) { const b = Math.sin(ph * TAU); return { armR: R(-130, 25, -20), forearmR: R(-30), handR: R(-60, 0, 0), head: R(-10, -18, -10 + 3 * b), chest: R(-4, 0, 0), armL: R(-10, 0, 30), forearmL: R(-90), face: { smile: 1, browRaise: 0.3, eyeOpen: 0.85 } }; } });
  add('photo', { description: 'Tirar foto segurando a câmera no rosto (use "camera_foto").', loop: true, duration: 2, affects: ['arms', 'head', 'face'],
    pose(ph) { const c = curve(ph, [[0.5, 0], [0.55, 1], [0.6, 0]]); return { armR: R(-95, 0, -30), forearmR: R(-110, -20, 0), armL: R(-90, 0, 30), forearmL: R(-110, 20, 0), head: R(4, 0, 0), face: { eyeOpen: 0.4 - 0.3 * c } }; } });
  add('wave_both', { description: 'Acenar com os dois braços (de longe, festa, chegada).', loop: true, duration: 1, affects: ['arms', 'head', 'face'],
    pose(ph) { const s = Math.sin(ph * TAU * 2); return { armL: R(-15, 0, 140), armR: R(-15, 0, -140), forearmL: R(-20, 0, 12 - 28 * s), forearmR: R(-20, 0, -12 + 28 * s), head: R(-4, 0, 0), face: { smile: 1, mouthOpen: 0.4, browRaise: 0.4 } }; } });

  // =================== profissões ===================
  G = 'profissoes';
  add('examine', { description: 'Médico examinando o paciente (estetoscópio no peito do outro, cabeça inclinada).', loop: true, duration: 3, affects: ['arms', 'torso', 'head', 'face'],
    pose(ph) { const m = Math.sin(ph * TAU) * 5; return { armR: R(-70 + m, 0, -8), forearmR: R(-40), handR: R(-30, 0, 0), armL: R(-30, 0, 10), forearmL: R(-70), spine: R(14, 0, 0), chest: R(6, 0, 0), head: R(12, 0, 12), face: { ...EXPRESSIONS.focused } }; } });
  add('teach', { description: 'Professor ensinando: aponta para a lousa ao lado e volta a falar com a turma.', loop: true, duration: 4, affects: ['arms', 'head', 'torso', 'face'],
    pose(ph, t) { const k = curve(ph, [[0, 0], [0.15, 1], [0.45, 1], [0.6, 0], [1, 0]]); return { armR: R(-60 - 50 * k, 0, -20 - 30 * k), forearmR: R(-50 + 45 * k), armL: R(-25, 0, 18), forearmL: R(-60), chest: R(0, -25 * k, 0), head: R(-4 * k, -45 * k, 0), face: { mouthOpen: speechMouth(t) * (1 - k * 0.6), smile: 0.4, browRaise: 0.3 } }; } });
  add('lab_work', { description: 'Cientista trabalhando na bancada (pipeta, frascos, anotações).', loop: true, duration: 2.6, affects: ['arms', 'torso', 'head', 'face'],
    pose(ph) { const a = Math.sin(ph * TAU); const b = curve(ph, [[0, 0], [0.4, 0], [0.5, 1], [0.6, 0]]); return { armR: R(-60 + 8 * a, 0, -6), forearmR: R(-70 + 15 * b), armL: R(-55, 0, 12), forearmL: R(-75 - 8 * a), spine: R(12, 0, 0), head: R(22, 4 * a, 0), face: { ...EXPRESSIONS.focused } }; } });
  add('repair', { description: 'Mecânico consertando uma máquina à frente (curvado, chave indo e voltando).', loop: true, duration: 1.1, affects: ['torso', 'head', 'arms', 'legs'],
    pose(ph) { const s = Math.sin(ph * TAU); return { spine: R(34, 0, 0), chest: R(10, 0, 0), head: R(-14, 0, 0), armR: R(-60 + 12 * s, 0, -6), forearmR: R(-30 - 14 * s), handR: R(0, 50 * s, 0), armL: R(-70, 0, 8), forearmL: R(-25), legL: R(-14), legR: R(6), shinL: R(18), shinR: R(10) }; } });
  add('chop', { description: 'Cortar alimentos na tábua (faca imaginária ou item; cozinha).', loop: true, duration: 0.45, affects: ['arms', 'head', 'torso'],
    pose(ph) { const s = Math.max(0, Math.sin(ph * TAU)); return { armR: R(-55 - 18 * s, 0, -4), forearmR: R(-60 - 25 * s), handR: R(20 * s, 0, 0), armL: R(-50, 0, 14), forearmL: R(-75), spine: R(10, 0, 0), head: R(24, 0, 0) }; } });
  add('flip_pan', { description: 'Saltear na frigideira (use o item "frigideira").', loop: true, duration: 1, affects: ['arms', 'head', 'torso', 'face'],
    pose(ph) { const k = curve(ph, [[0, 0], [0.2, 1], [0.35, 0], [1, 0]]); return { armR: R(-60 - 25 * k, 0, -6), forearmR: R(-35 + 20 * k), handR: R(-30 * k, 0, 0), armL: R(-20, 0, 12), forearmL: R(-60), head: R(-8 * k + 8, 0, 0), face: { smile: 0.6 } }; } });
  add('plant', { description: 'Agricultor plantando: agacha, põe a muda/semente no chão e afofa a terra.', loop: true, duration: 2.4, affects: ['torso', 'head', 'arms', 'legs'],
    pose(ph) { const m = curve(ph, [[0, 0], [0.3, 1], [0.5, 1], [0.6, 0.6], [0.7, 1], [1, 0]]); return { legL: R(-80), legR: R(-25), shinL: R(110), shinR: R(115), spine: R(40, 0, 0), head: R(10, 0, 0), armR: R(-55 - 15 * m, 0, -6), forearmR: R(-20 + 10 * m), armL: R(-40, 0, 10), forearmL: R(-30), hipsPos: R(0, -0.32, 0) }; } });
  add('lay_brick', { description: 'Pedreiro assentando tijolos: curva, coloca e bate com a colher.', loop: true, duration: 1.6, affects: ['torso', 'head', 'arms', 'legs'],
    pose(ph) { const k = curve(ph, [[0, 0], [0.35, 1], [0.5, 1], [1, 0]]); const tap = k > 0.9 ? Math.abs(Math.sin(ph * TAU * 6)) : 0; return { spine: R(25 + 10 * k, 0, 0), head: R(10, 0, 0), armR: R(-60 - 10 * k, 0, -8), forearmR: R(-30 - 20 * tap), armL: R(-50 - 15 * k, 0, 10), forearmL: R(-40), legL: R(-18), legR: R(-6), shinL: R(26), shinR: R(12) }; } });
  add('scan_items', { description: 'Caixa do mercado passando produtos no leitor (vai e vem lateral).', loop: true, duration: 1.4, affects: ['arms', 'head', 'torso'],
    pose(ph) { const s = Math.sin(ph * TAU); return { armR: R(-55, 0, -18 + 25 * s), forearmR: R(-60), armL: R(-50, 0, 14), forearmL: R(-70), chest: R(4, -12 * s, 0), head: R(16, -16 * s, 0) }; } });
  add('type_stand', { description: 'Digitando em pé num balcão ou terminal.', loop: true, duration: 0.5, affects: ['arms', 'head', 'torso'],
    pose(ph, t) { const a = Math.sin(ph * TAU); return { armL: R(-38, 0, -16), armR: R(-38, 0, 16), forearmL: R(-55 + 8 * a, -10, 0), forearmR: R(-55 - 8 * a, 10, 0), handL: R(10 + 10 * a), handR: R(10 - 10 * a), spine: R(6, 0, 0), head: R(16, Math.sin(t * 0.7) * 6, 0) }; } });
  add('measure', { description: 'Medir com trena ou régua (braços abertos na horizontal).', loop: true, duration: 2.4, affects: ['arms', 'head', 'torso', 'face'],
    pose(ph) { const k = curve(ph, [[0, 0.4], [0.5, 1], [1, 0.4]]); return { armL: R(-75, 0, 20 + 30 * k), armR: R(-75, 0, -20 - 30 * k), forearmL: R(-10), forearmR: R(-10), spine: R(10, 0, 0), head: R(14, 14 * Math.sin(ph * TAU), 0), face: { ...EXPRESSIONS.focused } }; } });
  add('inspect', { description: 'Inspecionar de perto (lupa, prancheta, conferir peça), curvado e mexendo a cabeça.', loop: true, duration: 3, affects: ['arms', 'head', 'torso', 'face'],
    pose(ph) { const s = Math.sin(ph * TAU); return { spine: R(24, 0, 0), chest: R(8, 0, 0), head: R(10, 16 * s, 0), armR: R(-70, 0, -6), forearmR: R(-50), armL: R(-20, 0, 30), forearmL: R(-90, 50, 0), face: { ...EXPRESSIONS.curious, look: [0.5 * s, -0.4] } }; } });
  add('direct_traffic', { description: 'Guarda organizando o trânsito (um braço para o lado, o outro chama).', loop: true, duration: 1.6, affects: ['arms', 'head', 'torso'],
    pose(ph) { const s = Math.sin(ph * TAU); return { armL: R(0, 0, 88), forearmL: R(0), handL: R(0, 0, 40), armR: R(-80, 0, -30 + 30 * s), forearmR: R(-70 + 40 * s), head: R(0, -20 + 20 * s, 0), chest: R(0, -8 * s, 0) }; } });
  add('spray_water', { description: 'Bombeiro/jardineiro com mangueira apontando à frente e balançando.', loop: true, duration: 2, affects: ['arms', 'torso', 'head', 'legs'],
    pose(ph) { const s = Math.sin(ph * TAU); return { armR: R(-75, 0, 0), forearmR: R(-20), armL: R(-65, 0, -6), forearmL: R(-50), chest: R(0, 14 * s, 0), spine: R(8, 0, 0), legL: R(-16), shinL: R(18), legR: R(10), shinR: R(6) }; } });
  add('mop', { description: 'Passar pano / esfregar o chão (use "esfregao").', loop: true, duration: 1.4, affects: ['arms', 'torso', 'head'],
    pose(ph) { const s = Math.sin(ph * TAU); return { armR: R(-45 + 10 * s, 0, -8), armL: R(-60 + 10 * s, 0, 8), forearmR: R(-25), forearmL: R(-35), spine: R(20, 18 * s, 0), head: R(14, 0, 0) }; } });

  // =================== vida cotidiana ===================
  G = 'cotidiano';
  add('drink', { description: 'Beber (leva o copo/garrafa à boca e inclina a cabeça).', loop: true, duration: 2.6, affects: ['armR', 'head', 'face'], mirrorable: true, params: SIDE,
    pose(ph) { const k = curve(ph, [[0, 0], [0.25, 1], [0.6, 1], [0.8, 0]]); return { armR: R(-40 - 55 * k, 0, -8), forearmR: R(-60 - 70 * k), handR: R(-20 * k, 0, 0), head: R(-18 * k, 0, 0), face: { mouthOpen: 0.2 * k, eyeOpen: 1 - 0.5 * k } }; } });
  add('read_book', { description: 'Ler um livro aberto nas duas mãos, virando a página às vezes.', loop: true, duration: 5, affects: ['arms', 'head', 'face'],
    pose(ph) { const vira = curve(ph, [[0.8, 0], [0.88, 1], [0.96, 0]]); return { armL: R(-50, 0, -14), armR: R(-50, 0, 14), forearmL: R(-80, -20, 0), forearmR: R(-80 - 15 * vira, 20, 0), head: R(24, 6 * Math.sin(ph * TAU * 2), 0), face: { look: [0.4 * Math.sin(ph * TAU * 4), -0.6], browRaise: 0.1 } }; } });
  add('sit_read', { description: 'Sentado lendo um livro (biblioteca, sala, estudo).', loop: true, duration: 5, affects: ['torso', 'head', 'arms', 'legs', 'face'], grounded: false, params: SEAT,
    pose(ph, t, p) { return { ...sit(p), ...CLIPS.read_book.pose(ph, t, p), spine: R(6, 0, 0) }; } });
  add('study', { description: 'Sentado estudando: escreve no caderno e pensa (escola, prova, lição).', loop: true, duration: 4, affects: ['torso', 'head', 'arms', 'legs', 'face'], grounded: false, params: SEAT,
    pose(ph, t, p) { const escreve = ph < 0.65; const w = Math.sin(t * 9); return { ...sit(p), spine: R(14, 0, 0), head: R(escreve ? 28 : 4, escreve ? 0 : 14, escreve ? 0 : 6), armR: R(escreve ? -40 : -80, 0, escreve ? 10 + 3 * w : -12), forearmR: R(escreve ? -70 + 4 * w : -125), armL: R(-38, 0, -14), forearmL: R(-70, -10, 0), face: escreve ? { ...EXPRESSIONS.focused } : { ...EXPRESSIONS.thinking } }; } });
  add('text', { description: 'Mexer no celular com as duas mãos, cabeça baixa (redes sociais, mensagens).', loop: true, duration: 0.8, affects: ['arms', 'head', 'face'],
    pose(ph, t) { const a = Math.sin(ph * TAU); return { armL: R(-25, 0, -12), armR: R(-25, 0, 12), forearmL: R(-95, -25, 0), forearmR: R(-95 + 4 * a, 25, 0), handR: R(6 * a, 0, 0), head: R(26, 0, 0), face: { look: [0, -0.8], smile: 0.15 + 0.2 * Math.max(0, Math.sin(t * 0.9)) } }; } });
  add('sit_phone', { description: 'Sentado mexendo no celular.', loop: true, duration: 0.8, affects: ['torso', 'head', 'arms', 'legs', 'face'], grounded: false, params: SEAT,
    pose(ph, t, p) { return { ...sit(p), ...CLIPS.text.pose(ph, t, p), spine: R(8, 0, 0) }; } });
  add('watch_tv', { description: 'Sentado assistindo TV (relaxado, reage de vez em quando).', loop: true, duration: 6, affects: ['torso', 'head', 'arms', 'legs', 'face'], grounded: false, params: SEAT,
    pose(ph, t, p) { const ri = curve(ph, [[0.6, 0], [0.65, 1], [0.8, 1], [0.85, 0]]); return { ...sit(p), spine: R(-10, 0, 0), armL: R(-30, 0, 20), armR: R(-30, 0, -20), forearmL: R(-50), forearmR: R(-50), head: R(-2 - 6 * ri, 0, 0), face: { smile: 0.2 + 0.8 * ri, mouthOpen: 0.4 * ri * Math.abs(Math.sin(t * 8)) } }; } });
  add('kick_ball', { description: 'Chutar a bola (futebol, física do chute). Repete.', loop: true, duration: 1.2, affects: ['torso', 'head', 'arms', 'legs'],
    pose(ph) { const k = curve(ph, [[0, 0], [0.35, -1], [0.5, 1.2], [0.7, 0.3], [1, 0]]); return { legR: R(-40 * k, 0, 0), shinR: R(k < 0 ? -50 * k : 10), legL: R(-8), shinL: R(12), armL: R(-30 * k, 0, 25), armR: R(25 * k, 0, -15), spine: R(-6 * k, 0, 0), head: R(10, 0, 0) }; } });
  add('jumping_jack', { description: 'Polichinelo (exercício, aquecimento).', loop: true, duration: 0.9, affects: ['torso', 'arms', 'legs'], grounded: false,
    pose(ph) { const k = 0.5 - 0.5 * Math.cos(ph * TAU); const s = Math.abs(Math.sin(ph * TAU)); return { armL: R(0, 0, 20 + 150 * k), armR: R(0, 0, -20 - 150 * k), legL: R(0, 0, 3 + 16 * k), legR: R(0, 0, -3 - 16 * k), hipsPos: R(0, 0.06 * s - 0.01, 0) }; } });
  add('wait_tap', { description: 'Esperando impaciente, batendo o pé (fila, atraso).', loop: true, duration: 0.6, affects: ['legs', 'arms', 'head', 'face'],
    pose(ph) { const s = Math.max(0, Math.sin(ph * TAU)); return { footR: R(-25 * s), legR: R(-4), armL: R(-40, 10, -20), armR: R(-40, -10, 20), forearmL: R(-100, -40, 0), forearmR: R(-100, 40, 0), head: R(-2, 10, 0), face: { smile: -0.3, browTilt: 0.4, look: [0.5, 0] } }; } });
  add('lean_wall', { description: 'Encostado na parede (atrás da pessoa), relaxado.', loop: true, duration: 4, affects: ['torso', 'head', 'arms', 'legs'],
    pose(ph) { const b = Math.sin(ph * TAU); return { spine: R(-8, 0, 0), chest: R(-4, 0, 0), legL: R(-6, 0, 2), legR: R(8, 0, -4), shinR: R(14), armL: R(10, 0, 8), armR: R(10, 0, -8), forearmL: R(-10), forearmR: R(-10), head: R(0, 8 * b, 0), hipsPos: R(0, 0, -0.04) }; } });
  add('sit_think', { description: 'Sentado pensando com a mão no queixo.', loop: true, duration: 3, affects: ['torso', 'head', 'arms', 'legs', 'face'], grounded: false, params: SEAT,
    pose(ph, t, p) { return { ...sit(p), ...CLIPS.think.pose(ph, t, p), spine: R(10, 0, 0) }; } });

  // =================== emoção no corpo (combinável) ===================
  G = 'emocao';
  const POSTURAS = {
    feliz: { chest: [-4, 0, 0], head: [-6, 0, 4], arms: [-6, 8], face: 'happy', balanco: 3 },
    triste: { spine: [8, 0, 0], chest: [10, 0, 0], head: [20, 0, 0], arms: [4, 2], face: 'sad', balanco: 1 },
    surpreso: { spine: [-8, 0, 0], chest: [-6, 0, 0], head: [-8, 0, 0], arms: [-28, 26], face: 'surprised', balanco: 0 },
    medo: { spine: [10, 0, 0], chest: [6, 0, 0], head: [8, 0, 0], arms: [-60, 16], forearm: -110, face: 'scared', tremor: 2 },
    confuso: { head: [4, 0, 14], chest: [0, 0, -4], arms: [-10, 20], forearm: -50, face: 'confused', balanco: 2 },
    curioso: { spine: [10, 0, 0], head: [2, 0, 10], arms: [-4, 6], face: 'curious', balanco: 2 },
    nojo: { spine: [-8, 0, 0], head: [-6, -24, 0], armR: [-60, -20], forearm: -100, face: 'disgusted', balanco: 0 },
    raiva: { spine: [6, 0, 0], chest: [4, 0, 0], head: [6, 0, 0], arms: [-14, 18], forearm: -60, face: 'angry', tremor: 1 },
    preocupado: { spine: [4, 0, 0], head: [10, 0, -4], arms: [-40, -6], forearm: -80, face: 'worried', balanco: 1 },
    concentrado: { spine: [10, 0, 0], head: [14, 0, 0], arms: [-8, 6], face: 'focused', balanco: 0 },
    sono: { spine: [6, 0, 0], head: [16, 0, 8], arms: [2, 2], face: 'sleepy', balanco: 4 },
    empolgado: { chest: [-6, 0, 0], head: [-8, 0, 0], arms: [-50, 20], forearm: -90, face: 'excited', pulo: 0.05 },
    duvida: { head: [2, 0, -12], armR: [-78, -12], forearm: -128, face: 'doubtful', balanco: 2 },
    alivio: { spine: [-4, 0, 0], chest: [-8, 0, 0], head: [-12, 0, 0], arms: [6, 10], face: 'relieved', respira: 6 },
    desconfiado: { spine: [-4, 0, 0], head: [6, 18, 0], arms: [-40, 10], cruza: true, face: 'suspicious', balanco: 1 },
    timido: { spine: [6, 0, 0], head: [16, 14, 8], arms: [-20, -8], forearm: -40, face: 'shy', balanco: 1 },
    entediado: { spine: [8, 0, 0], head: [10, 0, 12], arms: [4, 2], face: 'bored', balanco: 3 },
    determinado: { chest: [-6, 0, 0], head: [-2, 0, 0], arms: [-14, 14], forearm: -70, face: 'determined', balanco: 0 },
  };
  add('emocao', {
    description: 'Postura do corpo para uma emoção (cabeça, tronco e braços) + a expressão do rosto. Combine com outra ação numa camada de cima. params.emocao: ' + Object.keys(POSTURAS).join(', '),
    loop: true, duration: 3, affects: ['torso', 'head', 'arms', 'face'],
    params: { emocao: { default: 'feliz', description: Object.keys(POSTURAS).join(' | ') }, intensidade: { default: 1, description: '0..1.5' }, parcial: { default: false, description: 'true: não mexe na boca (para combinar com a fala)' } },
    pose(ph, t, p) {
      const e = POSTURAS[p.emocao] || POSTURAS[EMO_ALIAS[p.emocao]] || POSTURAS.feliz; const k = p.intensidade ?? 1;
      const s = Math.sin(ph * TAU); const tr = e.tremor ? Math.sin(t * 40) * e.tremor : 0;
      const m = (v, z = 0) => R((v?.[0] ?? 0) * k, (v?.[1] ?? 0) * k, ((v?.[2] ?? 0) + z) * k);
      const out = { spine: m(e.spine), chest: m(e.chest, tr), head: m(e.head, tr) };
      out.head[1] += (e.balanco || 0) * s; out.chest[0] += (e.respira || 0) * Math.max(0, s) * k;
      if (e.arms) { out.armL = R(e.arms[0] * k, 0, (4 + e.arms[1]) * k); out.armR = R(e.arms[0] * k, 0, -(4 + e.arms[1]) * k); if (e.forearm) { out.forearmL = R(e.forearm * k); out.forearmR = R(e.forearm * k); } }
      if (e.cruza) Object.assign(out, { armL: R(-40, 10, -20), armR: R(-40, -10, 20), forearmL: R(-100, -40, 0), forearmR: R(-100, 40, 0) });
      if (e.armR) { out.armR = R(e.armR[0] * k, 0, e.armR[1] * k); out.forearmR = R((e.forearm ?? -60) * k); }
      if (e.pulo) out.hipsPos = R(0, e.pulo * Math.abs(s), 0);
      out.face = { ...(EXPRESSIONS[e.face] || {}) };
      if (p.parcial) { delete out.face.mouthOpen; delete out.face.mouthWide; out.face.parcial = true; }
      return out;
    },
  });
  const EMO_ALIAS = { felicidade: 'feliz', tristeza: 'triste', surpresa: 'surpreso', assustado: 'medo', confusao: 'confuso', curiosidade: 'curioso', bravo: 'raiva', preocupacao: 'preocupado', concentracao: 'concentrado', sonolento: 'sono', empolgacao: 'empolgado', alivio: 'alivio', aliviado: 'alivio', desconfianca: 'desconfiado' };
  CLIPS.emocao.posturas = Object.keys(POSTURAS);

  // =================== combinações (sem duplicar código) ===================
  const mascarar = (pose, grupos) => {
    const G = { torso: ['hips', 'spine', 'chest', 'hipsPos'], head: ['neck', 'head'], face: ['face'], armL: ['armL', 'forearmL', 'handL'], armR: ['armR', 'forearmR', 'handR'], arms: ['armL', 'forearmL', 'handL', 'armR', 'forearmR', 'handR'], legs: ['legL', 'shinL', 'footL', 'legR', 'shinR', 'footR'], chest: ['chest'] };
    const ok = new Set(grupos.flatMap((g) => G[g] || [g]));
    return Object.fromEntries(Object.entries(pose).filter(([k]) => ok.has(k)));
  };
  const COMBOS = {
    andar_celular: ['Andar mexendo no celular (cabeça baixa).', 'walk', [{ clip: 'text', mascara: ['arms', 'head', 'face'] }]],
    andar_conversando: ['Andar conversando (gesticula com uma mão e fala).', 'walk', [{ clip: 'talk', mascara: ['armR', 'head', 'face'] }]],
    andar_lendo: ['Andar lendo um livro ou papel.', 'walk_slow', [{ clip: 'read_book', mascara: ['arms', 'head', 'face'] }]],
    andar_bebendo: ['Andar tomando café/água.', 'stroll', [{ clip: 'drink', mascara: ['armR', 'head', 'face'] }]],
    andar_preocupado: ['Andar preocupado, olhando para baixo.', 'walk', [{ clip: 'emocao', params: { emocao: 'preocupado' }, mascara: ['head', 'face', 'chest'] }]],
    correr_comemorando: ['Correr comemorando com os braços para cima.', 'run', [{ clip: 'cheer', mascara: ['arms', 'face'] }]],
    carregar_falando: ['Carregar uma caixa e falar ao mesmo tempo.', 'carry', [{ clip: 'talk', mascara: ['head', 'face'] }]],
    empurrar_olhando: ['Empurrar o carrinho olhando as prateleiras.', 'push_cart', [{ clip: 'look_around', mascara: ['head', 'face'] }]],
    passear_cachorro_falando: ['Passear com o cachorro conversando.', 'walk_dog', [{ clip: 'talk', mascara: ['head', 'face'] }]],
    sentado_celular_rindo: ['Sentado no celular dando risada.', 'sit_phone', [{ clip: 'laugh', mascara: ['face'] }]],
    sentado_comendo_conversando: ['Sentado à mesa comendo e conversando.', 'sit_eat', [{ clip: 'talk', mascara: ['face', 'head'] }]],
    bracos_cruzados_falando: ['Braços cruzados falando sério.', 'arms_crossed', [{ clip: 'talk', mascara: ['head', 'face'] }]],
    maos_cintura_falando: ['Mãos na cintura dando bronca/explicando.', 'hands_hips', [{ clip: 'talk', mascara: ['head', 'face'] }]],
    apontar_falando: ['Apontar para algo e explicar.', 'point', [{ clip: 'talk', mascara: ['head', 'face', 'armL'] }]],
    agachado_examinando: ['Agachado examinando algo no chão.', 'crouch', [{ clip: 'inspect', mascara: ['arms', 'head', 'face'] }]],
    ouvir_pensando: ['Ouvindo e pensando (mão no queixo).', 'listen', [{ clip: 'think', mascara: ['arms'] }]],
  };
  for (const [nome, [desc, base, sobre]] of Object.entries(COMBOS)) {
    const B = CLIPS[base];
    const defaults = (c) => Object.fromEntries(Object.entries(c.params || {}).map(([k, v]) => [k, v.default]));
    CLIPS[nome] = {
      description: `${desc} Combinação: ${base} + ${sobre.map((s) => s.clip).join(' + ')}.`, loop: B.loop, duration: B.duration, affects: B.affects, grounded: B.grounded, params: { ...(B.params || {}) },
      combo: { base, sobre: sobre.map((s) => s.clip) }, v4: true, grupo: 'combinacoes', locomocao: !!B.metersPerSecond || B.locomocao,
      pose(ph, t, p) {
        let pose = B.pose(ph, t, p);
        for (const s of sobre) {
          const C = CLIPS[s.clip]; const pp = { ...defaults(C), ...(s.params || {}) };
          const fase = C.loop ? (((t / C.duration) % 1) + 1) % 1 : clamp01(t / C.duration);
          pose = { ...pose, ...mascarar(C.pose(fase, t, pp), s.mascara) };
        }
        return pose;
      },
    };
  }
  return { combos: Object.keys(COMBOS), basesCombos: Object.fromEntries(Object.entries(COMBOS).map(([k, v]) => [k, v[1]])) };
}

// expressões novas (rosto). Campos novos do rosto: browL/browR (subir só uma sobrancelha), eyeL/eyeR (fechar um olho),
// mouthSide (boca de lado), blush (bochecha corada), sweat (gota de suor), tears (lágrimas).
export const EXPRESSOES_V4 = {
  confused: { browL: 0.6, browR: -0.3, browTilt: -0.2, mouthSide: 0.4, smile: -0.15, look: [0.3, 0.4] },
  curious: { browRaise: 0.55, eyeOpen: 1.15, smile: 0.2, mouthOpen: 0.08, look: [0.2, 0] },
  focused: { browTilt: 0.45, browRaise: -0.15, eyeOpen: 0.78, smile: 0, mouthWide: 0.8, look: [0, -0.3] },
  doubtful: { browR: 0.55, browL: -0.15, eyeL: 0.8, mouthSide: -0.35, smile: -0.1, look: [-0.4, 0.3] },
  relieved: { smile: 0.55, eyeOpen: 0.55, browTilt: -0.4, browRaise: 0.15, mouthOpen: 0.12 },
  suspicious: { eyeOpen: 0.45, browTilt: 0.6, browL: 0.25, mouthSide: 0.3, smile: -0.2, look: [0.7, 0] },
  shy: { smile: 0.35, eyeOpen: 0.7, browTilt: -0.4, blush: 1, look: [-0.5, -0.6] },
  bored: { eyeOpen: 0.5, smile: -0.15, browRaise: -0.1, mouthSide: 0.15, look: [0.5, 0.2] },
  determined: { browTilt: 0.7, browRaise: -0.25, eyeOpen: 0.9, smile: 0.25, mouthWide: 0.9 },
  shocked: { mouthOpen: 1, browRaise: 1.1, eyeOpen: 1.3, smile: -0.2, mouthWide: 0.8 },
  embarrassed: { smile: 0.2, eyeOpen: 0.6, browTilt: -0.7, blush: 1, sweat: 1, mouthSide: 0.2, look: [0.4, -0.4] },
  mischievous: { smile: 0.7, eyeOpen: 0.6, browL: 0.35, browTilt: 0.2, mouthSide: 0.35, look: [0.5, 0] },
  tired: { eyeOpen: 0.45, browTilt: -0.5, smile: -0.25, sweat: 0.7, mouthOpen: 0.15 },
  love: { smile: 0.9, eyeOpen: 0.6, browRaise: 0.35, blush: 1 },
  crying: { smile: -0.8, browTilt: -1, eyeOpen: 0.4, tears: 1, mouthOpen: 0.35 },
};
export const ALIASES_V4 = {
  confuso: 'confused', curioso: 'curious', concentrado: 'focused', duvida: 'doubtful', aliviado: 'relieved', desconfiado: 'suspicious', timido: 'shy', entediado: 'bored',
  determinado: 'determined', chocado: 'shocked', envergonhado: 'embarrassed', maroto: 'mischievous', cansado: 'tired', apaixonado: 'love', chorando: 'crying',
  // os nomes da lista do pedido (substantivos) também funcionam
  felicidade: 'happy', tristeza: 'sad', surpresa: 'surprised', medo: 'scared', confusao: 'confused', curiosidade: 'curious', raiva: 'angry', preocupacao: 'worried',
  concentracao: 'focused', sono: 'sleepy', empolgacao: 'excited', alivio: 'relieved', desconfianca: 'suspicious',
};
