// V7: torcer, esticar e quebrar QUALQUER objeto, e rachaduras em PNG coladas na superfície. Tudo função pura de t.
//
//   "deformar": [
//     { "tipo": "torcer",  "de": "+0.5", "ate": "+2", "graus": 180, "eixo": "y" },          // gira mais quanto mais alto
//     { "tipo": "esticar", "de": "+0.5", "ate": "+1.5", "fator": 1.8, "eixo": "y" },        // estica (e afina) a partir da base
//     { "tipo": "quebrar", "em": "+2", "pedacos": 5, "forca": 1 },                           // parte o próprio objeto em pedaços
//     { "tipo": "derreter", "de": "+0.5", "ate": "+3", "quanto": 0.7 },                     // o topo desce, a base escorre e espalha
//     { "tipo": "inflar",   "de": "+0.5", "ate": "+2", "fator": 1.5 },                      // incha arredondando (balão), base no chão
//     { "tipo": "amassar",  "de": "+1",   "ate": "+1.3", "forca": 0.6 },                    // achata de cima e fica com amassados
//     { "tipo": "entortar", "de": "+0.5", "ate": "+2", "graus": 90, "lado": "x" }           // dobra como um cano/poste entortando
//   ],
//   "rachadura": { "imagem": "rachadura", "lado": "frente", "ponto": [0, 0.4], "tamanho": 0.8, "de": "+1", "ate": "+2" }
//
// torcer/esticar mexem nos vértices do objeto (cópia das geometrias; partes compridas ganham mais divisões para a
// torção sair em espiral); o exportador do Rust já leva geometria que muda por quadro. quebrar divide o objeto em
// N blocos (cada triângulo vai para o bloco onde está) que voam, giram e param no chão. rachadura projeta a imagem
// PNG na superfície (decalque: segue a forma da face, não atravessa o objeto) e cresce trocando de estágio.
import * as THREE from 'three';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';
import { texturaDe, estagiosDe } from './imagens.js';

const DEG = Math.PI / 180;
const cl = (x) => Math.min(1, Math.max(0, x));
const suave = (x) => x * x * (3 - 2 * x);
const EIXO = { x: 0, y: 1, z: 2 };
export const FORMAS_V7 = ['torcer', 'esticar', 'derreter', 'inflar', 'amassar', 'entortar'];
// "ruído" de amassado/escorrido: função só da posição (vértices repetidos andam juntos, a malha não racha)
const ondula = (x, y, z) => Math.sin(x * 13.1 + y * 7.7 + 1.3) * Math.sin(z * 11.3 + y * 5.1 + 0.7);
const LADOS = { frente: [0, 0, 1], tras: [0, 0, -1], direita: [1, 0, 0], esquerda: [-1, 0, 0], cima: [0, 1, 0], baixo: [0, -1, 0] };
const MAX_VERTICES = 120000;

function rng(s) { s = (s >>> 0) || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const semDe = (id) => [...String(id)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 99991, 7);
const progresso = (d, t) => {
  const de = d.de ?? 0; const ate = d.ate ?? de + 1;
  return suave(cl((t - de) / Math.max(1e-6, ate - de)));
};

// malhas do objeto com a matriz até a raiz do objeto (espaço do objeto)
function malhasDo(obj, semDecalques = false) {
  obj.updateWorldMatrix(true, true);
  const inv = new THREE.Matrix4().copy(obj.matrixWorld).invert();
  const lista = [];
  obj.traverse((m) => {
    if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || !m.geometry?.attributes?.position) return;
    if (semDecalques && m.userData.rachaduraV7) return; // a rachadura acompanha o pedaço inteira, não é partida
    lista.push({ mesh: m, rel: new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld) });
  });
  return lista;
}

// divide triângulos com aresta comprida (medida no espaço do objeto): sempre no meio da aresta, então vizinhos
// dividem a aresta comum igual (sem rachar a malha). eixo 0..2 mede só nesse eixo (torção vira espiral);
// eixo -1 mede o comprimento todo (pedaços menores na quebra). Grupos (várias cores) são mantidos.
function subdividir(geo, rel, eixo, limite, orcamento) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  const nomes = Object.keys(g.attributes);
  const P = g.attributes.position; const n = P.count;
  const tmp = new THREE.Vector3();
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { tmp.fromBufferAttribute(P, i).applyMatrix4(rel); pos[i * 3] = tmp.x; pos[i * 3 + 1] = tmp.y; pos[i * 3 + 2] = tmp.z; }
  const lerV = (nome, i) => { const a = g.attributes[nome]; return Array.from({ length: a.itemSize }, (_, k) => a.array[i * a.itemSize + k]); };
  const saida = Object.fromEntries(nomes.map((nm) => [nm, []]));
  let feitos = 0;
  const empilha = (v) => { for (const nm of nomes) saida[nm].push(...v[nm]); };
  const meio = (a, b) => { const v = { p: a.p.map((x, k) => (x + b.p[k]) / 2) }; for (const nm of nomes) v[nm] = a[nm].map((x, k) => (x + b[nm][k]) / 2); return v; };
  const med = eixo >= 0 ? (a, b) => Math.abs(a.p[eixo] - b.p[eixo]) : (a, b) => Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]);
  const tri = (a, b, c, prof) => {
    const ea = med(a, b); const eb = med(b, c); const ec = med(c, a);
    const m = Math.max(ea, eb, ec);
    if (m <= limite || prof > 12 || feitos > orcamento) { empilha(a); empilha(b); empilha(c); feitos += 3; return; }
    if (m === ea) { const x = meio(a, b); tri(a, x, c, prof + 1); tri(x, b, c, prof + 1); }
    else if (m === eb) { const x = meio(b, c); tri(a, b, x, prof + 1); tri(a, x, c, prof + 1); }
    else { const x = meio(c, a); tri(a, b, x, prof + 1); tri(x, b, c, prof + 1); }
  };
  const v = (j) => { const o = { p: [pos[j * 3], pos[j * 3 + 1], pos[j * 3 + 2]] }; for (const nm of nomes) o[nm] = lerV(nm, j); return o; };
  const faixas = g.groups?.length ? g.groups.map((gr) => ({ ...gr, count: Math.min(gr.count, n - gr.start) })) : [{ start: 0, count: n, materialIndex: 0 }];
  const grupos = [];
  for (const f of faixas) {
    const ini = feitos;
    for (let i = f.start; i + 2 < f.start + f.count; i += 3) tri(v(i), v(i + 1), v(i + 2), 0);
    grupos.push({ start: ini, count: feitos - ini, materialIndex: f.materialIndex ?? 0 });
  }
  const out = new THREE.BufferGeometry();
  for (const nm of nomes) {
    const a = g.attributes[nm];
    out.setAttribute(nm, new THREE.BufferAttribute(new (a.array.constructor)(saida[nm]), a.itemSize, a.normalized));
  }
  if (g.groups?.length) for (const gr of grupos) out.addGroup(gr.start, gr.count, gr.materialIndex);
  return out;
}

function caixaDe(itens, campo = 'base') {
  const min = [Infinity, Infinity, Infinity]; const max = [-Infinity, -Infinity, -Infinity];
  for (const it of itens) {
    const b = it[campo];
    for (let i = 0; i < b.length; i += 3) for (let k = 0; k < 3; k++) { if (b[i + k] < min[k]) min[k] = b[i + k]; if (b[i + k] > max[k]) max[k] = b[i + k]; }
  }
  return { min, max, tam: max.map((v, k) => Math.max(1e-6, v - min[k])), centro: max.map((v, k) => (v + min[k]) / 2) };
}

// ---------- torcer / esticar ----------
function prepararForma(obj, lista) {
  const torce = lista.filter((d) => d.tipo === 'torcer');
  const malhas = malhasDo(obj);
  if (!malhas.length) return null;
  // caixa do objeto antes de dividir (para o limite das divisões)
  const caixa0 = new THREE.Box3();
  for (const { mesh, rel } of malhas) { mesh.geometry.computeBoundingBox(); caixa0.union(mesh.geometry.boundingBox.clone().applyMatrix4(rel)); }
  let orcamento = MAX_VERTICES;
  const itens = malhas.map(({ mesh, rel }) => {
    let geo = mesh.geometry;
    const dobra = lista.find((d) => d.tipo === 'entortar');
    const mole = lista.some((d) => ['derreter', 'inflar', 'amassar'].includes(d.tipo));
    if (torce.length) {
      const e = EIXO[torce[0].eixo || 'y'] ?? 1;
      const alto = caixa0.max.getComponent(e) - caixa0.min.getComponent(e);
      geo = subdividir(geo, rel, e, alto / 16, Math.max(3000, orcamento / malhas.length));
    } else if (dobra) { // V7: dobrar precisa de divisões ao longo do comprimento
      const e = EIXO[dobra.eixo || 'y'] ?? 1;
      const alto = caixa0.max.getComponent(e) - caixa0.min.getComponent(e);
      geo = subdividir(geo, rel, e, alto / 20, Math.max(3000, orcamento / malhas.length));
    } else if (mole) { // V7: derreter/inflar/amassar: divisões em todas as direções (a forma curva sem quinas)
      const t0 = caixa0.getSize(new THREE.Vector3());
      geo = subdividir(geo, rel, -1, Math.max(t0.x, t0.y, t0.z) / (lista.some((d) => d.tipo === 'inflar') ? 18 : 10), Math.max(3000, orcamento / malhas.length)); // inflar curva as faces: malha mais fina para adesivos e tampas não afundarem
    } else geo = geo.clone();
    orcamento -= geo.attributes.position.count;
    mesh.geometry = geo;
    mesh.frustumCulled = false;
    const P = geo.attributes.position; const base = new Float32Array(P.count * 3); const v = new THREE.Vector3();
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(rel); base[i * 3] = v.x; base[i * 3 + 1] = v.y; base[i * 3 + 2] = v.z; }
    return { mesh, inv: new THREE.Matrix4().copy(rel).invert(), base };
  });
  const cx = caixaDe(itens);
  let ultimo = null;
  const v = new THREE.Vector3();
  return (t) => {
    const ks = lista.map((d) => progresso(d, t));
    const chave = ks.map((k) => k.toFixed(5)).join('|');
    if (chave === ultimo) return;
    ultimo = chave;
    for (const it of itens) {
      const P = it.mesh.geometry.attributes.position; const b = it.base;
      for (let i = 0; i < P.count; i++) {
        let p = [b[i * 3], b[i * 3 + 1], b[i * 3 + 2]];
        lista.forEach((d, j) => {
          const k = ks[j];
          if (k <= 0) return;
          const e = EIXO[d.eixo || 'y'] ?? 1; const u = (e + 1) % 3; const w = (e + 2) % 3;
          if (d.tipo === 'torcer') {
            let h = (p[e] - cx.min[e]) / cx.tam[e];
            if (d.centro) h -= 0.5;
            const a = (d.graus ?? 180) * DEG * k * h;
            const du = p[u] - cx.centro[u]; const dw = p[w] - cx.centro[w];
            const c = Math.cos(a); const s = Math.sin(a);
            // sentido anti-horário visto de cima (y), igual ao "giro" dos objetos
            p[u] = cx.centro[u] + du * c + dw * s; p[w] = cx.centro[w] - du * s + dw * c;
          } else if (d.tipo === 'esticar') {
            const f = Math.max(0.05, 1 + ((d.fator ?? 1.6) - 1) * k);
            const ancora = d.ancora === 'centro' ? cx.centro[e] : d.ancora === 'topo' ? cx.max[e] : cx.min[e];
            p[e] = ancora + (p[e] - ancora) * f;
            const g = d.volume === false ? 1 : 1 / Math.sqrt(f);
            p[u] = cx.centro[u] + (p[u] - cx.centro[u]) * g; p[w] = cx.centro[w] + (p[w] - cx.centro[w]) * g;
          } else if (d.tipo === 'derreter') {
            // o topo desce e arredonda (os "ombros" caem mais que o meio), o corpo amolece e a base escorre numa poça
            // larga de contorno ondulado. Tudo suave (função só da posição original): sem pontas nem rasgos.
            const h = cl((b[i * 3 + e] - cx.min[e]) / cx.tam[e]);
            const q = Math.min(0.95, d.quanto ?? 0.7) * k;
            const du = p[u] - cx.centro[u]; const dw = p[w] - cx.centro[w];
            const rMax = Math.max(1e-6, Math.max(cx.tam[u], cx.tam[w]) / 2);
            const rn = cl(Math.hypot(du, dw) / rMax);
            const ang = Math.atan2(dw, du);
            const lobo = 0.5 + 0.5 * Math.sin(ang * 3 + 0.8) * Math.cos(ang * 2 - 0.4); // poça com bordas irregulares
            const baixo = (1 - h) * (1 - h);
            const abre = 1 + (d.espalhar ?? 0.8) * q * (0.25 + 0.75 * lobo) * (0.35 * (1 - h) + 1.3 * baixo * baixo) + 0.18 * q * Math.sin(Math.PI * h);
            p[u] = cx.centro[u] + du * abre; p[w] = cx.centro[w] + dw * abre;
            const ombro = 0.22 * q * rn * rn * h * (0.7 + 0.3 * lobo);
            p[e] = cx.min[e] + Math.max(0, (p[e] - cx.min[e]) * (1 - q) - cx.tam[e] * ombro);
          } else if (d.tipo === 'inflar') {
            // incha arredondando como um balão: o meio das faces estufa e as quinas recolhem (forma de travesseiro);
            // a base continua no chão (encosta achatada), a não ser com "ancora": "centro"
            const f = 1 + ((d.fator ?? 1.5) - 1) * k;
            const a = Math.min(1, 2 * (d.arredondar ?? 0.35) * k);
            const meia = cx.tam.map((x) => Math.max(1e-6, x / 2));
            const dd = [p[0] - cx.centro[0], p[1] - cx.centro[1], p[2] - cx.centro[2]];
            const nn = dd.map((x, c) => x / meia[c]);
            // "raio" na forma de caixa: igual para tudo que está no mesmo raio a partir do centro (adesivos, tampas e
            // detalhes colados na face incham junto com ela, sem afundar); em objeto já redondo não muda nada
            const ell = Math.min(Math.hypot(...nn), Math.hypot(...nn) / Math.max(1e-6, Math.abs(nn[0]), Math.abs(nn[1]), Math.abs(nn[2])));
            const bojo = f * (1 + a * (1.15 / Math.max(ell, 0.55) - 1));
            for (let c = 0; c < 3; c++) p[c] = cx.centro[c] + dd[c] * bojo;
            if (d.ancora !== 'centro') {
              const s1 = f * (1 + a * 0.15); // quanto o meio da face de baixo desceu
              p[e] = Math.max(cx.min[e], p[e] + (s1 - 1) * (cx.centro[e] - cx.min[e]));
            }
          } else if (d.tipo === 'amassar') {
            // achata de cima para baixo, alarga um pouco e fica cheio de amassados (dobras do tamanho do objeto,
            // deslocamento em metros e não proporcional à distância: partes vizinhas andam juntas, nada rasga)
            const f = Math.max(0.1, 1 - Math.min(0.9, d.forca ?? 0.6) * k);
            const S = Math.max(cx.tam[0], cx.tam[1], cx.tam[2]);
            const nx = (b[i * 3] - cx.min[0]) / S * 1.1; const ny = (b[i * 3 + 1] - cx.min[1]) / S * 1.1; const nz = (b[i * 3 + 2] - cx.min[2]) / S * 1.1;
            const h = cl((b[i * 3 + e] - cx.min[e]) / cx.tam[e]);
            p[e] = cx.min[e] + (p[e] - cx.min[e]) * f;
            const g = 1 + (1 / Math.sqrt(f) - 1) * 0.6 * (0.6 + 0.4 * Math.sin(Math.PI * h)); // barriga no meio
            const du = p[u] - cx.centro[u]; const dw = p[w] - cx.centro[w];
            const r = Math.hypot(du, dw);
            const sanf = Math.sin(h * Math.PI * 4 + 0.6 * ondula(nx, 0, nz)); // sanfona (dobras em anel, tortas)
            const amass = k * S * (0.045 * sanf + 0.035 * ondula(nx, ny, nz));
            const fr = r > 1e-6 ? Math.max(0, r * g - amass) / r : g;
            p[u] = cx.centro[u] + du * fr; p[w] = cx.centro[w] + dw * fr;
            p[e] = Math.max(cx.min[e], p[e] + k * cx.tam[e] * f * 0.03 * ondula(nz, nx, ny) * h);
          } else if (d.tipo === 'entortar') {
            // dobra em arco a partir da base: o topo cai para o lado ("lado": "x" ou "z"; graus negativos = outro lado)
            const th = (d.graus ?? 90) * DEG * k;
            if (Math.abs(th) > 1e-4) {
              const lado = EIXO[d.lado || (e === 0 ? 'y' : 'x')] ?? u;
              const comp = cx.tam[e]; const R0 = comp / th;
              const a = ((p[e] - cx.min[e]) / comp) * th;
              let x = p[lado] - cx.centro[lado];
              // objeto largo numa dobra fechada: o lado de dentro não pode passar do centro do arco (a malha viraria do avesso)
              const Ra = Math.abs(R0); const sg = Math.sign(R0); const xx = x * sg;
              if (xx > 0.7 * Ra) x = sg * (0.7 * Ra + 0.25 * Ra * Math.tanh((xx - 0.7 * Ra) / (0.25 * Ra)));
              p[e] = cx.min[e] + (R0 - x) * Math.sin(a);
              p[lado] = cx.centro[lado] + R0 - (R0 - x) * Math.cos(a);
            }
          }
        });
        v.set(p[0], p[1], p[2]).applyMatrix4(it.inv);
        P.setXYZ(i, v.x, v.y, v.z);
      }
      P.needsUpdate = true;
      if (it.mesh.geometry.attributes.normal) it.mesh.geometry.computeVertexNormals();
      it.mesh.geometry.computeBoundingBox(); it.mesh.geometry.computeBoundingSphere(); // caixa certa para câmera e sombra
    }
  };
}

// ---------- quebrar ----------
function dividirCaixa(cx, n, r) {
  const bs = [{ min: cx.min.slice(), max: cx.max.slice() }];
  while (bs.length < n) {
    let k = 0; let mv = -1;
    bs.forEach((b, i) => { const v = (b.max[0] - b.min[0]) * (b.max[1] - b.min[1]) * (b.max[2] - b.min[2]); if (v > mv) { mv = v; k = i; } });
    const b = bs[k]; const t = [0, 1, 2].map((i) => b.max[i] - b.min[i]);
    const e = t[0] >= t[1] && t[0] >= t[2] ? 0 : t[1] >= t[2] ? 1 : 2;
    const corte = b.min[e] + t[e] * (0.32 + 0.36 * r());
    const a = { min: b.min.slice(), max: b.max.slice() }; const c = { min: b.min.slice(), max: b.max.slice() };
    a.max[e] = corte; c.min[e] = corte;
    bs.splice(k, 1, a, c);
  }
  return bs;
}

function prepararQuebra(obj, d, id, escala, decalques) {
  const malhas = malhasDo(obj, true);
  if (!malhas.length) return null;
  const r = rng(1 + (d.semente ?? semDe(id)) * 7919);
  // divide os triângulos grandes antes de separar, para os pedaços terem forma de pedaço (não de lasca)
  const caixa0 = new THREE.Box3();
  for (const { mesh, rel } of malhas) { mesh.geometry.computeBoundingBox(); caixa0.union(mesh.geometry.boundingBox.clone().applyMatrix4(rel)); }
  const t0 = caixa0.getSize(new THREE.Vector3());
  const limite = Math.max(t0.x, t0.y, t0.z) / 7;
  const itens = malhas.map(({ mesh, rel }) => {
    const g = subdividir(mesh.geometry, rel, -1, limite, Math.max(3000, 60000 / malhas.length));
    g.applyMatrix4(rel);
    // cor (material) de cada triângulo, quando a malha tem grupos
    const nTri = g.attributes.position.count / 3; const matTri = new Uint8Array(nTri);
    for (const gr of g.groups) for (let t = gr.start / 3; t < (gr.start + gr.count) / 3 && t < nTri; t++) matTri[t] = gr.materialIndex;
    return { mesh, geo: g, base: g.attributes.position.array, matTri };
  });
  const cx = caixaDe(itens);
  const n = Math.max(2, Math.min(12, Math.round(d.pedacos ?? 5)));
  const blocos = dividirCaixa(cx, n, r);
  const qual = (x, y, z) => {
    let melhor = 0; let dist = Infinity;
    blocos.forEach((b, i) => {
      const dx = Math.max(b.min[0] - x, 0, x - b.max[0]); const dy = Math.max(b.min[1] - y, 0, y - b.max[1]); const dz = Math.max(b.min[2] - z, 0, z - b.max[2]);
      const q = dx * dx + dy * dy + dz * dz;
      if (q < dist) { dist = q; melhor = i; }
    });
    return melhor;
  };
  const dupla = new Map();
  const matDupla = (m) => {
    if (Array.isArray(m)) return m.map(matDupla);
    if (!dupla.has(m)) { const c = m.clone(); c.side = THREE.DoubleSide; dupla.set(m, c); }
    return dupla.get(m);
  };
  // triângulos de cada malha separados por bloco
  const porBloco = blocos.map(() => []);
  for (const it of itens) {
    const P = it.base; const nTri = P.length / 9;
    const lados = blocos.map(() => []);
    for (let t = 0; t < nTri; t++) {
      const o = t * 9;
      lados[qual((P[o] + P[o + 3] + P[o + 6]) / 3, (P[o + 1] + P[o + 4] + P[o + 7]) / 3, (P[o + 2] + P[o + 5] + P[o + 8]) / 3)].push(t);
    }
    lados.forEach((tris, i) => { if (tris.length) porBloco[i].push({ it, tris }); });
  }
  // tira as malhas originais e monta os pedaços (grupos com o pivô no centro de cada um)
  for (const it of itens) it.mesh.parent?.remove(it.mesh);
  const pedacos = [];
  porBloco.forEach((partes, i) => {
    if (!partes.length) return;
    const min = [Infinity, Infinity, Infinity]; const max = [-Infinity, -Infinity, -Infinity];
    for (const { it, tris } of partes) for (const t of tris) for (let v = 0; v < 3; v++) for (let k = 0; k < 3; k++) { const x = it.base[t * 9 + v * 3 + k]; if (x < min[k]) min[k] = x; if (x > max[k]) max[k] = x; }
    const c = min.map((x, k) => (x + max[k]) / 2);
    const grupo = new THREE.Group(); grupo.name = `pedaco_${i}`;
    grupo.position.set(c[0], c[1], c[2]);
    for (const { it, tris: soltos } of partes) {
      const multi = Array.isArray(it.mesh.material);
      const tris = multi ? soltos.slice().sort((a, b) => it.matTri[a] - it.matTri[b]) : soltos;
      const g = new THREE.BufferGeometry();
      if (multi) {
        let ini = 0;
        for (let j = 1; j <= tris.length; j++) {
          if (j === tris.length || it.matTri[tris[j]] !== it.matTri[tris[ini]]) { g.addGroup(ini * 3, (j - ini) * 3, it.matTri[tris[ini]]); ini = j; }
        }
      }
      for (const [nm, a] of Object.entries(it.geo.attributes)) {
        const s = a.itemSize; const arr = new (a.array.constructor)(tris.length * 3 * s);
        tris.forEach((t, j) => arr.set(a.array.subarray(t * 3 * s, (t + 1) * 3 * s), j * 3 * s));
        if (nm === 'position') for (let q = 0; q < arr.length; q += 3) { arr[q] -= c[0]; arr[q + 1] -= c[1]; arr[q + 2] -= c[2]; }
        g.setAttribute(nm, new THREE.BufferAttribute(arr, s, a.normalized));
      }
      const m = new THREE.Mesh(g, matDupla(it.mesh.material));
      m.castShadow = it.mesh.castShadow; m.receiveShadow = it.mesh.receiveShadow;
      grupo.add(m);
    }
    obj.add(grupo);
    pedacos.push({ grupo, c, meia: max.map((x, k) => (x - min[k]) / 2), bloco: blocos[i] });
  });
  // decalques (rachaduras) vão junto do pedaço onde estão
  for (const dc of decalques || []) {
    const p = dc.ponto; const pd = pedacos.find((x) => p.every((v, k) => v >= x.bloco.min[k] - 1e-4 && v <= x.bloco.max[k] + 1e-4)) || pedacos[0];
    dc.mesh.parent?.remove(dc.mesh);
    dc.mesh.position.set(-pd.c[0], -pd.c[1], -pd.c[2]);
    pd.grupo.add(dc.mesh);
  }
  // voo de cada pedaço: para fora do centro + para cima, girando; para no chão (base do objeto)
  const forca = d.forca ?? 1; const g = 9.8 / escala; const chao = cx.min[1];
  const Q = new THREE.Quaternion(); const V = new THREE.Vector3();
  for (const pd of pedacos) {
    let dx = pd.c[0] - cx.centro[0]; let dz = pd.c[2] - cx.centro[2];
    const L = Math.hypot(dx, dz);
    if (L < 1e-4) { const a = r() * Math.PI * 2; dx = Math.cos(a); dz = Math.sin(a); } else { dx /= L; dz /= L; }
    const alto = (pd.c[1] - cx.min[1]) / cx.tam[1];
    // a câmera costuma estar na frente (+z): os pedaços voam mais para os lados e para trás do que para ela
    if (dz > 0) dz *= 0.35;
    pd.v = [dx * forca * (0.6 + 0.7 * r()) / escala, forca * (0.6 + alto * 1.2 + 0.6 * r()) / escala, dz * forca * (0.6 + 0.7 * r()) / escala];
    pd.eixo = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize();
    pd.w = forca * (2 + r() * 4);
    // pouso: primeiro instante em que o canto mais baixo do pedaço (girado) toca o chão descendo
    const cantos = [];
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) cantos.push(new THREE.Vector3(sx * pd.meia[0], sy * pd.meia[1], sz * pd.meia[2]));
    const baixo = (dt) => { Q.setFromAxisAngle(pd.eixo, pd.w * dt); return Math.min(...cantos.map((k) => V.copy(k).applyQuaternion(Q).y)); };
    pd.pouso = null;
    for (let dt = 1 / 240; dt < 8; dt += 1 / 240) {
      const y = pd.c[1] + pd.v[1] * dt - 0.5 * g * dt * dt;
      if (pd.v[1] - g * dt < 0 && y + baixo(dt) <= chao) { pd.pouso = { dt, y: chao - baixo(dt) }; break; }
    }
  }
  const em = d.em ?? 0;
  return (t) => {
    const dt0 = Math.max(0, t - em);
    for (const pd of pedacos) {
      const dt = pd.pouso ? Math.min(dt0, pd.pouso.dt) : dt0;
      const y = pd.pouso && dt0 >= pd.pouso.dt ? pd.pouso.y : pd.c[1] + pd.v[1] * dt - 0.5 * g * dt * dt;
      pd.grupo.position.set(pd.c[0] + pd.v[0] * dt, y, pd.c[2] + pd.v[2] * dt);
      pd.grupo.quaternion.setFromAxisAngle(pd.eixo, pd.w * dt);
    }
  };
}

// ---------- rachadura (decalque PNG) ----------
function prepararRachaduras(obj, lista, escala) {
  const malhas = malhasDo(obj);
  if (!malhas.length) return { atualizar: null, decalques: [] };
  const caixa = new THREE.Box3();
  for (const { mesh, rel } of malhas) { mesh.geometry.computeBoundingBox(); caixa.union(mesh.geometry.boundingBox.clone().applyMatrix4(rel)); }
  const centro = caixa.getCenter(new THREE.Vector3()); const tam = caixa.getSize(new THREE.Vector3());
  const invObj = new THREE.Matrix4().copy(obj.matrixWorld).invert();
  const ray = new THREE.Raycaster();
  const decalques = []; const estados = [];
  for (const rc of lista) {
    const n = new THREE.Vector3(...(LADOS[rc.lado || 'frente'] || LADOS.frente));
    const up = Math.abs(n.y) > 0.5 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0);
    const tg = new THREE.Vector3().crossVectors(up, n).normalize();
    const [pu, pv] = rc.ponto || [0, 0];
    const alvo = centro.clone().addScaledVector(tg, pu).addScaledVector(up, pv);
    const origem = alvo.clone().addScaledVector(n, tam.length() + 1);
    const mw = obj.matrixWorld;
    ray.set(origem.clone().applyMatrix4(mw), n.clone().negate().transformDirection(mw));
    const hit = ray.intersectObjects(malhas.map((x) => x.mesh), false)[0];
    if (!hit) continue;
    const faceTam = [tam.x, tam.y, tam.z].filter((_, k) => Math.abs(n.getComponent(k)) < 0.5);
    const S = rc.tamanho ?? Math.max(0.2, Math.min(...faceTam) * 0.8);
    const nMundo = n.clone().transformDirection(mw);
    const proj = new THREE.Object3D(); proj.position.copy(hit.point);
    proj.up.copy(up.clone().transformDirection(mw));
    proj.lookAt(hit.point.clone().add(nMundo));
    proj.rotateZ((rc.giro || 0) * DEG);
    const ws = escala;
    const tamanho = new THREE.Vector3(S * ws, S * ws, Math.min(S, 0.4) * ws);
    const geos = [];
    for (const { mesh } of malhas) {
      const g = new DecalGeometry(mesh, hit.point, proj.rotation, tamanho);
      if (g.attributes.position.count) geos.push(g);
    }
    if (!geos.length) continue;
    // junta, passa para o espaço do objeto e afasta um tico da superfície (não briga com a face)
    const pos = []; const nor = []; const uv = [];
    for (const g of geos) { pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.applyMatrix4(invObj);
    const P = geo.attributes.position; const N = geo.attributes.normal;
    const afasta = 0.004 / escala;
    for (let i = 0; i < P.count; i++) P.setXYZ(i, P.getX(i) + N.getX(i) * afasta, P.getY(i) + N.getY(i) * afasta, P.getZ(i) + N.getZ(i) * afasta);
    const nomes = estagiosDe(rc.imagem ?? 'rachadura');
    const cor = rc.cor ?? (String(rc.imagem).startsWith('rachadura_teia') ? '#ffffff' : '#2a2522');
    const malhasEst = nomes.map((nome) => {
      const tex = texturaDe(nome);
      if (!tex) return null;
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, color: cor, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
      m.name = `rachadura_${nome}`; m.userData.rachaduraV7 = true; m.castShadow = false; m.receiveShadow = false; m.renderOrder = 2; m.visible = false;
      const grupo = new THREE.Group(); grupo.add(m); obj.add(grupo);
      decalques.push({ mesh: grupo, ponto: hit.point.clone().applyMatrix4(invObj).toArray() });
      return m;
    }).filter(Boolean);
    if (malhasEst.length) estados.push({ rc, malhas: malhasEst });
  }
  const atualizar = (t) => {
    for (const { rc, malhas: ms } of estados) {
      const de = rc.de ?? 0; const ate = rc.ate ?? de + 0.8;
      const k = t < de ? -1 : cl((t - de) / Math.max(1e-6, ate - de));
      const i = k < 0 ? -1 : Math.min(ms.length - 1, Math.floor(k * ms.length * 0.9999));
      ms.forEach((m, j) => { m.visible = j === i; });
    }
  };
  return { atualizar, decalques };
}

// monta tudo para uma entidade de objeto; devolve atualizar(t) ou null
export function prepararDeformacoesV7(ent, o) {
  const lista = Array.isArray(o.deformar) ? o.deformar : o.deformar ? [o.deformar] : [];
  const rachas = [].concat(o.rachadura || []);
  if (!lista.length && !rachas.length) return null;
  const obj = ent.obj; const s = ent.escala || 1;
  const passos = [];
  const forma = lista.filter((d) => FORMAS_V7.includes(d.tipo));
  const quebra = lista.find((d) => d.tipo === 'quebrar');
  const { atualizar: rach, decalques } = rachas.length ? prepararRachaduras(obj, rachas, s) : { atualizar: null, decalques: [] };
  if (forma.length) { const f = prepararForma(obj, forma); if (f) passos.push(f); }
  if (quebra) { const q = prepararQuebra(obj, quebra, ent.id, s, decalques); if (q) passos.push(q); }
  if (rach) passos.push(rach);
  return passos.length ? (t) => { for (const p of passos) p(t); } : null;
}
