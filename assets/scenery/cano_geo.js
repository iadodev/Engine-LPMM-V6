// V7: cano de verdade para o asset "tubo" (params.modelo = "cano").
// O tubo antigo era um cilindro por trecho + uma esfera em cada ponto: aberto, parecia uma fileira de bolas
// coladas (pior ainda transparente, onde as esferas se sobrepõem). Aqui o cano é UMA malha contínua que passa
// pelos pontos com as curvas arredondadas (joelhos), com luvas nas pontas de cada curva e porcas sextavadas
// nas duas pontas (como um sifão de verdade). "liquido": "#cor" põe uma coluna de água dentro.
// caminhoDoCano também é usado pelos fluxos (engine/fluxo_cano.js) para a água seguir as mesmas curvas.
import * as THREE from 'three';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (v) => Math.hypot(v[0], v[1], v[2]);
const norm = (v) => { const l = len(v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const add = (a, v, s) => [a[0] + v[0] * s, a[1] + v[1] * s, a[2] + v[2] * s];
const r4 = (x) => Math.round(x * 1e4) / 1e4;

// curvas de cada canto: raio da curva (eixo do cano) ≈ 2,2 × raio do cano, sem passar da metade de cada trecho
export function curvasDoCano(pontos, raio) {
  const P = pontos.filter((p, i) => i === 0 || len(sub(p, pontos[i - 1])) > 1e-5);
  const curvas = [];
  for (let i = 1; i < P.length - 1; i++) {
    const a = sub(P[i - 1], P[i]); const b = sub(P[i + 1], P[i]);
    const la = len(a); const lb = len(b); const ua = norm(a); const ub = norm(b);
    const cos = Math.max(-1, Math.min(1, ua[0] * ub[0] + ua[1] * ub[1] + ua[2] * ub[2]));
    const ang = Math.acos(cos); // ângulo entre os dois trechos (π = reto)
    if (ang > Math.PI - 0.02) { curvas.push({ i, canto: P[i], reto: true }); continue; }
    const meio = Math.tan(ang / 2);
    let rc = raio * 2.2;
    let d = rc / meio; // distância do canto até onde a curva começa
    const dMax = Math.min(la, lb) * 0.48;
    if (d > dMax) { d = dMax; rc = d * meio; }
    curvas.push({ i, canto: P[i], ua, ub, d, rc, ang, inicio: add(P[i], ua, d), fim: add(P[i], ub, d) });
  }
  return { P, curvas };
}

// linha densa pelo meio do cano (trechos retos + arcos), em [x,y,z]
export function caminhoDoCano(pontos, raio) {
  const { P, curvas } = curvasDoCano(pontos, raio);
  const out = [P[0]];
  curvas.forEach((c) => {
    if (c.reto) { out.push(c.canto); return; }
    // arco de "inicio" a "fim" em volta do centro da curva
    const bis = norm(add(c.ua, c.ub, 1));
    const centro = add(c.canto, bis, Math.hypot(c.d, c.rc));
    const v0 = sub(c.inicio, centro); const v1 = sub(c.fim, centro);
    const giro = Math.PI - c.ang;
    const n = Math.max(3, Math.ceil(giro / (Math.PI / 12)));
    const q0 = new THREE.Vector3(...v0); const q1 = new THREE.Vector3(...v1);
    const eixo = new THREE.Vector3().crossVectors(q0, q1).normalize();
    for (let k = 0; k <= n; k++) {
      const q = q0.clone().applyAxisAngle(eixo, (giro * k) / n);
      out.push([centro[0] + q.x, centro[1] + q.y, centro[2] + q.z]);
    }
  });
  out.push(P[P.length - 1]);
  // tira pontos repetidos
  return out.filter((p, i) => i === 0 || len(sub(p, out[i - 1])) > 1e-5).map((p) => p.map(r4));
}

// curva para o TubeGeometry: linha quebrada medida pelo comprimento
class Linha extends THREE.Curve {
  constructor(pts) {
    super();
    this.p = pts.map((q) => new THREE.Vector3(...q));
    this.acum = [0];
    for (let i = 1; i < this.p.length; i++) this.acum.push(this.acum[i - 1] + this.p[i].distanceTo(this.p[i - 1]));
    this.total = this.acum[this.acum.length - 1] || 1;
  }
  getPoint(t, alvo = new THREE.Vector3()) {
    const s = Math.max(0, Math.min(1, t)) * this.total;
    let i = 1; while (i < this.acum.length - 1 && this.acum[i] < s) i++;
    const a = this.acum[i - 1]; const b = this.acum[i];
    return alvo.copy(this.p[i - 1]).lerp(this.p[i], b > a ? (s - a) / (b - a) : 0);
  }
}

const escurecer = (cor, f) => '#' + new THREE.Color(cor).multiplyScalar(f).getHexString();
const alinhar = (m, pos, dir) => {
  m.position.set(...pos);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize());
};

// monta o cano no grupo g. mat(cor) devolve o material do kit (facetado)
export function montarCano(g, p, mat) {
  const R = p.raio;
  const linha = caminhoDoCano(p.pontos, R);
  if (linha.length < 2) return;
  const curva = new Linha(linha);
  const segs = Math.min(400, Math.max(8, linha.length * 2 + Math.ceil(curva.total / (R * 3))));
  const fio = p.conexoes === false || R < 0.03; // fio/cabo: liso, sem luvas nem porcas
  const radiais = fio ? 8 : 12;
  const corpo = new THREE.Mesh(new THREE.TubeGeometry(curva, segs, R, radiais, false), mat(p.cor));
  corpo.material = corpo.material.clone(); corpo.material.side = THREE.DoubleSide; // ponta aberta não some
  corpo.castShadow = true; corpo.receiveShadow = true; corpo.name = 'cano';
  g.add(corpo);
  if (!fio) {
    const corLuva = escurecer(p.cor, 0.82);
    const { P, curvas } = curvasDoCano(p.pontos, R);
    const luva = new THREE.CylinderGeometry(R * 1.16, R * 1.16, R * 0.55, 12);
    for (const c of curvas) {
      if (c.reto) continue;
      for (const [pt, dir] of [[c.inicio, c.ua], [c.fim, c.ub]]) {
        const m = new THREE.Mesh(luva, mat(corLuva)); m.name = 'luva';
        alinhar(m, add(pt, dir, R * 0.27), dir); m.castShadow = true; g.add(m);
      }
    }
    // porcas sextavadas nas duas pontas (encaixe do sifão)
    const porca = new THREE.CylinderGeometry(R * 1.3, R * 1.3, R * 0.9, 6);
    const pontas = [[P[0], norm(sub(P[1], P[0]))], [P[P.length - 1], norm(sub(P[P.length - 2], P[P.length - 1]))]];
    for (const [pt, dir] of pontas) {
      const m = new THREE.Mesh(porca, mat(corLuva)); m.name = 'porca';
      alinhar(m, add(pt, dir, R * 0.45), dir); m.castShadow = true; g.add(m);
    }
  }
  if (p.liquido) {
    // coluna de líquido dentro (fica com a opacidade dela, mesmo com o cano transparente)
    const agua = new THREE.Mesh(new THREE.TubeGeometry(curva, segs, R * 0.74, 10, false),
      new THREE.MeshStandardMaterial({ color: p.liquido, transparent: true, opacity: 0.7, roughness: 0.15, metalness: 0, depthWrite: false }));
    agua.name = 'liquido'; agua.renderOrder = 1; agua.userData.opacidadePropria = true; agua.castShadow = false;
    g.add(agua);
  }
}
