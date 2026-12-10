// V6 — arquibancada lotada: degraus low-poly + até 2 mil torcedores em InstancedMesh (3 desenhos no total).
// Desenhos: 1 malha dos degraus (cores por vértice) + 1 InstancedMesh por time (corpo e cabeça na mesma geometria,
// camisa na cor do time; instanceColor só dá a variação de tom de cada torcedor).
// Animação: função pura do tempo, atualizada em passos de 1/hz s (o pacote do Rust só grava as instâncias quando o
// passo muda: ~76 B por torcedor por passo). "parada" não grava nada além do primeiro quadro.

import * as THREE from 'three';
import { register, rng } from './kit.js';

const LIMITE = 2000;
const PASSO_ASSENTO = 0.55; // m entre torcedores na fileira

function comCor(geo, cor) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const c = new THREE.Color(cor);
  const arr = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < arr.length; i += 3) { arr[i] = c.r; arr[i + 1] = c.g; arr[i + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}
// junta geometrias não indexadas (position, normal, color) numa só
function juntar(lista) {
  const out = new THREE.BufferGeometry();
  for (const nome of ['position', 'normal', 'color']) {
    const arr = new Float32Array(lista.reduce((s, g) => s + g.attributes[nome].array.length, 0));
    let o = 0;
    for (const g of lista) { arr.set(g.attributes[nome].array, o); o += g.attributes[nome].array.length; }
    out.setAttribute(nome, new THREE.BufferAttribute(arr, 3));
  }
  return out;
}
const caixa = (w, h, d, x, y, z, cor) => comCor(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), cor);

// torcedor de pé (pés em y = 0, de frente para +Z), ~64 triângulos
function geoTorcedor(camisa, bracos) {
  const partes = [
    caixa(0.32, 0.8, 0.2, 0, 0, 0, '#37474f'),
    caixa(0.44, 0.62, 0.26, 0, 0.8, 0, camisa),
    comCor(new THREE.IcosahedronGeometry(0.15, 0).translate(0, 1.6, 0), '#e0ac69'),
    caixa(0.3, 0.08, 0.3, 0, 1.7, -0.01, '#3b2a20'),
  ];
  for (const s of [-1, 1]) {
    const cima = bracos === 'cima';
    const b = new THREE.BoxGeometry(0.11, 0.6, 0.12).translate(0, cima ? 0.3 : -0.3, 0);
    b.rotateZ(cima ? s * -0.5 : s * 0.12).translate(s * 0.27, 1.36, 0); // cima: braços em V; baixo: soltos
    partes.push(comCor(b, '#e0ac69'));
  }
  return juntar(partes);
}

register('arquibancada', {
  category: 'urbano',
  label: 'Arquibancada com torcida (V6)',
  description: 'Arquibancada de estádio em degraus com até 2 mil torcedores (2 cores de time + variação) pulando, balançando ou fazendo ola. Só 3 desenhos. Frente (campo) para +Z.',
  params: {
    torcedores: [1500, 'quantos torcedores (até 2000; limitado pelos lugares)'],
    fileiras: [24, 'número de degraus'],
    largura: [44, 'comprimento da arquibancada (m)'],
    corA: ['#d32f2f', 'camisa do time A (lado esquerdo)'],
    corB: ['#1565c0', 'camisa do time B (lado direito)'],
    mistura: [0, '0 = cada time de um lado; 1 = times misturados'],
    ocupacao: [0.92, 'fração dos lugares ocupados'],
    animacao: ['pula', 'pula | balanca | ola | parada'],
    comemora: ['ambos', 'quem anima: A | B | ambos (o outro time fica parado e não pesa no pacote)'],
    bracos: ['cima', 'cima | baixo'],
    hz: [10, 'atualizações por segundo da torcida (menos = pacote menor)'],
    semente: [7, 'sorteio dos lugares e das cores'],
  },
  make(g, p) {
    const R = rng(p.semente);
    const N = Math.max(1, Math.round(p.fileiras));
    const W = p.largura; const d = 0.8; const hs = 0.42; const h0 = 1.1;
    const D = N * d;
    const topo = (i) => h0 + i * hs;
    const zFila = (i) => D / 2 - (i + 0.5) * d;

    // ---- degraus, assentos nas cores dos times, muretas laterais e muro do fundo: 1 malha ----
    const pecas = [caixa(W, h0 - 0.1, 0.25, 0, 0, D / 2 + 0.12, '#eceff1')];
    for (let i = 0; i < N; i++) {
      pecas.push(caixa(W, topo(i), d, 0, 0, zFila(i), i % 2 ? '#a9adb6' : '#bfc3ca'));
      for (const s of [-1, 1]) pecas.push(caixa(W / 2 - 0.1, 0.1, 0.16, s * W / 4, topo(i), zFila(i) + d * 0.32, s < 0 ? p.corA : p.corB));
    }
    const forma = new THREE.Shape([new THREE.Vector2(D / 2, 0), new THREE.Vector2(D / 2, h0 + 0.4), new THREE.Vector2(-D / 2, topo(N - 1) + 1.2), new THREE.Vector2(-D / 2, 0)]);
    for (const s of [-1, 1]) {
      const lado = new THREE.ExtrudeGeometry(forma, { depth: 0.4, bevelEnabled: false });
      lado.rotateY(-Math.PI / 2).translate(s * (W / 2 + (s > 0 ? 0.4 : 0)), 0, 0);
      pecas.push(comCor(lado, '#90a4ae'));
    }
    pecas.push(caixa(W + 0.8, topo(N - 1) + 2.2, 0.4, 0, 0, -D / 2 - 0.2, '#78909c'));
    const estrutura = new THREE.Mesh(juntar(pecas), new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 }));
    estrutura.name = 'arquibancada:degraus';
    g.add(estrutura);

    // ---- lugares: sorteia os ocupados e o time de cada um ----
    const porFila = Math.max(1, Math.floor(W / PASSO_ASSENTO));
    const lugares = [];
    for (let i = 0; i < N; i++) for (let j = 0; j < porFila; j++) lugares.push([i, j]);
    for (let k = lugares.length - 1; k > 0; k--) { const r = Math.floor(R() * (k + 1)); [lugares[k], lugares[r]] = [lugares[r], lugares[k]]; }
    const n = Math.min(LIMITE, Math.round(p.torcedores), Math.round(lugares.length * Math.min(1, p.ocupacao)));
    const times = [[], []];
    for (const [i, j] of lugares.slice(0, n)) {
      const x = -W / 2 + (j + 0.5) * (W / porFila) + (R() - 0.5) * 0.12;
      let time = x < 0 ? 0 : 1;
      if (R() < p.mistura * 0.5) time = 1 - time;
      times[time].push({
        x, y: topo(i), z: zFila(i) - 0.1 + (R() - 0.5) * 0.1, fila: i,
        giro: (R() - 0.5) * 0.5, esc: R() < 0.08 ? 0.72 : 0.88 + R() * 0.2,
        f: 1.6 + R() * 0.7, fase: R() * Math.PI * 2, tom: 0.78 + R() * 0.22, jit: [R(), R(), R()],
      });
    }
    const M = new THREE.Matrix4(); const Q = new THREE.Quaternion(); const E = new THREE.Euler(0, 0, 0, 'YXZ');
    const V = new THREE.Vector3(); const S = new THREE.Vector3(); const C = new THREE.Color();
    const malhas = times.map((lista, k) => {
      const im = new THREE.InstancedMesh(geoTorcedor(k ? p.corB : p.corA, p.bracos), new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85 }), Math.max(1, lista.length));
      im.count = lista.length;
      im.name = `arquibancada:torcida_${k ? 'B' : 'A'}`;
      im.frustumCulled = false; // as instâncias pulam; a esfera de corte não acompanha
      lista.forEach((f, i) => im.setColorAt(i, C.setRGB(f.tom * (0.96 + f.jit[0] * 0.08), f.tom * (0.96 + f.jit[1] * 0.08), f.tom * (0.96 + f.jit[2] * 0.08))));
      g.add(im);
      return im;
    });

    // pose de cada torcedor no instante (já em passos): deslocamento vertical e balanço
    const ciclo = (W + 24) / 12; // ola: atravessa a 12 m/s
    const animaTime = (k) => p.animacao !== 'parada' && (p.comemora === 'ambos' || p.comemora === (k ? 'B' : 'A'));
    const pousar = (tq, todos = false) => {
      malhas.forEach((im, k) => {
        const anima = animaTime(k);
        if (!anima && !todos) return;
        times[k].forEach((f, i) => {
          let dy = 0; let rolo = 0;
          if (anima && p.animacao === 'pula') {
            const env = Math.min(1, Math.max(0, 0.4 + 0.9 * Math.sin(tq * 0.7 + f.x * 0.09 + k * 1.3)));
            dy = 0.22 * env * Math.abs(Math.sin(Math.PI * f.f * tq + f.fase));
          } else if (anima && p.animacao === 'balanca') {
            rolo = 0.16 * Math.sin(tq * 2.8 + f.fila * 0.5);
            dy = 0.03 * Math.abs(Math.sin(tq * 2.8 + f.fila * 0.5));
          } else if (anima && p.animacao === 'ola') {
            const frente = -W / 2 - 12 + ((tq % ciclo) / ciclo) * (W + 24);
            const b = Math.max(0, 1 - Math.abs(f.x - frente) / 3.5);
            dy = 0.45 * b * b * (3 - 2 * b);
          }
          M.compose(V.set(f.x, f.y + dy, f.z), Q.setFromEuler(E.set(0, f.giro, rolo)), S.setScalar(f.esc));
          im.setMatrixAt(i, M);
        });
        im.instanceMatrix.needsUpdate = true;
      });
    };
    pousar(0, true);
    if (!animaTime(0) && !animaTime(1)) return;
    const hz = Math.max(1, p.hz);
    let ultimo = 0;
    // só reescreve as matrizes quando o passo muda (a versão do buffer não muda à toa: o exportador reaproveita o hash)
    g.userData.update = (t) => {
      const tq = Math.floor(t * hz + 1e-6) / hz;
      if (tq === ultimo) return;
      ultimo = tq;
      pousar(tq);
    };
  },
});
