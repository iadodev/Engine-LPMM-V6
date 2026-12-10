// Espécies de plantas da V4 (tamanho real, metros). Mesmo formato das espécies da V3 (engine/vegetacao.js):
//   especie(r) → { tronco: [[geo, cor]...], copa: [[geo, cor]...], frutos?: [[geo, cor]...], altura }
// "frutos" ficam numa malha separada: no asset, só aparecem quando a planta está adulta (estágio de crescimento).
// As espécies antigas não mudam; estas só entram em cenários V4, no detalhamento automático e nos assets novos.

import * as THREE from 'three';

export function registrarEspeciesV4(ESP, { cilindro, bolha, cone }) {
  const TAU = Math.PI * 2;
  const folhaLonga = (len, larg, ang, giro, x, y, z, cor) => { const g = new THREE.ConeGeometry(larg, len, 4, 1); g.scale(1, 1, 0.16); g.translate(0, len / 2, 0); g.rotateX(ang); g.rotateY(giro); g.translate(x, y, z); return [g, cor]; };
  const leque = (r, x, y, z, ang, giro, cor) => { const g = new THREE.CircleGeometry(r, 9, -0.9, 1.8 + Math.PI); g.rotateX(-Math.PI / 2 + ang); g.rotateY(giro); g.translate(x, y, z); return [g, cor]; };
  const copaRedonda = (r, h, n, raio, cores, achata = 0.85) => { const c = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r() * 0.6; const d = i === 0 ? 0 : raio * (0.6 + r() * 0.45); c.push([bolha(raio * (0.55 + r() * 0.25), Math.cos(a) * d, h + (i === 0 ? raio * 0.35 : r() * raio * 0.6), Math.sin(a) * d, 1, achata, 1), cores[i % cores.length]]); } return c; };
  const frutasNaCopa = (r, n, raio, h, rf, cor, alto = 0.6) => { const f = []; for (let i = 0; i < n; i++) { const a = r() * TAU; const yy = h + (r() - 0.3) * raio * alto; const d = raio * (1.08 + r() * 0.12); f.push([bolha(rf * 1.25, Math.cos(a) * d, yy, Math.sin(a) * d, 1, 1.05, 1, 0), cor]); } return f; };
  const troncoSimples = (r, h, r0 = 0.24, cor = '#6b4a2e') => [[cilindro(r0, r0 * 0.65, h, 0, 0, 0, (r() - 0.5) * 0.06, (r() - 0.5) * 0.06, 6), cor]];

  // ---------- frutíferas e tropicais ----------
  ESP.coqueiro = (r) => {
    const h = 7 + r() * 2; const tronco = []; const copa = []; const frutos = [];
    let x = 0; let y = 0; const curva = 0.5 + r() * 0.4;
    for (let i = 0; i < 7; i++) { const seg = h / 7; tronco.push([cilindro(0.18 - i * 0.008, 0.16 - i * 0.008, seg, x, y, 0, 0, -0.05 * curva * i), i % 2 ? '#a8875c' : '#94744c']); x += Math.sin(0.05 * curva * i) * seg; y += seg * 0.99; }
    for (let i = 0; i < 9; i++) copa.push(folhaLonga(3.2, 0.36, 1.9 + r() * 0.35, (i / 9) * TAU, x, y, 0, i % 2 ? '#3f9a40' : '#58b04a'));
    for (let i = 0; i < 5; i++) frutos.push([bolha(0.17, x + Math.cos(i * 1.3) * 0.28, y - 0.3, Math.sin(i * 1.3) * 0.28, 1, 1.1, 1, 0), i % 2 ? '#6b8e23' : '#7a5a2a']);
    return { tronco, copa, frutos, altura: y + 1.6 };
  };
  ESP.bananeira = (r) => {
    const h = 2.4 + r() * 0.6; const copa = []; const frutos = [];
    const tronco = [[cilindro(0.2, 0.16, h, 0, 0, 0, 0, 0, 7), '#7f9b45']];
    for (let i = 0; i < 8; i++) copa.push(folhaLonga(2.4, 0.42, 1.2 + r() * 0.5, (i / 8) * TAU + r() * 0.3, 0, h - 0.2, 0, i % 2 ? '#4caf50' : '#66bb6a'));
    for (let i = 0; i < 12; i++) { const a = (i % 4) * 1.6; const g = new THREE.CapsuleGeometry(0.035, 0.18, 2, 5); g.rotateZ(0.6); g.rotateY(a); g.translate(Math.cos(a) * 0.14, h - 0.6 - Math.floor(i / 4) * 0.14, Math.sin(a) * 0.14); frutos.push([g, '#f2d23a']); }
    frutos.push([cilindro(0.03, 0.03, 0.8, 0.0, h - 1.0, 0.0), '#6b8e23']);
    return { tronco, copa, frutos, altura: h + 1.8 };
  };
  ESP.jaqueira = (r) => { const h = 3.2 + r() * 0.6; return { tronco: troncoSimples(r, h + 1.5, 0.34, '#5d4030'), copa: copaRedonda(r, h + 1.6, 9, 2.4, ['#2e6b2f', '#3a7d36', '#2a5f2a']), frutos: [0, 1, 2, 3, 4].map((i) => [bolha(0.22, Math.cos(i * 1.4) * 0.38, 1.4 + i * 0.45, Math.sin(i * 1.4) * 0.38, 0.9, 1.4, 0.9, 1), '#8fae3a']), altura: h + 4 }; };
  ESP.cajueiro = (r) => { const h = 1.6 + r() * 0.4; return { tronco: [[cilindro(0.26, 0.16, h, 0, 0, 0, 0.25, 0.1), '#6d4c33'], [cilindro(0.14, 0.08, 1.8, 0, h * 0.8, 0, 0, 1.1), '#6d4c33']], copa: copaRedonda(r, h + 1.1, 9, 2.6, ['#4c8c3a', '#5a9e44'], 0.6), frutos: frutasNaCopa(r, 12, 2.4, h + 1, 0.09, '#e53935', 0.4), altura: h + 2.4 }; };
  ESP.laranjeira = (r) => { const h = 1.3 + r() * 0.3; return { tronco: troncoSimples(r, h + 0.6, 0.15, '#6b4a2e'), copa: copaRedonda(r, h + 1.3, 7, 1.4, ['#2e7d32', '#388e3c'], 0.95), frutos: frutasNaCopa(r, 16, 1.4, h + 1.3, 0.09, '#ff9800'), altura: h + 2.7 }; };
  ESP.macieira = (r) => { const h = 1.4 + r() * 0.3; return { tronco: troncoSimples(r, h + 0.6, 0.16, '#6d4c41'), copa: copaRedonda(r, h + 1.4, 7, 1.5, ['#558b2f', '#689f38'], 0.85), frutos: frutasNaCopa(r, 16, 1.5, h + 1.3, 0.09, '#d32f2f'), altura: h + 2.8 }; };
  ESP.limoeiro = (r) => { const h = 1.2 + r() * 0.3; return { tronco: troncoSimples(r, h + 0.5, 0.14, '#6b4a2e'), copa: copaRedonda(r, h + 1.2, 6, 1.3, ['#33691e', '#43a047'], 0.95), frutos: frutasNaCopa(r, 14, 1.3, h + 1.2, 0.07, '#c0ca33'), altura: h + 2.5 }; };
  ESP.abacateiro = (r) => { const h = 2.6 + r() * 0.6; return { tronco: troncoSimples(r, h + 1, 0.28, '#5d4037'), copa: copaRedonda(r, h + 1.9, 8, 2.1, ['#2e6b2f', '#3b7d35'], 1.1), frutos: frutasNaCopa(r, 10, 2.1, h + 1.6, 0.12, '#4e6b1f'), altura: h + 3.6 }; };
  ESP.jabuticabeira = (r) => {
    const h = 1.3; const tronco = []; const frutos = [];
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; tronco.push([cilindro(0.1, 0.07, 2.2, Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15, Math.sin(a) * 0.3, -Math.cos(a) * 0.3), '#8d7b6a']); for (let k = 0; k < 8; k++) frutos.push([bolha(0.035, Math.cos(a) * (0.2 + k * 0.05), 0.4 + k * 0.2, Math.sin(a) * (0.2 + k * 0.05), 1, 1, 1, 0), '#2a1030']); }
    return { tronco, copa: copaRedonda(r, h + 1.4, 7, 1.6, ['#3d7d3a', '#4a8c44'], 0.8), frutos, altura: h + 2.8 };
  };
  ESP.cerejeira = (r) => { const h = 1.8 + r() * 0.4; return { tronco: [[cilindro(0.2, 0.12, h, 0, 0, 0, 0.1, 0.05), '#5d4037'], [cilindro(0.09, 0.05, 1.5, 0, h * 0.85, 0, 0, 0.9), '#5d4037'], [cilindro(0.09, 0.05, 1.4, 0, h * 0.85, 0, 0.5, -0.8), '#5d4037']], copa: copaRedonda(r, h + 1, 10, 1.8, ['#f8bbd0', '#f48fb1', '#fce4ec'], 0.65), altura: h + 2 }; };
  ESP.mangue = (r) => {
    const tronco = []; const h = 1.6;
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; const g = new THREE.TorusGeometry(0.55, 0.04, 4, 8, Math.PI); g.rotateY(a); g.translate(Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4); tronco.push([g, '#6d5a45']); }
    tronco.push([cilindro(0.16, 0.12, h + 0.6, 0, 0.5, 0), '#6d5a45']);
    return { tronco, copa: copaRedonda(r, h + 1.4, 7, 1.6, ['#3e7d3a', '#4b8f44'], 0.7), altura: h + 2.4 };
  };
  // ---------- temperadas ----------
  ESP.bordo = (r) => { const h = 2.2 + r() * 0.5; return { tronco: troncoSimples(r, h + 0.8, 0.22, '#5d4037'), copa: copaRedonda(r, h + 1.6, 9, 1.9, ['#e65100', '#ef6c00', '#d84315', '#f9a825'], 0.9), altura: h + 3.2 }; };
  ESP.betula = (r) => { const h = 4 + r(); const tronco = [[cilindro(0.13, 0.09, h + 1, 0, 0, 0, 0.03, 0.02), '#eeeeee']]; for (let i = 0; i < 6; i++) tronco.push([cilindro(0.135, 0.135, 0.05, 0, 0.6 + i * 0.7, 0), '#424242']); return { tronco, copa: copaRedonda(r, h + 0.8, 6, 1.1, ['#9ccc65', '#aed581'], 1.3), altura: h + 2.2 }; };
  ESP.abeto = (r) => { const copa = []; const n = 6; for (let i = 0; i < n; i++) copa.push([cone(1.6 - i * 0.24, 1.6, 0, 0.6 + i * 0.95, 0, 8), i % 2 ? '#1b5e20' : '#245f2c']); return { tronco: [[cilindro(0.2, 0.12, 1.2, 0, 0, 0), '#4e342e']], copa, altura: 0.6 + n * 0.95 + 1 }; };
  ESP.cipreste = (r) => { const h = 6 + r() * 1.5; return { tronco: [[cilindro(0.14, 0.1, 0.8, 0, 0, 0), '#4e342e']], copa: [[bolha(0.75, 0, h * 0.5, 0, 1, h / 1.5, 1), '#2e5e33'], [bolha(0.55, 0.1, h * 0.62, 0.05, 1, h / 2.2, 1), '#386b3c']], altura: h + 0.5 }; };
  ESP.pinheiro_neve = (r) => { const copa = []; const n = 5; for (let i = 0; i < n; i++) { copa.push([cone(1.7 - i * 0.3, 1.8, 0, 1 + i * 1.05, 0, 7), '#2a6f3f']); copa.push([cone(1.2 - i * 0.22, 0.6, 0, 2.2 + i * 1.05, 0, 7), '#f4f8fc']); } return { tronco: [[cilindro(0.22, 0.14, 1.6, 0, 0, 0), '#5d4037']], copa, altura: 1 + n * 1.05 + 1 }; };
  ESP.acacia = (r) => { const h = 3 + r() * 0.8; const t = [[cilindro(0.16, 0.1, h, 0, 0, 0, 0.12, -0.05), '#5d4a3a']]; for (const s2 of [-1, 1]) t.push([cilindro(0.08, 0.05, 1.8, 0, h * 0.75, 0, 0.2 * s2, s2 * 0.8), '#5d4a3a']); const copa = []; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; copa.push([bolha(1.3, Math.cos(a) * 1.4, h + 0.9, Math.sin(a) * 1.4, 1.2, 0.28, 1.2), i % 2 ? '#7c9a3a' : '#6b8e23']); } copa.push([bolha(1.6, 0, h + 1.05, 0, 1.5, 0.3, 1.5), '#86a83f']); return { tronco: t, copa, altura: h + 1.5 }; };
  // ---------- palmeiras ----------
  ESP.palmeira_imperial = (r) => { const h = 11 + r() * 2; const copa = []; for (let i = 0; i < 10; i++) copa.push(folhaLonga(3.4, 0.32, 2.0 + r() * 0.3, (i / 10) * TAU, 0, h + 1.2, 0, i % 2 ? '#3a8f3c' : '#4caf50')); return { tronco: [[cilindro(0.3, 0.22, h, 0, 0, 0, 0, 0, 8), '#bdbdbd'], [cilindro(0.24, 0.24, 1.4, 0, h, 0, 0, 0, 8), '#7cb342']], copa, altura: h + 3 }; };
  ESP.palmeira_leque = (r) => { const h = 3 + r(); const copa = []; for (let i = 0; i < 9; i++) copa.push(leque(1.1, Math.cos(i * 0.7) * 0.6, h + 0.6 + (i % 3) * 0.35, Math.sin(i * 0.7) * 0.6, 0.9 - (i % 3) * 0.3, (i / 9) * TAU, i % 2 ? '#43a047' : '#2e7d32')); return { tronco: [[cilindro(0.22, 0.18, h + 0.5, 0, 0, 0, 0, 0, 7), '#8d6e63']], copa, altura: h + 2 }; };
  ESP.buriti = (r) => { const h = 8 + r() * 2; const copa = []; for (let i = 0; i < 12; i++) copa.push(leque(1.6, Math.cos(i) * 0.9, h + (i % 3) * 0.4, Math.sin(i) * 0.9, 0.7 + (i % 2) * 0.4, (i / 12) * TAU, i % 2 ? '#4c8c3a' : '#5ea547')); const frutos = [0, 1, 2, 3].map((i) => [bolha(0.3, Math.cos(i * 1.6) * 0.5, h - 0.6, Math.sin(i * 1.6) * 0.5, 1, 1.3, 1, 0), '#7a3b1e']); return { tronco: [[cilindro(0.32, 0.28, h, 0, 0, 0, 0, 0, 8), '#8a7660']], copa, frutos, altura: h + 2.5 }; };
  // ---------- áridas ----------
  ESP.mandacaru = (r) => { const t = [[cilindro(0.2, 0.22, 3.6, 0, 0, 0, 0, 0, 8), '#4a8c5c']]; for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + r(); const y = 1.2 + r() * 1.2; t.push([cilindro(0.11, 0.12, 0.6, Math.cos(a) * 0.25, y, Math.sin(a) * 0.25, Math.sin(a) * 1.5, -Math.cos(a) * 1.5, 7), '#4a8c5c']); t.push([cilindro(0.11, 0.12, 1.4 + r(), Math.cos(a) * 0.75, y + 0.1, Math.sin(a) * 0.75, 0, 0, 7), '#55996a']); } return { tronco: [], copa: t, altura: 4 }; };
  ESP.saguaro = (r) => { const c = [[cilindro(0.3, 0.32, 5, 0, 0, 0, 0, 0, 9), '#5a8f4a'], [bolha(0.3, 0, 5, 0, 1, 0.8, 1), '#5a8f4a']]; for (const s of [-1, 1]) { c.push([cilindro(0.17, 0.17, 0.8, s * 0.4, 1.8 + (s > 0 ? 0.6 : 0), 0, 0, -s * Math.PI / 2, 8), '#5a8f4a']); c.push([cilindro(0.17, 0.17, 1.6, s * 0.8, 1.8 + (s > 0 ? 0.6 : 0), 0, 0, 0, 8), '#64995a']); } return { tronco: [], copa: c, altura: 5.3 }; };
  ESP.palma_cacto = (r) => { const c = []; const pad = (x, y, z, giro, inc) => { const g = new THREE.SphereGeometry(0.28, 8, 6); g.scale(1, 1.25, 0.25); g.rotateZ(inc); g.rotateY(giro); g.translate(x, y, z); return [g, '#6fa35a']; }; c.push(pad(0, 0.3, 0, 0, 0)); c.push(pad(0.2, 0.75, 0.05, 0.4, -0.4)); c.push(pad(-0.22, 0.7, -0.05, -0.5, 0.5)); c.push(pad(0.05, 1.15, 0, 0.9, 0.1)); for (let i = 0; i < 4; i++) c.push([bolha(0.06, (i - 1.5) * 0.15, 1.45 - (i % 2) * 0.3, 0.05, 1, 1.2, 1, 0), '#e91e63']); return { tronco: [], copa: c, altura: 1.5 }; };
  ESP.suculenta = (r) => { const c = []; for (let k = 0; k < 3; k++) for (let i = 0; i < 7; i++) { const g = new THREE.SphereGeometry(0.07 - k * 0.015, 5, 4); g.scale(1, 0.5, 2.2); g.translate(0, 0, 0.1 - k * 0.025); g.rotateX(-0.5 - k * 0.3); g.rotateY((i / 7) * TAU + k * 0.4); g.translate(0, 0.05 + k * 0.03, 0); c.push([g, k ? '#9ccc9c' : '#78a878']); } return { tronco: [], copa: c, altura: 0.2 }; };
  ESP.babosa = (r) => { const c = []; for (let i = 0; i < 10; i++) c.push(folhaLonga(0.6 + r() * 0.2, 0.06, 0.4 + (i % 3) * 0.25, (i / 10) * TAU, 0, 0, 0, i % 2 ? '#7cb38a' : '#6aa67a')); return { tronco: [], copa: c, altura: 0.7 }; };
  // ---------- arbustos e flores ----------
  ESP.topiaria = (r) => ({ tronco: [[cilindro(0.06, 0.05, 0.4, 0, 0, 0), '#6d4c41']], copa: [[bolha(0.55, 0, 0.85, 0, 1, 1, 1, 2), '#2e7d32']], altura: 1.4 });
  const arbustoFlor = (cor1, cor2, folha = '#4a8a3c') => (r) => { const c = copaRedonda(r, 0.45, 6, 0.55, [folha, '#558b2f'], 0.75); for (let i = 0; i < 14; i++) { const a = r() * TAU; const d = 0.35 + r() * 0.3; c.push([bolha(0.12, Math.cos(a) * d, 0.55 + r() * 0.4, Math.sin(a) * d, 1, 0.8, 1, 0), i % 2 ? cor1 : cor2]); } return { tronco: [], copa: c, altura: 1.1 }; };
  ESP.hortensia = arbustoFlor('#7e9cf0', '#a1b4ff');
  ESP.azaleia = arbustoFlor('#f06292', '#f8bbd0');
  ESP.roseira = arbustoFlor('#d32f2f', '#e53935', '#33691e');
  const canteiro = (corFlor, corMiolo, alt = 0.45, n = 12) => (r) => { const c = []; for (let i = 0; i < n; i++) { const a = r() * TAU; const d = r() * 0.45; const x = Math.cos(a) * d; const z = Math.sin(a) * d; const h = alt * (0.8 + r() * 0.4); c.push([cilindro(0.012, 0.012, h, x, 0, z, 0, 0, 4), '#558b2f']); c.push([bolha(0.06, x, h, z, 1, 0.75, 1, 0), corFlor[i % corFlor.length]]); if (corMiolo) c.push([bolha(0.025, x, h + 0.04, z, 1, 0.6, 1, 0), corMiolo]); } return { tronco: [], copa: c, altura: alt + 0.1 }; };
  ESP.tulipas = canteiro(['#e53935', '#fdd835', '#ec407a', '#8e24aa'], null, 0.42);
  ESP.lirios = canteiro(['#fafafa', '#fff8e1'], '#ffb300', 0.6, 9);
  ESP.margaridas = canteiro(['#ffffff'], '#fbc02d', 0.32, 16);
  ESP.lavanda = (r) => { const c = []; for (let i = 0; i < 18; i++) { const a = r() * TAU; const d = r() * 0.4; c.push([cilindro(0.01, 0.01, 0.4, Math.cos(a) * d, 0, Math.sin(a) * d, (r() - 0.5) * 0.3, (r() - 0.5) * 0.3, 3), '#7c9a6e']); c.push([bolha(0.035, Math.cos(a) * d, 0.45 + r() * 0.08, Math.sin(a) * d, 1, 2.6, 1, 0), '#8e7cc3']); } return { tronco: [], copa: c, altura: 0.6 }; };
  ESP.canteiro_girassol = (r) => { const c = []; for (let i = 0; i < 5; i++) { const x = (i % 3 - 1) * 0.4; const z = (Math.floor(i / 3) - 0.5) * 0.4; const h = 1.5 + r() * 0.5; c.push([cilindro(0.025, 0.03, h, x, 0, z, 0, 0, 5), '#558b2f']); const f = new THREE.CylinderGeometry(0.22, 0.22, 0.04, 12); f.rotateX(1.2); f.translate(x, h, z + 0.05); c.push([f, '#fdd835']); const m = new THREE.CylinderGeometry(0.1, 0.1, 0.05, 10); m.rotateX(1.2); m.translate(x, h, z + 0.07); c.push([m, '#5d4037']); } return { tronco: [], copa: c, altura: 2.1 }; };
  ESP.touceira = (r) => { const c = []; for (let i = 0; i < 16; i++) c.push(folhaLonga(0.9 + r() * 0.5, 0.05, 0.15 + r() * 0.4, (i / 16) * TAU + r(), 0, 0, 0, i % 2 ? '#8bc34a' : '#9ccc65')); return { tronco: [], copa: c, altura: 1.3 }; };
  ESP.samambaia_xaxim = (r) => { const h = 2.2 + r() * 0.6; const copa = []; for (let i = 0; i < 10; i++) copa.push(folhaLonga(1.8, 0.28, 1.3 + r() * 0.3, (i / 10) * TAU, 0, h, 0, i % 2 ? '#2e7d32' : '#43a047')); return { tronco: [[cilindro(0.18, 0.2, h, 0, 0, 0, 0, 0, 7), '#4e342e']], copa, altura: h + 1.2 }; };
  // ---------- aquáticas ----------
  ESP.vitoria_regia = (r) => { const c = []; for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + r(); const d = i ? 1.2 : 0; const g = new THREE.CylinderGeometry(0.75, 0.75, 0.06, 18); g.translate(Math.cos(a) * d, 0.04, Math.sin(a) * d); c.push([g, '#4caf50']); const b = new THREE.TorusGeometry(0.74, 0.05, 4, 18); b.rotateX(Math.PI / 2); b.translate(Math.cos(a) * d, 0.09, Math.sin(a) * d); c.push([b, '#8bc34a']); } c.push([bolha(0.18, 0.5, 0.2, 0.6, 1, 0.8, 1, 1), '#f8bbd0']); return { tronco: [], copa: c, altura: 0.3 }; };
  ESP.taboa = (r) => { const c = []; for (let i = 0; i < 9; i++) { const a = r() * TAU; const d = r() * 0.35; const x = Math.cos(a) * d; const z = Math.sin(a) * d; const h = 1.3 + r() * 0.5; c.push([cilindro(0.012, 0.015, h, x, 0, z, 0, 0, 4), '#7cb342']); c.push([cilindro(0.045, 0.045, 0.28, x, h - 0.2, z, 0, 0, 6), '#6d4c41']); c.push(folhaLonga(1.2, 0.04, 0.2, r() * TAU, x, 0, z, '#8bc34a')); } return { tronco: [], copa: c, altura: 1.9 }; };
  ESP.aguape = (r) => { const c = []; for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; c.push([bolha(0.12, Math.cos(a) * 0.15, 0.1, Math.sin(a) * 0.15, 1, 0.6, 1.4, 0), '#43a047']); } c.push([cilindro(0.012, 0.012, 0.35, 0, 0, 0, 0, 0, 4), '#558b2f']); for (let i = 0; i < 5; i++) c.push([bolha(0.045, (i - 2) * 0.03, 0.32 + i * 0.03, 0, 1, 1, 1, 0), '#b39ddb']); return { tronco: [], copa: c, altura: 0.5 }; };
  ESP.alga_marinha = (r) => { const c = []; for (let i = 0; i < 6; i++) { const a = r() * TAU; const d = r() * 0.3; let x = Math.cos(a) * d; let y = 0; const z = Math.sin(a) * d; for (let k = 0; k < 6; k++) { c.push([bolha(0.09, x, y + 0.25, z, 0.5, 2.2, 1.4, 0), k % 2 ? '#558b2f' : '#689f38']); y += 0.45; x += Math.sin(k + i) * 0.08; } } return { tronco: [], copa: c, altura: 2.8 }; };
  // ---------- ornamentais (vaso) ----------
  const vaso = (cor = '#bf6b3a') => [[cilindro(0.2, 0.16, 0.32, 0, 0, 0, 0, 0, 10), cor], [cilindro(0.18, 0.18, 0.02, 0, 0.3, 0, 0, 0, 10), '#5d4037']];
  ESP.espada_sao_jorge = (r) => { const c = []; for (let i = 0; i < 9; i++) c.push(folhaLonga(0.8 + r() * 0.3, 0.06, 0.05 + r() * 0.12, r() * TAU, (r() - 0.5) * 0.15, 0.3, (r() - 0.5) * 0.15, i % 2 ? '#2e7d32' : '#9e9d24')); return { tronco: vaso('#455a64'), copa: c, altura: 1.3 }; };
  ESP.costela_adao = (r) => { const c = []; for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; c.push([cilindro(0.012, 0.012, 0.6, 0, 0.3, 0, Math.sin(a) * 0.6, -Math.cos(a) * 0.6, 4), '#558b2f']); const g = new THREE.CircleGeometry(0.22, 7); g.rotateX(-1.1); g.rotateY(-a + Math.PI / 2); g.translate(Math.cos(a) * 0.42, 0.75, Math.sin(a) * 0.42); c.push([g, i % 2 ? '#2e7d32' : '#388e3c']); } return { tronco: vaso('#eceff1'), copa: c, altura: 1.1 }; };
  ESP.bonsai = (r) => ({ tronco: [[cilindro(0.3, 0.26, 0.12, 0, 0, 0, 0, 0, 10), '#455a64'], [cilindro(0.06, 0.04, 0.4, 0, 0.1, 0, 0.3, 0.2), '#6d4c41']], copa: [[bolha(0.17, 0.05, 0.5, 0.06, 1.3, 0.6, 1), '#33691e'], [bolha(0.12, -0.12, 0.42, -0.05, 1.3, 0.6, 1), '#558b2f']], altura: 0.65 });
  // ---------- agrícolas ----------
  ESP.pe_milho = (r) => { const h = 1.9 + r() * 0.4; const c = [[cilindro(0.03, 0.04, h, 0, 0, 0, 0, 0, 5), '#7cb342']]; for (let i = 0; i < 7; i++) c.push(folhaLonga(0.9, 0.06, 1.0 + r() * 0.3, (i / 7) * TAU * 1.3, 0, 0.3 + i * 0.22, 0, i % 2 ? '#8bc34a' : '#689f38')); c.push([cilindro(0.01, 0.005, 0.4, 0, h, 0, 0, 0, 3), '#e0c068']); const f = [[bolha(0.06, 0.08, h * 0.55, 0, 1, 2.6, 1, 0), '#f2d23a'], [bolha(0.065, 0.08, h * 0.55 - 0.02, 0, 1.05, 2.5, 1.05, 0), '#9ccc65']]; return { tronco: [], copa: c, frutos: [f[0]], altura: h + 0.4 }; };
  ESP.pe_trigo = (r) => { const c = []; for (let i = 0; i < 14; i++) { const a = r() * TAU; const d = r() * 0.25; const x = Math.cos(a) * d; const z = Math.sin(a) * d; const h = 0.8 + r() * 0.2; c.push([cilindro(0.008, 0.008, h, x, 0, z, (r() - 0.5) * 0.15, (r() - 0.5) * 0.15, 3), '#c9b458']); c.push([bolha(0.025, x, h + 0.06, z, 1, 3, 1, 0), '#e0c068']); } return { tronco: [], copa: c, altura: 1.05 }; };
  ESP.pe_cafe = (r) => { const c = copaRedonda(r, 0.7, 7, 0.55, ['#2e7d32', '#1b5e20'], 1.5); return { tronco: [[cilindro(0.05, 0.04, 0.5, 0, 0, 0), '#6d4c41']], copa: c, frutos: frutasNaCopa(r, 22, 0.55, 0.8, 0.03, '#c62828', 1.4), altura: 1.6 }; };
  ESP.cana = (r) => { const c = []; for (let i = 0; i < 8; i++) { const a = r() * TAU; const d = r() * 0.3; const x = Math.cos(a) * d; const z = Math.sin(a) * d; const h = 2.4 + r() * 0.8; for (let k = 0; k < 4; k++) c.push([cilindro(0.035, 0.035, h / 4, x, (h / 4) * k, z, 0, 0, 5), k % 2 ? '#9e9d24' : '#afb42b']); c.push(folhaLonga(1.1, 0.05, 0.7, r() * TAU, x, h, z, '#7cb342')); c.push(folhaLonga(1.1, 0.05, 1.1, r() * TAU, x, h - 0.4, z, '#8bc34a')); } return { tronco: [], copa: c, altura: 3.4 }; };
  ESP.tomateiro = (r) => { const c = [[cilindro(0.015, 0.015, 1.4, 0.12, 0, 0, 0, 0, 4), '#a1887f']]; c.push(...copaRedonda(r, 0.6, 6, 0.32, ['#388e3c', '#43a047'], 1.6)); return { tronco: [], copa: c, frutos: frutasNaCopa(r, 9, 0.33, 0.6, 0.06, '#e53935', 1.6), altura: 1.4 }; };
  ESP.morangueiro = (r) => { const c = []; for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; const g = new THREE.CircleGeometry(0.09, 6); g.rotateX(-1.2); g.rotateY(-a + Math.PI / 2); g.translate(Math.cos(a) * 0.12, 0.12, Math.sin(a) * 0.12); c.push([g, '#43a047']); } const f = []; for (let i = 0; i < 5; i++) { const a = i * 1.3; const g = new THREE.ConeGeometry(0.035, 0.07, 6); g.rotateX(Math.PI); g.translate(Math.cos(a) * 0.17, 0.05, Math.sin(a) * 0.17); f.push([g, '#e53935']); } return { tronco: [], copa: c, frutos: f, altura: 0.2 }; };
  ESP.parreira = (r) => { const t = []; for (const x of [-1, 1]) t.push([cilindro(0.04, 0.04, 2, x, 0, 0, 0, 0, 5), '#6d4c41']); t.push([cilindro(0.025, 0.025, 2.2, 0, 2, 0, 0, Math.PI / 2, 4), '#6d4c41']); const c = []; for (let i = 0; i < 9; i++) c.push([bolha(0.28, -0.9 + i * 0.22, 1.95 + (i % 2) * 0.1, 0, 1, 0.6, 1.2), i % 2 ? '#558b2f' : '#689f38']); const f = []; for (let k = 0; k < 4; k++) for (let i = 0; i < 6; i++) f.push([bolha(0.035, -0.6 + k * 0.4 + (i % 2) * 0.04, 1.72 - Math.floor(i / 2) * 0.06, 0.12, 1, 1, 1, 0), '#6a1b9a']); return { tronco: t, copa: c, frutos: f, altura: 2.3 }; };
  ESP.algodoeiro = (r) => ({ tronco: [[cilindro(0.025, 0.02, 0.8, 0, 0, 0, 0, 0, 4), '#6d4c41']], copa: copaRedonda(r, 0.65, 5, 0.35, ['#558b2f', '#689f38'], 1), frutos: frutasNaCopa(r, 10, 0.36, 0.7, 0.05, '#fafafa', 1), altura: 1.1 });
  ESP.pe_alface = (r) => { const c = []; for (let k = 0; k < 2; k++) for (let i = 0; i < 7; i++) { const g = new THREE.SphereGeometry(0.09, 6, 4, 0, Math.PI); g.rotateX(-0.6 - k * 0.5); g.rotateY((i / 7) * TAU + k * 0.4); g.translate(0, 0.06 + k * 0.03, 0); c.push([g, k ? '#9ccc65' : '#7cb342']); } return { tronco: [], copa: c, altura: 0.22 }; };
  // ---------- rasteiras ----------
  ESP.trevo = (r) => { const c = []; for (let i = 0; i < 20; i++) { const a = r() * TAU; const d = r() * 0.5; for (let k = 0; k < 3; k++) { const g = new THREE.CircleGeometry(0.03, 5); g.rotateX(-Math.PI / 2); g.translate(Math.cos(a) * d + Math.cos(k * 2.1) * 0.03, 0.05, Math.sin(a) * d + Math.sin(k * 2.1) * 0.03); c.push([g, '#4caf50']); } } return { tronco: [], copa: c, altura: 0.08 }; };
  ESP.musgo = (r) => { const c = []; for (let i = 0; i < 10; i++) { const a = r() * TAU; const d = r() * 0.5; c.push([bolha(0.12 + r() * 0.08, Math.cos(a) * d, 0, Math.sin(a) * d, 1, 0.4, 1, 1), i % 2 ? '#558b2f' : '#689f38']); } return { tronco: [], copa: c, altura: 0.1 }; };
  ESP.folhagem = (r) => { const c = []; for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; const g = new THREE.SphereGeometry(0.18, 6, 4, 0, Math.PI); g.scale(1, 0.25, 1.6); g.rotateX(-0.5); g.rotateY(-a); g.translate(Math.cos(a) * 0.2, 0.2, Math.sin(a) * 0.2); c.push([g, i % 2 ? '#2e7d32' : '#43a047']); } return { tronco: [], copa: c, altura: 0.5 }; };

  return ESP;
}

// Grupos para distribuição automática por bioma (V4)
export const BIOMAS = {
  tropical: { arvores: ['coqueiro', 'bananeira', 'jaqueira', 'mangueira', 'palmeira', 'cajueiro', 'bambu', 'ipe_amarelo'], chao: ['samambaia', 'folhagem', 'touceira', 'flores', 'arbusto', 'samambaia_xaxim'] },
  temperado: { arvores: ['carvalho', 'bordo', 'betula', 'abeto', 'cipreste', 'cerejeira', 'salgueiro'], chao: ['arbusto', 'samambaia', 'musgo', 'cogumelos', 'tronco_caido', 'trevo'] },
  frutifero: { arvores: ['laranjeira', 'macieira', 'limoeiro', 'abacateiro', 'jabuticabeira', 'mangueira'], chao: ['arbusto', 'capim', 'flores'] },
  savana: { arvores: ['acacia', 'acacia', 'cajueiro', 'buriti'], chao: ['touceira', 'capim', 'pedra', 'arbusto'] },
  arido: { arvores: ['mandacaru', 'saguaro', 'palma_cacto', 'cacto'], chao: ['suculenta', 'babosa', 'pedra', 'capim', 'cacto_redondo'] },
  polar: { arvores: ['pinheiro_neve', 'abeto'], chao: ['pedra', 'musgo'] },
  aquatico: { arvores: ['taboa', 'mangue'], chao: ['vitoria_regia', 'aguape', 'taboa'] },
  jardim: { arvores: ['topiaria', 'cerejeira', 'ipe_rosa'], chao: ['hortensia', 'azaleia', 'roseira', 'tulipas', 'margaridas', 'lavanda', 'lirios'] },
  agricola: { arvores: ['pe_milho', 'cana'], chao: ['pe_trigo', 'pe_alface', 'morangueiro', 'tomateiro', 'algodoeiro', 'pe_cafe'] },
  urbano: { arvores: ['ipe_amarelo', 'ipe_roxo', 'palmeira_imperial', 'cerejeira'], chao: ['topiaria', 'margaridas', 'touceira'] },
  submarino: { arvores: ['alga_marinha'], chao: ['alga_marinha'] },
};
