// V7: fluxo que corre dentro de um cano/tubo fica DENTRO dele.
// Antes, um fluxo com "caminho" espalhava as partículas até 0,25 m para os lados do caminho (dispersão padrão)
// e as gotas tinham o tamanho do material (água: até 0,13 m de raio), então num cano fino (sifão de 6 cm)
// a água aparecia vazando para fora. Aqui, quando o caminho de um fluxo segue um objeto de pontos com raio
// (tubo, vaso_sanguineo...), o tamanho e a dispersão das partículas são limitados ao raio de dentro do cano,
// e um "tubo" opaco vira corte transparente para a água aparecer (só para material que não brilha sozinho:
// faísca/eletricidade corre por cima do fio, que continua da cor dele).
// Também aceita "dentro": "id_do_cano" no fluxo (o caminho vira os pontos do cano). Função pura, sem THREE.
// V7 também: todo "tubo" vira cano de verdade (params.modelo "cano": contínuo, com curvas, luvas e porcas), o fluxo
// passa a seguir as mesmas curvas do cano, e líquido (água, esgoto...) ganha uma coluna de água dentro do cano.
import { SCENERY } from '../assets/index.js';
import { caminhoDoCano } from '../assets/scenery/cano_geo.js';
import { MATERIAIS } from './fluxos.js';

const LIQUIDOS = new Set(['agua', 'esgoto', 'seiva', 'oleo', 'leite', 'suco', 'lama', 'lava']);

const r3 = (v) => Math.round(v * 1000) / 1000;
const abaixo = (v) => Math.floor(v * 1000 + 1e-9) / 1000; // arredonda para baixo (a gota nunca passa do cano)

// pontos do objeto no mundo (mesma conta do player: pos, giro em graus em Y, escala)
function pontosNoMundo(o) {
  const def = SCENERY[o.asset];
  const pts = o.params?.pontos ?? def?.params?.pontos?.[0];
  const raio = o.params?.raio ?? def?.params?.raio?.[0];
  if (!Array.isArray(pts) || pts.length < 2 || typeof raio !== 'number') return null;
  const pos = Array.isArray(o.pos) ? (o.pos.length === 3 ? o.pos : [o.pos[0], 0, o.pos[1]]) : [0, 0, 0];
  const s = typeof o.escala === 'number' ? o.escala : 1;
  const g = ((o.giro || 0) * Math.PI) / 180;
  const cos = Math.cos(g); const sin = Math.sin(g);
  const mundo = pts.map(([x, y, z]) => [r3(pos[0] + (x * cos + z * sin) * s), r3(pos[1] + y * s), r3(pos[2] + (-x * sin + z * cos) * s)]);
  return { pontos: mundo, raio: raio * s };
}

function distSeg(p, a, b) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const L2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1e-9;
  const u = Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / L2));
  return Math.hypot(p[0] - a[0] - d[0] * u, p[1] - a[1] - d[1] * u, p[2] - a[2] - d[2] * u);
}
const distLinha = (p, pts) => Math.min(...pts.slice(1).map((b, i) => distSeg(p, pts[i], b)));

// ajusta os fluxos da cena; devolve avisos
export function ajustarFluxosNoCano(c) {
  const avisos = [];
  for (const o of c.objetos || []) if (o.asset === 'tubo' && o.params?.modelo === undefined) o.params = { ...(o.params || {}), modelo: 'cano' };
  for (const o of c.objetos || []) if (o.asset === 'casa_corte' && o.params?.canoReal === undefined) o.params = { ...(o.params || {}), canoReal: true };
  const canos = (c.objetos || []).map((o) => ({ o, ...(pontosNoMundo(o) || {}) })).filter((x) => x.pontos);
  if (!canos.length) return avisos;
  for (const f of c.fluxos || []) {
    if (f.noCano === false) continue;
    const m = MATERIAIS[f.material];
    if (!m) continue;
    let cano = null;
    if (typeof f.dentro === 'string') {
      cano = canos.find((x) => x.o.id === f.dentro);
      if (!cano) { avisos.push(`fluxo ${f.material}: "dentro": "${f.dentro}" não é um cano/tubo da cena`); continue; }
      if (!Array.isArray(f.caminho)) f.caminho = cano.pontos.map((p) => [...p]);
    } else if (Array.isArray(f.caminho) && f.caminho.length >= 2 && f.caminho.every((p) => Array.isArray(p) && p.length === 3)) {
      cano = canos.find((x) => f.caminho.every((p) => distLinha(p, x.pontos) <= Math.max(0.06, x.raio * 1.5)));
    }
    if (!cano) continue;
    const R = cano.raio;
    const real = cano.o.asset === 'tubo' && cano.o.params?.modelo === 'cano';
    const pontaIgual = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) <= Math.max(0.06, R * 1.5);
    const inteiro = pontaIgual(f.caminho[0], cano.pontos[0]) && pontaIgual(f.caminho[f.caminho.length - 1], cano.pontos[cano.pontos.length - 1]);
    // o cano de verdade faz curva nos cantos: a água segue a mesma curva (senão corta o canto e sai do cano)
    if (real && inteiro) f.caminho = caminhoDoCano(cano.pontos, R);
    if (real && m.basico && cano.o.params.conexoes === undefined) cano.o.params.conexoes = false; // faísca/dados: é fio, não cano
    const liquido = real && LIQUIDOS.has(f.material);
    if (liquido && cano.o.params.liquido === undefined) { cano.o.params.liquido = m.cores[0]; if (f.tamanho === undefined) f.tamanho = R * 0.3; }
    // a gota é uma esfera de raio "tamanho" × (0,7 a 1,3); centro + raio ficam dentro de 90% do raio do cano
    const tam = Math.min(f.tamanho ?? m.tam, R * (m.basico ? 0.6 : 0.45));
    const disp = Math.max(0, R * (m.basico ? 1 : 0.9) - tam * 1.3);
    f.tamanho = abaixo(tam);
    f.dispersao = abaixo(Math.min(f.dispersao ?? Infinity, disp));
    if (!m.basico && cano.o.asset === 'tubo' && cano.o.opacidade === undefined) cano.o.opacidade = 0.4;
    delete f.dentro;
  }
  return avisos;
}
