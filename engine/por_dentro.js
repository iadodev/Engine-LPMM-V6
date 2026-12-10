// V5 "por dentro": verbos que atuam nas PARTES com nome de um objeto (assets com userData.partes, ver
// assets/scenery/v5_por_dentro.js). Chegam aqui já normalizados pela expansão (engine/por_dentro_sb.js):
//   dentro     [[t, 0..1]]           a casca vira fantasma (a estrutura fica meio transparente); o miolo fica inteiro
//   destacar   [[t, "parte"|null]]   a parte acende e o resto vira fantasma
//   camadas    [[t, 0..2]]           descasca: 1 = a casca saiu (sobe e some), 2 = a estrutura também
//   funcionar  [[t, velocidade]]     ciclo animado; 0 = pausa. O tempo do ciclo é a integral da velocidade (função pura de t)
//   opacidade  [[t, 0..1]]           (qualquer objeto) some/aparece suavemente — usado pelo mergulho de escala
// Tudo é função de t (render por pedaços dá a mesma imagem).

import * as THREE from 'three';
import { clamp, chaves, smooth } from './util.js';

const AZUL = new THREE.Color('#cfe8ff');

// ∫ velocidade dt até t (chaves lineares; antes da 1ª chave a velocidade é 0, depois da última fica a última)
export function integral(kf, t) {
  let s = 0;
  for (let i = 0; i < kf.length; i++) {
    const [t0, v0] = kf[i];
    if (t <= t0) break;
    const prox = kf[i + 1];
    if (!prox) { s += v0 * (t - t0); break; }
    const [t1, v1] = prox;
    const te = Math.min(t, t1);
    const ve = t1 > t0 ? v0 + ((v1 - v0) * (te - t0)) / (t1 - t0) : v1;
    s += ((v0 + ve) / 2) * (te - t0);
  }
  return s;
}

// chave de texto vigente em t (destacar): { valor, k } com k subindo em 0,3 s
function chaveTexto(kf, t) {
  let ult = null;
  for (const k of kf) if (k[0] <= t) ult = k;
  return ult && ult[1] ? { valor: ult[1], k: smooth(clamp((t - ult[0]) / 0.3, 0, 1)) } : null;
}

// materiais próprios de cada malha de um grupo (os do kit são compartilhados), com os valores de base guardados
function malhasDe(raiz) {
  const lista = [];
  raiz.traverse((m) => {
    if (!m.isMesh || m.userData.ehContorno || m.userData.ehRosto || m.userData.ehTampa || m.userData.ehEscrita) return;
    if (Array.isArray(m.material)) return;
    if (!m.userData._mpd) {
      m.material = m.material.clone();
      const mt = m.material;
      m.userData._mpd = { cor: mt.color?.clone(), em: mt.emissive?.clone(), ei: mt.emissiveIntensity ?? 0, op: mt.opacity ?? 1, tr: mt.transparent, dw: mt.depthWrite, sombra: m.castShadow };
    }
    lista.push(m);
  });
  return lista;
}

function aplicar(malhas, a, brilho) {
  for (const m of malhas) {
    const b = m.userData._mpd;
    const mt = m.material;
    const fant = a < 0.999;
    const tr = fant || b.tr;
    if (mt.transparent !== tr) { mt.transparent = tr; mt.needsUpdate = true; }
    mt.opacity = b.op * a;
    mt.depthWrite = fant ? a > 0.6 : b.dw;
    m.castShadow = b.sombra && a > 0.6;
    if (b.cor) mt.color.copy(b.cor).lerp(AZUL, (1 - a) * 0.3);
    // brilho do "destacar"; sem ele o emissivo fica com o ciclo (resistência, LED e chama acendem sozinhos)
    if (mt.emissive && brilho > 0) { mt.emissive.copy(b.cor || mt.color); mt.emissiveIntensity = 0.85 * brilho; m.userData._acesa = true; }
    else if (m.userData._acesa) { mt.emissive.copy(b.em); mt.emissiveIntensity = b.ei; m.userData._acesa = false; }
  }
}

export function prepararPorDentro(ent, versao = 5) {
  const d = ent.def;
  const obj = ent.obj;
  const partes = obj.userData.partes ? Object.values(obj.userData.partes) : null;
  const ciclo = obj.userData.ciclo;
  const temOpac = versao >= 5 && Array.isArray(d.opacidade);
  const usaPartes = partes && (d.dentro || d.destacar || d.camadas);
  if (!usaPartes && !temOpac && !(ciclo && d.funcionar)) return null;
  if (usaPartes || temOpac) obj.userData.semAO = true; // casca fantasma fora da oclusão de luz (senão "suja" o miolo)
  const grupos = usaPartes ? partes.map((p) => ({ p, malhas: malhasDe(p.obj), y0: p.obj.position.y })) : [];
  const todas = temOpac && !usaPartes ? malhasDe(obj) : null;
  const alturaLocal = ent.tamanho[1] / (ent.escala || 1);
  const ordem = { casca: 0, estrutura: 1, miolo: 2 };
  return (t) => {
    if (ciclo && d.funcionar) ciclo(integral(d.funcionar, t));
    const op = temOpac ? clamp(chaves(d.opacidade, t, true), 0, 1) : 1;
    if (todas) { aplicar(todas, op, 0); obj.visible = op > 0.01; return; }
    if (!usaPartes) return;
    const kd = d.dentro ? smooth(clamp(chaves(d.dentro, t, true), 0, 1)) : 0;
    const dest = d.destacar ? chaveTexto(d.destacar, t) : null;
    const kc = d.camadas ? clamp(chaves(d.camadas, t, true), 0, 2) : 0;
    for (const g of grupos) {
      const cam = g.p.camada;
      let a = op;
      if (kd) a = Math.min(a, 1 - kd * (cam === 'casca' ? 0.86 : cam === 'estrutura' ? 0.4 : 0));
      let brilho = 0;
      if (dest) {
        if (g.p.nome === dest.valor) brilho = dest.k * (0.8 + 0.2 * Math.sin(t * 6));
        else a = Math.min(a, 1 - 0.5 * dest.k);
      }
      const kp = cam === 'miolo' ? 0 : smooth(clamp(kc - ordem[cam], 0, 1));
      g.p.obj.position.y = g.y0 + kp * alturaLocal * 0.7;
      if (kp) a = Math.min(a, 1 - kp);
      g.p.obj.visible = a > 0.01;
      aplicar(g.malhas, a, brilho);
    }
  };
}
