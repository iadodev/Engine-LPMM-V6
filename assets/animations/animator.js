// Animador: transforma clips em poses e aplica no personagem.
//
// Uso mais simples (um clip):      playClip(personagem, 'walk', t)
// Uso com roteiro (vários clips):  animate(personagem, camadas, t)   // ver evaluateTimeline
//
// Tudo é função do tempo `t` (segundos) — nenhum relógio interno — então dá para renderizar
// qualquer frame, em qualquer ordem, sem tremer (necessário para gerar vídeo frame a frame).

import * as THREE from 'three';
import { JOINTS, GROUPS, HIP_HEIGHT, DIMS } from '../characters/skeleton.js';
import { applyFaceState, FACE_DEFAULT } from '../characters/makeCharacter.js';
import { CLIPS, EXPRESSIONS, legReach } from './clips.js';

const rad = THREE.MathUtils.degToRad;
const smooth = (x) => x * x * (3 - 2 * x);
const clamp01 = (x) => Math.min(1, Math.max(0, x));

// ---------- poses ----------

// Espelha esquerda/direita (troca L↔R e inverte giros em y/z).
export function mirrorPose(pose) {
  const out = {};
  for (const [key, v] of Object.entries(pose)) {
    if (key === 'face') { out.face = { ...v, look: v.look ? [-v.look[0], v.look[1]] : undefined }; if (!v.look) delete out.face.look; continue; }
    if (key === 'hipsPos') { out.hipsPos = [-v[0], v[1], v[2]]; continue; }
    const swapped = key.endsWith('L') ? key.slice(0, -1) + 'R' : key.endsWith('R') ? key.slice(0, -1) + 'L' : key;
    out[swapped] = [v[0], -v[1], -v[2]];
  }
  return out;
}

function expandMask(mask) {
  const keys = new Set();
  for (const m of mask) (GROUPS[m] || [m]).forEach((k) => keys.add(k));
  return keys;
}

function maskPose(pose, mask) {
  if (!mask) return pose;
  const allowed = expandMask(mask);
  const out = {};
  for (const [k, v] of Object.entries(pose)) if (allowed.has(k)) out[k] = v;
  return out;
}

const lerp = (a, b, k) => a + (b - a) * k;
const lerpArr = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

function blendFace(a = {}, b = {}, k) {
  const A = { ...FACE_DEFAULT, ...a };
  const B = { ...FACE_DEFAULT, ...b };
  return {
    eyeOpen: lerp(A.eyeOpen, B.eyeOpen, k), browRaise: lerp(A.browRaise, B.browRaise, k),
    browTilt: lerp(A.browTilt, B.browTilt, k), smile: lerp(A.smile, B.smile, k),
    mouthOpen: lerp(A.mouthOpen, B.mouthOpen, k), mouthWide: lerp(A.mouthWide ?? 1, B.mouthWide ?? 1, k), look: lerpArr(A.look, B.look, k),
    browL: lerp(A.browL, B.browL, k), browR: lerp(A.browR, B.browR, k), eyeL: lerp(A.eyeL, B.eyeL, k), eyeR: lerp(A.eyeR, B.eyeR, k),
    mouthSide: lerp(A.mouthSide, B.mouthSide, k), blush: lerp(A.blush, B.blush, k), sweat: lerp(A.sweat, B.sweat, k), tears: lerp(A.tears, B.tears, k),
  };
}

// Mistura a pose `a` (k=0) com a pose `b` (k=1). Juntas ausentes contam como repouso.
export function blendPoses(a, b, k) {
  const out = {};
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (key === 'face') out.face = blendFace(a.face, b.face, k);
    else out[key] = lerpArr(a[key] || [0, 0, 0], b[key] || [0, 0, 0], k);
  }
  return out;
}

// Sobrepõe `over` em `base` com peso w (só as chaves presentes em `over`).
export function overlayPose(base, over, w = 1) {
  if (w <= 0) return base;
  const out = { ...base };
  for (const [key, v] of Object.entries(over)) {
    // V4: rosto "parcial" (emoção por cima da fala) só troca os campos que trouxe — a boca da fala continua
    if (key === 'face' && v.parcial) { const f = { ...(base.face || {}) }; for (const [k, x] of Object.entries(v)) { if (k === 'parcial') continue; const b0 = f[k] ?? FACE_DEFAULT[k]; f[k] = Array.isArray(x) ? lerpArr(b0 || [0, 0], x, w) : lerp(b0 ?? 0, x, w); } out.face = f; continue; }
    if (key === 'face') out.face = blendFace(base.face, v, w);
    else out[key] = w >= 1 ? v : lerpArr(base[key] || [0, 0, 0], v, w);
  }
  return out;
}

// ---------- amostragem de um clip ----------

function defaultsOf(clip) {
  return Object.fromEntries(Object.entries(clip.params || {}).map(([k, v]) => [k, v.default]));
}

// Distância que o quadril precisa descer para o pé de apoio tocar o chão (somente plano sagital).
// Com `wL` (peso do pé esquerdo como apoio, vindo do clip) usa o pé de apoio da fase; sem ele, o pé mais baixo.
function groundOffset(pose, wL) {
  const L = legReach(pose, 'L').y;
  const R = legReach(pose, 'R').y;
  const reach = wL === undefined ? Math.max(L, R) : wL * L + (1 - wL) * R;
  return reach - (DIMS.thigh + DIMS.shin + DIMS.foot);
}

// Amostra um clip no tempo local t (segundos). Devolve uma pose esparsa e já "finalizada"
// (pés retos no chão, quadril na altura certa, espelhamento e expressão aplicados).
export function sampleClip(name, t, params = {}) {
  const clip = CLIPS[name];
  if (!clip) throw new Error(`Clip desconhecido: "${name}". Opções: ${Object.keys(CLIPS).join(', ')}`);
  const p = { ...defaultsOf(clip), ...params };
  const ph = clip.loop ? (((t / clip.duration) % 1) + 1) % 1 : clamp01(t / clip.duration);
  let pose = clip.pose(ph, t, p);
  if (p.side === 'L' && clip.mirrorable) pose = mirrorPose(pose);

  const hasLegs = pose.legL || pose.legR || pose.shinL || pose.shinR;
  if (hasLegs) {
    for (const s of ['L', 'R']) {
      if (pose['foot' + s]) continue;
      const lx = pose['leg' + s]?.[0] ?? 0;
      const sx = pose['shin' + s]?.[0] ?? 0;
      pose['foot' + s] = [-(lx + sx), 0, 0]; // pé sempre paralelo ao chão
    }
    if (clip.grounded !== false) {
      const g = groundOffset(pose, clip.stanceWeight?.(ph));
      const hp = pose.hipsPos || [0, 0, 0];
      pose.hipsPos = [hp[0], hp[1] + g, hp[2]];
    }
  }
  if (p.expression) {
    const boca = p.lipsyncV4 && pose.face ? { mouthOpen: pose.face.mouthOpen, mouthWide: pose.face.mouthWide } : null;
    pose.face = { ...(pose.face || {}), ...(EXPRESSIONS[p.expression] || {}), ...(boca || {}) };
  }
  return pose;
}

// Velocidade (m/s no mundo) para mover o personagem enquanto toca walk/run/push/carry, sem patinar.
export function moveSpeed(character, clipName, params = {}) {
  const clip = CLIPS[clipName];
  const base = clip.metersPerSecond;
  if (!base) throw new Error(`O clip "${clipName}" não tem velocidade de deslocamento.`);
  const factor = clipName === 'carry' ? (params.walking ?? 1) : 1;
  return base * (params.speed ?? 1) * factor * character.heightScale;
}

// ---------- aplicar no personagem ----------

export function blinkFactor(t, seed = 0) {
  const period = 3.4;
  const ph = (t + seed * period * 1.7) % period;
  const dur = 0.16;
  return ph < dur ? 1 - Math.sin((ph / dur) * Math.PI) : 1;
}

// Aplica uma pose (de sampleClip/evaluateTimeline) ao personagem. Sempre parte do repouso.
export function applyPose(character, pose, { t = 0, blink = true } = {}) {
  for (const name of JOINTS) {
    const j = character.joints[name];
    const rest = character.rest[name] || [0, 0, 0];
    const r = pose[name] || [0, 0, 0];
    j.rotation.set(rest[0] + rad(r[0]), rest[1] + rad(r[1]), rest[2] + rad(r[2]));
  }
  const hp = pose.hipsPos || [0, 0, 0];
  character.joints.hips.position.set(hp[0], HIP_HEIGHT + hp[1], hp[2]);
  const face = { ...(pose.face || {}) };
  if (blink) face.eyeOpen = (face.eyeOpen ?? 1) * blinkFactor(t, character.seed);
  applyFaceState(character, face);
}

// Atalho: toca UM clip.  opts: { params, speed = 1, mask, expression, blink }
export function playClip(character, name, t, opts = {}) {
  const params = { ...(opts.params || {}), ...(opts.expression ? { expression: opts.expression } : {}) };
  const pose = maskPose(sampleClip(name, t * (opts.speed ?? 1), params), opts.mask);
  applyPose(character, pose, { t, blink: opts.blink });
  return pose;
}

// ---------- linha do tempo ----------
// `camadas` é uma lista de camadas; cada camada é uma lista de segmentos ordenados por início:
//   { clip, start, end?, speed?, params?, fade?, mask?, expression? }
// A camada 0 é o corpo base (se nada estiver ativo, o personagem fica em "idle").
// Camadas seguintes sobrepõem SÓ as juntas/grupos do clip (use `mask` para limitar, ex.: ['head','face']).
// Entre segmentos seguidos da mesma camada há transição suave de `fade` segundos (padrão 0.3).
//
//   animate(boneco, [
//     [ { clip: 'walk', start: 0, end: 3 }, { clip: 'point', start: 3, end: 5, params: { dir: 'up' } } ],
//     [ { clip: 'talk', start: 1, end: 5, mask: ['head', 'face'] } ],
//   ], t);

// Tempo local do clip no segmento. V6: segmento com `passo` ({ dist(t), mps, raiz(t, alvo) }, só a cena V6 põe)
// anda pela distância percorrida no trajeto (fase = distância / passo): parado = ciclo parado, acelerou = passo acelera.
export function tempoLocal(seg, t) {
  const tt = Math.min(t, seg.end ?? t);
  return seg.passo ? seg.passo.dist(tt) / seg.passo.mps : (tt - seg.start) * (seg.speed ?? 1);
}

function segmentPose(seg, t) {
  const params = { ...(seg.params || {}), ...(seg.expression ? { expression: seg.expression } : {}) };
  return maskPose(sampleClip(seg.clip, tempoLocal(seg, t), params), seg.mask);
}

function evaluateLayer(layer, t) {
  let idx = -1;
  for (let i = 0; i < layer.length; i++) {
    const s = layer[i];
    if (t >= s.start && (s.end === undefined || t < s.end)) idx = i;
  }
  if (idx < 0) return null;
  const seg = layer[idx];
  const fade = seg.fade ?? 0.3;
  let pose = segmentPose(seg, t);
  let weight = 1;
  const prev = layer[idx - 1];
  const age = t - seg.start;
  if (prev && prev.end !== undefined && prev.end >= seg.start - 1e-6 && age < fade) {
    pose = blendPoses(segmentPose(prev, t), pose, smooth(age / fade));
  } else if (!prev && age < fade) {
    weight = smooth(age / fade);
  }
  const next = layer[idx + 1];
  if (seg.end !== undefined && !(next && next.start <= seg.end + 1e-6)) {
    const left = seg.end - t;
    if (left < fade) weight *= smooth(left / fade);
  }
  return { pose, weight, seg };
}

export function evaluateTimeline(character, layers, t, base = null) {
  let pose = sampleClip('idle', t);
  layers.forEach((layer, i) => {
    const r = evaluateLayer(layer, t);
    if (!r) return;
    if (i === 0 && base) { base.seg = r.seg; base.peso = r.weight; }
    pose = overlayPose(pose, r.pose, i === 0 ? r.weight : r.weight);
  });
  return pose;
}

// ---------- V6: pé de apoio cravado no chão (IK de 2 ossos) ----------
// Cada passo crava o tornozelo onde ele estaria no meio do apoio (pose pura do clip + raiz do trajeto naquele
// instante). Tudo sai de t: nada fica guardado entre quadros. Fora do apoio a perna é a do clip, só que o
// tornozelo nunca desce abaixo do chão (o pé que vai pousar não afunda nem "patina" para a frente).
const MEIO_APOIO = { L: 0.5, R: 0 }; // gaitStance: o esquerdo apoia na fase 0,25..0,75 e o direito na 0,75..1,25
const MEIA_JANELA = 0.25;
const ENTRA_SAI = 0.1; // fase para cravar/soltar o pé (no fim do balanço e no começo da subida)
const _E = new THREE.Euler();
const _Qh = new THREE.Quaternion();
const _Q = new THREE.Quaternion();
const _V = new THREE.Vector3();
const _A = new THREE.Vector3();
const _B = new THREE.Vector3();
const _H = new THREE.Vector3();
const _C = new THREE.Vector3();
const FOLGA_MAX = 0.06; // m (esqueleto): altura máxima do arco de pouso/saída do pé
const FOLGA_K = 0.35; // altura do arco por metro de distância até o ponto de apoio
const _MI = new THREE.Matrix4();
const _raizMeio = new THREE.Object3D();
const ang = (pose, rest, k) => { const p = pose[k] || [0, 0, 0]; const r = rest[k] || [0, 0, 0]; return [r[0] + rad(p[0]), r[1] + rad(p[1]), r[2] + rad(p[2])]; };

// quadril (centro e giro) e tornozelo do lado s, em metros do esqueleto (espaço da raiz, sem a escala)
function quadril(pose, rest, s) {
  const hp = pose.hipsPos || [0, 0, 0];
  _Qh.setFromEuler(_E.set(...ang(pose, rest, 'hips'), 'YXZ'));
  return _H.set(s === 'L' ? DIMS.hipHalf : -DIMS.hipHalf, 0, 0).applyQuaternion(_Qh).add(_V.set(hp[0], HIP_HEIGHT + hp[1], hp[2]));
}
function tornozelo(pose, rest, s, out) {
  out.set(0, -DIMS.shin, 0).applyQuaternion(_Q.setFromEuler(_E.set(...ang(pose, rest, 'shin' + s))));
  out.y -= DIMS.thigh;
  out.applyQuaternion(_Q.setFromEuler(_E.set(...ang(pose, rest, 'leg' + s)))).applyQuaternion(_Qh.setFromEuler(_E.set(...ang(pose, rest, 'hips'), 'YXZ')));
  return out.add(quadril(pose, rest, s));
}

// perna s alcança o alvo (espaço da raiz): joelho pela lei dos cossenos, abertura (z) e passo (x) da coxa. Pé reto.
function alcancar(pose, rest, s, alvo) {
  const a = DIMS.thigh; const b = DIMS.shin;
  const H = quadril(pose, rest, s); // deixa _Qh com o giro do quadril
  const D = _A.copy(alvo).sub(H).applyQuaternion(_Q.copy(_Qh).invert());
  const d = Math.min(a + b - 1e-4, Math.max(Math.abs(a - b) + 0.02, D.length()));
  const joelho = Math.acos(Math.min(1, Math.max(-1, (d * d - a * a - b * b) / (2 * a * b))));
  const cy = -a - b * Math.cos(joelho); const cz = -b * Math.sin(joelho);
  const abre = Math.asin(Math.min(1, Math.max(-1, D.x / -cy)));
  const passo = Math.atan2(D.z, D.y) - Math.atan2(cz, Math.cos(abre) * cy);
  const r = (k, v) => (v - (rest[k]?.[0] ?? 0)) / rad(1);
  const lx = r('leg' + s, passo); const sx = r('shin' + s, joelho); const lz = (abre - (rest['leg' + s]?.[2] ?? 0)) / rad(1);
  pose['leg' + s] = [lx, 0, lz];
  pose['shin' + s] = [sx, 0, 0];
  pose['foot' + s] = [-(lx + sx), 0, -lz];
}

// instante em que o trajeto atinge a distância `alvo` (busca binária: a distância só cresce dentro do segmento)
function instanteDaDistancia(seg, alvo) {
  let lo = seg.start; let hi = seg.end ?? seg.start;
  if (seg.passo.dist(lo) >= alvo) return lo;
  if (seg.passo.dist(hi) <= alvo) return hi;
  for (let k = 0; k < 28; k++) { const m = (lo + hi) / 2; if (seg.passo.dist(m) < alvo) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

function pesNoChao(character, pose, seg, peso, t) {
  const clip = CLIPS[seg.clip];
  if (!clip?.stanceWeight || !(peso > 0)) return;
  const { rest, root } = character;
  const ciclo = tempoLocal(seg, t) / clip.duration; // fase "desenrolada" (conta os ciclos)
  root.updateMatrix();
  _MI.copy(root.matrix).invert();
  for (const s of ['L', 'R']) {
    const meio = Math.round(ciclo - MEIO_APOIO[s]) + MEIO_APOIO[s];
    const dist = Math.abs(ciclo - meio);
    const w = peso * (dist <= MEIA_JANELA ? 1 : 1 - smooth(clamp01((dist - MEIA_JANELA) / ENTRA_SAI)));
    const alvo = tornozelo(pose, rest, s, _B);
    if (w <= 0 && alvo.y >= DIMS.foot + FOLGA_MAX) continue; // pé lá em cima no balanço: fica a perna do clip
    // onde o tornozelo fica cravado: pose pura do clip no meio do apoio, com a raiz daquele instante
    const tm = instanteDaDistancia(seg, meio * clip.duration * seg.passo.mps);
    seg.passo.raiz(tm, _raizMeio);
    _raizMeio.scale.copy(root.scale);
    _raizMeio.updateMatrix();
    const cravado = tornozelo(sampleClip(seg.clip, meio * clip.duration, seg.params || {}), rest, s, _C)
      .applyMatrix4(_raizMeio.matrix).applyMatrix4(_MI);
    alvo.lerp(cravado, w);
    // longe do ponto de apoio o pé não encosta no chão: desce em arco até ele (sem varrer o chão ao pousar)
    // e sobe antes de sair dele (sem arrastar a ponta)
    const folga = Math.min(FOLGA_MAX, FOLGA_K * Math.hypot(alvo.x - cravado.x, alvo.z - cravado.z));
    alvo.y = Math.max(alvo.y, DIMS.foot + folga);
    alcancar(pose, rest, s, alvo);
  }
}

export function animate(character, layers, t, opts = {}) {
  const base = {};
  const pose = evaluateTimeline(character, layers, t, base);
  if (base.seg?.passo) pesNoChao(character, pose, base.seg, base.peso, t);
  applyPose(character, pose, { t, blink: opts.blink });
  return pose;
}
