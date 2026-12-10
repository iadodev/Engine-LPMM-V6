// Animais low-poly feitos por FAMÍLIAS (um construtor, vários bichos mudando só proporções e cores).
// Todos olham para +Z. As patas andam sozinhas quando o animal tem "movimentos" (como as rodas dos carros),
// e o rabo, a cabeça, as asas e as nadadeiras se mexem sozinhos (update).

import * as THREE from 'three';
import { register, bx, cyl, ball, mesh, rbox, sphere, cylinder } from './kit.js';

const TAU = Math.PI * 2;

function olhos(parent, x, y, z, r = 0.06, olhaFrente = true) {
  for (const s of [-1, 1]) {
    ball(parent, '#ffffff', r, s * x, y, z, [1, 1, 0.8], 1);
    ball(parent, '#151515', r * 0.55, s * x, y, z + r * (olhaFrente ? 0.55 : 0.3), [1, 1, 0.6], 1);
  }
}

// ---------- quadrúpedes ----------
// o: { L, H, W (corpo), perna, cor, barriga, cabeca:[w,h,d], focinho:{cor, tam:[w,h,d]}, pescoco, pescocoAng,
//      orelhas: pontuda|caida|redonda|vaca, chifres, cauda: fina|tufo|curta|enrolada|lã, juba, tromba, manchas: [cor], casco }
export function quadrupede(g, o, p) {
  const k = p.escala;
  const raiz = new THREE.Group();
  raiz.scale.setScalar(k);
  g.add(raiz);
  const { L, H, W, perna } = o;
  const yCorpo = perna + H / 2;
  bx(raiz, o.cor, W, H, L, 0, perna, 0, Math.min(W, H) * 0.3);
  if (o.barriga) bx(raiz, o.barriga, W * 0.8, H * 0.35, L * 0.7, 0, perna - 0.01, 0, 0.05);
  (o.manchas || []).forEach((c, i) => ball(raiz, c, H * 0.28, (i % 2 ? 1 : -1) * W * 0.42, yCorpo + H * 0.12 * (i % 3 - 1), L * (0.25 - i * 0.18), [0.4, 1, 1.2], 1));
  if (o.la) for (let i = 0; i < 10; i++) ball(raiz, o.cor, H * 0.34, (i % 2 ? 0.25 : -0.25) * W, yCorpo + H * 0.25, L * (0.4 - i * 0.09), [1, 1, 1], 1);
  // V4 (só quando o bicho pede): listras, corcova
  if (o.listras) for (let i = 0; i < 7; i++) bx(raiz, o.listras, W * 1.02, H * 0.9, L * 0.045, 0, perna + H * 0.06, L * (0.36 - i * 0.12), 0.01);
  if (o.corcova) for (const z of [].concat(o.corcova)) ball(raiz, o.cor, H * 0.42, 0, yCorpo + H * 0.45, L * z, [W / H * 1.1, 1, 1.1], 1);
  // patas (pivô no quadril)
  const patas = [];
  for (const [sx, sz, fase] of [[-1, 1, 0], [1, 1, Math.PI], [-1, -1, Math.PI], [1, -1, 0]]) {
    const piv = new THREE.Group();
    piv.position.set(sx * W * 0.32, perna + 0.02, sz * L * 0.36);
    raiz.add(piv);
    const lw = Math.max(0.06, Math.min(W, L) * (o.pernaGrossa ?? 0.18));
    bx(piv, o.corPerna || o.cor, lw, perna, lw, 0, -perna, 0, lw * 0.3);
    bx(piv, o.casco || '#3a2a20', lw * 1.05, perna * 0.12, lw * 1.1, 0, -perna, 0.01, 0.02);
    patas.push({ piv, fase });
  }
  // pescoço e cabeça
  const pes = new THREE.Group();
  pes.position.set(0, yCorpo + H * 0.2, L / 2 - 0.05);
  pes.rotation.x = -(o.pescocoAng ?? 0.6);
  raiz.add(pes);
  const pc = o.pescoco ?? H * 0.4;
  if (pc > 0.02) bx(pes, o.corPescoco || o.cor, W * (o.pescocoLarg ?? 0.45), pc, W * (o.pescocoLarg ?? 0.45), 0, 0, 0, 0.05);
  const cab = new THREE.Group();
  cab.position.set(0, pc, 0);
  cab.rotation.x = o.pescocoAng ?? 0.6;
  pes.add(cab);
  const [cw, ch, cd] = o.cabeca;
  bx(cab, o.corCabeca || o.cor, cw, ch, cd, 0, -ch * 0.3, cd * 0.25, Math.min(cw, ch) * 0.3);
  if (o.focinho) bx(cab, o.focinho.cor, o.focinho.tam[0], o.focinho.tam[1], o.focinho.tam[2], 0, -ch * 0.3, cd * 0.25 + cd / 2 + o.focinho.tam[2] / 2 - 0.02, 0.03);
  if (o.focinho) ball(cab, '#2a1a14', Math.min(cw, ch) * 0.08, 0, -ch * 0.3 + o.focinho.tam[1] * 0.6, cd * 0.25 + cd / 2 + o.focinho.tam[2] - 0.01, [1.4, 0.8, 0.6], 0);
  olhos(cab, cw * 0.27, ch * 0.42, cd * 0.25 + cd / 2 - 0.01, Math.max(0.035, cw * 0.11));
  const yo = ch * 0.68;
  if (o.orelhas === 'pontuda') for (const s of [-1, 1]) mesh(new THREE.ConeGeometry(cw * 0.18, ch * 0.5, 4), o.corOrelha || o.cor, { pos: [s * cw * 0.3, yo + ch * 0.12, cd * 0.15], parent: cab });
  if (o.orelhas === 'caida') for (const s of [-1, 1]) bx(cab, o.corOrelha || o.cor, cw * 0.14, ch * 0.7, cd * 0.35, s * cw * 0.55, -ch * 0.15, cd * 0.15, 0.03);
  if (o.orelhas === 'redonda') for (const s of [-1, 1]) ball(cab, o.corOrelha || o.cor, cw * 0.2, s * cw * 0.38, yo, cd * 0.1, [1, 1, 0.5], 1);
  if (o.orelhas === 'vaca') for (const s of [-1, 1]) bx(cab, o.corOrelha || o.cor, cw * 0.4, ch * 0.16, cd * 0.16, s * cw * 0.62, ch * 0.28, cd * 0.1, 0.03);
  if (o.orelhas === 'elefante') for (const s of [-1, 1]) bx(cab, o.corOrelha || o.cor, cw * 0.08, ch * 1.1, cd * 0.9, s * cw * 0.6, -ch * 0.25, 0, 0.04);
  if (o.chifres) for (const s of [-1, 1]) mesh(new THREE.ConeGeometry(cw * 0.07, ch * 0.4, 5), o.chifres, { pos: [s * cw * 0.32, yo + ch * 0.05, cd * 0.05], rot: [0, 0, -s * 0.5], parent: cab });
  if (o.ossicones) for (const s of [-1, 1]) { cyl(cab, o.cor, 0.03, 0.03, ch * 0.35, s * cw * 0.2, yo - 0.05, 0, 6); ball(cab, '#5a3a20', 0.05, s * cw * 0.2, yo + ch * 0.32, 0, [1, 1, 1], 0); }
  if (o.juba) { ball(cab, o.juba, Math.max(cw, ch) * 0.85, 0, -ch * 0.2, cd * 0.05, [1.15, 1.15, 0.7], 1); }
  if (o.chifreNariz) mesh(new THREE.ConeGeometry(cw * 0.14, ch * 0.7, 6), o.chifreNariz, { pos: [0, ch * 0.2, cd * 0.25 + cd / 2 + (o.focinho?.tam[2] ?? 0) * 0.5], rot: [0.35, 0, 0], parent: cab });
  if (o.chifresGrandes) for (const s of [-1, 1]) mesh(new THREE.ConeGeometry(cw * 0.08, cw * 0.9, 6), o.chifresGrandes, { pos: [s * cw * 0.62, yo, cd * 0.05], rot: [0, 0, -s * 1.25], parent: cab });
  if (o.galhada) for (const s of [-1, 1]) { const gh = new THREE.Group(); gh.position.set(s * cw * 0.28, yo + 0.05, 0); gh.rotation.z = -s * 0.5; cab.add(gh); cyl(gh, o.galhada, 0.025, 0.03, ch * 1.3, 0, 0, 0, 5); for (let i = 1; i < 4; i++) { const r2 = cyl(gh, o.galhada, 0.015, 0.02, ch * 0.5, 0, ch * 0.3 * i, 0, 4); r2.rotation.z = s * 0.9; } }
  if (o.presas) for (const s of [-1, 1]) mesh(new THREE.ConeGeometry(0.018, cw * 0.35, 5), '#fffaf0', { pos: [s * cw * 0.2, -ch * 0.35, cd * 0.25 + cd / 2 + 0.02], rot: [-0.6, 0, 0], parent: cab });
  if (o.tromba) {
    let pai = cab; let y = -ch * 0.35; let z = cd * 0.25 + cd / 2;
    for (let i = 0; i < 4; i++) {
      const seg = new THREE.Group();
      seg.position.set(0, y, z);
      seg.rotation.x = 0.35;
      pai.add(seg);
      cyl(seg, o.cor, 0.07 - i * 0.012, 0.085 - i * 0.012, 0.22, 0, -0.22, 0, 7);
      pai = seg; y = -0.22; z = 0;
    }
    for (const s of [-1, 1]) mesh(new THREE.ConeGeometry(0.035, 0.28, 5), '#fffaf0', { pos: [s * cw * 0.22, -ch * 0.5, cd * 0.7], rot: [1.9, 0, 0], parent: cab });
  }
  // cauda
  const cauda = new THREE.Group();
  cauda.position.set(0, yCorpo + H * 0.25, -L / 2);
  raiz.add(cauda);
  const tc = o.cauda || 'fina';
  if (tc === 'fina' || tc === 'tufo') { cyl(cauda, o.corCauda || o.cor, 0.025, 0.04, L * 0.35, 0, -L * 0.33, 0, 5); cauda.rotation.x = -2.4; if (tc === 'tufo') ball(cauda, o.tufo || '#3a2a20', 0.08, 0, -L * 0.33 + 0.02, 0, [1, 1.3, 1], 0); }
  if (tc === 'curta') ball(cauda, o.corCauda || o.cor, H * 0.13, 0, 0, -0.02, [1, 1, 1], 0);
  if (tc === 'enrolada') mesh(new THREE.TorusGeometry(0.07, 0.025, 4, 10, Math.PI * 1.6), o.cor, { pos: [0, 0.02, -0.05], rot: [0, Math.PI / 2, 0], parent: cauda });
  if (tc === 'peluda') { cyl(cauda, o.corCauda || o.cor, 0.07, 0.1, L * 0.45, 0, 0, 0, 6); cauda.rotation.x = -0.6; }

  const passo = o.passo ?? Math.max(0.5, perna * 2.2);
  // V4: comportamento — "pastar" (abaixa a cabeça para comer), "descansar" (deitado, respirando). Padrão = como na V3.
  const comp = p.comportamento || 'normal';
  if (comp === 'descansar') {
    raiz.position.y = -perna * 0.82 * k;
    for (const pt of patas) pt.piv.rotation.x = pt.piv.position.z > 0 ? -1.45 : 1.45;
  }
  g.userData.andar = (d) => {
    if (comp === 'descansar') return;
    const a = (d / passo) * TAU;
    for (const pt of patas) pt.piv.rotation.x = Math.sin(a + pt.fase) * 0.5 * Math.min(1, d * 4);
    raiz.position.y = Math.abs(Math.sin(a)) * perna * 0.04 * k;
  };
  g.userData.update = (t) => {
    cauda.rotation.z = Math.sin(t * (o.abana ?? 4)) * 0.4;
    pes.rotation.x = -(o.pescocoAng ?? 0.6) + Math.sin(t * 1.3 + p.fase) * 0.06;
    cab.rotation.y = Math.sin(t * 0.7 + p.fase) * 0.2;
    if (comp === 'pastar') {
      const ciclo = (Math.sin(t * 0.45 + p.fase * 2) + 1) / 2; const baixo = ciclo * ciclo * (3 - 2 * ciclo);
      pes.rotation.x += baixo * 1.05; cab.rotation.x = baixo * (0.35 + Math.sin(t * 7) * 0.06); cab.rotation.y *= 1 - baixo;
    } else if (comp === 'descansar') {
      pes.rotation.x = -(o.pescocoAng ?? 0.6) + 0.5; cab.rotation.y *= 0.4;
      raiz.scale.set(k * (1 + Math.sin(t * 1.6) * 0.015), k, k);
    }
  };
}

const QUAD = {
  cachorro: { L: 0.75, H: 0.32, W: 0.28, perna: 0.32, cor: '#c98b4e', barriga: '#f1d6b0', cabeca: [0.3, 0.28, 0.3], focinho: { cor: '#f1d6b0', tam: [0.16, 0.12, 0.14] }, orelhas: 'caida', corOrelha: '#7a4e2a', cauda: 'fina', pescoco: 0.12, abana: 9, desc: 'Cachorro (vira-lata caramelo) que abana o rabo' },
  gato: { L: 0.55, H: 0.22, W: 0.2, perna: 0.22, cor: '#8c8c94', manchas: ['#5a5a62', '#5a5a62'], cabeca: [0.24, 0.2, 0.2], focinho: { cor: '#e6e6ea', tam: [0.1, 0.07, 0.05] }, orelhas: 'pontuda', cauda: 'fina', pescoco: 0.08, abana: 2, desc: 'Gato cinza listrado' },
  vaca: { L: 1.9, H: 0.85, W: 0.75, perna: 0.75, cor: '#ffffff', manchas: ['#1f1f1f', '#1f1f1f', '#1f1f1f'], cabeca: [0.42, 0.42, 0.5], focinho: { cor: '#f2a7b5', tam: [0.36, 0.2, 0.14] }, orelhas: 'vaca', chifres: '#f1e3c6', cauda: 'tufo', pescoco: 0.25, pescocoAng: 0.9, pernaGrossa: 0.16, desc: 'Vaca malhada (leite, pasto, fazenda)' },
  cavalo: { L: 1.8, H: 0.7, W: 0.55, perna: 1.0, cor: '#8b5a2b', cabeca: [0.3, 0.35, 0.6], focinho: { cor: '#6b4220', tam: [0.26, 0.24, 0.12] }, orelhas: 'pontuda', cauda: 'peluda', corCauda: '#2a1a10', pescoco: 0.7, pescocoAng: 0.45, juba: null, pernaGrossa: 0.13, desc: 'Cavalo marrom' },
  porco: { L: 1.0, H: 0.5, W: 0.5, perna: 0.25, cor: '#f6a5b5', cabeca: [0.4, 0.36, 0.3], focinho: { cor: '#ee8fa2', tam: [0.18, 0.13, 0.08] }, orelhas: 'pontuda', cauda: 'enrolada', pescoco: 0.02, pescocoAng: 0.1, pernaGrossa: 0.2, desc: 'Porco rosa de rabo enrolado' },
  ovelha: { L: 0.9, H: 0.5, W: 0.5, perna: 0.35, cor: '#f4f1e8', la: true, corPerna: '#2a2a2a', corCabeca: '#2a2a2a', cabeca: [0.24, 0.26, 0.28], orelhas: 'vaca', corOrelha: '#2a2a2a', cauda: 'curta', pescoco: 0.1, desc: 'Ovelha fofa de lã' },
  leao: { L: 1.5, H: 0.6, W: 0.55, perna: 0.55, cor: '#e0a84f', cabeca: [0.42, 0.4, 0.38], focinho: { cor: '#f2d19a', tam: [0.2, 0.14, 0.12] }, orelhas: 'redonda', juba: '#9a5a22', cauda: 'tufo', tufo: '#9a5a22', pescoco: 0.15, desc: 'Leão de juba' },
  urso: { L: 1.4, H: 0.8, W: 0.8, perna: 0.45, cor: '#7a4e2e', cabeca: [0.48, 0.44, 0.42], focinho: { cor: '#c99a6e', tam: [0.2, 0.16, 0.14] }, orelhas: 'redonda', cauda: 'curta', pescoco: 0.05, pescocoAng: 0.3, pernaGrossa: 0.25, desc: 'Urso marrom' },
  elefante: { L: 2.6, H: 1.6, W: 1.4, perna: 1.1, cor: '#9aa0a8', cabeca: [0.9, 0.9, 0.7], orelhas: 'elefante', tromba: true, cauda: 'tufo', tufo: '#5a5e64', pescoco: 0.02, pescocoAng: 0.15, pernaGrossa: 0.22, casco: '#7d838b', passo: 2.4, desc: 'Elefante com tromba e orelhões' },
  girafa: { L: 1.6, H: 0.8, W: 0.6, perna: 1.6, cor: '#f2c14e', manchas: ['#a8642c', '#a8642c', '#a8642c'], cabeca: [0.28, 0.3, 0.5], focinho: { cor: '#e8b44a', tam: [0.22, 0.2, 0.12] }, orelhas: 'pontuda', ossicones: true, cauda: 'tufo', pescoco: 1.9, pescocoAng: 0.25, pescocoLarg: 0.3, pernaGrossa: 0.1, passo: 3, desc: 'Girafa de pescoço comprido' },
  macaco: { L: 0.6, H: 0.4, W: 0.35, perna: 0.35, cor: '#7a5230', cabeca: [0.32, 0.3, 0.28], focinho: { cor: '#e7c39a', tam: [0.2, 0.16, 0.08] }, orelhas: 'redonda', corOrelha: '#e7c39a', cauda: 'fina', pescoco: 0.05, desc: 'Macaco' },
  lobo: { L: 1.0, H: 0.38, W: 0.32, perna: 0.45, cor: '#8a8f99', barriga: '#e6e6ea', cabeca: [0.3, 0.28, 0.36], focinho: { cor: '#d6d8de', tam: [0.14, 0.12, 0.18] }, orelhas: 'pontuda', cauda: 'peluda', pescoco: 0.12, desc: 'Lobo cinza' },
};
for (const [id, o] of Object.entries(QUAD)) {
  register(id, {
    category: 'animais', label: id, description: `${o.desc}. Anda sozinho ao se mover (patas), mexe a cabeça e o rabo.`,
    params: { escala: [1, 'tamanho'], fase: [0, 'desencontra o balanço de vários animais iguais'], comportamento: ['normal', 'normal | pastar (come no chão) | descansar (deitado)'] },
    variants: { filhote: { escala: 0.55 }, grande: { escala: 1.4 }, pastando: { comportamento: 'pastar' }, deitado: { comportamento: 'descansar' } },
    make(g, p) { quadrupede(g, o, p); },
  });
}

// ---------- aves (andam ou voam batendo asas) ----------
const AVES = {
  galinha: { corpo: [0.32, 0.3, 0.42], cor: '#ffffff', bico: '#f2a33a', crista: '#e53935', perna: 0.16, voa: false, desc: 'Galinha (ovo, fazenda)' },
  passaro: { corpo: [0.16, 0.16, 0.24], cor: '#42a5f5', barriga: '#fff3c4', bico: '#f2a33a', perna: 0.06, voa: true, desc: 'Passarinho que voa batendo as asas' },
  pinguim: { corpo: [0.36, 0.6, 0.34], cor: '#1f2429', barriga: '#ffffff', bico: '#f2a33a', perna: 0.06, voa: false, desc: 'Pinguim' },
  pato: { corpo: [0.3, 0.26, 0.44], cor: '#f5f5f5', cabecaCor: '#2e7d32', bico: '#ffb300', perna: 0.12, voa: false, desc: 'Pato (nada e anda)' },
  coruja: { corpo: [0.3, 0.42, 0.3], cor: '#8d6e63', barriga: '#d7ccc8', bico: '#ffb300', perna: 0.05, voa: false, olhoGrande: true, desc: 'Coruja de olhos grandes' },
};
for (const [id, o] of Object.entries(AVES)) {
  register(id, {
    category: 'animais', label: id, description: `${o.desc}.`,
    params: { escala: [1, 'tamanho'], voando: [o.voa, 'bate as asas o tempo todo'], cor: [o.cor, 'cor'] },
    variants: id === 'passaro' ? { vermelho: { cor: '#e53935' }, amarelo: { cor: '#fdd835' } } : {},
    make(g, p) {
      const r = new THREE.Group();
      r.scale.setScalar(p.escala);
      g.add(r);
      const [w, h, d] = o.corpo;
      const y = o.perna + h / 2;
      ball(r, p.cor, 1, 0, y, 0, [w / 2, h / 2, d / 2], 1);
      if (o.barriga) ball(r, o.barriga, 1, 0, y - h * 0.08, d * 0.12, [w * 0.4, h * 0.38, d * 0.4], 1);
      const cab = new THREE.Group();
      cab.position.set(0, y + h * 0.42, d * 0.28);
      r.add(cab);
      const rc = Math.max(w, h) * (id === 'pinguim' || id === 'coruja' ? 0 : 0.34);
      if (rc) ball(cab, o.cabecaCor || p.cor, rc, 0, 0, 0, [1, 1, 1], 1);
      const fz = rc || d * 0.3;
      mesh(new THREE.ConeGeometry(w * 0.12, w * 0.28, 4), o.bico, { pos: [0, rc ? 0 : -h * 0.15, fz + w * 0.1], rot: [Math.PI / 2, 0, 0], parent: cab });
      olhos(cab, w * (o.olhoGrande ? 0.2 : 0.16), rc ? rc * 0.3 : -h * 0.02, fz * (rc ? 0.75 : 0.9), w * (o.olhoGrande ? 0.16 : 0.09));
      if (o.crista) for (let i = 0; i < 3; i++) ball(cab, o.crista, rc * 0.25, 0, rc * 0.95, -rc * 0.3 + i * rc * 0.3, [0.6, 1, 1], 0);
      const asas = [-1, 1].map((s) => { const a = new THREE.Group(); a.position.set(s * w / 2, y + h * 0.1, 0); r.add(a); bx(a, p.cor, w * 0.08, h * 0.55, d * 0.6, s * w * 0.04, -h * 0.4, 0, 0.02); return { a, s }; });
      for (const s of [-1, 1]) cyl(r, o.bico, 0.012, 0.012, o.perna, s * w * 0.18, 0, 0, 4);
      g.userData.update = (t) => {
        const bate = p.voando ? Math.sin(t * 18) * 1.1 : Math.sin(t * 2) * 0.08;
        for (const { a, s } of asas) a.rotation.z = s * (0.2 + bate) * (p.voando ? 1 : 0.4);
        cab.rotation.y = Math.sin(t * 1.7) * 0.25;
        if (p.voando) r.position.y = Math.sin(t * 3) * 0.05;
      };
      g.userData.andar = (dd) => { if (!p.voando) r.position.y = Math.abs(Math.sin(dd * 12)) * 0.03; r.rotation.z = Math.sin(dd * 12) * 0.05; };
    },
  });
}

// ---------- peixes e animais do mar (nadam balançando o rabo) ----------
const MAR = {
  peixe: { L: 0.4, H: 0.22, W: 0.1, cor: '#ff8f00', listras: '#ffffff', desc: 'Peixe colorido (tipo palhaço)' },
  tubarao: { L: 3, H: 0.8, W: 0.7, cor: '#7f97ab', barriga: '#eef2f5', barbatana: true, desc: 'Tubarão' },
  baleia: { L: 9, H: 2.4, W: 2.4, cor: '#3f6fa0', barriga: '#dfe8f0', desc: 'Baleia azul enorme' },
  golfinho: { L: 2.2, H: 0.55, W: 0.5, cor: '#8fb3d0', barriga: '#eef4fa', barbatana: true, focinho: true, desc: 'Golfinho' },
};
for (const [id, o] of Object.entries(MAR)) {
  register(id, {
    category: 'animais', label: id, description: `${o.desc}. Nada balançando o rabo (use "anim" ou "movimentos"; fica a 1 m do chão por padrão).`,
    params: { escala: [1, 'tamanho'], altura: [Math.max(0.5, o.H), 'altura em que nada (m)'], cor: [o.cor, 'cor'] },
    variants: id === 'peixe' ? { azul: { cor: '#1e88e5' }, amarelo: { cor: '#fdd835' } } : {},
    make(g, p) {
      const r = new THREE.Group();
      r.scale.setScalar(p.escala);
      r.position.y = p.altura;
      g.add(r);
      const { L, H, W } = o;
      ball(r, p.cor, 1, 0, 0, 0, [W / 2, H / 2, L / 2], 1);
      if (o.barriga) ball(r, o.barriga, 1, 0, -H * 0.12, L * 0.05, [W * 0.42, H * 0.36, L * 0.42], 1);
      if (o.listras) for (const z of [0.1, -0.08]) ball(r, o.listras, 1, 0, 0, z * L * 2, [W * 0.52, H * 0.48, L * 0.05], 1);
      if (o.focinho) ball(r, p.cor, 1, 0, -H * 0.05, L * 0.52, [W * 0.2, H * 0.15, L * 0.12], 1);
      olhos(r, W * 0.42, H * 0.12, L * 0.36, Math.max(0.025, H * 0.1));
      if (o.barbatana) mesh(new THREE.ConeGeometry(L * 0.08, H * 0.7, 4), p.cor, { pos: [0, H * 0.6, 0], rot: [-0.3, Math.PI / 4, 0], parent: r });
      const rabo = new THREE.Group();
      rabo.position.set(0, 0, -L / 2);
      r.add(rabo);
      const cauda = o.cauda || (id === 'baleia' || id === 'golfinho' ? 'horizontal' : 'vertical');
      if (cauda === 'vertical') bx(rabo, p.cor, W * 0.3, H * 0.9, L * 0.25, 0, -H * 0.45, -L * 0.1, 0.02);
      else bx(rabo, p.cor, W * 1.6, H * 0.12, L * 0.18, 0, -H * 0.06, -L * 0.08, 0.04);
      const nad = [-1, 1].map((s) => { const n = new THREE.Group(); n.position.set(s * W / 2, -H * 0.15, L * 0.12); r.add(n); bx(n, p.cor, W * 0.5, H * 0.06, L * 0.12, s * W * 0.25, 0, 0, 0.02); return { n, s }; });
      g.userData.update = (t) => {
        const a = Math.sin(t * (id === 'baleia' ? 1.2 : 5));
        if (cauda === 'vertical') rabo.rotation.y = a * 0.5; else rabo.rotation.x = a * 0.35;
        r.rotation.y = a * 0.05;
        r.position.y = p.altura + Math.sin(t * 1.3) * 0.05 * p.escala;
        for (const { n, s } of nad) n.rotation.z = s * Math.sin(t * 4) * 0.3;
      };
    },
  });
}

// ---------- insetos e bichinhos ----------
register('abelha', {
  category: 'animais', label: 'abelha', description: 'Abelha listrada que bate as asas e flutua (polinização, mel). Fica no ar.',
  params: { escala: [1, 'tamanho'], altura: [1.2, 'altura no ar (m)'] }, variants: { grande: { escala: 3 } },
  make(g, p) {
    const r = new THREE.Group(); r.scale.setScalar(p.escala * 0.6); r.position.y = p.altura; g.add(r);
    ball(r, '#fdd835', 1, 0, 0, 0, [0.12, 0.12, 0.17], 1);
    for (const z of [-0.05, 0.05]) ball(r, '#1a1a1a', 1, 0, 0, z, [0.125, 0.125, 0.03], 1);
    ball(r, '#1a1a1a', 0.08, 0, 0.02, 0.2, [1, 1, 1], 1);
    olhos(r, 0.04, 0.05, 0.25, 0.028);
    const asas = [-1, 1].map((s) => { const a = new THREE.Group(); a.position.set(s * 0.06, 0.1, 0); r.add(a); const m = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ color: '#e3f2fd', transparent: true, opacity: 0.6 })); m.scale.set(0.12, 0.02, 0.07); m.position.x = s * 0.1; a.add(m); return { a, s }; });
    g.userData.update = (t) => { for (const { a, s } of asas) a.rotation.z = s * Math.sin(t * 40) * 0.6; r.position.y = p.altura + Math.sin(t * 3) * 0.06; };
  },
});
register('borboleta', {
  category: 'animais', label: 'borboleta', description: 'Borboleta colorida batendo as asas devagar. Fica no ar.',
  params: { escala: [1, 'tamanho'], altura: [1.3, 'altura no ar (m)'], cor: ['#ab47bc', 'cor das asas'] }, variants: { azul: { cor: '#29b6f6' }, laranja: { cor: '#ff9800' } },
  make(g, p) {
    const r = new THREE.Group(); r.scale.setScalar(p.escala * 0.5); r.position.y = p.altura; g.add(r);
    cyl(r, '#3e2723', 0.02, 0.02, 0.3, 0, -0.15, 0, 5); r.children[0].rotation.x = Math.PI / 2;
    const asas = [-1, 1].map((s) => { const a = new THREE.Group(); r.add(a); for (const [z, e] of [[0.06, 1], [-0.07, 0.75]]) { const m = mesh(sphere(1, 10, 6), p.cor, { pos: [s * 0.16 * e, 0, z], scale: [0.16 * e, 0.012, 0.11 * e], parent: a }); m.material = m.material.clone(); m.material.side = THREE.DoubleSide; } ball(a, '#ffffff', 0.03, s * 0.17, 0.012, 0.07, [1, 0.3, 1], 0); return { a, s }; });
    g.userData.update = (t) => { for (const { a, s } of asas) a.rotation.z = s * (0.2 + Math.sin(t * 9) * 0.9); r.position.y = p.altura + Math.sin(t * 2.2) * 0.12; };
  },
});
register('formiga', {
  category: 'animais', label: 'formiga', description: 'Formiga (use escala grande para ver de perto). As patas andam ao se mover.',
  params: { escala: [1, 'tamanho (1 = 30 cm, fofa e visível)'], cor: ['#5d2a1a', 'cor'] }, variants: { gigante: { escala: 4 } },
  make(g, p) {
    const r = new THREE.Group(); r.scale.setScalar(p.escala * 0.3); g.add(r);
    for (const [z, s] of [[-0.35, 0.3], [0, 0.18], [0.3, 0.22]]) ball(r, p.cor, s, 0, 0.4, z, [1, 0.85, 1.2], 1);
    olhos(r, 0.08, 0.48, 0.48, 0.06);
    for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.4, 4), p.cor, { pos: [s * 0.1, 0.72, 0.4], rot: [0.6, 0, s * 0.4], parent: r });
    const pernas = [];
    for (const z of [-0.12, 0, 0.12]) for (const s of [-1, 1]) { const pv = new THREE.Group(); pv.position.set(s * 0.1, 0.4, z); r.add(pv); const m = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 4), p.cor, { pos: [s * 0.18, -0.15, 0], rot: [0, 0, s * 1.0], parent: pv }); pernas.push({ pv, f: (z * 10 + (s > 0 ? Math.PI : 0)) }); void m; }
    g.userData.andar = (d) => { for (const pe of pernas) pe.pv.rotation.x = Math.sin(d * 18 + pe.f) * 0.5; };
  },
});
register('sapo', {
  category: 'animais', label: 'sapo', description: 'Sapo verde de olhos grandes que respira (papo).',
  params: { escala: [1, 'tamanho'] }, variants: { grande: { escala: 2.5 } },
  make(g, p) {
    const r = new THREE.Group(); r.scale.setScalar(p.escala * 0.5); g.add(r);
    ball(r, '#43a047', 1, 0, 0.3, 0, [0.4, 0.3, 0.45], 1);
    const papo = ball(r, '#c5e1a5', 1, 0, 0.2, 0.3, [0.25, 0.15, 0.15], 1);
    for (const s of [-1, 1]) { ball(r, '#43a047', 0.13, s * 0.2, 0.6, 0.2, [1, 1, 1], 1); ball(r, '#ffffff', 0.09, s * 0.2, 0.63, 0.29, [1, 1, 0.7], 1); ball(r, '#111', 0.05, s * 0.2, 0.63, 0.35, [1, 1, 0.6], 1); bx(r, '#388e3c', 0.2, 0.12, 0.4, s * 0.38, 0, -0.1, 0.05); }
    g.userData.update = (t) => { const k = 1 + Math.max(0, Math.sin(t * 3)) * 0.4; papo.scale.set(0.25 * k, 0.15 * k, 0.15 * k); };
  },
});
register('tartaruga', {
  category: 'animais', label: 'tartaruga', description: 'Tartaruga de casco (anda devagar; patas mexem ao se mover).',
  params: { escala: [1, 'tamanho'] }, variants: { marinha: { escala: 1.8 } },
  make(g, p) {
    const r = new THREE.Group(); r.scale.setScalar(p.escala * 0.6); g.add(r);
    mesh(new THREE.SphereGeometry(0.5, 8, 5, 0, TAU, 0, Math.PI / 2), '#6d8a3a', { pos: [0, 0.12, 0], scale: [1, 0.7, 1.2], parent: r });
    for (let i = 0; i < 5; i++) ball(r, '#8aa64a', 0.12, Math.cos(i * 1.3) * 0.2, 0.42, Math.sin(i * 1.3) * 0.25, [1, 0.3, 1], 0);
    const cab = new THREE.Group(); cab.position.set(0, 0.18, 0.6); r.add(cab);
    ball(cab, '#9ccc65', 0.15, 0, 0, 0.05, [1, 0.9, 1.2], 1); olhos(cab, 0.07, 0.05, 0.18, 0.04);
    const patas = [];
    for (const [sx, sz, f] of [[-1, 1, 0], [1, 1, 3.14], [-1, -1, 3.14], [1, -1, 0]]) { const pv = new THREE.Group(); pv.position.set(sx * 0.4, 0.12, sz * 0.4); r.add(pv); ball(pv, '#9ccc65', 0.1, 0, -0.05, 0, [1, 0.7, 1.3], 0); patas.push({ pv, f }); }
    g.userData.andar = (d) => { for (const pt of patas) pt.pv.rotation.x = Math.sin(d * 8 + pt.f) * 0.4; };
    g.userData.update = (t) => { cab.position.z = 0.6 + Math.sin(t * 0.8) * 0.04; };
  },
});
register('cobra', {
  category: 'animais', label: 'cobra', description: 'Cobra que serpenteia (ondula sozinha).',
  params: { escala: [1, 'tamanho'], cor: ['#7cb342', 'cor'] }, variants: { coral: { cor: '#e53935' } },
  make(g, p) {
    const r = new THREE.Group(); r.scale.setScalar(p.escala); g.add(r);
    const segs = [];
    for (let i = 0; i < 12; i++) { const m = ball(r, i % 2 ? p.cor : '#fdd835', 0.09 - i * 0.004, 0, 0.08, -i * 0.13, [1, 0.8, 1.2], 1); segs.push(m); }
    olhos(r, 0.04, 0.13, 0.06, 0.03);
    const lingua = bx(r, '#e53935', 0.02, 0.01, 0.12, 0, 0.06, 0.12, 0.003);
    g.userData.update = (t) => { segs.forEach((m, i) => { m.position.x = Math.sin(t * 4 - i * 0.6) * 0.12 * Math.min(1, i / 2); }); lingua.visible = Math.sin(t * 6) > 0.3; };
  },
});

// ---------- dinossauros ----------
register('dinossauro_rex', {
  category: 'animais', label: 'dinossauro_rex', description: 'Tiranossauro rex cartoon (anda em duas patas, cabeçorra, bracinhos).',
  params: { escala: [1, 'tamanho (1 ≈ 4 m de altura)'], cor: ['#5e9c4a', 'cor'] }, variants: { laranja: { cor: '#e08a3c' }, roxo: { cor: '#8e6bbf' } },
  make(g, p) {
    const r = new THREE.Group(); r.scale.setScalar(p.escala); g.add(r);
    ball(r, p.cor, 1, 0, 2.2, 0, [0.9, 1.0, 1.4], 1);
    ball(r, '#d9e8b0', 1, 0, 2.0, 0.55, [0.6, 0.7, 0.7], 1);
    const cab = new THREE.Group(); cab.position.set(0, 3.3, 1.0); r.add(cab);
    bx(cab, p.cor, 0.9, 0.8, 1.4, 0, -0.3, 0.3, 0.2);
    bx(cab, '#d9e8b0', 0.8, 0.2, 1.2, 0, -0.5, 0.35, 0.08);
    for (let i = 0; i < 5; i++) mesh(new THREE.ConeGeometry(0.05, 0.14, 4), '#ffffff', { pos: [-0.3 + i * 0.15, -0.32, 0.95], rot: [Math.PI, 0, 0], parent: cab });
    olhos(cab, 0.3, 0.2, 0.75, 0.12);
    for (const s of [-1, 1]) { const b = bx(r, p.cor, 0.15, 0.5, 0.15, s * 0.6, 2.2, 0.9, 0.05); b.rotation.x = -0.8; }
    const cauda = new THREE.Group(); cauda.position.set(0, 2.2, -1.2); r.add(cauda);
    mesh(new THREE.ConeGeometry(0.55, 2.4, 7), p.cor, { pos: [0, 0, -1.1], rot: [-Math.PI / 2 - 0.15, 0, 0], parent: cauda });
    const pernas = [-1, 1].map((s, i) => { const pv = new THREE.Group(); pv.position.set(s * 0.55, 1.6, -0.1); r.add(pv); bx(pv, p.cor, 0.45, 1.6, 0.55, 0, -1.6, 0, 0.12); bx(pv, p.cor, 0.5, 0.2, 0.8, 0, -1.6, 0.2, 0.06); return { pv, f: i * Math.PI }; });
    g.userData.andar = (d) => { for (const pe of pernas) pe.pv.rotation.x = Math.sin(d * 1.6 + pe.f) * 0.45; r.position.y = Math.abs(Math.sin(d * 1.6)) * 0.1; };
    g.userData.update = (t) => { cauda.rotation.y = Math.sin(t * 1.5) * 0.25; cab.rotation.x = Math.sin(t * 1.1) * 0.08; };
  },
});
register('dinossauro_pescoco', {
  category: 'animais', label: 'dinossauro_pescoco', description: 'Dinossauro pescoçudo (braquiossauro) comendo folhas do alto.',
  params: { escala: [1, 'tamanho (1 ≈ 7 m de altura)'], cor: ['#7aa5c9', 'cor'] }, variants: { verde: { cor: '#7cb36b' } },
  make(g, p) {
    const o = { L: 4, H: 2.2, W: 2.2, perna: 2, cor: p.cor, barriga: '#dbe7ef', cabeca: [0.6, 0.5, 0.8], orelhas: null, cauda: 'peluda', pescoco: 4.2, pescocoAng: 0.35, pescocoLarg: 0.32, pernaGrossa: 0.2, passo: 4, abana: 1 };
    quadrupede(g, o, { escala: p.escala, fase: 0 });
  },
});
