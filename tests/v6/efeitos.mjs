// Autoteste dos efeitos V6 (A6): rebobinar (tempo visual, réplica do Rust, cena voltando de verdade, camada 2D),
// vidro com tom/reflexo do céu (V6.14) e cone de luz à noite (V6.15).
// node tests/v6/efeitos.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { tempoVisualCena } from '../../engine/efeitos.js';
import { tempoVisualEfeitos, criarCamada2D } from '../../tools/camada2d.mjs';
import { prepararStoryboard } from '../../engine/padroes.js';
import { construirCena, atualizarCena } from '../../engine/cena.js';
import { clamp, lerp, smooth, popBack, CURVAS, chaves, hash } from '../../engine/util.js';
import { makeScenery } from '../../assets/index.js';
import { fundirEstatico } from '../../engine/lotes.js';
import { vidroV6, tomCeuV6 } from '../../assets/scenery/buildings.js';
import { prepararObjetoV6 } from '../../assets/scenery/v4_cidade.js';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const ler = (p) => JSON.parse(fs.readFileSync(path.join(RAIZ, p), 'utf8'));
const perto = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol;
const grade = (de, ate, n) => Array.from({ length: n + 1 }, (_, i) => de + ((ate - de) * i) / n);

// cena de 0 a 10 s: rebobinar de 6 a 8 (×3) sozinho, e junto com câmera lenta antes (o recuo parte do tempo visual já lento)
const SO = { inicio: 0, fim: 10, efeitos: [{ tipo: 'rebobinar', de: 6, ate: 8, velocidade: 3 }] };
const MISTO = { inicio: 2, fim: 12, efeitos: [{ tipo: 'camera_lenta', de: 3, ate: 5, velocidade: 0.5 }, { tipo: 'rebobinar', de: 8, ate: 9.5, velocidade: 4 }, { tipo: 'congelar', de: 10, ate: 10.5 }] };
const SEM_ATE = { inicio: 0, fim: 5, efeitos: [{ tipo: 'rebobinar', de: 3.6 }] }; // "ate" ausente = fim da cena
const V5 = { inicio: 0, fim: 9, efeitos: [{ tipo: 'camera_lenta', de: 1, ate: 3 }, { tipo: 'acelerado', de: 4, ate: 5, velocidade: 2 }, { tipo: 'congelar', de: 6, ate: 7 }] };

function casosTempo() {
  const casos = [];
  const tv = (t) => tempoVisualCena(SO, t);
  const dentro = grade(6, 8, 200);
  casos.push(['rebobinar: tv decresce dentro do efeito', dentro.slice(1).every((t, i) => tv(t) < tv(dentro[i]))]);
  casos.push(['rebobinar: tv = de − (t − de)·velocidade', dentro.every((t) => perto(tv(t), 6 - (t - 6) * 3))]);
  casos.push(['rebobinar: contínuo nas bordas (de e ate)', perto(tv(6 - 1e-7), tv(6 + 1e-7), 1e-5) && perto(tv(8 - 1e-7), tv(8 + 1e-7), 1e-5)]);
  casos.push(['rebobinar: depois do "ate" segue do ponto rebobinado (inclinação 1)', grade(8, 10, 40).every((t) => perto(tv(t), 0 + (t - 8)))]);
  // preso no início: 3,6 s rebobinando a ×3 pediria 4,2 s de volta, só há 3,6
  const tvS = (t) => tempoVisualCena(SEM_ATE, t);
  casos.push(['rebobinar: nunca antes do início da cena (espera lá)', grade(3.6, 5, 70).every((t) => tvS(t) >= 0) && perto(tvS(4.8), 0) && perto(tvS(4.99), 0)]);
  casos.push(['rebobinar sem "ate": vai até o fim da cena', perto(tvS(4), 3.6 - 0.4 * 3)]);
  const tvM = (t) => tempoVisualCena(MISTO, t);
  const em8 = tvM(8);
  casos.push(['rebobinar depois de câmera lenta: parte do tempo visual do "de"', perto(em8, 7) && perto(tvM(9), em8 - 4) && perto(tvM(9.5), Math.max(2, em8 - 6))]);
  // réplica sem DOM (exportador → Rust) dá o mesmo número
  const lista = [...grade(-1, 13, 700), 6, 8, 9.5, 3.6, 10, 10.5];
  const igual = (def) => lista.every((t) => perto(tempoVisualCena(def, t), tempoVisualEfeitos(def, t), 1e-12));
  casos.push(['camada2d.tempoVisualEfeitos = efeitos.tempoVisualCena (rebobinar, misto, sem ate, V5)', [SO, MISTO, SEM_ATE, V5].every(igual)]);
  // V1–V5: a fórmula antiga continua idêntica
  const antigo = (def, t) => { let x = t; for (const f of def.efeitos) { const vel = f.tipo === 'camera_lenta' ? (f.velocidade ?? 0.35) : f.tipo === 'acelerado' ? (f.velocidade ?? 3) : f.tipo === 'congelar' ? 0 : null; if (vel === null || t <= f.de) continue; x -= (1 - vel) * (Math.min(t, f.ate) - f.de); } return x; };
  casos.push(['efeitos V5 (lenta/acelerado/congelar): tempo visual idêntico ao de antes', lista.every((t) => tempoVisualCena(V5, t) === antigo(V5, t))]);
  return casos;
}

// a cena da demo volta de verdade: matrizes no tempo visual X = matrizes do quadro normal em X, e as caixas voltam ao lugar
function hashCena(cena) {
  const h = createHash('sha256');
  cena.grp.updateMatrixWorld(true);
  cena.grp.traverse((o) => { if (o.isMesh || o.isGroup) h.update(Float64Array.from(o.matrixWorld.elements.map((v) => Math.round(v * 1e5) / 1e5))); });
  return h.digest('hex');
}
function casosCena({ medir }) {
  const casos = [];
  const bruto = ler('projects/demo-rebobinar/storyboard.json');
  const frases = ler('projects/demo-rebobinar/frases.json');
  const { sb } = prepararStoryboard(bruto, { frases });
  const def = sb.cenas[0];
  const f = def.efeitos.find((x) => x.tipo === 'rebobinar');
  casos.push(['demo-rebobinar: versão 6 e "de"/"ate" relativos resolvidos', sb.versao === 6 && perto(f.de, def.fim - 2.2, 1e-3) && f.ate === def.fim]);
  const ctx = { scene: new THREE.Scene(), versao: sb.versao, lotes: false, cameraEm: () => ({ pos: new THREE.Vector3(0, 3, 12), look: new THREE.Vector3(0, 1, 0), fov: 38 }) };
  const t0 = performance.now();
  const cena = construirCena(def, ctx);
  const tMontar = performance.now() - t0;
  const em = (t) => { atualizarCena(cena, t, []); return hashCena(cena); };
  const pos = (id, t) => { atualizarCena(cena, t, []); const v = new THREE.Vector3(); cena.ents[id].holder.getWorldPosition(v); return v; };
  // quadros dentro do rebobinar, fora de ordem, iguais aos quadros normais no tempo visual
  const ts = [f.de + 1.6, f.de + 0.3, f.de + 1.1, f.de + 0.7];
  const t1 = performance.now();
  const vis = ts.map((t) => em(tempoVisualCena(def, t)));
  const norm = [...ts].reverse().map((t) => em(tempoVisualCena(def, t))).reverse(); // outra ordem, mesmos quadros
  casos.push(['demo-rebobinar: quadro no tempo visual X = quadro normal em X (fora de ordem, mesmo hash)', vis.every((h, i) => h === norm[i]) && new Set(vis).size === ts.length]);
  const caida = pos('cx4', f.de);
  const volta = pos('cx4', tempoVisualCena(def, def.fim - 0.01));
  const inicial = pos('cx4', def.inicio);
  casos.push(['demo-rebobinar: a caixa caiu e voltou à posição inicial no fim do rebobinar', caida.distanceTo(inicial) > 1 && volta.distanceTo(inicial) < 1e-6]);
  medir.push(`demo-rebobinar cena 1: montar ${tMontar.toFixed(0)} ms; 8 quadros com rebobinar ${(performance.now() - t1).toFixed(0)} ms`);
  return casos;
}

// camada 2D do Rust: cinza com rampa, 4 faixas + ícone na frente do holofote, cor de volta no fim
function casosCamada() {
  const casos = [];
  const W = 1080; const H = 1920;
  const sb = { cenas: [], duracao: 10, formato: { largura: W, altura: H, fps: 30 } };
  const c2 = criarCamada2D({ W, H, sb, palavras: [], icones: {}, util: { clamp, lerp, smooth, popBack, CURVAS, chaves, hash }, projetar: () => [0, 0], ponto3d: () => null });
  const cena = { def: { ...SO, efeitos: [...SO.efeitos, { tipo: 'holofote', de: 5, ate: 9, pos: [0.5, 0.5] }] }, ents: {} };
  const q = (t) => c2.quadroEm(cena, t, { tv: tempoVisualCena(cena.def, t) });
  const meio = q(7);
  const papeis = meio.elementos.map((e) => e.papel);
  casos.push(['camada2d: rebobinar põe 4 faixas e o "◀◀" antes do holofote', papeis.slice(0, 5).every((p) => p === 'rebobinar') && papeis[5] === 'holofote' && meio.elementos[4].forma === 'imagem']);
  const cinza = (t) => q(t).efeitos?.canvas.cinza ?? 0;
  casos.push(['camada2d: filtro cinza = 1 no meio; a cor volta nos últimos 0,25 s', cinza(7) === 1 && cinza(6.1) > 0 && cinza(6.1) < 1 && cinza(7.75) === 1 && cinza(7.9) < cinza(7.8) && cinza(7.99) < 0.01 && cinza(8.05) === 0 && !q(8.05).elementos.some((e) => e.papel === 'rebobinar')]);
  const ys = (t) => q(t).elementos.filter((e) => e.papel === 'rebobinar' && e.forma === 'retangulo').map((e) => e.y);
  casos.push(['camada2d: faixas correm (posição muda com o tempo e é igual ao repetir)', ys(6.5).join() !== ys(6.9).join() && ys(6.5).join() === ys(6.5).join()]);
  casos.push(['camada2d: "rebobinar" é efeito conhecido (sem aviso)', ![...c2.avisos].some((a) => a.includes('rebobinar'))]);
  return casos;
}

// ---------- V6.14 vidro ----------
const vidrosDe = (obj) => { const l = []; obj.traverse((m) => { if (m.isMesh && m.material?.name === 'vidroV6') l.push(m); }); return l; };
// cor final no vértice i (cor do material × cor do vértice, quando há)
const corFinal = (m, i) => { const c = m.material.color.clone(); const a = m.geometry.attributes.color; if (m.material.vertexColors && a) c.multiply(new THREE.Color().fromBufferAttribute(a, i)); return c; };
// vértice mais alto e mais baixo (espaço do objeto) do conjunto de vidros
function extremos(obj) {
  obj.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(obj.matrixWorld).invert(); const M = new THREE.Matrix4(); const V = new THREE.Vector3();
  let alto = null; let baixo = null;
  for (const m of vidrosDe(obj)) {
    M.multiplyMatrices(inv, m.matrixWorld); const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = V.fromBufferAttribute(p, i).applyMatrix4(M).y; if (!alto || y > alto.y) alto = { y, c: corFinal(m, i) }; if (!baixo || y < baixo.y) baixo = { y, c: corFinal(m, i) }; }
  }
  return { alto, baixo };
}
const lum = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
const pertoCor = (a, b, tol = 1e-4) => Math.abs(a.r - b.r) < tol && Math.abs(a.g - b.g) < tol && Math.abs(a.b - b.b) < tol;
function casosVidro({ medir }) {
  const casos = [];
  // V1–V5: o asset sai como sempre (a marca de vidro mora num WeakSet, fora do userData e do pacote do Rust)
  const v5 = makeScenery('predio_residencial');
  let sujo = 0; v5.traverse((m) => { if (m.isMesh && (m.material?.name === 'vidroV6' || 'vidro' in m.userData)) sujo++; });
  casos.push(['vidro V6: sem a chamada V6 o prédio sai como na V5 (nenhum material ou marca nova)', sujo === 0]);
  // fase 1: troca só os vidros
  const torre = makeScenery('arranha_ceu');
  const antes = new Map(); torre.traverse((m) => { if (m.isMesh) antes.set(m, m.material); });
  const n = vidroV6(torre);
  const vidros = vidrosDe(torre);
  const outros = [...antes.keys()].filter((m) => !vidros.includes(m));
  casos.push(['vidro V6: arranha-céu troca núcleo, coroa, faixa e porta de vidro; o resto fica igual', n === 4 && vidros.length === 4 && outros.every((m) => m.material === antes.get(m))]);
  casos.push(['vidro V6: material liso e um pouco metálico, puxado para o céu', vidros.every((m) => m.material.roughness < 0.2 && m.material.metalness > 0.2 && !m.material.transparent)]);
  const nCasa = vidroV6(makeScenery('casa_praia'));
  const nCarro = vidroV6(makeScenery('carro_sedan'));
  casos.push(['vidro V6: janelas de PAL.glass (casa, carro) também viram vidro V6', nCasa >= 2 && nCarro === 4]);
  // fase 2: tom de céu por vértice, igual solto ou juntado pelos lotes
  tomCeuV6(torre);
  const solto = extremos(torre);
  const junto = makeScenery('arranha_ceu'); vidroV6(junto);
  fundirEstatico(junto, { chave: 'teste-v6-vidro' });
  const nJ = vidrosDe(junto).length; tomCeuV6(junto); tomCeuV6(junto); // a segunda vez não muda nada
  const ej = extremos(junto);
  // o mesmo vidro (núcleo da torre) da base ao topo: embaixo × 0,7, em cima a meio caminho do céu claro
  const nucleo = vidrosDe(torre).reduce((a, m) => (m.geometry.boundingBox.max.y - m.geometry.boundingBox.min.y > a.geometry.boundingBox.max.y - a.geometry.boundingBox.min.y ? m : a));
  const pN = nucleo.geometry.attributes.position; let iB = 0; let iA = 0;
  for (let i = 0; i < pN.count; i++) { if (pN.getY(i) < pN.getY(iB)) iB = i; if (pN.getY(i) > pN.getY(iA)) iA = i; }
  casos.push(['vidro V6: tom de céu por vértice — topo mais claro que a base (reflete céu × rua)', lum(corFinal(nucleo, iA)) > lum(corFinal(nucleo, iB)) * 1.5 && lum(solto.alto.c) > lum(solto.baixo.c)]);
  casos.push(['vidro V6: juntado pelos lotes (1 malha) dá a mesma cor que solto no topo e na base', nJ === 1 && vidrosDe(junto)[0].material.vertexColors && pertoCor(ej.alto.c, solto.alto.c) && pertoCor(ej.baixo.c, solto.baixo.c)]);
  // JS: o mapa do céu do palco entra no material (o exportador não tem palco: fica nulo)
  const mapa = new THREE.Texture();
  const loja = makeScenery('loja'); prepararObjetoV6(loja, { scene: { userData: { mapaCeuV6: () => mapa } } });
  const comMapa = vidrosDe(loja);
  casos.push(['vidro V6 no JS: usa o mapa do céu do palco (reflexo)', comMapa.length >= 2 && comMapa.every((m) => m.material.envMap === mapa)]);
  for (const m of comMapa) m.material.envMap = null; // devolve o material compartilhado como estava
  medir.push(`vidro: arranha-céu com ${vidros.length} vidros soltos → ${nJ} malha juntada pelos lotes; o tom por vértice não acrescenta desenho`);
  return casos;
}

// ---------- V6.15 cone de luz ----------
function montarV6(def, noite) {
  const ctx = { scene: new THREE.Scene(), versao: 6, lotes: false, noiteAtual: () => noite.v, cameraEm: () => ({ pos: new THREE.Vector3(0, 3, 12), look: new THREE.Vector3(0, 1, 0), fov: 38 }) };
  const cena = construirCena(def, ctx);
  // engine/cena.js já liga na V6: prepararObjetoV6 em cada objeto, iluminacaoV6 na montagem e cena.luzV6(t) em atualizarCena
  const quadro = (t) => { atualizarCena(cena, t, []); return cena; };
  return { cena, quadro };
}
const malhasLuz = (cena) => cena.grp.children.filter((o) => o.name.startsWith('luzV6_'));
const malhaLuz = (cena, nome) => malhasLuz(cena).find((m) => m.name === nome);
const instancia = (im, i) => { const M = new THREE.Matrix4(); im.getMatrixAt(i, M); const p = new THREE.Vector3(); const q = new THREE.Quaternion(); const s = new THREE.Vector3(); M.decompose(p, q, s); return { p, q, s, M }; };
function casosLuz({ medir }) {
  const casos = [];
  const { sb } = prepararStoryboard(ler('projects/demo-iluminacao/storyboard.json'), { frases: ler('projects/demo-iluminacao/frases.json') });
  const noite = { v: 0 };
  // cena 1: postes (poste_duplo = 2 luzes, poste_luz = 1, poste_solar = 1)
  const c1 = montarV6(sb.cenas[0], noite);
  const t1 = sb.cenas[0].inicio + 3;
  noite.v = 0; c1.quadro(t1);
  casos.push(['cone de luz: de dia fica invisível (0 desenhos a mais)', malhasLuz(c1.cena).length === 2 && malhasLuz(c1.cena).every((m) => !m.visible)]);
  noite.v = 1; c1.quadro(t1);
  const cone = malhaLuz(c1.cena, 'luzV6_poste_cone'); const chao = malhaLuz(c1.cena, 'luzV6_poste_chao');
  casos.push(['cone de luz: à noite 1 malha de cones + 1 de manchas para os 4 pontos de luz dos postes', !!(cone?.visible && chao?.visible) && cone.count === 4 && chao.count === 4
    && cone.material.isMeshBasicMaterial && cone.material.transparent && !cone.material.depthWrite]);
  const p1 = c1.cena.ents.poste1.obj; p1.updateMatrixWorld(true);
  const lamp = new THREE.Vector3(-2, 7.8, 0).applyMatrix4(p1.matrixWorld);
  const ic = instancia(cone, 0); const id = instancia(chao, 0);
  casos.push(['cone do poste: ápice na luminária, desce até o chão; mancha no chão embaixo dela', ic.p.distanceTo(lamp) < 1e-4 && perto(ic.s.y, lamp.y - 0.03, 1e-3)
    && perto(id.p.y, 0.03, 1e-6) && Math.hypot(id.p.x - lamp.x, id.p.z - lamp.z) < 1e-3 && id.s.x > 3]);
  noite.v = 0.5; c1.quadro(t1);
  const meio = cone.material.opacity;
  noite.v = 1; c1.quadro(t1);
  casos.push(['cone de luz: acende suave no anoitecer (opacidade cresce com a noite)', meio > 0 && meio < cone.material.opacity]);
  // cena 3: carro andando com faróis
  const c3 = montarV6(sb.cenas[2], noite);
  const ta = sb.cenas[2].inicio + 1.5; const tb = sb.cenas[2].inicio + 3.5;
  c3.quadro(ta);
  const far = malhaLuz(c3.cena, 'luzV6_farol_cone'); const farChao = malhaLuz(c3.cena, 'luzV6_farol_chao');
  const fa = [instancia(far, 0), instancia(far, 1)]; const ma = instancia(farChao, 0);
  const carroA = c3.cena.ents.carro.holder.getWorldPosition(new THREE.Vector3());
  const eixo = new THREE.Vector3(0, -1, 0).applyQuaternion(fa[0].q);
  c3.quadro(tb);
  const fb = instancia(far, 0);
  const carroB = c3.cena.ents.carro.holder.getWorldPosition(new THREE.Vector3());
  casos.push(['faróis: 2 cones na frente do carro, inclinados para baixo, que andam com ele; mancha alongada à frente', far?.count === 2 && fa.every((f) => f.p.x > carroA.x + 1.5)
    && eixo.x > 0.9 && eixo.y < -0.05 && perto(fb.p.x - fa[0].p.x, carroB.x - carroA.x, 1e-3) && ma.p.x > carroA.x + 3 && ma.s.z > ma.s.x]);
  c3.quadro(ta); const m1 = [...far.instanceMatrix.array].join(); c3.quadro(tb); c3.quadro(ta);
  casos.push(['cone de luz: determinístico (mesmo t fora de ordem = mesmas matrizes)', m1 === [...far.instanceMatrix.array].join()]);
  // cena 2: holofote da cena ("luzes": tipo holofote), aceso a partir de +1
  const c2 = montarV6(sb.cenas[1], noite);
  const i2 = sb.cenas[1].inicio;
  const hol = () => instancia(malhaLuz(c2.cena, 'luzV6_holofote_cone'), 0);
  c2.quadro(i2 + 0.1); const apagado = hol().M.elements.slice(0, 15).every((v) => v === 0); // escala zero
  c2.quadro(i2 + 3); const aceso = hol();
  const luz = c2.cena.luzes[0].luz;
  casos.push(['holofote: cone sai da luz e vai até o alvo, só quando ela acende', apagado && aceso.p.distanceTo(luz.position) < 1e-6
    && perto(aceso.s.y, Math.min(luz.target.position.distanceTo(luz.position), luz.distance), 1e-4)]);
  const tri = (m) => (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
  casos.push(['cone de luz: no máximo 2 desenhos a mais por tipo de luz', malhasLuz(c1.cena).length === 2 && malhasLuz(c3.cena).length === 4 && malhasLuz(c2.cena).length === 4]);
  medir.push(`cone de luz: ${tri(cone)} triângulos por cone, ${tri(chao)} por mancha; desenhos a mais à noite: postes 2, postes+faróis 4, postes+holofote 4`);
  return casos;
}

export function casosEfeitosV6({ medir = [] } = {}) {
  return [...casosTempo(), ...casosCamada(), ...casosCena({ medir }), ...casosVidro({ medir }), ...casosLuz({ medir })];
}
export const testarEfeitosV6 = (op) => casosEfeitosV6(op).filter(([, c]) => !c).map(([n]) => n);

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const medir = [];
  const t0 = performance.now();
  const casos = casosEfeitosV6({ medir });
  for (const [n, c] of casos) console.log(`  ${c ? '✓' : '✗'} ${n}`);
  for (const m of medir) console.log(`  · ${m}`);
  console.log(`  · total ${(performance.now() - t0).toFixed(0)} ms`);
  const falhas = casos.filter(([, c]) => !c).length;
  console.log(falhas ? `${falhas} teste(s) de efeitos V6 falharam.` : 'Efeitos V6: todos os testes passaram.');
  process.exit(falhas ? 1 : 0);
}
