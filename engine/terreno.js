// V6 (só com "versao": 6): chão em corte com camadas de solo (V6.1) e fundo povoado (V6.2).
// Só malha padrão e InstancedMesh com cor por vértice/instância (o Rust desenha igual), semente fixa, nada depende de t.
// O engine/fundos.js decide quando mostrar, troca o chão e pinta a perspectiva aérea.
import * as THREE from 'three';
import { semente, hash } from './util.js';

const TAU = Math.PI * 2;
const HEX = /^#[0-9a-f]{6}$/i;

// ---------- V6.1 chão em corte ----------
// cor e espessura relativa de cada solo (as espessuras são repartidas na profundidade)
export const SOLOS = {
  grama: ['#6cb84e', 0.35], terra: ['#9a5b35', 1.8], argila: ['#c27a43', 1.3], areia: ['#dcbc80', 1.2], rocha: ['#77695f', 2.6],
  brita: ['#a39d93', 0.8], lama: ['#6e5039', 1.2], concreto: ['#bdbdb7', 0.3], asfalto: ['#3b3d42', 0.25], neve: ['#f4f8fc', 0.4],
};
const PEDRAS_SOLO = { terra: 0.6, argila: 0.4, areia: 1, rocha: 2.2, brita: 3, lama: 0.3 }; // grama, concreto, asfalto e neve: sem pedra
const COR_PEDRA = ['#8d8378', '#a39a8e', '#6f665d', '#b3a38c', '#7d6e5f', '#958a80'];
// giro em Y que leva a frente da face (+z) para o lado removido: "z" tira z > em (a câmera padrão fica em +z), "-z" tira z < em
export const EIXOS_CORTE = { z: 0, x: Math.PI / 2, '-z': Math.PI, '-x': -Math.PI / 2 };
export const CORTE_PADRAO = { eixo: 'z', em: 2, camadas: ['grama', 'terra', 'argila', 'areia', 'rocha'], profundidade: 6 };
const Y_CHAO = -0.04; // altura do plano do chão (fundos.js)
const LARGO = 700; // a face vai até a borda do chão (plano de 1400 m): nunca sobra chão sem face embaixo
const PERTO = 30; // faixa com ondas e pedrinhas (onde a câmera olha); fora dela, um quadrilátero por camada

// mensagens para o validador ("corte": true | {eixo, em, camadas, profundidade})
export function errosCorte(c) {
  if (c === undefined || typeof c === 'boolean') return [];
  if (!c || typeof c !== 'object' || Array.isArray(c)) return ['"corte" deve ser true, false ou {"eixo","em","camadas","profundidade"}'];
  const e = [];
  if (c.eixo !== undefined && EIXOS_CORTE[c.eixo] === undefined) e.push(`corte.eixo "${c.eixo}" não existe (${Object.keys(EIXOS_CORTE).join(', ')})`);
  if (c.em !== undefined && !(Number.isFinite(c.em) && Math.abs(c.em) < 600)) e.push('corte.em deve ser um número (metros, entre -600 e 600)');
  if (c.profundidade !== undefined && !(Number.isFinite(c.profundidade) && c.profundidade >= 1 && c.profundidade <= 60)) e.push('corte.profundidade deve ser um número de 1 a 60 (metros)');
  if (c.camadas !== undefined) {
    if (!Array.isArray(c.camadas) || !c.camadas.length || c.camadas.length > 8) e.push('corte.camadas deve ser uma lista de 1 a 8 solos');
    else for (const n of c.camadas) if (!SOLOS[n] && !HEX.test(n)) e.push(`corte.camadas: "${n}" não existe (${Object.keys(SOLOS).join(', ')} ou cor "#rrggbb")`);
  }
  return e;
}

// configuração completa; sem "camadas", a de cima é o próprio chão do cenário (grama, areia, concreto...; chão que não é
// solo, como capim_seco ou lua, entra pela cor)
export function normalizarCorte(c, chao = 'grama', corChao = null) {
  if (!c) return null;
  const o = c === true ? {} : c;
  const camadas = Array.isArray(o.camadas) ? o.camadas.filter((n) => SOLOS[n] || HEX.test(n)).slice(0, 8) : [];
  const topo = SOLOS[chao] ? chao : HEX.test(corChao || '') ? corChao.toLowerCase() : 'grama';
  return {
    eixo: EIXOS_CORTE[o.eixo] !== undefined ? o.eixo : CORTE_PADRAO.eixo,
    em: Number.isFinite(o.em) ? THREE.MathUtils.clamp(o.em, -600, 600) : CORTE_PADRAO.em,
    camadas: camadas.length ? camadas : [topo, ...CORTE_PADRAO.camadas.slice(1).filter((n) => n !== topo)],
    profundidade: Number.isFinite(o.profundidade) ? THREE.MathUtils.clamp(o.profundidade, 1, 60) : CORTE_PADRAO.profundidade,
  };
}

// ---------- V6.1 buraco ----------
// "buraco": true | {x, z, largura, comprimento, profundidade, camadas}: retângulo cavado no chão (x = largura, z = comprimento),
// paredes com as camadas de solo e fundo. Vira um "corte" com buraco: true; as funções abaixo tratam os dois.
export const BURACO_PADRAO = { x: 0, z: 0, largura: 6, comprimento: 6, profundidade: 8 };
export function errosBuraco(b) {
  if (b === undefined || typeof b === 'boolean') return [];
  if (!b || typeof b !== 'object' || Array.isArray(b)) return ['"buraco" deve ser true, false ou {"x","z","largura","comprimento","profundidade","camadas"}'];
  const e = errosCorte({ profundidade: b.profundidade, camadas: b.camadas }).map((m) => m.replace('corte.', 'buraco.'));
  for (const k of ['x', 'z']) if (b[k] !== undefined && !(Number.isFinite(b[k]) && Math.abs(b[k]) <= 500)) e.push(`buraco.${k} deve ser um número (metros, entre -500 e 500)`);
  for (const k of ['largura', 'comprimento']) if (b[k] !== undefined && !(Number.isFinite(b[k]) && b[k] >= 1 && b[k] <= 200)) e.push(`buraco.${k} deve ser um número de 1 a 200 (metros)`);
  return e;
}
export function normalizarBuraco(b, chao = 'grama', corChao = null) {
  if (!b) return null;
  const o = b === true ? {} : b;
  const { camadas, profundidade } = normalizarCorte({ camadas: o.camadas, profundidade: o.profundidade ?? BURACO_PADRAO.profundidade }, chao, corChao);
  const num = (v, pad, a, z) => (Number.isFinite(v) ? THREE.MathUtils.clamp(v, a, z) : pad);
  const x = num(o.x, 0, -500, 500); const z = num(o.z, 0, -500, 500);
  const largura = num(o.largura, BURACO_PADRAO.largura, 1, 200); const comprimento = num(o.comprimento, BURACO_PADRAO.comprimento, 1, 200);
  return { buraco: true, x, z, largura, comprimento, profundidade, camadas, x0: x - largura / 2, x1: x + largura / 2, z0: z - comprimento / 2, z1: z + comprimento / 2 };
}

// chave estável do corte (cache de malhas e do cenário podado)
export const chaveCorte = (c) => `${c.buraco ? `buraco${c.x0},${c.z0},${c.x1},${c.z1}` : c.eixo}:${c.em ?? ''}:${c.profundidade}:${c.camadas.join(',')}`;

// o ponto (x, z) está do lado que o corte tira (entre o corte e a câmera; no buraco, dentro dele)?
export function ladoRemovido(c, x, z) {
  if (c.buraco) return x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1;
  const v = c.eixo.endsWith('x') ? x : z;
  return c.eixo[0] === '-' ? v < c.em : v > c.em;
}

// caixa (Box3 no mundo) em relação ao corte: 'fica' (inteira do lado que fica, com folga de 2 cm), 'sai' ou 'cruza'
export function ladoCaixa(c, box, folga = 0.02) {
  if (c.buraco) {
    if (box.max.x <= c.x0 + folga || box.min.x >= c.x1 - folga || box.max.z <= c.z0 + folga || box.min.z >= c.z1 - folga) return 'fica';
    return box.min.x >= c.x0 && box.max.x <= c.x1 && box.min.z >= c.z0 && box.max.z <= c.z1 ? 'sai' : 'cruza';
  }
  const k = c.eixo.endsWith('x') ? 'x' : 'z';
  if (c.eixo[0] === '-') return box.min[k] >= c.em - folga ? 'fica' : box.max[k] <= c.em ? 'sai' : 'cruza';
  return box.max[k] <= c.em + folga ? 'fica' : box.min[k] >= c.em ? 'sai' : 'cruza';
}

// planos de corte do three (normal para o lado que fica): o JS e o Rust (planosCorte) descartam o outro lado no shader.
// Buraco: 4 planos com clipIntersection (some só o que está do lado de dentro dos 4: a coluna do buraco)
export function planosCorte(c) {
  if (c.buraco) return [[-1, 0, c.x0], [1, 0, -c.x1], [0, -1, c.z0], [0, 1, -c.z1]].map(([x, z, k]) => new THREE.Plane(new THREE.Vector3(x, 0, z), k));
  const s = c.eixo[0] === '-' ? 1 : -1;
  return [new THREE.Plane(new THREE.Vector3(c.eixo.endsWith('x') ? s : 0, 0, c.eixo.endsWith('z') ? s : 0), -s * c.em)];
}

// rotas da vida (calçadas, faixas, travessias, bancos, postos, flores...): sai o item com algum ponto do lado removido
// ou a menos de 1 m do corte (ninguém anda nem brinca em cima do buraco). Lista vazia é aceita pela vida.
export function filtrarRotas(rotas, c, folga = 1) {
  const corte = c.buraco ? { ...c, x0: c.x0 - folga, x1: c.x1 + folga, z0: c.z0 - folga, z1: c.z1 + folga }
    : { ...c, em: c.eixo[0] === '-' ? c.em + folga : c.em - folga };
  const xz = (p) => (p.length === 3 ? [p[0], p[2]] : p);
  const pontos = (o) => {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return [];
    const p = Number.isFinite(o.x) && Number.isFinite(o.z) ? [[o.x, o.z]] : [];
    for (const k of ['a', 'b', 'pos']) if (Array.isArray(o[k])) p.push(xz(o[k]));
    if (Array.isArray(o.pts)) for (const q of o.pts) p.push(xz(q));
    return p;
  };
  const out = { ...rotas };
  for (const [k, v] of Object.entries(rotas)) if (Array.isArray(v)) out[k] = v.filter((o) => !pontos(o).some(([x, z]) => ladoRemovido(corte, x, z)));
  return out;
}

// tira do cenário (grupo montado só para cenas com este corte, parado na origem) o que fica entre o corte e a câmera:
// malha inteira do lado removido some; instância que encosta no lado removido vira escala 0 (os índices dos atributos por
// instância não mudam); malha que cruza o corte (rua, calçada, mar, lotes fundidos) ganha cópia do material com o plano.
// Devolve os pares [original, cópia]: fundos.js copia a cada quadro o que as animações mudam (janelas acesas à noite).
export function podarCorte(g, c) {
  const planos = planosCorte(c);
  const copias = new Map();
  const proprio = (m, k) => Object.prototype.hasOwnProperty.call(m, k);
  const copia = (m) => {
    if (!copias.has(m)) {
      const k = m.clone();
      k.clippingPlanes = planos;
      k.clipIntersection = !!c.buraco;
      k.clipShadows = true;
      if (proprio(m, 'onBeforeCompile')) k.onBeforeCompile = m.onBeforeCompile; // vento das plantas: o clone do three não leva
      if (proprio(m, 'customProgramCacheKey')) k.customProgramCacheKey = m.customProgramCacheKey;
      if (m.uniforms) k.uniforms = m.uniforms; // ShaderMaterial: o tempo animado continua chegando
      copias.set(m, k);
    }
    return copias.get(m);
  };
  g.updateMatrixWorld(true);
  const B = new THREE.Box3(); const M = new THREE.Matrix4(); const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const malhas = [];
  g.traverse((o) => { if ((o.isMesh || o.isLine || o.isPoints) && !o.userData.segueCamera && o.geometry?.attributes?.position) malhas.push(o); });
  for (const o of malhas) {
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    if (o.isInstancedMesh) {
      let mudou = false;
      for (let i = 0; i < o.instanceMatrix.count; i++) {
        o.getMatrixAt(i, M);
        if (ladoCaixa(c, B.copy(o.geometry.boundingBox).applyMatrix4(M.premultiply(o.matrixWorld))) !== 'fica') { o.setMatrixAt(i, ZERO); mudou = true; }
      }
      if (mudou) { o.instanceMatrix.needsUpdate = true; o.boundingSphere = null; o.boundingBox = null; }
      continue;
    }
    const lado = ladoCaixa(c, B.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
    if (lado === 'sai') o.visible = false;
    else if (lado === 'cruza') o.material = Array.isArray(o.material) ? o.material.map(copia) : copia(o.material);
  }
  return [...copias.entries()];
}

// chão que para no corte: só a parte que fica, com o mesmo mapeamento de textura do plano inteiro (nada estica)
export function geometriaChaoCortado(c, lado = 1400) {
  const h = lado / 2;
  if (c.buraco) { // chão inteiro com o furo do buraco (plano deitado: u = x, v = -z)
    const forma = new THREE.Shape([[-h, -h], [h, -h], [h, h], [-h, h]].map(([u, v]) => new THREE.Vector2(u, v)));
    forma.holes.push(new THREE.Path([[c.x0, -c.z1], [c.x0, -c.z0], [c.x1, -c.z0], [c.x1, -c.z1]].map(([u, v]) => new THREE.Vector2(u, v))));
    const geo = new THREE.ShapeGeometry(forma);
    const p = geo.attributes.position; const uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + h) / lado, (p.getY(i) + h) / lado);
    return geo;
  }
  const e = THREE.MathUtils.clamp(c.em, -h + 1, h - 1);
  let [u0, u1, v0, v1] = [-h, h, -h, h]; // plano deitado: x do mundo = u, z do mundo = -v
  if (c.eixo === 'z') v0 = -e; else if (c.eixo === '-z') v1 = -e; else if (c.eixo === 'x') u1 = e; else u0 = e;
  const geo = new THREE.PlaneGeometry(u1 - u0, v1 - v0);
  geo.translate((u0 + u1) / 2, (v0 + v1) / 2, 0);
  const p = geo.attributes.position; const uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + h) / lado, (p.getY(i) + h) / lado);
  return geo;
}

// fatia de solo (face em faixas com bordas onduladas, cor por vértice + pedrinhas instanciadas), de frente para +z, de x = a até b.
// ponta: ondas e saltos somem nas pontas (as paredes do buraco se encontram nos cantos sem degrau)
function faceSolo(camadas, P, a, b, { leve = false, ponta = false, seed = 61, nome = 'corte' } = {}) {
  const n = camadas.length;
  const pesos = camadas.map((nm) => SOLOS[nm]?.[1] ?? 1.2);
  const total = pesos.reduce((s, x) => s + x, 0);
  const borda = [Y_CHAO]; // borda[k] = topo da camada k; borda[n] = fundo = -profundidade
  let soma = 0;
  for (const p of pesos) { soma += p; borda.push(soma === total ? -P : Y_CHAO + ((-P - Y_CHAO) * soma) / total); }
  // ondas só nas bordas internas, com amplitude ≤ 0,3 da camada mais fina vizinha: duas bordas nunca se cruzam
  const onda = (k, x) => {
    if (k === 0 || k === n) return borda[k];
    const xc = THREE.MathUtils.clamp(x, -PERTO, PERTO);
    const amp = Math.min(0.3, 0.3 * Math.min(borda[k - 1] - borda[k], borda[k] - borda[k + 1])) * (ponta ? THREE.MathUtils.clamp(Math.min(x - a, b - x) / 1.5, 0, 1) : 1);
    return borda[k] + amp * (0.6 * Math.sin(xc * 0.55 + k * 1.7) + 0.4 * Math.sin(xc * 1.37 + k * 4.1));
  };
  const passo = leve ? 1 : n > 6 ? 0.75 : 0.5; // ≤ 1,6 mil triângulos na face mesmo com 8 camadas
  const p0 = Math.max(a, -PERTO); const p1 = Math.min(b, PERTO); // faixa com ondas e pedrinhas
  const nPerto = Math.max(1, Math.round((p1 - p0) / passo));
  const xs = [...(a < p0 ? [a] : []), ...Array.from({ length: nPerto + 1 }, (_, i) => p0 + (i * (p1 - p0)) / nPerto), ...(b > p1 ? [b] : [])];
  // pontos por coluna; vértices internos saltam até 6 cm para fora (facetas com luz diferente, low poly); a borda de cima encosta no chão
  const pts = xs.map((x, i) => Array.from({ length: n + 1 }, (_, k) => new THREE.Vector3(x, onda(k, x), k > 0 && k < n && Math.abs(x) < PERTO && x > a && x < b ? 0.06 * hash(i, k) : 0)));
  const cores = camadas.map((nm) => new THREE.Color(SOLOS[nm]?.[0] ?? nm));
  const pos = []; const cor = []; const C = new THREE.Color();
  for (let i = 0; i < xs.length - 1; i++) {
    for (let k = 0; k < n; k++) {
      const A = pts[i][k]; const B = pts[i + 1][k]; const Cc = pts[i + 1][k + 1]; const D = pts[i][k + 1];
      C.copy(cores[k]).multiplyScalar(i === 0 || i === xs.length - 2 ? 1 : 0.9 + 0.14 * hash(i, k, 3));
      for (const v of [A, D, Cc, A, Cc, B]) { pos.push(v.x, v.y, v.z); cor.push(C.r, C.g, C.b); } // frente para +z
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3));
  geo.computeVertexNormals();
  const face = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }));
  face.name = `${nome}:face`;
  face.receiveShadow = true;

  // pedrinhas meio enterradas na face, mais nas camadas fundas (rocha, areia); nenhuma passa do fundo
  const rnd = semente(seed);
  const meio = (p0 + p1) / 2; const raio = ((p1 - p0) / 2) * 0.8;
  const nPed = Math.max(20, Math.round((leve ? 60 : 120) * Math.min(1, (p1 - p0) / (2 * PERTO))));
  const pesoPed = camadas.map((nm, k) => (PEDRAS_SOLO[nm] ?? (HEX.test(nm) ? 0.5 : 0)) * (borda[k] - borda[k + 1]));
  const somaPed = pesoPed.reduce((s, x) => s + x, 0);
  const pedras = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), nPed);
  pedras.name = `${nome}:pedras`;
  pedras.receiveShadow = true;
  const M = new THREE.Matrix4(); const Q = new THREE.Quaternion(); const E = new THREE.Euler(); const S = new THREE.Vector3(); const T = new THREE.Vector3();
  for (let i = 0; i < nPed; i++) {
    let u = rnd() * somaPed; let k = 0;
    while (k < n - 1 && u > pesoPed[k]) u -= pesoPed[k++];
    const esp = borda[k] - borda[k + 1];
    // meia-altura máxima da pedra girada = 1,3·s (o eixo mais comprido): nenhuma passa do fundo nem sai da camada
    const s = Math.min((0.06 + rnd() * 0.12) * (camadas[k] === 'rocha' ? 1.7 : 1), esp * 0.35);
    T.set(meio + (rnd() * 2 - 1) * raio, borda[k + 1] + 1.3 * s + rnd() * (esp - 2.6 * s), 0);
    S.set(s * 1.3, s, s * 0.6);
    pedras.setMatrixAt(i, M.compose(T, Q.setFromEuler(E.set(0, 0, rnd() * TAU)), S));
    pedras.setColorAt(i, C.set(COR_PEDRA[Math.floor(rnd() * COR_PEDRA.length)]));
  }
  pedras.visible = somaPed > 0; // só grama, concreto, asfalto ou neve: sem pedra e sem desenho
  return { face, pedras, faixas: camadas.map((nm, k) => ({ nome: nm, topo: borda[k], base: borda[k + 1] })) };
}

// corte: 1 fatia de ponta a ponta do chão no plano. Buraco: 4 paredes viradas para dentro (fundo, frente, esquerda, direita)
// e o fundo na cor da camada mais funda
export function montarCorte(c, { leve = false } = {}) {
  const g = new THREE.Group();
  g.name = c.buraco ? 'buraco' : 'corte';
  if (!c.buraco) {
    const { face, pedras, faixas } = faceSolo(c.camadas, c.profundidade, -LARGO, LARGO, { leve });
    g.add(face, pedras);
    g.rotation.y = EIXOS_CORTE[c.eixo];
    if (c.eixo.endsWith('x')) g.position.x = c.em; else g.position.z = c.em;
    g.userData.faixas = faixas;
    return g;
  }
  const { x, z, largura: L, comprimento: Cp, profundidade: P, camadas } = c;
  // [meia largura da parede, giro (frente +z → para dentro), posição]
  const paredes = [[L / 2, 0, x, c.z0], [L / 2, Math.PI, x, c.z1], [Cp / 2, Math.PI / 2, c.x0, z], [Cp / 2, -Math.PI / 2, c.x1, z]];
  paredes.forEach(([m, giro, px, pz], i) => {
    const { face, pedras, faixas } = faceSolo(camadas, P, -m, m, { leve, ponta: true, seed: 62 + i, nome: 'buraco' });
    const p = new THREE.Group();
    p.add(face, pedras);
    p.rotation.y = giro;
    p.position.set(px, 0, pz);
    g.add(p);
    g.userData.faixas = faixas;
  });
  const fundo = new THREE.Mesh(new THREE.PlaneGeometry(L, Cp), new THREE.MeshStandardMaterial({ color: new THREE.Color(SOLOS[camadas.at(-1)]?.[0] ?? camadas.at(-1)).multiplyScalar(0.85), roughness: 1 }));
  fundo.name = 'buraco:fundo';
  fundo.rotation.x = -Math.PI / 2;
  fundo.position.set(x, -P, z);
  fundo.receiveShadow = true;
  g.add(fundo);
  return g;
}

// ---------- V6.2 fundo povoado ----------
// tipo pelo cenário (nenhum: deserto, praia, polar, interiores, espaço, fundo de água)
const POVOADO_TIPO = {
  predios: ['cidade', 'centro', 'rua_comercial', 'industrial', 'porto', 'estacao_trem'],
  casas: ['bairro', 'comunidade', 'obra', 'escola', 'universidade', 'parque'],
  arvores: ['campo', 'fazenda', 'floresta', 'montanhas', 'selva', 'plantacao', 'floresta_temperada', 'aeroporto'],
};
export function tipoPovoado(fundo) {
  for (const [tipo, lista] of Object.entries(POVOADO_TIPO)) if (lista.includes(fundo)) return tipo;
  return null;
}

export const POVOADO_RAIO = [125, 295]; // centro dos itens; o maior item tem < 20 m de meia-diagonal: nada a menos de 100 m
const MORRO_SEG = [14, 5]; // gomos e anéis do domo de cada morro

// geometria sem índice com a luz fixa assada na cor (cima clara, um lado mais claro), como o anel do horizonte.
// partes: [geometria, cor | (y do centro do triângulo, normal) → cor]
function malhaCor(partes) {
  const pos = []; const cor = [];
  const a = new THREE.Vector3(); const b = new THREE.Vector3(); const c = new THREE.Vector3(); const N = new THREE.Vector3(); const C = new THREE.Color();
  for (const [g0, tinta] of partes) {
    const p = (g0.index ? g0.toNonIndexed() : g0).attributes.position;
    for (let i = 0; i < p.count; i += 3) {
      a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
      N.crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize();
      C.set(typeof tinta === 'function' ? tinta((a.y + b.y + c.y) / 3, N) : tinta).multiplyScalar(Math.min(1, 0.62 + 0.3 * N.y + 0.14 * N.x));
      for (const v of [a, b, c]) { pos.push(v.x, v.y, v.z); cor.push(C.r, C.g, C.b); }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3));
  return geo;
}

function geoTelhado() { // prisma de duas águas, base 1×1 em y = 0 e cumeeira em y = 1 (ao longo de x)
  const [A, B, C, D, E, F] = [[-0.5, 0, 0.5], [0.5, 0, 0.5], [0.5, 0, -0.5], [-0.5, 0, -0.5], [-0.5, 1, 0], [0.5, 1, 0]];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([A, B, F, A, F, E, C, D, E, C, E, F, D, A, E, B, C, F].flat(), 3));
  return geo;
}

const GEOS_POVOADO = {
  morro: () => malhaCor([[new THREE.SphereGeometry(1, MORRO_SEG[0], MORRO_SEG[1], 0, TAU, 0, Math.PI / 2), '#ffffff']]),
  paredes: () => malhaCor([[new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), '#ffffff']]),
  telhados: () => malhaCor([[geoTelhado(), '#ffffff']]),
  predios: () => malhaCor([[new THREE.BoxGeometry(1, 1, 1, 1, 6, 1).translate(0, 0.5, 0), (y, N) => (Math.abs(N.y) > 0.5 ? '#c9ccd2' : Math.floor(y * 6) % 2 ? '#a3b8d0' : '#ffffff')]]), // faixas de janelas
  pinheiros: () => malhaCor([[new THREE.ConeGeometry(1, 0.65, 6, 1, true).translate(0, 0.375, 0), '#ffffff'], [new THREE.ConeGeometry(0.68, 0.5, 6, 1, true).translate(0, 0.75, 0), '#ffffff']]),
  copas: () => malhaCor([[new THREE.IcosahedronGeometry(0.42, 0).translate(0, 0.6, 0), '#ffffff'], [new THREE.CylinderGeometry(0.06, 0.08, 0.3, 5, 1, true).translate(0, 0.15, 0), '#8a6a4a']]),
};
const CORES_POVOADO = {
  morro: ['#7cbf5e', '#6fb257', '#86c866', '#78b85a'], morroCidade: ['#8fb59a', '#9bbd9f', '#86ab90'],
  paredes: ['#f4efe6', '#f6e3c4', '#f2d0c2', '#dfe8f0', '#f7e7a8', '#e3f0d8', '#f0d7e6'], telhados: ['#c8553d', '#b8442f', '#d0683f', '#8c4a3a', '#6d7f99', '#a0522d'],
  predios: ['#e8d9bd', '#cfd8e3', '#f0c9b0', '#c9dfc4', '#d9c6e0', '#b9c9d6', '#a7b4c4', '#e6b8b0'],
  pinheiros: ['#2f7d46', '#2a6f3f', '#3a8c55', '#357a48'], copas: ['#4f9d4a', '#5aa84a', '#3f8f46', '#6ab255', '#7cb84e'],
};
// por tipo: morros [quantos, altura mín, máx] e itens [nome, quantos (perfil alto), chance sobre morro, chance no plano]
const PLANO_POVOADO = {
  casas: { morros: [16, 10, 22], itens: [['casas', 1000, 1, 0.12], ['copas', 240, 0.5, 0.5]] },
  predios: { morros: [10, 5, 10], itens: [['predios', 500, 0.5, 1]] },
  arvores: { morros: [18, 12, 28], itens: [['pinheiros', 1300, 1, 0.45], ['copas', 450, 0.6, 0.6]] },
};

// altura (0..1) do domo facetado no raio d (0..1); conservadora: encolhe pela corda entre gomos, o item afunda um pouco e nunca flutua
function perfilMorro(d) {
  const [W, HS] = MORRO_SEG;
  const r = d / Math.cos(Math.PI / W);
  for (let j = 1; j <= HS; j++) {
    const r1 = Math.sin(((j / HS) * Math.PI) / 2);
    if (r <= r1) {
      const r0 = Math.sin((((j - 1) / HS) * Math.PI) / 2); const h0 = Math.cos((((j - 1) / HS) * Math.PI) / 2); const h1 = Math.cos(((j / HS) * Math.PI) / 2);
      return h0 + ((h1 - h0) * (r - r0)) / (r1 - r0);
    }
  }
  return 0;
}

// névoa (perspectiva aérea) pela distância: 0,1 perto (120 m) até 0,42 longe (300 m); o anel de colinas (330 m) começa em 0,55
const nevoaDe = (r) => 0.1 + 0.32 * THREE.MathUtils.clamp((r - 120) / 180, 0, 1);

function instancias(nome, itens, cores) {
  const m = new THREE.InstancedMesh(GEOS_POVOADO[nome](), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), itens.length);
  const base = new Float32Array(itens.length * 3); const nevoa = new Float32Array(itens.length);
  const C = new THREE.Color();
  itens.forEach((it, i) => {
    m.setMatrixAt(i, it.matriz);
    C.set(cores[it.cor % cores.length]);
    base.set([C.r, C.g, C.b], i * 3);
    nevoa[i] = nevoaDe(Math.hypot(it.x, it.z));
    m.setColorAt(i, C);
  });
  m.name = `povoado:${nome}`;
  m.userData = { base, nevoa, total: itens.length, semAO: true }; // semAO: o GTAO do JS escurece o que está longe (lição do anel)
  return m;
}

// morros médios em volta (eixo maior na tangente, borda de perto a ≥ 120 m) com casas, prédios ou árvores em cima e entre eles.
// Tudo em volta da origem: fundos.js põe o grupo na posição da câmera (XZ), como o anel do horizonte.
export function criarPovoado(tipo) {
  const plano = PLANO_POVOADO[tipo];
  const rnd = semente({ casas: 71, predios: 72, arvores: 73 }[tipo]);
  const [nM, hMin, hMax] = plano.morros;
  const morros = Array.from({ length: nM }, (_, i) => {
    const a = (i / nM) * TAU + (rnd() - 0.5) * 0.25; const rc = 180 + rnd() * 70;
    return { a, x: Math.cos(a) * rc, z: Math.sin(a) * rc, rr: 35 + rnd() * 25, rt: 50 + rnd() * 30, H: hMin + rnd() * (hMax - hMin), cor: Math.floor(rnd() * 4) };
  });
  const M = new THREE.Matrix4(); const Q = new THREE.Quaternion(); const S = new THREE.Vector3(); const T = new THREE.Vector3(); const Y = new THREE.Vector3(0, 1, 0);
  const matriz = (x, y, z, giro, sx, sy, sz) => M.compose(T.set(x, y, z), Q.setFromAxisAngle(Y, giro), S.set(sx, sy, sz)).clone();
  // chão no ponto: no alto de um morro (d ≤ 0,85), na borda íngreme (descarta) ou no plano
  const chao = (x, z) => {
    let y = Y_CHAO; let sobre = false; let borda = false;
    for (const m of morros) {
      const dx = x - m.x; const dz = z - m.z;
      const d = Math.hypot((dx * Math.cos(m.a) + dz * Math.sin(m.a)) / m.rr, (dx * Math.sin(m.a) - dz * Math.cos(m.a)) / m.rt);
      if (d <= 0.85) { y = Math.max(y, -1 + (m.H + 1) * perfilMorro(d) - 0.3); sobre = true; } else if (d < 1) borda = true;
    }
    return { y, sobre, borda: borda && !sobre };
  };
  const [R0, R1] = POVOADO_RAIO;
  const espalhar = (n, pSobre, pPlano) => {
    const out = [];
    for (let k = 0; out.length < n && k < n * 40; k++) {
      const a = rnd() * TAU; const r = Math.sqrt(R0 * R0 + rnd() * (R1 * R1 - R0 * R0));
      const x = Math.cos(a) * r; const z = Math.sin(a) * r; const c = chao(x, z);
      if (c.borda || rnd() >= (c.sobre ? pSobre : pPlano)) continue;
      out.push({ x, y: c.y, z, giro: rnd() * TAU, cor: Math.floor(rnd() * 64), k: rnd() });
    }
    return out; // em ordem aleatória: "count" menor (densidade) tira itens espalhados, não um morro inteiro
  };

  const g = new THREE.Group();
  g.name = `povoado:${tipo}`;
  const cid = tipo === 'predios';
  g.add(instancias('morro', morros.map((m) => ({ x: m.x, z: m.z, cor: m.cor, matriz: matriz(m.x, -1, m.z, Math.PI / 2 - m.a, m.rt, m.H + 1, m.rr) })), cid ? CORES_POVOADO.morroCidade : CORES_POVOADO.morro));
  for (const [nome, n, pSobre, pPlano] of plano.itens) {
    const itens = espalhar(n, pSobre, pPlano);
    if (nome === 'casas') {
      const dims = itens.map((it) => [6 + it.k * 4, 3 + ((it.cor * 7) % 10) / 6.6, 5 + ((it.cor * 13) % 10) / 3.3, 1.8 + ((it.cor * 3) % 10) / 8]); // largura, parede, fundo, telhado
      g.add(instancias('paredes', itens.map((it, i) => ({ ...it, matriz: matriz(it.x, it.y, it.z, it.giro, dims[i][0], dims[i][1], dims[i][2]) })), CORES_POVOADO.paredes));
      g.add(instancias('telhados', itens.map((it, i) => ({ ...it, cor: it.cor >> 3, matriz: matriz(it.x, it.y + dims[i][1], it.z, it.giro, dims[i][0] * 1.08, dims[i][3], dims[i][2] * 1.12) })), CORES_POVOADO.telhados));
    } else {
      const escala = {
        predios: (it) => { const w = 10 + it.k * 14; const h = it.cor % 5 === 0 ? 60 + it.k * 50 : 16 + ((it.cor * 7) % 40); return [w, h, 10 + ((it.cor * 11) % 14)]; },
        pinheiros: (it) => { const h = 9 + it.k * 9; return [h * 0.32, h, h * 0.32]; },
        copas: (it) => { const e = 7 + it.k * 6; return [e, e, e]; },
      }[nome];
      g.add(instancias(nome, itens.map((it) => ({ ...it, matriz: matriz(it.x, it.y, it.z, it.giro, ...escala(it)) })), CORES_POVOADO[nome]));
    }
  }
  g.visible = false;
  return g;
}

// densidade 0..1: os morros ficam; casas, prédios e árvores são cortados na mesma fração
export function densidadePovoado(g, dens) {
  for (const m of g.children) m.count = m.name === 'povoado:morro' ? m.userData.total : Math.round(m.userData.total * THREE.MathUtils.clamp(dens, 0, 1));
}

// perspectiva aérea por instância: cor = base·luz do céu, puxada para a cor do horizonte pela névoa (mesma conta do anel do horizonte)
export function pintarPovoado(g, ceu) {
  const luz = THREE.MathUtils.clamp((0.2126 * ceu.r + 0.7152 * ceu.g + 0.0722 * ceu.b) * 1.4, 0.18, 1);
  for (const m of g.children) {
    const { base, nevoa } = m.userData; const arr = m.instanceColor.array;
    for (let i = 0; i < nevoa.length; i++) {
      const k = nevoa[i]; const f = luz * (1 - k);
      arr[i * 3] = base[i * 3] * f + ceu.r * k;
      arr[i * 3 + 1] = base[i * 3 + 1] * f + ceu.g * k;
      arr[i * 3 + 2] = base[i * 3 + 2] * f + ceu.b * k;
    }
    m.instanceColor.needsUpdate = true;
  }
}
