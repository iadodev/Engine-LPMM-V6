// V5 inspetor: confere o quadro que renderAt(t) acabou de desenhar pela GEOMETRIA (projeção 3D e caixas), sem a IA
// precisar abrir imagem. Usado pelo `render --conferir` (e pelo `video`). Cada problema: { tipo, msg, conserto? };
// o conserto é mecânico e só o `--corrigir` o aplica no storyboard (tools/render.mjs).
//   principal   o objeto principal fora do quadro ou cortado (plano geral)
//   costas      quem fala fora do quadro ou de costas/de lado para a câmera
//   legenda     texto/elemento por cima da legenda que está aparecendo
//   flutua      objeto no ar sem nada embaixo, do lado ou em cima (parede, teto, mesa contam como apoio)
//   atravessa   objeto enfiado no chão
//   camera      câmera dentro de um objeto
//   parada      nada se mexe na cena (mesma câmera em dois instantes → imagem quase igual)
//   citado      a fala cita um objeto que o kit tem e ele não está na cena

import * as THREE from 'three';
import { SCENERY, makeScenery, sceneryBox } from '../assets/index.js';
import { objetosDoTexto } from './diretor.js';
import { normalizarBuraco } from './terreno.js';

const VOA = /aviao|balao|helicoptero|drone|nuvem|passaro|pipa|foguete|satelite|planeta|abelha|borboleta|morcego|ovni|dirigivel|meteoro|asteroide|bolha|estrela|gaivota|pombo|aguia|nave|paraquedas|zepelim|fantasma|mosquito|mosca|^sol$|^lua$/;
const B = new THREE.Box3();
const V = new THREE.Vector3();
const RC = new THREE.Raycaster();
const visivel = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
const dentroDe = (o, raiz) => { for (let p = o; p; p = p.parent) if (p === raiz) return true; return false; };
// caixa só do que está visível (Box3.setFromObject cai em algumas malhas fundidas; instâncias contam inteiras)
const BB = new THREE.Box3();
// local: caixa no referencial do próprio objeto (girado, a caixa do mundo incha e o "cortado" erra)
const INV = new THREE.Matrix4(); const MM = new THREE.Matrix4();
function caixa(obj, box = B, local = false) {
  box.makeEmpty();
  obj.updateWorldMatrix(true, true);
  if (local) INV.copy(obj.matrixWorld).invert();
  // peças instanciadas (lotes) ficam invisíveis no lugar original e são desenhadas pelo lote: contam como visíveis
  const andar = (m) => { if (m.visible || m.userData.lote) { medir(m); for (const f of m.children) andar(f); } };
  const medir = (m) => {
    if (!m.isMesh || !m.geometry?.attributes?.position) return;
    try {
      if (m.isInstancedMesh) { if (!m.boundingBox) m.computeBoundingBox(); BB.copy(m.boundingBox); } else { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); BB.copy(m.geometry.boundingBox); }
      if (!BB.isEmpty()) box.union(BB.applyMatrix4(local ? MM.multiplyMatrices(INV, m.matrixWorld) : m.matrixWorld));
    } catch { /* malha sem caixa: ignora */ }
  };
  andar(obj);
  return box;
}
const curto = (s) => { const x = String(s || '').replace(/\s+/g, ' ').trim(); return x.length > 28 ? `${x.slice(0, 27)}…` : x; };

// caixa 3D → retângulo na tela (só os cantos na frente da câmera)
function naTela(box, camera, W, H, mat = null) {
  let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity; let frente = 0;
  for (let i = 0; i < 8; i++) {
    V.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z);
    if (mat) V.applyMatrix4(mat);
    if (V.clone().applyMatrix4(camera.matrixWorldInverse).z > -camera.near) continue;
    frente++;
    V.project(camera);
    const x = ((V.x + 1) / 2) * W; const y = ((1 - V.y) / 2) * H;
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  return frente ? { x0, y0, x1, y1, frente } : null;
}

// algo encosta no objeto (chão/mesa embaixo, parede do lado, teto em cima)? Raios curtos contra o resto da cena.
function apoiado(ent, box, scene) {
  const c = box.getCenter(new THREE.Vector3());
  const s = box.getSize(new THREE.Vector3());
  const raios = [
    [new THREE.Vector3(c.x, box.min.y + 0.05, c.z), new THREE.Vector3(0, -1, 0), 0.35],
    [new THREE.Vector3(c.x, box.max.y - 0.05, c.z), new THREE.Vector3(0, 1, 0), 0.35],
    [c, new THREE.Vector3(1, 0, 0), s.x / 2 + 0.2], [c, new THREE.Vector3(-1, 0, 0), s.x / 2 + 0.2],
    [c, new THREE.Vector3(0, 0, 1), s.z / 2 + 0.2], [c, new THREE.Vector3(0, 0, -1), s.z / 2 + 0.2],
  ];
  const alvos = [];
  scene.traverseVisible((m) => { if (m.isMesh && !dentroDe(m, ent.holder)) alvos.push(m); });
  const hits = [];
  for (const [o, d, far] of raios) {
    RC.set(o, d); RC.far = far;
    for (const m of alvos) {
      hits.length = 0;
      try { m.raycast(RC, hits); } catch { continue; } // malha especial sem raio: ignora
      if (hits.length) return true;
    }
  }
  return false;
}

const TAM = new Map();
function tamanhoAsset(a) {
  if (!TAM.has(a)) { try { const s = sceneryBox(makeScenery(a)).getSize(new THREE.Vector3()); TAM.set(a, Math.max(s.x, s.y, s.z)); } catch { TAM.set(a, 0); } }
  return TAM.get(a);
}

export function inspecionar({ cena, camera, scene, W, H, t }) {
  const P = [];
  const d = cena.def;
  const ents = Object.values(cena.ents).filter((e) => visivel(e.holder));
  const cam = d.camera && typeof d.camera === 'object' && !Array.isArray(d.camera) ? d.camera : null;
  // V6.1: dentro do buraco o chão é o fundo dele
  const buraco = (cena.ctx?.versao ?? 0) >= 6 && cena.ctx.ambienteDe ? normalizarBuraco(cena.ctx.ambienteDe(d).buraco) : null;
  const pisoEm = (b) => { const x = (b.min.x + b.max.x) / 2; const z = (b.min.z + b.max.z) / 2; return buraco && x > buraco.x0 && x < buraco.x1 && z > buraco.z0 && z < buraco.z1 ? -buraco.profundidade : 0; };

  // transição contínua: a câmera ainda desliza da cena anterior, o enquadramento não vale
  const deslizando = d.transicao === 'continua' && t - d.inicio < (d.transicaoDur ?? 0.9);

  // 1. principal no quadro e inteiro
  const idP = d.foco || (typeof cam?.alvo === 'string' ? cam.alvo : null) || (!d.camera ? Object.keys(cena.ents)[0] : null);
  const pe = cena.ents[idP];
  if (pe && visivel(pe.holder) && !deslizando) {
    caixa(pe.holder, B, true);
    const s = B.isEmpty() ? null : naTela(B, camera, W, H, pe.holder.matrixWorld);
    const conserto = { tipo: 'camera_geral', alvo: idP };
    if (!s) P.push({ tipo: 'principal', msg: `"${idP}" (principal) está atrás da câmera → "camera": "geral:${idP}".`, conserto });
    else {
      const w = s.x1 - s.x0; const h = s.y1 - s.y0;
      const ix = Math.max(0, Math.min(s.x1, W) - Math.max(s.x0, 0)); const iy = Math.max(0, Math.min(s.y1, H) - Math.max(s.y0, 0));
      const frac = (ix * iy) / Math.max(1, w * h);
      const cx = (s.x0 + s.x1) / 2; const cy = (s.y0 + s.y1) / 2;
      const perto = ['close', 'detalhe', 'medio'].includes(cam?.plano) || s.frente < 8 || (w > W * 0.98 && h > H * 0.9);
      if (cx < 0 || cx > W || cy < 0 || cy > H || frac < 0.08) P.push({ tipo: 'principal', msg: `"${idP}" (principal) está fora do quadro → "camera": "geral:${idP}".`, conserto });
      else if (pe.tipo === 'objeto' && !perto && frac < 0.7) P.push({ tipo: 'principal', msg: `"${idP}" (principal) aparece cortado (${Math.round(frac * 100)}% no quadro) → "camera": "geral:${idP}".`, conserto });
    }
  }

  // 2. quem fala: no quadro e de frente
  for (const e of ents) {
    if (e.tipo !== 'personagem' || !e.camadas?.some((c) => c.some((sg) => sg.fala && sg.start <= t && t < sg.end))) continue;
    const cabeca = (e.ch.joints?.head || e.holder).getWorldPosition(new THREE.Vector3());
    const pv = cabeca.clone().applyMatrix4(camera.matrixWorldInverse);
    const pt = cabeca.clone().project(camera);
    const x = ((pt.x + 1) / 2) * W; const y = ((1 - pt.y) / 2) * H;
    if (pv.z > -camera.near || x < 0 || x > W || y < 0 || y > H) {
      // câmera escrita à mão mirando outra coisa = narração em off (escolha); só acusa câmera automática ou que mira quem fala
      const mira = !d.camera || cam?.alvo === e.id || d.foco === e.id || (typeof d.camera === 'string' && d.camera.endsWith(`:${e.id}`));
      if (mira && !deslizando && !P.some((q) => q.conserto?.alvo === e.id)) P.push({ tipo: 'costas', msg: `"${e.id}" fala fora do quadro → "camera": "medio:${e.id}".`, conserto: { tipo: 'camera_medio', alvo: e.id } });
      continue;
    }
    const frente = e.holder.getWorldDirection(new THREE.Vector3()).setY(0).normalize();
    const praCam = camera.position.clone().sub(cabeca).setY(0).normalize();
    const dot = frente.dot(praCam);
    if (dot < 0.26) {
      const giro = Math.round((Math.atan2(praCam.x, praCam.z) * 180) / Math.PI / 5) * 5;
      const cd = d.camera; // câmera "enquadrar" nele com angulo: o angulo é relativo ao giro, então o conserto é o angulo
      if (cd && typeof cd === 'object' && (cd.tipo || 'enquadrar') === 'enquadrar' && cd.alvo === e.id && Math.abs(cd.angulo || 0) > 60) P.push({ tipo: 'costas', msg: `"${e.id}" fala de costas: a câmera está atrás dele ("angulo": ${cd.angulo}) → tire o "angulo".`, conserto: { tipo: 'camera_frente', alvo: e.id } });
      else P.push({ tipo: 'costas', msg: `"${e.id}" fala ${dot < -0.3 ? 'de costas' : 'de lado'} para a câmera → "giro": ${giro} (ou "olhaPara": "camera").`, conserto: { tipo: 'giro', alvo: e.id, giro } });
    }
  }

  // 3. texto por cima da legenda (só quando a legenda está na tela)
  const leg = document.getElementById('legenda');
  if (leg && leg.style.visibility === 'visible' && leg.textContent.trim()) {
    const rl = leg.getBoundingClientRect();
    for (const el of document.querySelectorAll('.texto, .elemento')) {
      if (el.classList.contains('vinheta') || el.classList.contains('divisoria') || getComputedStyle(el).display === 'none' || Number(getComputedStyle(el).opacity) < 0.05) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || (r.width > W * 0.9 && r.height > H * 0.5)) continue;
      const sob = Math.min(r.bottom, rl.bottom) - Math.max(r.top, rl.top);
      const lado = Math.min(r.right, rl.right) - Math.max(r.left, rl.left);
      if (sob > Math.min(r.height * 0.3, H * 0.02) && lado > 4) {
        const txt = curto(el.textContent);
        P.push({ tipo: 'legenda', msg: `${el.classList.contains('texto') ? 'texto' : 'elemento'} "${txt}" cobre a legenda → tire o "y"/"pos" (ou "y": 0.2).`, conserto: { tipo: 'texto_alto', texto: el.textContent.trim() } });
      }
    }
  }

  // 4–5. flutuando, atravessando o chão, câmera dentro de objeto
  for (const e of ents) {
    caixa(e.holder);
    if (B.isEmpty()) continue;
    const s = B.getSize(new THREE.Vector3());
    const dd = e.def;
    const especial = dd.dentro || dd.raiox || dd.corte || dd.explodir || dd.camadas || dd.lupa;
    if (!especial && Math.max(s.x, s.y, s.z) > 0.4 && B.clone().expandByScalar(-0.03 * Math.max(s.x, s.y, s.z)).containsPoint(camera.position)) {
      P.push({ tipo: 'camera', msg: `câmera dentro de "${e.id}" → afaste: "camera": "geral:${idP || e.id}" ou mude "angulo".`, conserto: { tipo: 'camera_angulo', alvo: idP || e.id } });
    }
    // V7: "noAr": true no asset (ex.: titulo_arco) ou no objeto do storyboard = fica no alto de propósito
    if (e.tipo !== 'objeto' || VOA.test(dd.asset) || SCENERY[dd.asset]?.noAr || dd.noAr || t < (dd.aparece ?? -Infinity) + 1.2) continue;
    if (cena.segurados?.some((sg) => sg.obj === e && sg.de <= t && t < sg.ate)) continue;
    if ((dd.movimentos || []).some((m) => m.de <= t && t < (m.ate ?? Infinity))) continue;
    if (B.min.y < pisoEm(B) - 0.35 && !SCENERY[dd.asset]?.enterrado && !dd.enterrado) P.push({ tipo: 'atravessa', msg: `"${e.id}" está enfiado ${(pisoEm(B) - B.min.y).toFixed(1)} m no chão → use "pos": [x, z].`, conserto: { tipo: 'chao', alvo: e.id } });
    else if (B.min.y > pisoEm(B) + 0.25 && !apoiado(e, B, scene)) P.push({ tipo: 'flutua', msg: `"${e.id}" flutua ${(B.min.y - pisoEm(B)).toFixed(1)} m acima do chão sem apoio → use "pos": [x, z].`, conserto: { tipo: 'chao', alvo: e.id } });
  }
  return P;
}

// cena parada: mesma câmera (a do instante A) em dois instantes; fração dos pixels que mudaram
const mini = (canvas) => {
  const c = document.createElement('canvas'); c.width = 72; c.height = 128;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(canvas, 0, 0, 72, 128);
  const d = g.getImageData(0, 0, 72, 128).data; const l = new Float32Array(72 * 128);
  for (let i = 0; i < l.length; i++) l[i] = 0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2];
  return l;
};
export function movimento({ renderAt, camera, palco }, tA, tB) {
  // nuvens andando sozinhas não contam como "algo acontecendo"
  const semNuvens = () => { const n = palco.scene?.getObjectByName('nuvens'); if (n) n.visible = false; palco.render(); };
  renderAt(tA); semNuvens();
  const p = camera.position.clone(); const q = camera.quaternion.clone(); const fov = camera.fov;
  const a = mini(palco.renderer.domElement);
  renderAt(tB);
  camera.position.copy(p); camera.quaternion.copy(q); camera.fov = fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  semNuvens();
  const b = mini(palco.renderer.domElement);
  let n = 0;
  for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 14) n++;
  return n / a.length;
}

// a fala da cena cita um objeto do kit que não está nela (prédio, montanha: o cenário mostra, não conta)
export function citadosAusentes(cena, palavras, scene) {
  const d = cena.def;
  const txt = palavras.filter((p) => p.inicio >= d.inicio - 0.05 && p.inicio < d.fim).map((p) => p.palavra).join(' ') || d.nota || '';
  // como o diretor: cena com objetos próprios foi escolha de quem escreveu; só acusa cena sem nenhum
  if (!txt || (d.objetos || []).length) return [];
  const tem = Object.values(cena.ents).map((e) => String(e.def.asset || e.def.preset || ''));
  scene?.traverseVisible((o) => { if (o.userData.scenery) tem.push(o.userData.scenery.id); }); // vida e cenário (carros da rua...)
  const sem = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const P = [];
  for (const a of objetosDoTexto(txt).slice(0, 2)) { // os 2 primeiros, como o diretor
    const raiz = sem(a.termo).split(' ')[0].slice(0, 5);
    if (tem.some((x) => x === a.asset || sem(x).includes(raiz)) || tamanhoAsset(a.asset) > 9) continue;
    P.push({ tipo: 'citado', msg: `a fala cita "${a.termo}" e não há ${a.asset} na cena → {"id": "${a.asset}", "asset": "${a.asset}"} (ou uma receita).` });
  }
  return P;
}
