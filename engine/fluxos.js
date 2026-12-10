// Fluxos de material: partículas animadas que mostram o PROCESSO (pedra caindo da caçamba, líquido sendo espirrado,
// areia, água, concreto, fumaça, vapor, poeira, fogo, fagulhas). Tudo é função pura do tempo t, então o render é exato.
//
// storyboard (dentro da cena):
//   "fluxos": [{ "material": "pedra", "origem": {"ancora":"cam","desloca":[0,2,-4.6]}, "destino": [0,0.3,-8],
//                "taxa": 40, "de": 28, "ate": 31 }]
// origem/destino: [x,y,z] no mundo OU { ancora: "id", desloca: [dx,dy,dz] } (segue o objeto/personagem, girando com ele).

import * as THREE from 'three';
import { compartilhar } from '../assets/index.js';

export const MATERIAIS = {
  pedra: { cores: ['#8e9196', '#6d7077', '#a39e94', '#7b6f64'], forma: 'rocha', tam: 0.17, modo: 'queda', vida: 0.8 },
  brita: { cores: ['#9a9a94', '#7d7e84', '#b0aca3'], forma: 'rocha', tam: 0.1, modo: 'queda', vida: 0.8 },
  areia: { cores: ['#dcc58f', '#cdb27a', '#e6d3a1'], forma: 'rocha', tam: 0.06, modo: 'queda', vida: 0.8 },
  terra: { cores: ['#7a5a3a', '#6a4a2c', '#8a6a46'], forma: 'rocha', tam: 0.15, modo: 'queda', vida: 0.9 },
  concreto: { cores: ['#b5b5b0', '#a0a09b', '#c4c4bf'], forma: 'rocha', tam: 0.14, modo: 'queda', vida: 0.8 },
  asfalto: { cores: ['#101114', '#1a1b20', '#23242a'], forma: 'gota', tam: 0.13, modo: 'jato', vida: 0.6, brilho: true },
  agua: { cores: ['#5fb4ee', '#8fd0f7', '#4aa3e0'], forma: 'gota', tam: 0.1, modo: 'jato', vida: 0.7, opac: 0.8 },
  fumaca: { cores: ['#5d6068', '#7a7d85', '#8e9199'], forma: 'nuvem', tam: 0.8, modo: 'sobe', vida: 3.4, opac: 0.55, sobe: 5.5, taxa: 6 },
  vapor: { cores: ['#ffffff', '#eef3f8'], forma: 'nuvem', tam: 0.5, modo: 'sobe', vida: 2.2, opac: 0.45, sobe: 2.6, taxa: 8 },
  poeira: { cores: ['#d2c4a2', '#bfae8a'], forma: 'nuvem', tam: 0.45, modo: 'sobe', vida: 1.5, opac: 0.5, sobe: 1.2, taxa: 10 },
  ar: { cores: ['#dff1ff', '#ffffff'], forma: 'nuvem', tam: 0.14, modo: 'jato', vida: 1.0, opac: 0.35, basico: true, arco: 0.1 },
  bolha: { cores: ['#e8f6ff', '#ffffff'], forma: 'gota', tam: 0.07, modo: 'sobe', vida: 1.6, opac: 0.55, basico: true, sobe: 1.6, taxa: 14 },
  neve: { cores: ['#ffffff', '#eaf3fb'], forma: 'gota', tam: 0.06, modo: 'queda', vida: 2.4, basico: true },
  eletricidade: { cores: ['#fff27a', '#7fd7ff', '#ffffff'], forma: 'gota', tam: 0.07, modo: 'caminho', vida: 1.0, basico: true, taxa: 28 },
  luz: { cores: ['#fff6b0', '#ffe066'], forma: 'gota', tam: 0.09, modo: 'jato', vida: 0.9, opac: 0.8, basico: true, arco: 0 },
  fagulha: { cores: ['#ffc14d', '#ff8a1f', '#fff0a0'], forma: 'gota', tam: 0.05, modo: 'jato', vida: 0.6, basico: true },
  fogo: { cores: ['#ffb020', '#ff6a00', '#ffd54a'], forma: 'nuvem', tam: 0.4, modo: 'sobe', vida: 0.7, basico: true, sobe: 1.8, taxa: 24 },
  // novos
  folhas: { cores: ['#6ab04c', '#f0932b', '#e8c547', '#badc58'], forma: 'folha', tam: 0.16, modo: 'area', vida: 3.2, taxa: 10 },
  petalas: { cores: ['#ff9ff3', '#feca57', '#ffffff', '#ff6b81'], forma: 'folha', tam: 0.09, modo: 'area', vida: 3, taxa: 14 },
  confete: { cores: ['#ffd60a', '#ff4fa3', '#2fd0ff', '#2fb344', '#ff9800', '#ab47bc'], forma: 'papel', tam: 0.1, modo: 'area', vida: 2.6, taxa: 60, basico: true },
  chuva: { cores: ['#a8d8ff', '#cfe9ff'], forma: 'risco', tam: 0.05, modo: 'area', vida: 0.9, basico: true, opac: 0.7, taxa: 120, queda: 12 },
  estrelas: { cores: ['#fff6b0', '#ffe066', '#ffffff'], forma: 'estrela', tam: 0.14, modo: 'jato', vida: 1.1, basico: true, arco: 0.5, taxa: 16 },
  dinheiro: { cores: ['#6fcf73', '#4caf50', '#a5d6a7'], forma: 'papel', tam: 0.2, modo: 'area', vida: 2.6, taxa: 12 },
  coracoes: { cores: ['#ff4f81', '#ff7aa2', '#e53935'], forma: 'coracao', tam: 0.16, modo: 'sobe', vida: 2, basico: true, sobe: 2.2, taxa: 5 },
  celulas: { cores: ['#d32f2f', '#e53935', '#c62828'], forma: 'disco', tam: 0.12, modo: 'caminho', vida: 1.5, taxa: 20 },
  oxigenio: { cores: ['#4fc3f7', '#81d4fa'], forma: 'gota', tam: 0.09, modo: 'jato', vida: 1.2, basico: true, arco: 0.2, taxa: 18 },
  co2: { cores: ['#90a4ae', '#78909c'], forma: 'gota', tam: 0.1, modo: 'sobe', vida: 1.6, basico: true, sobe: 1.4, taxa: 12 },
  // V5 (caminhos internos dos objetos "por dentro")
  gas: { cores: ['#d4e157', '#e6ee9c', '#c0ca33'], forma: 'gota', tam: 0.08, modo: 'caminho', vida: 1.0, basico: true, opac: 0.85, taxa: 30 },
  sangue_venoso: { cores: ['#5c6bc0', '#3949ab', '#7e57c2'], forma: 'disco', tam: 0.12, modo: 'caminho', vida: 1.5, taxa: 20 },
  comida: { cores: ['#a1887f', '#ffb74d', '#8d6e63', '#ffe082'], forma: 'rocha', tam: 0.08, modo: 'caminho', vida: 1.5, taxa: 14 },
  seiva: { cores: ['#ffb300', '#ffca28', '#ffa000'], forma: 'gota', tam: 0.07, modo: 'caminho', vida: 1.5, opac: 0.85, taxa: 18 },
  esgoto: { cores: ['#6d4c41', '#8d6e63', '#795548'], forma: 'gota', tam: 0.09, modo: 'jato', vida: 0.8, opac: 0.9 },
  moleculas: { cores: ['#ef5350', '#ffffff', '#42a5f5', '#ffee58'], forma: 'gota', tam: 0.08, modo: 'orbita', vida: 3, taxa: 10 },
  calor: { cores: ['#ff7043', '#ffab40', '#ff5252'], forma: 'anel', tam: 0.5, modo: 'anel', vida: 1.4, basico: true, opac: 0.7, taxa: 2.5 },
  som: { cores: ['#ffffff', '#e1f5fe'], forma: 'anel', tam: 0.6, modo: 'anel', vida: 1.2, basico: true, opac: 0.7, taxa: 3 },
  sinal: { cores: ['#42a5f5', '#90caf9'], forma: 'anel', tam: 0.7, modo: 'anel', vida: 1.4, basico: true, opac: 0.8, taxa: 2.5 },
  dados: { cores: ['#00e5ff', '#76ff03', '#ffffff'], forma: 'cubo', tam: 0.07, modo: 'caminho', vida: 1.2, basico: true, taxa: 24 },
  cheiro: { cores: ['#7cb342', '#9ccc65', '#558b2f'], forma: 'onda', tam: 0.5, modo: 'onda', vida: 2.2, basico: true, opac: 0.75, sobe: 2.4, taxa: 3 },
};

const GEO = {};
function formaPlana(pontos) {
  const sh = new THREE.Shape(pontos.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.25, bevelEnabled: false });
  g.center();
  return g;
}
function geometria(forma) {
  if (!GEO[forma]) {
    if (forma === 'gota') GEO[forma] = new THREE.SphereGeometry(1, 6, 4);
    else if (forma === 'nuvem') GEO[forma] = new THREE.IcosahedronGeometry(1, 1);
    else if (forma === 'folha') { const g = new THREE.SphereGeometry(1, 6, 4); g.scale(1, 0.18, 0.6); GEO[forma] = g; }
    else if (forma === 'papel') GEO[forma] = new THREE.BoxGeometry(1, 0.04, 0.55);
    else if (forma === 'risco') GEO[forma] = new THREE.BoxGeometry(0.3, 6, 0.3);
    else if (forma === 'cubo') GEO[forma] = new THREE.BoxGeometry(1, 1, 1);
    else if (forma === 'disco') { const g = new THREE.CylinderGeometry(1, 1, 0.35, 12); g.rotateX(Math.PI / 2); GEO[forma] = g; }
    else if (forma === 'anel') GEO[forma] = new THREE.TorusGeometry(1, 0.06, 4, 28);
    else if (forma === 'estrela') GEO[forma] = formaPlana(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 + Math.PI / 2; const r = i % 2 ? 0.45 : 1; return [Math.cos(a) * r, Math.sin(a) * r]; }));
    else if (forma === 'coracao') GEO[forma] = formaPlana(Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return [0.06 * 16 * Math.sin(a) ** 3, 0.06 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]; }));
    else if (forma === 'onda') { const pts = Array.from({ length: 16 }, (_, i) => new THREE.Vector3(Math.sin(i * 0.9) * 0.18, i / 15, 0)); GEO[forma] = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, 0.045, 5, false); }
    else GEO[forma] = new THREE.IcosahedronGeometry(1, 0);
  }
  compartilhar(GEO[forma]);
  return GEO[forma];
}

// número pseudo-aleatório determinístico (0..1) a partir de 3 inteiros
const h = (a, b, c) => { const x = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return x - Math.floor(x); };

const O = new THREE.Vector3();
const D = new THREE.Vector3();
const P = new THREE.Vector3();
const S = new THREE.Vector3();
const Q = new THREE.Quaternion();
const E = new THREE.Euler();
const M = new THREE.Matrix4();
const COR = new THREE.Color();

// resolver(ponto, t, out) → converte origem/destino ({ancora} ou [x,y,z]) em coordenadas do mundo no instante t
export function criarFluxo(spec, resolver) {
  const m = MATERIAIS[spec.material];
  if (!m) throw new Error(`Fluxo com material "${spec.material}" desconhecido (opções: ${Object.keys(MATERIAIS).join(', ')}).`);
  // "caminho": as partículas percorrem uma linha quebrada de pontos [x,y,z] (cano, fio, veia, esteira...)
  const caminho = spec.caminho && spec.caminho.length >= 2 ? spec.caminho : null;
  const modo = caminho ? 'caminho' : (m.modo === 'caminho' && !caminho ? 'jato' : spec.modo || m.modo);
  const taxa = spec.taxa ?? m.taxa ?? 40;
  let acum = [0];
  if (caminho) {
    for (let i = 1; i < caminho.length; i++) acum.push(acum[i - 1] + Math.hypot(caminho[i][0] - caminho[i - 1][0], caminho[i][1] - caminho[i - 1][1], caminho[i][2] - caminho[i - 1][2]));
  }
  const compr = acum[acum.length - 1] || 1;
  const vida = spec.vida ?? (caminho ? compr / (spec.velocidade ?? 2) : m.vida);
  const tam = spec.tamanho ?? m.tam;
  const disp = spec.dispersao ?? (modo === 'sobe' ? 0.3 : 0.25);
  const esp = spec.espalha ?? 0.4;
  const arco = spec.arco ?? (modo === 'jato' ? 0.35 : 0);
  const subida = spec.subida ?? m.sobe ?? 2;
  const N = Math.min(1600, Math.max(1, Math.ceil(taxa * vida) + 2));
  const periodo = N / taxa;

  const material = m.basico
    ? new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: !!m.opac, opacity: m.opac ?? 1, fog: false })
    : new THREE.MeshStandardMaterial({
      color: '#ffffff', roughness: m.brilho ? 0.2 : 0.9, metalness: m.brilho ? 0.35 : 0, flatShading: true,
      transparent: !!m.opac, opacity: m.opac ?? 1, depthWrite: !m.opac,
    });
  const mesh = new THREE.InstancedMesh(geometria(m.forma), material, N);
  mesh.frustumCulled = false;
  mesh.castShadow = !m.opac && !m.basico;
  mesh.receiveShadow = false;
  for (let k = 0; k < N; k++) mesh.setColorAt(k, COR.set(m.cores[k % m.cores.length]));
  mesh.instanceColor.needsUpdate = true;

  const esconder = (k) => { M.makeScale(0, 0, 0); mesh.setMatrixAt(k, M); };

  return {
    mesh,
    atualizar(t) {
      const ativo = t >= spec.de && t < spec.ate + vida;
      mesh.visible = ativo;
      if (!ativo) return;
      for (let k = 0; k < N; k++) {
        const fase = k / taxa;
        const tt = t - spec.de - fase;
        if (tt < 0) { esconder(k); continue; }
        const ciclo = Math.floor(tt / periodo);
        const idade = tt - ciclo * periodo;
        const nasc = spec.de + fase + ciclo * periodo;
        if (nasc >= spec.ate || idade >= vida) { esconder(k); continue; }
        const u = idade / vida;
        const r1 = h(k, ciclo, 1);
        const r2 = h(k, ciclo, 2);
        const r3 = h(k, ciclo, 3);
        const r4 = h(k, ciclo, 4);
        const a1 = r1 * Math.PI * 2;
        const rd = Math.sqrt(r2) * disp;
        let escala = tam * (0.7 + 0.6 * r3);
        if (modo === 'caminho') {
          const s = u * compr;
          let i = 1;
          while (i < acum.length - 1 && acum[i] < s) i++;
          const seg = (s - acum[i - 1]) / Math.max(1e-6, acum[i] - acum[i - 1]);
          const A = caminho[i - 1];
          const B = caminho[i];
          P.set(A[0] + (B[0] - A[0]) * seg + Math.cos(a1) * rd, A[1] + (B[1] - A[1]) * seg + Math.sin(a1) * rd, A[2] + (B[2] - A[2]) * seg);
          if (u > 0.94) escala *= (1 - u) / 0.06;
          E.set(r1 * 6, r2 * 6, 0);
          Q.setFromEuler(E);
          S.set(escala, escala, escala);
          M.compose(P, Q, S);
          mesh.setMatrixAt(k, M);
          continue;
        }
        if (modo === 'area') {
          // cai sobre uma região [x0, z0, x1, z1] a partir da altura y (chuva, folhas, confete, dinheiro)
          const ar = spec.area || [-6, -6, 6, 6];
          const y0 = spec.altura ?? 8;
          const qx = ar[0] + (ar[2] - ar[0]) * r1;
          const qz = ar[1] + (ar[3] - ar[1]) * r2;
          const vq = m.queda ?? 3;
          const yy = Math.max(0.02, y0 - vq * idade * (vida > 0 ? 1 : 1));
          P.set(qx + Math.sin(idade * 2 + r3 * 6) * (m.queda ? 0 : 0.4), yy, qz + Math.cos(idade * 1.7 + r4 * 6) * (m.queda ? 0 : 0.3));
          if (u > 0.9) escala *= (1 - u) / 0.1;
          E.set(idade * 3 + r1 * 6, idade * 2 + r2 * 6, idade * 1.5);
          if (m.forma === 'risco') E.set(0, 0, 0.12);
          Q.setFromEuler(E);
          S.set(escala, escala, escala);
          M.compose(P, Q, S);
          mesh.setMatrixAt(k, M);
          continue;
        }
        resolver(spec.origem, nasc, O);
        if (modo === 'anel') {
          // anéis que crescem a partir da origem (som, sinal, calor); olham na direção "dir" (padrão: câmera em +Z)
          P.copy(O);
          const sR = tam * (0.3 + u * (spec.alcance ?? 1.6));
          E.set(spec.deitado ? Math.PI / 2 : 0, spec.giroAnel ?? 0, 0);
          Q.setFromEuler(E);
          S.set(sR, sR, sR * (1 - u * 0.7));
          if (u > 0.8) S.multiplyScalar(Math.max(0.001, (1 - u) / 0.2) * 0.3 + 0.7);
          M.compose(P, Q, S);
          mesh.setMatrixAt(k, M);
          continue;
        }
        if (modo === 'onda') {
          // linhas onduladas subindo (cheiro, mau cheiro, aroma)
          P.set(O.x + (r1 - 0.5) * disp * 2 + Math.sin(idade * 3 + r2 * 6) * 0.2, O.y + subida * u, O.z + (r2 - 0.5) * disp * 2);
          E.set(0, r3 * 6, Math.sin(idade * 4 + r1 * 6) * 0.3);
          Q.setFromEuler(E);
          const sc = tam * (0.6 + u) * (u > 0.75 ? (1 - u) * 4 : 1) * (u < 0.1 ? u * 10 : 1);
          S.set(sc, sc * 1.6, sc);
          M.compose(P, Q, S);
          mesh.setMatrixAt(k, M);
          continue;
        }
        if (modo === 'orbita') {
          // partículas girando em volta da origem (elétrons, moléculas agitadas)
          const raio = spec.raio ?? 0.8;
          const ang = (spec.giraVel ?? 2) * t + r1 * Math.PI * 2;
          const incl = r2 * Math.PI;
          P.set(O.x + Math.cos(ang) * raio, O.y + Math.sin(ang) * raio * Math.cos(incl), O.z + Math.sin(ang) * raio * Math.sin(incl));
          Q.identity();
          S.setScalar(escala * (u < 0.1 ? u * 10 : u > 0.9 ? (1 - u) * 10 : 1));
          M.compose(P, Q, S);
          mesh.setMatrixAt(k, M);
          continue;
        }
        if (modo === 'sobe') {
          P.set(O.x + Math.cos(a1) * rd + (spec.vento?.[0] ?? 0.35) * idade, O.y + subida * u, O.z + Math.sin(a1) * rd + (spec.vento?.[1] ?? 0) * idade);
          escala *= (0.5 + 1.3 * u) * (u > 0.75 ? (1 - u) * 4 : 1);
        } else {
          const ox = O.x + Math.cos(a1) * rd;
          const oz = O.z + Math.sin(a1) * rd;
          const oy = O.y + (r3 - 0.5) * 0.1;
          if (spec.destino) resolver(spec.destino, t, D); else D.set(O.x, 0, O.z);
          const a2 = r4 * Math.PI * 2;
          const r5 = Math.sqrt(h(k, ciclo, 5)) * esp;
          const dx = D.x + Math.cos(a2) * r5;
          const dz = D.z + Math.sin(a2) * r5;
          const dy = D.y;
          const ey = modo === 'queda' ? u * u : u;
          P.set(ox + (dx - ox) * u, oy + (dy - oy) * ey + (modo === 'jato' ? arco * 4 * u * (1 - u) : 0), oz + (dz - oz) * u);
          if (u > 0.9) escala *= (1 - u) / 0.1;
        }
        E.set(r1 * 6 + idade * 3, r2 * 6 + idade * 2, 0);
        Q.setFromEuler(E);
        S.set(escala, escala * (m.forma === 'gota' && modo === 'jato' ? 1.4 : 1), escala);
        M.compose(P, Q, S);
        mesh.setMatrixAt(k, M);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
