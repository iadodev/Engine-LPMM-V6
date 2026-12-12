// Animações da V7: REAÇÕES do personagem às consequências de um erro (comédia física).
// O mascote sofre o que deu errado: leva choque, afunda na água, cai de costas, é lançado longe,
// é coberto de terra. Função pura do tempo, mesmo esqueleto de todos os personagens.
// No storyboard V7, a forma curta { "reacao": "choque", "em": "+1" } junta o clip com rosto,
// partículas e tremor (engine/reacoes.js). O clip sozinho também funciona: { "clip": "levar_choque" }.

export function registrarClipsV7(CLIPS, U) {
  const { R, smooth, clamp01, scalePose, HIP_HEIGHT } = U;
  const TAU = Math.PI * 2;
  const add = (nome, def) => { if (!CLIPS[nome]) CLIPS[nome] = { params: {}, ...def, v7: true, grupo: 'reacoes' }; };
  const TUDO = ['torso', 'head', 'arms', 'legs', 'face'];
  // tremor rápido e sem padrão visível: soma de senos (determinístico)
  const vib = (t, a) => a * (Math.sin(t * 71) * 0.6 + Math.sin(t * 113 + 1.3) * 0.4);

  add('levar_choque', {
    description: 'Levar choque: corpo duro, braços e pernas abertos, tremendo, olhos arregalados e boca aberta. Repete enquanto durar (use com faíscas: "reacao": "choque").',
    loop: true, duration: 1, affects: TUDO,
    pose(ph, t) {
      const v = (a) => vib(t, a);
      return {
        armL: R(-20 + v(10), 0, 70 + v(14)), armR: R(-20 - v(10), 0, -70 - v(14)), forearmL: R(-10 + v(12)), forearmR: R(-10 - v(12)),
        legL: R(v(5), 0, 12 + v(4)), legR: R(-v(5), 0, -12 - v(4)), shinL: R(4), shinR: R(4),
        spine: R(-8 + v(4), v(5), 0), chest: R(-6, 0, v(5)), head: R(-10 + v(8), v(10), v(6)),
        hipsPos: R(v(0.012), 0.04 + Math.abs(v(0.03)), 0),
        face: { mouthOpen: 0.9, mouthWide: 0.9, eyeOpen: 1.45, browRaise: 1.2, smile: -0.1 },
      };
    },
  });

  add('afundar', {
    description: 'Afundar na água: começa assustado, os braços sobem se debatendo e o corpo desce até sobrar a cabeça (cômodo alagado, enchente). Uma vez só.',
    loop: false, duration: 2.4, affects: TUDO, grounded: false,
    pose(ph, t) {
      const k = smooth(clamp01(ph / 0.85));
      const bate = Math.sin(t * 9);
      return {
        armL: R(-150 + 25 * bate, 0, 20 + 10 * bate), armR: R(-150 - 25 * bate, 0, -20 + 10 * bate), forearmL: R(-25 - 20 * bate), forearmR: R(-25 + 20 * bate),
        legL: R(-25 + 20 * bate), legR: R(-25 - 20 * bate), shinL: R(40), shinR: R(40),
        head: R(-14, 0, 6 * bate), chest: R(-6, 0, 0),
        hipsPos: R(0.02 * bate, -(HIP_HEIGHT + 0.12) * k + 0.03 * Math.sin(t * 5), 0),
        face: { mouthOpen: 0.8 - 0.4 * k, eyeOpen: 1.35, browRaise: 1, smile: -0.4 },
      };
    },
  });

  add('cair_de_costas', {
    description: 'Cair de costas, reto no chão, com braços e pernas para cima (escorregou, levou um tranco). Uma vez só.',
    loop: false, duration: 0.9, affects: TUDO, grounded: false,
    pose(ph) {
      const k = smooth(clamp01(ph / 0.7));
      const quica = ph > 0.7 ? Math.sin((ph - 0.7) / 0.3 * Math.PI) * 0.05 : 0;
      return {
        ...scalePose({
          hips: R(-82, 0, 0), legL: R(-60, 0, 10), legR: R(-35, 0, -10), shinL: R(50), shinR: R(30),
          armL: R(-150, 0, 40), armR: R(-150, 0, -40), forearmL: R(-20), forearmR: R(-20), head: R(18, 0, 0),
        }, k),
        hipsPos: R(0, (0.16 - HIP_HEIGHT) * k + quica, -0.25 * k),
        face: { mouthOpen: 0.7, eyeOpen: 1.3, browRaise: 1, smile: -0.3 },
      };
    },
  });

  add('ser_lancado', {
    description: 'Ser lançado longe: sobe em arco girando, braços e pernas abertos, e cai sentado (explosão, mola, cano estourando). Uma vez só.',
    loop: false, duration: 1.6, affects: TUDO, grounded: false,
    params: { altura: 1.6, distancia: 1.4 },
    pose(ph, t, p) {
      const voo = clamp01(ph / 0.8);
      const y = 4 * voo * (1 - voo) * (p.altura ?? 1.6);
      const giro = voo < 1 ? -360 * smooth(voo) : 0;
      const chao = smooth(clamp01((ph - 0.8) / 0.2));
      const aberto = Math.sin(voo * Math.PI);
      return {
        hips: R(giro, 0, 0),
        armL: R(-120 * aberto, 0, 60 * aberto + 20 * chao), armR: R(-120 * aberto, 0, -60 * aberto - 20 * chao), forearmL: R(-20), forearmR: R(-20),
        legL: R(-30 * aberto - 84 * chao, 0, 20 * aberto), legR: R(-30 * aberto - 78 * chao, 0, -20 * aberto), shinL: R(30 * aberto + 10 * chao), shinR: R(30 * aberto + 25 * chao),
        head: R(-10 * aberto, 0, 0),
        hipsPos: R(0, y + (0.12 - HIP_HEIGHT) * chao, -(p.distancia ?? 1.4) * smooth(clamp01(ph / 0.8))),
        face: { mouthOpen: 1, mouthWide: 0.6, eyeOpen: 1.4, browRaise: 1.2, smile: -0.2 },
      };
    },
  });

  add('soterrado', {
    description: 'Ser coberto de terra ou entulho: agacha protegendo a cabeça com os braços, tremendo (desabamento, barranco). Repete enquanto durar (use com terra caindo: "reacao": "soterrado").',
    loop: true, duration: 1, affects: TUDO,
    pose(ph, t) {
      const v = vib(t * 0.5, 3);
      return {
        legL: R(-75, 0, 8), legR: R(-75, 0, -8), shinL: R(120), shinR: R(120),
        spine: R(30 + v, 0, 0), chest: R(20, 0, 0), head: R(25, 0, 0),
        armL: R(-150, -30, 30), armR: R(-150, 30, -30), forearmL: R(-120 + v), forearmR: R(-120 - v),
        face: { eyeOpen: 0.2, mouthOpen: 0.3, smile: -0.6, browTilt: -0.8 },
      };
    },
  });

  add('escorregar', {
    description: 'Escorregar: os pés vão para a frente, os braços giram tentando se equilibrar e o corpo cai sentado (chão molhado, óleo). Uma vez só.',
    loop: false, duration: 1.1, affects: TUDO, grounded: false,
    pose(ph, t) {
      const a = smooth(clamp01(ph / 0.55)); const c = smooth(clamp01((ph - 0.55) / 0.3));
      const gira = Math.sin(t * 14) * (1 - c);
      return {
        legL: R(-40 * a - 44 * c, 0, 8), legR: R(-55 * a - 25 * c, 0, -8), shinL: R(10), shinR: R(20),
        armL: R(-120 + 50 * gira, 0, 50), armR: R(-120 - 50 * gira, 0, -50), forearmL: R(-15), forearmR: R(-15),
        spine: R(-20 * a, 0, 0), head: R(-15 * a + 10 * c, 0, 0),
        hipsPos: R(0, 0.05 * a * (1 - c) + (0.12 - HIP_HEIGHT) * c, 0.15 * a),
        face: { mouthOpen: 0.8, eyeOpen: 1.35, browRaise: 1.1, smile: -0.3 },
      };
    },
  });

  add('tonto', {
    description: 'Ficar tonto depois do tombo: cabeça girando em círculos, corpo balançando, olhos meio fechados. Repete enquanto durar.',
    loop: true, duration: 1.2, affects: ['torso', 'head', 'arms', 'face'],
    pose(ph) {
      const s = Math.sin(ph * TAU); const c = Math.cos(ph * TAU);
      return {
        spine: R(4 * s, 0, 8 * c), chest: R(0, 0, 6 * c), head: R(10 * s, 0, 14 * c),
        armL: R(-10, 0, 20 + 10 * s), armR: R(-10, 0, -20 + 10 * s), forearmL: R(-20), forearmR: R(-20),
        face: { eyeOpen: 0.45, mouthOpen: 0.25, smile: 0.1, look: [s * 0.8, c * 0.8] },
      };
    },
  });

  // ---- V7: situações do dia a dia (rodada 8): desentupir, tampar o nariz, espiar, carregar balde, segurar vazamento,
  // tropeçar, pular de susto, escovar os dentes, tacada de sinuca e jogar fliperama ----
  const sit = (nome, def) => { if (!CLIPS[nome]) CLIPS[nome] = { params: {}, ...def, v7: true, grupo: 'situacoes' }; };
  sit('desentupir', {
    description: 'Desentupir com o desentupidor: as duas mãos no cabo, empurrando para baixo e puxando, corpo acompanhando. Repete (segure "desentupidor").',
    loop: true, duration: 0.8, affects: TUDO,
    pose(ph) {
      const s = Math.sin(ph * TAU); const b = (s + 1) / 2;
      return {
        armL: R(-22 + 10 * s, 0, -14), armR: R(-22 + 10 * s, 0, 14), forearmL: R(-48 - 14 * s), forearmR: R(-48 - 14 * s),
        spine: R(22 + 8 * s, 0, 0), chest: R(6, 0, 0), head: R(6, 0, 0),
        legL: R(-15 - 5 * b, 0, 4), legR: R(-15 - 5 * b, 0, -4), shinL: R(25 + 10 * b), shinR: R(25 + 10 * b),
        face: { browTilt: -0.5, mouthOpen: 0.2 + 0.15 * b, smile: -0.2 },
      };
    },
  });
  sit('tampar_nariz', {
    description: 'Tampar o nariz com uma mão e abanar o cheiro com a outra, com cara de nojo (vazamento de esgoto, lixo). Repete.',
    loop: true, duration: 1.2, affects: TUDO,
    pose(ph) {
      const s = Math.sin(ph * TAU * 2);
      return {
        armR: R(-80, 0, 40), forearmR: R(-88), armL: R(-45, 0, 38), forearmL: R(-95), handL: R(0, 0, -40 * s),
        spine: R(-5, 0, 0), head: R(2, 5 * s, 0),
        face: { eyeOpen: 0.4, smile: -0.6, browTilt: -0.6, mouthOpen: 0.1 },
      };
    },
  });
  sit('espiar_dentro', {
    description: 'Debruçar e espiar dentro de algo (vaso, buraco, caixa, panela), mãos nos joelhos, olhando de um lado para o outro. Repete.',
    loop: true, duration: 2, affects: TUDO,
    pose(ph) {
      const s = Math.sin(ph * TAU);
      return {
        spine: R(36, 0, 0), chest: R(10, 0, 0), head: R(10, 14 * s, 0),
        armL: R(-40, 0, -7), armR: R(-40, 0, 7), forearmL: R(-8), forearmR: R(-8),
        legL: R(-38, 0, 6), legR: R(-38, 0, -6), shinL: R(58), shinR: R(58),
        hipsPos: R(0, 0, -0.05),
        face: { eyeOpen: 1.2, browRaise: 0.6, look: [0.5 * s, -0.8] },
      };
    },
  });
  sit('carregar_balde', {
    description: 'Carregar algo pesado numa mão só (balde, galão, mala): braço esticado para baixo, o outro aberto para equilibrar, corpo inclinado. Repete.',
    loop: true, duration: 1, affects: ['torso', 'head', 'arms', 'face'],
    pose(ph) {
      const s = Math.sin(ph * TAU);
      return {
        armR: R(5, 0, -12), forearmR: R(-5), armL: R(-10, 0, 45 + 5 * s), forearmL: R(-15),
        spine: R(4, 0, 7), chest: R(0, 0, 5), head: R(0, 0, -6),
        face: { smile: -0.2, browTilt: -0.4, mouthOpen: 0.25 },
      };
    },
  });
  sit('segurar_vazamento', {
    description: 'Segurar um vazamento com as duas mãos, empurrando com força e tremendo de esforço (cano furado, porta forçada). Repete.',
    loop: true, duration: 0.5, affects: TUDO,
    pose(ph, t) {
      const v = vib(t * 0.6, 3);
      return {
        armL: R(-85 + v, 0, 8), armR: R(-85 - v, 0, -8), forearmL: R(-15), forearmR: R(-15),
        spine: R(15, 0, 0), head: R(-5 + v * 0.5, 0, 0),
        legL: R(-30, 0, 4), legR: R(12, 0, -4), shinL: R(30), shinR: R(12),
        hipsPos: R(0, 0, -0.05),
        face: { mouthOpen: 0.5, eyeOpen: 1.3, browRaise: 0.8, smile: -0.4 },
      };
    },
  });
  sit('tropecar', {
    description: 'Tropeçar: o pé engancha, o corpo vai para a frente com os braços abertos e se equilibra de novo, aliviado. Uma vez só.',
    loop: false, duration: 1.2, affects: TUDO,
    pose(ph) {
      const e = Math.sin(Math.PI * clamp01(ph / 0.75)); const a = smooth(clamp01(ph / 0.35)) * (1 - smooth(clamp01((ph - 0.5) / 0.4)));
      return {
        legR: R(30 * a, 0, -4), shinR: R(40 * a), legL: R(-45 * e, 0, 4), shinL: R(25 * e),
        spine: R(32 * e, 0, 0), head: R(-18 * e, 0, 0),
        armL: R(-95 * e, 0, 45 * e), armR: R(-95 * e, 0, -45 * e), forearmL: R(-10), forearmR: R(-10),
        hipsPos: R(0, 0, 0.22 * e),
        face: { mouthOpen: 0.8 * e, eyeOpen: 1 + 0.4 * e, browRaise: e, smile: ph > 0.8 ? 0.3 : -0.2 },
      };
    },
  });
  sit('pular_susto', {
    description: 'Pular de susto: dá um pulo com os braços para cima e cai de volta, de olhos arregalados (barulho, bicho, estouro). Uma vez só.',
    loop: false, duration: 0.9, affects: TUDO,
    pose(ph) {
      // agacha rápido, pula com os braços para cima, aterrissa amortecendo e os braços voltam a descer
      const pre = Math.sin(Math.PI * clamp01(ph / 0.14)); const j = Math.sin(Math.PI * clamp01((ph - 0.1) / 0.5));
      const pouso = Math.sin(Math.PI * clamp01((ph - 0.6) / 0.32)); const dobra = 0.6 * pre + pouso;
      const k = smooth(clamp01((ph - 0.04) / 0.14)) * (1 - 0.85 * smooth(clamp01((ph - 0.5) / 0.45)));
      return {
        armL: R(-160 * k, 0, 10 + 30 * k), armR: R(-160 * k, 0, -10 - 30 * k), forearmL: R(-20), forearmR: R(-20),
        legL: R(-40 * j - 30 * dobra, 0, 6), legR: R(-30 * j - 30 * dobra, 0, -6), shinL: R(70 * j + 55 * dobra), shinR: R(55 * j + 55 * dobra),
        spine: R(-10 * k + 12 * dobra, 0, 0), head: R(-12 * k, 0, 0),
        hipsPos: R(0, 0.35 * j, 0), // o chão é ajustado sozinho: só o pulo sobe
        face: { eyeOpen: 1.5, mouthOpen: 1, browRaise: 1.3, smile: -0.2 },
      };
    },
  });
  sit('escovar_dentes', {
    description: 'Escovar os dentes: mão na boca indo de um lado para o outro, boca aberta em sorriso. Repete (segure "escova").',
    loop: true, duration: 0.4, affects: ['torso', 'head', 'arms', 'face'],
    pose(ph) {
      const s = Math.sin(ph * TAU);
      return {
        armR: R(-66, 0, 52 + 5 * s), forearmR: R(-100), handR: R(0, 0, 20 * s), armL: R(-5, 0, 8), forearmL: R(-10),
        head: R(-3, 0, 0),
        face: { mouthOpen: 0.35, mouthWide: 0.8, smile: 0.3, eyeOpen: 0.8 },
      };
    },
  });
  sit('tacada_sinuca', {
    description: 'Tacada de sinuca: debruçado na mesa, mira indo e voltando com o taco e dá a tacada no fim. Uma vez só (segure "taco").',
    loop: false, duration: 2, affects: TUDO,
    pose(ph) {
      const c = ph < 0.75 ? Math.sin((ph / 0.75) * TAU * 1.5) * 0.5 : 0.5 * Math.sin(TAU * 1.5) + smooth((ph - 0.75) / 0.25) * 1.2;
      return {
        spine: R(45, 0, 0), chest: R(10, 0, 0), head: R(-28, 0, 0),
        legL: R(-22, 0, 6), shinL: R(15), legR: R(10, 0, -6), shinR: R(5),
        armL: R(-118, 0, -12), forearmL: R(-12), armR: R(8, 0, 4), forearmR: R(-70 - 28 * c),
        hipsPos: R(0, 0, -0.05),
        face: { browTilt: -0.6, eyeOpen: 0.7, mouthOpen: 0.05 },
      };
    },
  });
  sit('jogar_fliperama', {
    description: 'Jogar fliperama ou videogame em pé: uma mão mexe o joystick, a outra aperta os botões sem parar, corpo balançando. Repete.',
    loop: true, duration: 0.5, affects: TUDO,
    pose(ph) {
      const s = Math.sin(ph * TAU); const b = Math.abs(Math.sin(ph * TAU * 2));
      return {
        armL: R(-38 + 6 * s, 0, 4), forearmL: R(-55 + 8 * s), armR: R(-38, 0, -4), forearmR: R(-55 + 12 * b),
        spine: R(10, 0, 3 * s), head: R(10, 0, -3 * s),
        hipsPos: R(0.015 * s, 0, 0),
        face: { eyeOpen: 1.25, browTilt: -0.4, mouthOpen: 0.2 + 0.2 * b, smile: 0.3 },
      };
    },
  });
}

export const REACOES_CLIPS = ['levar_choque', 'afundar', 'cair_de_costas', 'ser_lancado', 'soterrado', 'escorregar', 'tonto'];
export const SITUACOES_CLIPS = ['desentupir', 'tampar_nariz', 'espiar_dentro', 'carregar_balde', 'segurar_vazamento', 'tropecar', 'pular_susto', 'escovar_dentes', 'tacada_sinuca', 'jogar_fliperama'];
