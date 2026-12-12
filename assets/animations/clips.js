// Biblioteca de animações prontas. Servem para QUALQUER personagem (mesmo esqueleto).
//
// Cada clip é uma função pura do tempo: pose(ph, t, p) → { junta: [x, y, z] em graus, hipsPos, face }.
//   ph = fase 0..1 do ciclo (loop) ou progresso 0..1 (clip de uma vez só, que então "segura" a pose final)
//   t  = tempo local em segundos     p = parâmetros do clip (já com os valores padrão)
// Poses são ESPARSAS: juntas não citadas ficam no repouso. Convenções de eixo: ver skeleton.js.
// Clips de um lado só são escritos para o lado DIREITO e espelhados automaticamente com params.side = 'L'.

import { DIMS, HIP_HEIGHT } from '../characters/skeleton.js';
import { registrarClipsV4, EXPRESSOES_V4, ALIASES_V4 } from './clips_v4.js';
import { registrarClipsV5 } from './clips_v5.js';
import { registrarClipsV7 } from './clips_v7.js';

const TAU = Math.PI * 2;
const rad = (d) => (d * Math.PI) / 180;
const smooth = (x) => x * x * (3 - 2 * x);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const R = (x = 0, y = 0, z = 0) => [x, y, z];
const CURVE_BOUNCE = (x) => (x < 0.7 ? smooth(x / 0.7) * 1.04 : 1.04 - 0.04 * smooth((x - 0.7) / 0.3));

// Interpolação suave entre keyframes: pts = [[fase, valor], ...] ordenado por fase (0..1).
export function curve(ph, pts) {
  if (ph <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (ph <= pts[i][0]) {
      const [p0, v0] = pts[i - 1];
      const [p1, v1] = pts[i];
      return v0 + (v1 - v0) * smooth((ph - p0) / (p1 - p0));
    }
  }
  return pts[pts.length - 1][1];
}

// Multiplica todas as rotações por k (usado para "entrar" na pose nos clips de uma vez só).
export function scalePose(pose, k) {
  const out = {};
  for (const [key, v] of Object.entries(pose)) {
    if (key === 'face') out.face = v;
    else out[key] = v.map((n) => n * k);
  }
  return out;
}

export const EXPRESSIONS = {
  neutral: {},
  happy: { smile: 0.8, browRaise: 0.15 },
  laugh: { smile: 1, mouthOpen: 0.7, browRaise: 0.2, eyeOpen: 0.7 },
  sad: { smile: -0.7, browTilt: -1, browRaise: -0.2 },
  angry: { smile: -0.5, browTilt: 1, browRaise: -0.3, eyeOpen: 0.8 },
  surprised: { mouthOpen: 0.9, browRaise: 1, eyeOpen: 1.25 },
  worried: { smile: -0.4, browTilt: -0.8, browRaise: 0.3 },
  thinking: { browRaise: 0.3, browTilt: -0.2, look: [0.7, 0.7] },
  sleepy: { eyeOpen: 0.35, smile: 0.1 },
  disgusted: { smile: -0.6, browTilt: 0.5, eyeOpen: 0.55, mouthOpen: 0.15, look: [0.4, -0.2] },
  scared: { mouthOpen: 0.5, browRaise: 0.8, browTilt: -0.9, eyeOpen: 1.2, smile: -0.4 },
  excited: { smile: 1, mouthOpen: 0.5, browRaise: 0.5, eyeOpen: 1.15 },
  proud: { smile: 0.7, browRaise: -0.1, eyeOpen: 0.75 },
};
// nomes em português (mesmas expressões)
Object.assign(EXPRESSIONS, {
  neutro: EXPRESSIONS.neutral, feliz: EXPRESSIONS.happy, rindo: EXPRESSIONS.laugh, triste: EXPRESSIONS.sad, bravo: EXPRESSIONS.angry,
  surpreso: EXPRESSIONS.surprised, preocupado: EXPRESSIONS.worried, pensativo: EXPRESSIONS.thinking, sonolento: EXPRESSIONS.sleepy,
  nojo: EXPRESSIONS.disgusted, assustado: EXPRESSIONS.scared, empolgado: EXPRESSIONS.excited, orgulhoso: EXPRESSIONS.proud,
});
// V4: expressões novas (com sobrancelha/olho de um lado só, boca de lado, bochecha corada, suor e lágrimas)
Object.assign(EXPRESSIONS, EXPRESSOES_V4);
for (const [pt, en] of Object.entries(ALIASES_V4)) EXPRESSIONS[pt] = EXPRESSIONS[en];
export const EXPRESSOES_V4_NOMES = Object.keys(EXPRESSOES_V4);

const armsRest = () => ({
  armL: R(0, 0, 4), armR: R(0, 0, -4), forearmL: R(-6), forearmR: R(-6),
});

// Marcha genérica (andar, correr, empurrar): pernas + balanço dos braços + torção do tronco.
// Joelho: dobra no balanço (da saída do pé ao contato do calcanhar, ph 0.75..1.25 para a perna esquerda).
// O expoente 0.5 mantém o joelho dobrado até perto do contato, para o pé não afundar no chão antes da hora.
function kneeFlex(ph, K) {
  const u = ((((ph - 0.75) % 1) + 1) % 1) / 0.5;
  return u < 1 ? K * Math.pow(Math.sin(Math.PI * u), 0.5) : 0;
}

// Onda "quase triangular": a coxa se move com velocidade quase constante durante o apoio, então o pé
// recua em ritmo constante e fica parado no chão enquanto o corpo avança (sem patinar).
const triWave = (p) => Math.asin(0.97 * Math.sin(p)) / Math.asin(0.97);

function gait(ph, { A, K, B, E, twist }) {
  const p = ph * TAU;
  const s = Math.sin(p);
  const lg = triWave(p);
  return {
    legL: R(-A * lg), legR: R(A * lg),
    shinL: R(2 + kneeFlex(ph, K)), shinR: R(2 + kneeFlex(ph + 0.5, K)),
    armL: R(B * s, 0, 4), armR: R(-B * s, 0, -4),
    forearmL: R(-(E + E * Math.max(0, -s))), forearmR: R(-(E + E * Math.max(0, s))),
    hips: R(0, -twist * s, 0), spine: R(0, twist * 0.4 * s, 0), chest: R(0, twist * 0.8 * s, 0),
    head: R(0, -twist * 0.5 * s, 0),
  };
}

const speechMouth = (t) =>
  0.1 + 0.55 * Math.abs(Math.sin(t * TAU * 2.6)) * (0.5 + 0.5 * Math.sin(t * TAU * 0.9 + 1.3));

const ARM_DIRS = {
  forward: [-90, 0, -4],
  forwardUp: [-125, 0, -5],
  up: [-172, 0, -8],
  side: [0, 0, -90],
  down: [-12, 0, -6],
};

export const CLIPS = {
  idle: {
    description: 'Em pé parado, respirando e balançando de leve. Pose padrão quando nada está acontecendo.',
    loop: true, duration: 4, affects: ['torso', 'head', 'arms', 'legs'],
    params: {},
    pose(ph) {
      const b = Math.sin(ph * TAU * 2);
      const sway = Math.sin(ph * TAU);
      return {
        ...armsRest(),
        chest: R(1.2 * b, 1.5 * sway, 0), spine: R(0.6 * b, 0, 0),
        head: R(-0.8 * b, 3 * sway, 0),
        hips: R(0, -1 * sway, 0),
        hipsPos: R(0.006 * sway, 0, 0),
        legL: R(0, 0, 1.5), legR: R(0, 0, -1.5),
      };
    },
  },

  walk: {
    description: 'Andar em linha reta. Mova o personagem à frente na velocidade certa (use walkSpeed) para os pés não "patinarem".',
    loop: true, duration: 1, affects: ['torso', 'head', 'arms', 'legs'],
    params: {},
    pose(ph) { return gait(ph, { A: 24, K: 60, B: 20, E: 12, twist: 5 }); },
  },

  run: {
    description: 'Correr. Mais rápido, braços dobrados, tronco inclinado e pequenos saltos.',
    loop: true, duration: 0.6, affects: ['torso', 'head', 'arms', 'legs'],
    params: {},
    pose(ph) {
      const g = gait(ph, { A: 46, K: 85, B: 40, E: 75, twist: 8 });
      g.spine = [10, g.spine[1], 0];
      g.hipsPos = R(0, 0.09 * Math.pow(Math.sin(ph * TAU), 2), 0);
      return g;
    },
  },

  wave: {
    description: 'Acenar com a mão (cumprimento). Bom para apresentar o personagem ou se despedir.',
    loop: true, duration: 1.2, affects: ['armR', 'head', 'face'], mirrorable: true,
    params: { side: { default: 'R', description: "'R' acena com o braço direito, 'L' com o esquerdo" } },
    pose(ph) {
      const s = Math.sin(ph * TAU * 2);
      return {
        armR: R(-15, 0, -140), forearmR: R(-20, 0, -12 + 28 * s), handR: R(0, 0, 8 * s),
        armL: R(0, 0, 4), forearmL: R(-6),
        head: R(0, 0, -4), chest: R(0, 0, 2),
        face: { smile: 0.8, browRaise: 0.15 },
      };
    },
  },

  point: {
    description: 'Apontar com o braço para mostrar algo. Pose de uma vez só: o braço sobe e fica apontando.',
    loop: false, duration: 0.5, affects: ['armR', 'head'], mirrorable: true,
    params: {
      side: { default: 'R', description: "'R' ou 'L': qual braço aponta" },
      dir: { default: 'forward', description: 'forward | forwardUp | up | side (para fora do corpo) | down' },
    },
    pose(ph, t, p) {
      const a = ARM_DIRS[p.dir] || ARM_DIRS.forward;
      return scalePose({
        armR: R(...a), forearmR: R(0), handR: R(0),
        head: R(p.dir === 'up' ? -10 : p.dir === 'down' ? 12 : 0, p.dir === 'side' ? -18 : 0, 0),
        armL: R(0, 0, 4), forearmL: R(-6),
      }, smooth(clamp01(ph)));
    },
  },

  talk: {
    description: 'Falar gesticulando: mão direita e esquerda acompanham a fala, cabeça mexe, boca abre e fecha. Use enquanto toca a narração.',
    loop: true, duration: 2.4, affects: ['armR', 'armL', 'head', 'face', 'torso'],
    params: {
      mouthOpen: { default: null, description: 'Opcional 0..1: abertura da boca vinda do áudio (lip-sync). Se omitido, usa fala simulada.' },
      energy: { default: 1, description: 'Intensidade dos gestos (0.5 calmo ... 1.5 empolgado)' },
    },
    pose(ph, t, p) {
      const e = p.energy;
      const a = Math.sin(ph * TAU);
      const b = Math.sin(ph * TAU * 2 + 0.8);
      return {
        armR: R(-35 + 14 * a * e, 0, -14 + 6 * b * e), forearmR: R(-60 + 18 * b * e, 0, 0), handR: R(0, 0, 0),
        armL: R(-12 + 6 * b * e, 0, 8), forearmL: R(-30 + 10 * a * e),
        head: R(3 + 4 * b * e, 5 * a * e, 1.5 * a), chest: R(0, 3 * a * e, 0),
        face: {
          mouthOpen: p.mouthOpen ?? speechMouth(t), mouthWide: p.mouthWide ?? 1,
          smile: 0.25, browRaise: 0.1 + 0.12 * Math.max(0, b) * e,
        },
      };
    },
  },

  hammer: {
    description: 'Martelar (bater prego, construir). Funciona melhor com o item "hammer" na mão direita.',
    loop: true, duration: 0.9, affects: ['armR', 'armL', 'torso', 'head', 'legs'], mirrorable: true,
    params: { side: { default: 'R', description: "'R' ou 'L': qual braço bate" } },
    pose(ph) {
      return {
        armR: R(curve(ph, [[0, -30], [0.45, -150], [0.6, -155], [0.72, -35], [0.8, -22], [1, -30]]), 0, -6),
        forearmR: R(curve(ph, [[0, -40], [0.45, -85], [0.6, -75], [0.72, -15], [0.8, -25], [1, -40]])),
        armL: R(-25, 0, 10), forearmL: R(-45),
        spine: R(curve(ph, [[0, 10], [0.5, -2], [0.72, 24], [1, 10]]), 0, 0),
        chest: R(curve(ph, [[0, 4], [0.5, -4], [0.72, 12], [1, 4]]), 0, 0),
        head: R(curve(ph, [[0, 10], [0.5, 6], [0.72, 16], [1, 10]]), 0, 0),
        legL: R(-8), legR: R(-4), shinL: R(14), shinR: R(8),
      };
    },
  },

  carry: {
    description: 'Carregar uma caixa/saco com os dois braços à frente. Use walking=1 para andar carregando, 0 para ficar parado.',
    loop: true, duration: 1, affects: ['torso', 'head', 'arms', 'legs'],
    params: { walking: { default: 1, description: '0 = parado carregando, 1 = andando carregando' } },
    pose(ph, t, p) {
      const g = gait(ph, { A: 24 * p.walking, K: 60 * p.walking, B: 0, E: 0, twist: 3 * p.walking });
      return {
        ...g,
        armL: R(-50, 0, -14), armR: R(-50, 0, 14),
        forearmL: R(-78, -10, 0), forearmR: R(-78, 10, 0),
        spine: R(-6, 0, 0), chest: R(-4, 0, 0),
      };
    },
  },

  push: {
    description: 'Empurrar algo pesado à frente (carrinho de mão, parede, porta), inclinado e com passos curtos.',
    loop: true, duration: 1.2, affects: ['torso', 'head', 'arms', 'legs'],
    params: {},
    pose(ph) {
      const g = gait(ph, { A: 18, K: 30, B: 0, E: 0, twist: 2 });
      return {
        ...g,
        armL: R(-82, 0, -6), armR: R(-82, 0, 6), forearmL: R(-8), forearmR: R(-8),
        spine: R(16, 0, 0), chest: R(10, 0, 0), head: R(-12, 0, 0),
      };
    },
  },

  dig: {
    description: 'Cavar com a pá (use o item "shovel"). Abaixa, enfia, levanta.',
    loop: true, duration: 1.6, affects: ['torso', 'head', 'arms', 'legs'],
    params: {},
    pose(ph) {
      const arm = curve(ph, [[0, -50], [0.3, -22], [0.5, -45], [0.8, -98], [1, -50]]);
      const fore = curve(ph, [[0, -30], [0.5, -20], [0.8, -62], [1, -30]]);
      return {
        armL: R(arm, 0, -8), armR: R(arm, 0, 8), forearmL: R(fore), forearmR: R(fore),
        spine: R(curve(ph, [[0, 26], [0.3, 38], [0.5, 30], [0.8, 6], [1, 26]]), 0, 0),
        chest: R(curve(ph, [[0, 10], [0.3, 14], [0.8, 0], [1, 10]]), 0, 0),
        head: R(-14, 0, 0),
        legL: R(-30), legR: R(10), shinL: R(35), shinR: R(25),
      };
    },
  },

  cheer: {
    description: 'Comemorar pulando com os braços para cima (sucesso, "funcionou!", final do vídeo).',
    loop: true, duration: 0.8, affects: ['torso', 'head', 'arms', 'legs', 'face'],
    params: {},
    pose(ph) {
      const s = Math.sin(ph * TAU);
      const jump = Math.abs(Math.sin(ph * TAU * 0.5));
      return {
        armL: R(-165 + 8 * s, 0, 14), armR: R(-165 - 8 * s, 0, -14), forearmL: R(-12), forearmR: R(-12),
        legL: R(-6 * jump), legR: R(6 * jump), shinL: R(8 + 30 * (1 - jump)), shinR: R(8 + 30 * (1 - jump)),
        hipsPos: R(0, 0.14 * jump, 0),
        head: R(-6, 4 * s, 0), chest: R(-4, 0, 0),
        face: { smile: 1, mouthOpen: 0.5, browRaise: 0.3 },
      };
    },
  },

  surprised: {
    description: 'Susto/surpresa: recua o corpo, abre os braços, olhos e boca arregalados. Pose de uma vez só.',
    loop: false, duration: 0.35, affects: ['torso', 'head', 'arms', 'face'],
    params: {},
    pose(ph) {
      const k = smooth(clamp01(ph));
      return {
        ...scalePose({
          armL: R(-30, 0, 28), armR: R(-30, 0, -28), forearmL: R(-45), forearmR: R(-45),
          spine: R(-8, 0, 0), chest: R(-6, 0, 0), head: R(-8, 0, 0),
        }, k),
        face: { ...EXPRESSIONS.surprised },
      };
    },
  },

  think: {
    description: 'Pensar: mão no queixo, cabeça inclinada, olhando para cima. Bom antes de uma explicação ou pergunta.',
    loop: true, duration: 3, affects: ['torso', 'head', 'arms', 'face'],
    params: {},
    pose(ph) {
      const s = Math.sin(ph * TAU);
      return {
        armR: R(-78, 0, -12), forearmR: R(-128, 0, 0), handR: R(0),
        armL: R(-45, 0, -20), forearmL: R(-110, 0, 0),
        head: R(-6 + 2 * s, 10, 7), spine: R(2, 0, 0),
        face: { ...EXPRESSIONS.thinking, browRaise: 0.3 + 0.1 * s },
      };
    },
  },

  look_around: {
    description: 'Olhar ao redor, virando a cabeça e o corpo devagar para os lados.',
    loop: true, duration: 4, affects: ['head', 'torso', 'face'],
    params: {},
    pose(ph) {
      const s = Math.sin(ph * TAU);
      return {
        head: R(1, 38 * s, 0), neck: R(0, 10 * s, 0), chest: R(0, 8 * s, 0), spine: R(0, 3 * s, 0),
        face: { look: [s * 0.9, 0] },
      };
    },
  },

  nod: {
    description: 'Balançar a cabeça dizendo "sim".',
    loop: false, duration: 0.9, affects: ['head', 'face'],
    params: {},
    pose(ph) {
      const env = Math.sin(clamp01(ph) * Math.PI);
      return { head: R(14 * env * Math.sin(ph * TAU * 2), 0, 0), face: { smile: 0.3 } };
    },
  },

  shake_head: {
    description: 'Balançar a cabeça dizendo "não".',
    loop: false, duration: 0.9, affects: ['head', 'face'],
    params: {},
    pose(ph) {
      const env = Math.sin(clamp01(ph) * Math.PI);
      return { head: R(0, 26 * env * Math.sin(ph * TAU * 2.5), 0), face: { smile: -0.2, browTilt: -0.3 } };
    },
  },

  shrug: {
    description: 'Dar de ombros ("não sei" / "talvez"): braços abertos e cabeça inclinada. Pose de uma vez só.',
    loop: false, duration: 0.45, affects: ['arms', 'head', 'torso', 'face'],
    params: {},
    pose(ph) {
      const k = smooth(clamp01(ph));
      return {
        ...scalePose({
          armL: R(-10, 0, 22), armR: R(-10, 0, -22), forearmL: R(-75), forearmR: R(-75),
          head: R(0, 0, 9), chest: R(0, 0, -2),
        }, k),
        face: { smile: -0.3, browTilt: -0.6, browRaise: 0.4 * k },
      };
    },
  },

  crouch: {
    description: 'Agachar para olhar/mexer em algo no chão (inspecionar fundação, fiação, encanamento).',
    loop: false, duration: 0.6, affects: ['torso', 'head', 'arms', 'legs'],
    params: {},
    pose(ph) {
      const k = smooth(clamp01(ph));
      return scalePose({
        legL: R(-70, 0, 8), legR: R(-70, 0, -8), shinL: R(115), shinR: R(115),
        spine: R(18), chest: R(8), head: R(-12),
        armL: R(-55, 0, -4), armR: R(-55, 0, 4), forearmL: R(-30), forearmR: R(-30),
      }, k);
    },
  },

  sit: {
    description: 'Sentar (cadeira, banco, banco do carro). Ajuste seatHeight à altura do assento e arms ao uso.',
    loop: false, duration: 0.5, affects: ['torso', 'head', 'arms', 'legs'], grounded: false,
    params: {
      seatHeight: { default: 0.34, description: 'Altura do assento em metros (unidades do personagem, antes da escala). 0.34 = pés tocam o chão.' },
      arms: { default: 'lap', description: "'lap' (mãos no colo), 'wheel' (mãos no volante, para dirigir) ou 'table' (braços sobre a mesa)" },
    },
    pose(ph, t, p) {
      const k = smooth(clamp01(ph));
      const arms = {
        lap: { armL: R(-25, 0, -6), armR: R(-25, 0, 6), forearmL: R(-70), forearmR: R(-70) },
        wheel: { armL: R(-62, 0, -6), armR: R(-62, 0, 6), forearmL: R(-42), forearmR: R(-42) },
        table: { armL: R(-45, 0, -8), armR: R(-45, 0, 8), forearmL: R(-75), forearmR: R(-75) },
      }[p.arms] || {};
      const sitY = p.seatHeight + 0.045 - HIP_HEIGHT;
      return {
        ...scalePose({
          legL: R(-90, 0, 3), legR: R(-90, 0, -3), shinL: R(90), shinR: R(90),
          ...arms, head: R(p.arms === 'wheel' ? 0 : 4),
        }, k),
        hipsPos: R(0, sitY * k, 0),
      };
    },
  },

  read_clipboard: {
    description: 'Ler/anotar na prancheta (use com engenheiro, que já tem prancheta na mão esquerda).',
    loop: true, duration: 3, affects: ['arms', 'head', 'torso', 'face'],
    params: {},
    pose(ph) {
      const s = Math.sin(ph * TAU * 3);
      return {
        armL: R(-58, 0, -14), forearmL: R(-100),
        armR: R(-50, 0, 16), forearmR: R(-92 + 6 * s), handR: R(0),
        head: R(20, 0, 0), spine: R(4), chest: R(3),
        face: { look: [0, -0.8] },
      };
    },
  },

  // ---------------- animações novas ----------------
  jump: {
    description: 'Pular no lugar (alegria, susto bom, comemoração). Em loop pula várias vezes.',
    loop: true, duration: 1, affects: ['torso', 'head', 'arms', 'legs'], grounded: false,
    params: {},
    pose(ph) {
      const y = curve(ph, [[0, 0], [0.18, -0.12], [0.42, 0.42], [0.62, 0.05], [0.72, -0.08], [0.85, 0], [1, 0]]);
      const dob = curve(ph, [[0, 0], [0.18, 1], [0.35, 0], [0.62, 0.1], [0.72, 0.8], [0.85, 0], [1, 0]]);
      const br = curve(ph, [[0, -10], [0.18, 20], [0.42, -160], [0.62, -120], [0.75, -20], [1, -10]]);
      return {
        legL: R(-40 * dob), legR: R(-40 * dob), shinL: R(80 * dob), shinR: R(80 * dob), footL: R(-40 * dob), footR: R(-40 * dob),
        spine: R(18 * dob), head: R(-10 * dob),
        armL: R(br, 0, 14), armR: R(br, 0, -14), forearmL: R(-15), forearmR: R(-15),
        hipsPos: R(0, y, 0),
        face: { smile: 0.9, mouthOpen: 0.4 * (1 - dob) },
      };
    },
  },
  fall: {
    description: 'Cair sentado no chão (tropeçou, levou um susto, deu errado). Pose de uma vez só.',
    loop: false, duration: 0.7, affects: ['torso', 'head', 'arms', 'legs', 'face'], grounded: false,
    params: {},
    pose(ph) {
      const k = CURVE_BOUNCE(clamp01(ph));
      return {
        ...scalePose({
          legL: R(-84, 0, 8), legR: R(-78, 0, -8), shinL: R(10), shinR: R(25),
          spine: R(-14), chest: R(-6), head: R(10),
          armL: R(30, 0, 30), armR: R(30, 0, -30), forearmL: R(-20), forearmR: R(-20),
        }, k),
        hipsPos: R(0, (0.12 - HIP_HEIGHT) * k, -0.05 * k),
        face: { ...EXPRESSIONS.surprised, mouthOpen: 0.6 },
      };
    },
  },
  type: {
    description: 'Digitar no teclado/computador (combine com sit para digitar sentado).',
    loop: true, duration: 0.5, affects: ['arms', 'head'],
    params: {},
    pose(ph) {
      const a = Math.sin(ph * TAU);
      return {
        armL: R(-38, 0, -16), armR: R(-38, 0, 16), forearmL: R(-62 + 8 * a, -10, 0), forearmR: R(-62 - 8 * a, 10, 0),
        handL: R(10 + 10 * a), handR: R(10 - 10 * a), head: R(14, 0, 0),
      };
    },
  },
  write_board: {
    description: 'Escrever na lousa/quadro com a mão direita (professor explicando). Use o item "giz".',
    loop: true, duration: 1.4, affects: ['armR', 'armL', 'head', 'torso'],
    params: {},
    pose(ph) {
      const x = Math.sin(ph * TAU * 3) * 10;
      const y = Math.sin(ph * TAU * 1.5) * 8;
      return {
        armR: R(-128 + y, 0, -10 + x), forearmR: R(-25), handR: R(-10),
        armL: R(-10, 0, 8), forearmL: R(-20), chest: R(0, 12, 0), head: R(-6, 10, 0),
      };
    },
  },
  stir: {
    description: 'Mexer a panela/misturar com uma colher (cozinhar, química). Use o item "colher".',
    loop: true, duration: 1, affects: ['armR', 'armL', 'head', 'torso'],
    params: {},
    pose(ph) {
      const a = ph * TAU;
      return {
        armR: R(-48 + 8 * Math.sin(a), 0, -10 + 8 * Math.cos(a)), forearmR: R(-55 + 10 * Math.cos(a)), handR: R(20),
        armL: R(-40, 0, 12), forearmL: R(-70), spine: R(10), head: R(22),
      };
    },
  },
  drive: {
    description: 'Dirigir sentado, girando o volante (carro, ônibus, caminhão, trator).',
    loop: true, duration: 3, affects: ['torso', 'head', 'arms', 'legs'], grounded: false,
    params: { seatHeight: { default: 0.34, description: 'Altura do banco (m)' } },
    pose(ph, t, p) {
      const g = Math.sin(ph * TAU) * 14;
      return {
        legL: R(-80, 0, 4), legR: R(-80, 0, -4), shinL: R(70), shinR: R(78),
        armL: R(-60, 0, -6 + g * 0.3), armR: R(-60, 0, 6 + g * 0.3), forearmL: R(-42 + g), forearmR: R(-42 - g),
        head: R(0, g * 0.4, 0),
        hipsPos: R(0, p.seatHeight + 0.045 - HIP_HEIGHT, 0),
      };
    },
  },
  swim: {
    description: 'Nadar boiando (braçadas e pernadas), com o corpo subindo e descendo na água.',
    loop: true, duration: 1.2, affects: ['torso', 'head', 'arms', 'legs'], grounded: false,
    params: {},
    pose(ph) {
      const a = ph * TAU;
      return {
        armL: R(-90 + 50 * Math.sin(a), 0, 40 + 30 * Math.cos(a)), armR: R(-90 + 50 * Math.sin(a + Math.PI), 0, -40 - 30 * Math.cos(a + Math.PI)),
        forearmL: R(-20), forearmR: R(-20),
        legL: R(-20 + 25 * Math.sin(a * 2)), legR: R(-20 - 25 * Math.sin(a * 2)), shinL: R(30), shinR: R(30),
        spine: R(12), head: R(-14),
        hipsPos: R(0, -0.2 + 0.05 * Math.sin(a), 0),
      };
    },
  },
  climb: {
    description: 'Subir escada/escalar: braços e pernas se alternam (combine com movimento para cima).',
    loop: true, duration: 1.1, affects: ['torso', 'head', 'arms', 'legs'],
    params: {},
    pose(ph) {
      const s = Math.sin(ph * TAU);
      return {
        armL: R(-150 + 25 * s, 0, 10), armR: R(-150 - 25 * s, 0, -10), forearmL: R(-30 - 20 * Math.max(0, s)), forearmR: R(-30 - 20 * Math.max(0, -s)),
        legL: R(-35 - 30 * Math.max(0, -s)), legR: R(-35 - 30 * Math.max(0, s)), shinL: R(60 * Math.max(0, -s) + 20), shinR: R(60 * Math.max(0, s) + 20),
        head: R(-20), spine: R(6),
      };
    },
  },
  throw: {
    description: 'Arremessar algo (bola, pedra, semente) com o braço direito. Pose de uma vez só.',
    loop: false, duration: 0.8, affects: ['torso', 'head', 'arms', 'legs'], mirrorable: true,
    params: { side: { default: 'R', description: "'R' ou 'L'" } },
    pose(ph) {
      return {
        armR: R(curve(ph, [[0, -20], [0.45, -170], [0.7, -60], [1, -40]]), 0, -20), forearmR: R(curve(ph, [[0, -20], [0.45, -90], [0.7, -5], [1, -10]])),
        armL: R(curve(ph, [[0, -10], [0.45, -60], [0.7, 10], [1, 0]]), 0, 10),
        chest: R(0, curve(ph, [[0, 0], [0.45, -25], [0.7, 25], [1, 15]]), 0), spine: R(curve(ph, [[0, 0], [0.45, -8], [0.7, 14], [1, 6]])),
        legL: R(-14), legR: R(10), shinR: R(8),
      };
    },
  },
  pick_up: {
    description: 'Abaixar, pegar algo do chão e levantar segurando à frente. Pose de uma vez só.',
    loop: false, duration: 1.4, affects: ['torso', 'head', 'arms', 'legs'],
    params: {},
    pose(ph) {
      const b = curve(ph, [[0, 0], [0.4, 1], [0.6, 1], [1, 0]]);
      const segura = curve(ph, [[0, 0], [0.55, 0], [1, 1]]);
      return {
        legL: R(-55 * b, 0, 6), legR: R(-55 * b, 0, -6), shinL: R(95 * b), shinR: R(95 * b), footL: R(-40 * b), footR: R(-40 * b),
        spine: R(30 * b), chest: R(12 * b), head: R(-10 * b),
        armL: R(-60 * b - 50 * segura, 0, -10), armR: R(-60 * b - 50 * segura, 0, 10), forearmL: R(-10 - 60 * segura), forearmR: R(-10 - 60 * segura),
        hipsPos: R(0, -0.32 * b, 0),
      };
    },
  },
  clap: {
    description: 'Bater palmas (aplaudir, aprovar).',
    loop: true, duration: 0.45, affects: ['arms', 'head', 'face'],
    params: {},
    pose(ph) {
      const s = Math.abs(Math.sin(ph * Math.PI));
      return {
        armL: R(-55, -10, -14 + 14 * s), armR: R(-55, 10, 14 - 14 * s), forearmL: R(-70, -30, 0), forearmR: R(-70, 30, 0),
        head: R(-4), face: { smile: 0.9, browRaise: 0.2 },
      };
    },
  },
  dance: {
    description: 'Dançar animado (festa, comemoração divertida).',
    loop: true, duration: 1, affects: ['torso', 'head', 'arms', 'legs', 'face'],
    params: {},
    pose(ph) {
      const s = Math.sin(ph * TAU);
      const b = Math.abs(Math.sin(ph * TAU));
      return {
        hips: R(0, 15 * s, 6 * s), chest: R(0, -12 * s, -6 * s), head: R(0, 10 * s, 8 * s),
        armL: R(-120 + 40 * s, 0, 30), armR: R(-40 - 40 * s, 0, -30), forearmL: R(-40), forearmR: R(-60),
        legL: R(-10 * b, 0, 4), legR: R(-10 * (1 - b), 0, -4), shinL: R(25 * b), shinR: R(25 * (1 - b)),
        hipsPos: R(0.03 * s, -0.04 * b, 0),
        face: { smile: 1, mouthOpen: 0.35, browRaise: 0.2 },
      };
    },
  },
  phone: {
    description: 'Falar ao celular (mão na orelha). Use o item "celular" na mão direita.',
    loop: true, duration: 2.2, affects: ['armR', 'head', 'face'],
    params: {},
    pose(ph, t) {
      return {
        armR: R(-98, 0, -40), forearmR: R(-138, 0, 0), handR: R(0, 0, 10),
        head: R(4, -6, 12 + 2 * Math.sin(ph * TAU)),
        face: { mouthOpen: speechMouth(t) * 0.8, smile: 0.2 },
      };
    },
  },
  lift: {
    description: 'Levantar peso acima da cabeça (força, esforço, academia).',
    loop: true, duration: 1.6, affects: ['torso', 'head', 'arms', 'legs', 'face'],
    params: {},
    pose(ph) {
      const k = curve(ph, [[0, 0], [0.45, 1], [0.6, 1], [1, 0]]);
      return {
        armL: R(-90 - 80 * k, 0, 30 - 18 * k), armR: R(-90 - 80 * k, 0, -30 + 18 * k), forearmL: R(-110 + 100 * k), forearmR: R(-110 + 100 * k),
        legL: R(-30 * (1 - k), 0, 8), legR: R(-30 * (1 - k), 0, -8), shinL: R(55 * (1 - k)), shinR: R(55 * (1 - k)),
        hipsPos: R(0, -0.1 * (1 - k), 0), head: R(-6),
        face: { smile: -0.3, browTilt: 0.7, eyeOpen: 0.6, mouthOpen: 0.15 },
      };
    },
  },
  pull: {
    description: 'Puxar uma corda/algo pesado, inclinado para trás, com passinhos.',
    loop: true, duration: 1.2, affects: ['torso', 'head', 'arms', 'legs'],
    params: {},
    pose(ph) {
      const s = Math.sin(ph * TAU);
      return {
        armL: R(-75, 0, -4), armR: R(-70, 0, 4), forearmL: R(-10 - 15 * Math.max(0, s)), forearmR: R(-10 - 15 * Math.max(0, -s)),
        spine: R(-18), chest: R(-8), head: R(10),
        legL: R(-25 + 10 * s), legR: R(15 - 10 * s), shinL: R(20), shinR: R(10 + 10 * Math.max(0, s)),
        face: { browTilt: 0.6, smile: -0.3 },
      };
    },
  },
  paint: {
    description: 'Pintar parede com rolo/pincel (sobe e desce o braço). Use o item "rolo".',
    loop: true, duration: 1.2, affects: ['armR', 'armL', 'head', 'torso'],
    params: {},
    pose(ph) {
      const y = Math.sin(ph * TAU);
      return {
        armR: R(-110 + 40 * y, 0, -8), forearmR: R(-30 + 10 * y), handR: R(0),
        armL: R(-10, 0, 10), forearmL: R(-25), head: R(-8 - 10 * y), chest: R(0, 6, 0),
      };
    },
  },
  water: {
    description: 'Regar plantas (braço à frente inclinando o regador). Use o item "regador".',
    loop: true, duration: 2, affects: ['armR', 'armL', 'head', 'torso'],
    params: {},
    pose(ph) {
      const s = Math.sin(ph * TAU);
      return {
        armR: R(-62 + 5 * s, 0, -8), forearmR: R(-18), handR: R(25 + 10 * s, 0, 0),
        armL: R(-6, 0, 8), forearmL: R(-10), spine: R(10), head: R(24, 6 * s, 0),
        face: { smile: 0.5 },
      };
    },
  },
  cry: {
    description: 'Chorar com as mãos no rosto, ombros tremendo (tristeza, prejuízo).',
    loop: true, duration: 0.8, affects: ['torso', 'head', 'arms', 'face'],
    params: {},
    pose(ph) {
      const s = Math.sin(ph * TAU * 2);
      return {
        armL: R(-95, 0, -20), armR: R(-95, 0, 20), forearmL: R(-128 + 4 * s, -10, 0), forearmR: R(-128 - 4 * s, 10, 0),
        head: R(18 + 3 * s), chest: R(8 + 2 * s), spine: R(6),
        face: { ...EXPRESSIONS.sad, eyeOpen: 0.25, mouthOpen: 0.3 + 0.2 * Math.abs(s) },
      };
    },
  },
  laugh: {
    description: 'Gargalhar: corpo para trás, mão na barriga, sacudindo.',
    loop: true, duration: 0.6, affects: ['torso', 'head', 'arms', 'face'],
    params: {},
    pose(ph) {
      const s = Math.sin(ph * TAU);
      return {
        spine: R(-10 + 3 * s), chest: R(-6 + 2 * s), head: R(-18 + 4 * s),
        armL: R(-30, 0, -10), forearmL: R(-90, -20, 0), armR: R(-20, 0, -30), forearmR: R(-50),
        face: { ...EXPRESSIONS.laugh, mouthOpen: 0.6 + 0.3 * Math.abs(s), eyeOpen: 0.3 },
      };
    },
  },
  kneel: {
    description: 'Ajoelhar (examinar algo baixo, plantar, consertar). Pose de uma vez só.',
    loop: false, duration: 0.7, affects: ['torso', 'head', 'arms', 'legs'], grounded: false,
    params: {},
    pose(ph) {
      const k = smooth(clamp01(ph));
      return {
        ...scalePose({
          legL: R(-90, 0, 4), shinL: R(90), footL: R(0),
          legR: R(5, 0, -4), shinR: R(95), footR: R(60),
          spine: R(14), head: R(-10), armL: R(-40, 0, -6), armR: R(-50, 0, 6), forearmL: R(-40), forearmR: R(-30),
        }, k),
        hipsPos: R(0, -0.38 * k, 0),
      };
    },
  },
  lie_down: {
    description: 'Deitar de barriga para cima no chão (descansar, dormir, desmaiar). Pose de uma vez só.',
    loop: false, duration: 0.9, affects: ['torso', 'head', 'arms', 'legs', 'face'], grounded: false,
    params: { dormindo: { default: false, description: 'true: olhos fechados e respiração lenta' } },
    pose(ph, t, p) {
      const k = smooth(clamp01(ph));
      const resp = Math.sin(t * 1.6) * 2;
      return {
        hips: R(-90 * k, 0, 0), chest: R(resp * k), head: R(-6 * k),
        armL: R(-6, 0, 18 * k), armR: R(-6, 0, -18 * k), forearmL: R(-10), forearmR: R(-10),
        hipsPos: R(0, (0.13 - HIP_HEIGHT) * k, -0.1 * k),
        face: p.dormindo ? { eyeOpen: 0.05, smile: 0.2 } : {},
      };
    },
  },
  sleep: {
    description: 'Dormir deitado (olhos fechados, respiração). Atalho de lie_down com dormindo.',
    loop: true, duration: 4, affects: ['torso', 'head', 'arms', 'legs', 'face'], grounded: false,
    params: {},
    pose(ph, t) {
      const resp = Math.sin(ph * TAU) * 3;
      return {
        hips: R(-90, 0, 0), chest: R(resp), head: R(-4, 0, 10),
        armL: R(-6, 0, 18), armR: R(-6, 0, -18), forearmL: R(-10), forearmR: R(-10),
        hipsPos: R(0, 0.13 - HIP_HEIGHT, -0.1),
        face: { eyeOpen: 0.04, smile: 0.25 },
      };
    },
  },
  present: {
    description: 'Apresentar: braço aberto para o lado com a palma para cima ("olha isso!").',
    loop: false, duration: 0.5, affects: ['armR', 'armL', 'head', 'torso', 'face'], mirrorable: true,
    params: { side: { default: 'R', description: "'R' ou 'L': para que lado apresenta" } },
    pose(ph) {
      return {
        ...scalePose({ armR: R(-35, 0, -58), forearmR: R(-25, 0, 0), handR: R(0, 0, -25), armL: R(-10, 0, 10), forearmL: R(-20), chest: R(0, -10, 0), head: R(0, -16, 0) }, smooth(clamp01(ph))),
        face: { smile: 0.7, browRaise: 0.3 },
      };
    },
  },
  facepalm: {
    description: 'Mão na testa ("não acredito", erro bobo). Pose de uma vez só.',
    loop: false, duration: 0.5, affects: ['armR', 'head', 'torso', 'face'],
    params: {},
    pose(ph) {
      return {
        ...scalePose({ armR: R(-100, 0, -16), forearmR: R(-140, 0, 0), handR: R(-20), head: R(18), chest: R(6) }, smooth(clamp01(ph))),
        face: { eyeOpen: 0.2, smile: -0.5, browTilt: -0.6 },
      };
    },
  },
  shiver: {
    description: 'Tremer de frio, abraçando o próprio corpo.',
    loop: true, duration: 0.25, affects: ['torso', 'head', 'arms', 'face'],
    params: {},
    pose(ph) {
      const s = Math.sin(ph * TAU);
      return {
        armL: R(-50, 30, -30), armR: R(-50, -30, 30), forearmL: R(-110, 0, 0), forearmR: R(-110, 0, 0),
        chest: R(6, 0, 2 * s), head: R(8, 0, 3 * s), hips: R(0, 0, -1 * s),
        face: { smile: -0.4, browTilt: -0.7, mouthOpen: 0.1 },
      };
    },
  },
  scared: {
    description: 'Com medo: encolhido, mãos perto do rosto, tremendo.',
    loop: true, duration: 0.3, affects: ['torso', 'head', 'arms', 'legs', 'face'],
    params: {},
    pose(ph) {
      const s = Math.sin(ph * TAU);
      return {
        armL: R(-80, 0, -20), armR: R(-80, 0, 20), forearmL: R(-120), forearmR: R(-120),
        spine: R(10), chest: R(4, 0, 2 * s), head: R(6, 0, 3 * s),
        legL: R(-14), legR: R(-14), shinL: R(26), shinR: R(26), hipsPos: R(0, -0.04, 0),
        face: { ...EXPRESSIONS.surprised, browTilt: -0.8, smile: -0.5 },
      };
    },
  },

  // ---------- V3 ----------
  walk_dog: {
    description: 'Passear com o cachorro: anda segurando a guia com a mão direita à frente (use com um cachorro ao lado).',
    loop: true, duration: 1.05, affects: ['torso', 'head', 'arms', 'legs'], params: {},
    pose(ph) { const g = gait(ph, { A: 22, K: 55, B: 16, E: 10, twist: 4 }); return { ...g, armR: R(-38, 0, -8), forearmR: R(-30, 0, 0), handR: R(-10), head: R(4, -12, 0) }; },
  },
  jog: {
    description: 'Correr devagar (trote de exercício), braços dobrados.',
    loop: true, duration: 0.75, affects: ['torso', 'head', 'arms', 'legs'], params: {},
    pose(ph) { const g = gait(ph, { A: 34, K: 75, B: 30, E: 70, twist: 6 }); g.spine = [6, g.spine[1], 0]; g.hipsPos = R(0, 0.05 * Math.pow(Math.sin(ph * TAU), 2), 0); return g; },
  },
  walk_slow: {
    description: 'Andar devagar (idoso, passeio tranquilo), passos curtos.',
    loop: true, duration: 1.4, affects: ['torso', 'head', 'arms', 'legs'], params: {},
    pose(ph) { const g = gait(ph, { A: 15, K: 40, B: 8, E: 14, twist: 3 }); g.spine = [8, g.spine[1], 0]; return g; },
  },
  stairs: {
    description: 'Subir escada: joelhos altos e corpo inclinado (mova o personagem para cima e à frente).',
    loop: true, duration: 1.1, affects: ['torso', 'head', 'arms', 'legs'], params: {},
    pose(ph) { const g = gait(ph, { A: 30, K: 85, B: 14, E: 16, twist: 3 }); const s = Math.sin(ph * TAU); g.legL = R(-35 - 25 * Math.max(0, s)); g.legR = R(-35 - 25 * Math.max(0, -s)); g.spine = [12, 0, 0]; return g; },
  },
  stand_up: {
    description: 'Levantar da cadeira (vai de sentado para em pé). Use logo depois de "sit".',
    loop: false, duration: 1, affects: ['torso', 'head', 'arms', 'legs'], grounded: false,
    params: { seatHeight: { default: 0.34, description: 'Altura do assento (igual à usada no sit)' } },
    pose(ph, t, p) {
      const k = 1 - smooth(clamp01(ph * 1.15));
      const sitY = p.seatHeight + 0.045 - HIP_HEIGHT;
      const inclina = Math.sin(clamp01(ph) * Math.PI) * 28;
      return { legL: R(-90 * k, 0, 3 * k), legR: R(-90 * k, 0, -3 * k), shinL: R(90 * k), shinR: R(90 * k), spine: R(inclina, 0, 0), armL: R(-25 * k, 0, -6), armR: R(-25 * k, 0, 6), forearmL: R(-60 * k), forearmR: R(-60 * k), hipsPos: R(0, sitY * k, 0) };
    },
  },
  open_door: {
    description: 'Abrir uma porta: estica o braço direito, gira a maçaneta e puxa.',
    loop: false, duration: 1.4, affects: ['armR', 'head', 'torso'], mirrorable: true,
    params: { side: { default: 'R', description: "braço ('R' ou 'L')" } },
    pose(ph) {
      const alcance = curve(ph, [[0, 0], [0.35, 1], [0.6, 1], [1, 0.55]]);
      const gira = curve(ph, [[0.35, 0], [0.5, 1], [0.6, 1]]);
      return { armR: R(-75 * alcance, 0, -10 * alcance), forearmR: R(-15 * alcance), handR: R(0, 50 * gira, 0), chest: R(0, 8 * alcance, 0), head: R(0, 6 * alcance, 0), spine: R(4 * alcance, 0, 0) };
    },
  },
  saw: {
    description: 'Serrar (vai e vem do braço direito à frente, corpo inclinado). Combine com o item "hammer" trocado por serrote, ou sem item.',
    loop: true, duration: 0.6, affects: ['arms', 'torso', 'head'], params: {},
    pose(ph) { const s = Math.sin(ph * TAU); return { armR: R(-55 + 18 * s, 0, -6), forearmR: R(-40 - 22 * s), armL: R(-48, 0, 10), forearmL: R(-55), spine: R(16, 0, 0), head: R(18, 0, 0) }; },
  },
  drill: {
    description: 'Usar furadeira/ferramenta: braços firmes à frente com uma leve vibração.',
    loop: true, duration: 0.25, affects: ['arms', 'torso', 'head'], params: {},
    pose(ph) { const v = Math.sin(ph * TAU) * 1.5; return { armR: R(-80 + v, 0, -4), forearmR: R(-20), armL: R(-70, 0, 14 + v), forearmL: R(-45), spine: R(6, 0, 0), head: R(6, 0, 0) }; },
  },
  eat: {
    description: 'Comer: leva a mão à boca e mastiga (combine com "sit" à mesa).',
    loop: true, duration: 2.2, affects: ['armR', 'head', 'face'], params: {},
    pose(ph, t) {
      const leva = curve(ph, [[0, 0], [0.25, 1], [0.4, 1], [0.6, 0], [1, 0]]);
      return { armR: R(-40 - 45 * leva, 0, -6), forearmR: R(-60 - 70 * leva), head: R(6 - 8 * leva, 0, 0), face: { smile: 0.3, mouthOpen: leva > 0.8 ? 0.4 : 0.1 + 0.12 * Math.abs(Math.sin(t * 9)) } };
    },
  },
  sweep: {
    description: 'Varrer o chão (vassoura imaginária ou item "rolo"): braços baixos indo de um lado ao outro.',
    loop: true, duration: 1.2, affects: ['arms', 'torso', 'head'], params: {},
    pose(ph) { const s = Math.sin(ph * TAU); return { armR: R(-40, 0, -10 + 20 * s), armL: R(-55, 0, 10 + 20 * s), forearmR: R(-20), forearmL: R(-30), spine: R(18, 12 * s, 0), head: R(16, 0, 0) }; },
  },
  browse: {
    description: 'Olhar a prateleira e pegar um produto (supermercado, biblioteca).',
    loop: true, duration: 3, affects: ['armR', 'head', 'torso'], params: {},
    pose(ph) {
      const pega = curve(ph, [[0, 0], [0.4, 0], [0.55, 1], [0.7, 1], [0.85, 0]]);
      const olha = Math.sin(ph * TAU) * 20;
      return { head: R(-6 + 10 * pega, olha * (1 - pega), 0), armR: R(-70 * pega, 0, -8), forearmR: R(-25 * pega), chest: R(0, olha * 0.3, 0) };
    },
  },
  sit_type: {
    description: 'Sentado digitando no computador (escritório, escola, programação).',
    loop: true, duration: 0.5, affects: ['torso', 'head', 'arms', 'legs'], grounded: false,
    params: { seatHeight: { default: 0.34, description: 'Altura do assento' } },
    pose(ph, t, p) {
      const a = Math.sin(ph * TAU);
      return { legL: R(-90, 0, 3), legR: R(-90, 0, -3), shinL: R(90), shinR: R(90), armL: R(-38, 0, -16), armR: R(-38, 0, 16), forearmL: R(-62 + 8 * a, -10, 0), forearmR: R(-62 - 8 * a, 10, 0), handL: R(10 + 10 * a), handR: R(10 - 10 * a), head: R(10, Math.sin(t * 0.7) * 6, 0), hipsPos: R(0, p.seatHeight + 0.045 - HIP_HEIGHT, 0) };
    },
  },
  sit_talk: {
    description: 'Sentado conversando (gesticula com uma mão, boca falando).',
    loop: true, duration: 2, affects: ['torso', 'head', 'arms', 'legs', 'face'], grounded: false,
    params: { seatHeight: { default: 0.34, description: 'Altura do assento' } },
    pose(ph, t, p) {
      const g = Math.sin(ph * TAU);
      return { legL: R(-90, 0, 3), legR: R(-90, 0, -3), shinL: R(90), shinR: R(90), armL: R(-25, 0, -6), forearmL: R(-70), armR: R(-45 + 12 * g, 0, -10), forearmR: R(-70 + 15 * g), head: R(0, 10 * Math.sin(ph * TAU * 0.5), 0), hipsPos: R(0, p.seatHeight + 0.045 - HIP_HEIGHT, 0), face: { smile: 0.4, mouthOpen: speechMouth(t) } };
    },
  },
  sit_eat: {
    description: 'Sentado à mesa comendo (restaurante, refeitório).',
    loop: true, duration: 2.2, affects: ['torso', 'head', 'arms', 'legs', 'face'], grounded: false,
    params: { seatHeight: { default: 0.34, description: 'Altura do assento' } },
    pose(ph, t, p) {
      const leva = curve(ph, [[0, 0], [0.25, 1], [0.4, 1], [0.6, 0], [1, 0]]);
      return { legL: R(-90, 0, 3), legR: R(-90, 0, -3), shinL: R(90), shinR: R(90), armL: R(-45, 0, -8), forearmL: R(-75), armR: R(-45 - 40 * leva, 0, -6), forearmR: R(-75 - 60 * leva), head: R(8 - 8 * leva, 0, 0), hipsPos: R(0, p.seatHeight + 0.045 - HIP_HEIGHT, 0), face: { smile: 0.3, mouthOpen: 0.1 + 0.12 * Math.abs(Math.sin(t * 9)) } };
    },
  },
  play: {
    description: 'Criança brincando: pulinhos e braços para cima (parque, recreio).',
    loop: true, duration: 0.9, affects: ['torso', 'head', 'arms', 'legs', 'face'], params: {},
    pose(ph) { const s = Math.abs(Math.sin(ph * Math.PI)); return { armL: R(-150 * s, 0, 10), armR: R(-150 * s, 0, -10), legL: R(-12 * s), legR: R(-12 * s), shinL: R(24 * s), shinR: R(24 * s), hipsPos: R(0, 0.12 * s, 0), face: { smile: 1, mouthOpen: 0.4 } }; },
  },
};

export const INFO_V4 = registrarClipsV4(CLIPS, { R, curve, smooth, clamp01, scalePose, gait, speechMouth, EXPRESSIONS, HIP_HEIGHT });
registrarClipsV5(CLIPS, { R, smooth, clamp01, scalePose }); // V5: apontar, mexer em partes, apresentador, corpo
registrarClipsV7(CLIPS, { R, smooth, clamp01, scalePose, HIP_HEIGHT }); // V7: reações (choque, afundar, cair, ser lançado...)
export const CLIP_NAMES = Object.keys(CLIPS);

// ---- calibração automática da velocidade de caminhada (pés não patinam) ----
// Durante o apoio, o tornozelo recua em relação ao quadril na velocidade do deslocamento.
function legReach(p, s) {
  const t = rad(-(p['leg' + s]?.[0] ?? 0));
  const k = rad(p['shin' + s]?.[0] ?? 0);
  const a2 = t - k;
  return {
    y: DIMS.thigh * Math.cos(t) + DIMS.shin * Math.cos(a2) + DIMS.foot,
    z: DIMS.thigh * Math.sin(t) + DIMS.shin * Math.sin(a2),
  };
}

export { legReach };

// Peso do pé ESQUERDO como pé de apoio (1 = esquerdo no chão, 0 = direito). Na marcha, o esquerdo
// apoia enquanto recua (ph 0.25..0.75). A troca acontece quando as duas pernas estão esticadas e
// simétricas, então a altura do quadril não "pula".
const gaitStance = (ph) => clamp01(0.5 - 3 * Math.cos(ph * TAU));
const LOCO_V4 = CLIP_NAMES.filter((n) => CLIPS[n].locomocao && !CLIPS[n].combo);
for (const name of ['walk', 'run', 'push', 'carry', 'walk_dog', 'jog', 'walk_slow', 'stairs', ...LOCO_V4]) CLIPS[name].stanceWeight = gaitStance;

function calibrate(name, params = {}) {
  const clip = CLIPS[name];
  const N = 720;
  const p = { ...Object.fromEntries(Object.entries(clip.params).map(([k, v]) => [k, v.default])), ...params };
  let sum = 0;
  let prev = null;
  for (let i = 0; i <= N; i++) {
    const ph = (i / N) % 1;
    const pose = clip.pose(ph, ph * clip.duration, p);
    const leg = clip.stanceWeight(ph) >= 0.5 ? 'L' : 'R';
    const z = legReach(pose, leg).z;
    if (prev && prev.leg === leg) sum += -(z - prev.z); // quanto o pé de apoio recua em relação ao quadril
    prev = { leg, z };
  }
  return sum / clip.duration; // metros por ciclo / duração do ciclo
}

for (const name of ['walk', 'run', 'push', 'walk_dog', 'jog', 'walk_slow', 'stairs']) CLIPS[name].metersPerSecond = +calibrate(name).toFixed(3);
// carry anda como walk quando walking=1
CLIPS.carry.metersPerSecond = CLIPS.walk.metersPerSecond;
// V4: locomoções novas e combinações (herdam apoio e velocidade da base)
for (const name of LOCO_V4) CLIPS[name].metersPerSecond = +Math.abs(calibrate(name)).toFixed(3);
for (const [nome, base] of Object.entries(INFO_V4.basesCombos)) { if (CLIPS[base].stanceWeight) CLIPS[nome].stanceWeight = CLIPS[base].stanceWeight; if (CLIPS[base].metersPerSecond) CLIPS[nome].metersPerSecond = CLIPS[base].metersPerSecond; }
