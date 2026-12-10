// Acessórios do personagem: cabelo, chapéus, óculos, barba e itens nas mãos.
// A cabeça é um elipsoide quase esférico (ver DIMS.head em skeleton.js). Cabelo e chapéus são
// "cascas" de esfera um pouco maiores que a cabeça, então acompanham a curva sem atravessá-la.
// Coordenadas da cabeça: a junta "head" fica na base do pescoço; o centro está em y = cy.

import * as THREE from 'three';
import { DIMS, headSurface } from './skeleton.js';
import { rbox, sphere, cylinder, torus, shell, mesh, ico } from './helpers.js';
import { HAIR_STYLES_V4, HAT_TYPES_V4, HELD_ITEMS_V4, addHairV4, addHatV4, addHeldV4 } from './parts_v4.js';

export const HAIR_STYLES = ['bald', 'short', 'fringe', 'long', 'ponytail', 'bun', 'curly', 'sides', ...HAIR_STYLES_V4];
export const HAT_TYPES = ['none', 'hardhat', 'cap', 'chef', 'bombeiro', 'policia', 'astronauta', 'palha', 'gorro', 'formatura', 'bone_virado', ...HAT_TYPES_V4];
export const HELD_ITEMS = ['none', 'hammer', 'clipboard', 'shovel', 'livro', 'celular', 'giz', 'xicara', 'lupa', 'chave', 'regador', 'mala', 'bola', 'tablet', 'ponteiro', 'placa', 'bandeira', 'microfone', 'colher', 'tubo_ensaio', 'flor', 'guarda_chuva', 'rolo', 'pincel', ...HELD_ITEMS_V4];

const H = DIMS.head;
const HAT_TILT = -0.3; // chapéu e cabelo inclinados para trás: a borda da frente sobe e libera a testa
const HAIR_TILT = -0.55;

// Casca de cabelo cobrindo a cabeça. Sem chapéu: coroa inteira; com chapéu: só a nuca (o chapéu cobre o topo).
function hairShell(parent, color, covered) {
  const g = new THREE.Group();
  g.position.set(0, H.cy, 0);
  g.rotation.x = covered ? HAT_TILT : HAIR_TILT;
  g.scale.set(H.rx * 1.07, H.ry * 1.07, H.rz * 1.07);
  parent.add(g);
  const geo = covered ? shell(1.25, 0.9, Math.PI, Math.PI) : shell(0, 1.75);
  mesh(geo, color, { parent: g });
}

// `hat`: tipo de chapéu em uso. Com chapéu o topo do cabelo some (senão atravessaria o chapéu).
export function addHair(parent, style, color, hat = 'none') {
  if (!style || style === 'bald') return;
  if (addHairV4(parent, style, color, hat)) return;
  const covered = hat && hat !== 'none';
  const cy = H.cy;

  switch (style) {
    case 'short':
      hairShell(parent, color, covered);
      break;
    case 'fringe':
      hairShell(parent, color, covered);
      if (!covered) {
        const s = headSurface(0, 0.37, 0.012);
        mesh(rbox(0.34, 0.05, 0.05, 0.02), color, { pos: s.pos, rot: [s.pitch, 0, 0], parent });
      }
      break;
    case 'long':
      hairShell(parent, color, covered);
      mesh(rbox(0.4, 0.46, 0.1, 0.04), color, { pos: [0, 0.07, -0.2], parent });
      for (const sx of [1, -1]) mesh(rbox(0.06, 0.4, 0.2, 0.03), color, { pos: [sx * 0.235, 0.14, -0.04], parent });
      break;
    case 'ponytail':
      hairShell(parent, color, covered);
      mesh(sphere(0.045), '#d94f6a', { pos: [0, 0.3, -0.225], parent });
      mesh(rbox(0.09, 0.3, 0.09, 0.03), color, { pos: [0, 0.14, -0.27], rot: [-0.18, 0, 0], parent });
      break;
    case 'bun':
      hairShell(parent, color, covered);
      if (!covered) mesh(sphere(0.1), color, { pos: [0, cy + 0.235, -0.1], parent });
      break;
    case 'curly': {
      if (covered) { hairShell(parent, color, true); break; }
      // bolinhas distribuídas sobre o alto e as costas da cabeça
      const dirs = [[0, 1, 0], [0.5, 0.85, 0.1], [-0.5, 0.85, 0.1], [0.85, 0.5, -0.1], [-0.85, 0.5, -0.1],
        [0, 0.6, -0.8], [0.55, 0.55, -0.65], [-0.55, 0.55, -0.65], [0.6, 0.8, -0.1], [-0.6, 0.8, -0.1], [0, 0.85, 0.45]];
      for (const [x, y, z] of dirs) {
        mesh(sphere(0.095), color, { pos: [x * H.rx * 0.98, cy + y * H.ry * 0.98, z * H.rz * 0.98], parent });
      }
      break;
    }
    case 'sides': { // idoso: só nuca e laterais
      const g = new THREE.Group();
      g.position.set(0, cy, 0);
      g.rotation.x = -0.1;
      g.scale.set(H.rx * 1.06, H.ry * 1.06, H.rz * 1.06);
      parent.add(g);
      mesh(shell(1.35, 0.55, Math.PI, Math.PI), color, { parent: g });
      for (const sx of [1, -1]) mesh(rbox(0.05, 0.14, 0.26, 0.02), color, { pos: [sx * 0.232, 0.25, -0.02], parent });
      break;
    }
    default:
      break;
  }
}

const cone = (r, h, seg = 8) => new THREE.ConeGeometry(r, h, seg);

export function addHat(parent, type, color) {
  if (!type || type === 'none') return;
  if (addHatV4(parent, type, color)) return;
  const g = new THREE.Group();
  g.position.set(0, H.cy, 0);
  g.rotation.x = HAT_TILT;
  parent.add(g);

  if (type === 'hardhat') {
    const th = 1.4; // abertura da calota, em radianos a partir do topo
    const [sx, sy, sz] = [H.rx * 1.1, H.ry * 1.12, H.rz * 1.1];
    mesh(shell(0, th, 0, Math.PI * 2, 12, 6), color, { scale: [sx, sy, sz], parent: g });
    const baseY = sy * Math.cos(th);
    const baseR = Math.sin(th);
    mesh(cylinder(1, 1, 0.03, 12), color, { pos: [0, baseY - 0.004, 0], scale: [sx * baseR * 1.02, 1, sz * baseR * 1.02], parent: g });
    mesh(rbox(0.3, 0.02, 0.14, 0.008), color, { pos: [0, baseY, sz * baseR + 0.07], rot: [0.12, 0, 0], parent: g });
    // faixa central: meio-anel acompanhando a curva da calota
    const ridge = new THREE.Group();
    ridge.rotation.y = Math.PI / 2;
    ridge.scale.set(sz * 1.03, sy * 1.03, 1);
    g.add(ridge);
    const arc = mesh(torus(1, 0.055, Math.PI - 0.5, 4, 14), color);
    arc.rotation.z = 0.25;
    ridge.add(arc);
  } else if (type === 'cap') {
    const th = 1.35;
    const [sx, sy, sz] = [H.rx * 1.08, H.ry * 1.08, H.rz * 1.08];
    mesh(shell(0, th, 0, Math.PI * 2, 12, 6), color, { scale: [sx, sy, sz], parent: g });
    const baseY = sy * Math.cos(th);
    const baseR = Math.sin(th);
    mesh(rbox(0.28, 0.02, 0.16, 0.008), color, { pos: [0, baseY - 0.005, sz * baseR + 0.07], rot: [0.14, 0, 0], parent: g });
    mesh(sphere(0.022), color, { pos: [0, sy * 1.0, 0], parent: g });
  } else if (type === 'bone_virado') {
    const th = 1.35;
    const [sx, sy, sz] = [H.rx * 1.08, H.ry * 1.08, H.rz * 1.08];
    mesh(shell(0, th, 0, Math.PI * 2, 12, 6), color, { scale: [sx, sy, sz], parent: g });
    const baseY = sy * Math.cos(th);
    mesh(rbox(0.26, 0.02, 0.15, 0.008), color, { pos: [0, baseY + 0.005, -(sz * Math.sin(th) + 0.06)], rot: [-0.18, 0, 0], parent: g });
  } else if (type === 'chef') {
    mesh(cylinder(H.rx * 0.95, H.rx * 0.95, 0.06, 12), '#f4f4f4', { pos: [0, H.ry * 0.78, 0], parent: g });
    mesh(cylinder(0.17, 0.15, 0.2, 12), '#ffffff', { pos: [0, H.ry * 0.78 + 0.13, 0], parent: g });
    for (const [x, z] of [[0.08, 0], [-0.08, 0], [0, 0.08], [0, -0.08], [0, 0]]) mesh(sphere(0.1), '#ffffff', { pos: [x, H.ry * 0.78 + 0.25, z], parent: g });
  } else if (type === 'bombeiro' || type === 'policia') {
    const th = 1.35;
    const [sx, sy, sz] = [H.rx * 1.1, H.ry * 1.1, H.rz * 1.1];
    mesh(shell(0, th, 0, Math.PI * 2, 12, 6), color, { scale: [sx, sy, sz], parent: g });
    const baseY = sy * Math.cos(th);
    if (type === 'bombeiro') {
      mesh(cylinder(0.34, 0.36, 0.025, 14), color, { pos: [0, baseY - 0.01, -0.03], parent: g });
      mesh(rbox(0.09, 0.11, 0.02, 0.008), '#f2c94c', { pos: [0, baseY + 0.1, sz * 0.92], rot: [-0.3, 0, 0], parent: g });
    } else {
      mesh(cylinder(H.rx * 1.25, H.rx * 1.05, 0.09, 14), color, { pos: [0, sy * 0.95, 0], parent: g });
      mesh(rbox(0.26, 0.02, 0.13, 0.008), '#1b1b1b', { pos: [0, baseY - 0.005, sz * Math.sin(th) + 0.05], rot: [0.2, 0, 0], parent: g });
      mesh(sphere(0.03), '#f2c94c', { pos: [0, sy * 0.95, H.rz * 1.2], parent: g });
    }
  } else if (type === 'astronauta') {
    const vidro = new THREE.MeshStandardMaterial({ color: '#cfe9ff', transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.1, depthWrite: false });
    const b = new THREE.Mesh(sphere(1, 14, 10), vidro);
    b.scale.set(H.rx * 1.45, H.ry * 1.45, H.rz * 1.5);
    b.position.set(0, -0.02, 0.01);
    g.add(b);
    mesh(torus(H.rx * 1.2, 0.04, Math.PI * 2, 6, 14), '#e8e8e8', { pos: [0, -H.ry * 1.05, 0], rot: [Math.PI / 2, 0, 0], parent: g });
  } else if (type === 'palha') {
    mesh(cylinder(0.42, 0.42, 0.025, 16), color || '#e6c46a', { pos: [0, H.ry * 0.62, 0], parent: g });
    mesh(cylinder(0.19, 0.22, 0.16, 12), color || '#e6c46a', { pos: [0, H.ry * 0.62 + 0.08, 0], parent: g });
    mesh(cylinder(0.225, 0.225, 0.04, 12), '#8d4b2a', { pos: [0, H.ry * 0.62 + 0.03, 0], parent: g });
  } else if (type === 'gorro') {
    mesh(shell(0, 1.5, 0, Math.PI * 2, 12, 6), color, { scale: [H.rx * 1.08, H.ry * 1.12, H.rz * 1.08], parent: g });
    mesh(cylinder(H.rx * 1.1, H.rx * 1.1, 0.06, 12), color, { pos: [0, H.ry * 0.08, 0], scale: [1, 1, H.rz / H.rx], parent: g });
    mesh(sphere(0.06), '#ffffff', { pos: [0, H.ry * 1.15, 0], parent: g });
  } else if (type === 'formatura') {
    mesh(shell(0, 1.2, 0, Math.PI * 2, 12, 6), '#1d1d1d', { scale: [H.rx * 1.06, H.ry * 1.06, H.rz * 1.06], parent: g });
    mesh(rbox(0.46, 0.025, 0.46, 0.006), '#1d1d1d', { pos: [0, H.ry * 1.02, 0], rot: [0, Math.PI / 4, 0], parent: g });
    mesh(rbox(0.012, 0.16, 0.012, 0.004), '#f2c94c', { pos: [0.2, H.ry * 1.02 - 0.08, 0.05], parent: g });
  }
}

export function addGlasses(parent, color = '#222222') {
  for (const sx of [1, -1]) {
    const s = headSurface(sx * 0.1, 0.24, 0.01);
    const ring = mesh(torus(0.055, 0.008, Math.PI * 2, 4, 10), color, { pos: s.pos, parent });
    ring.rotation.order = 'YXZ';
    ring.rotation.set(s.pitch, s.yaw, 0);
  }
  const b = headSurface(0, 0.245, 0.01);
  mesh(rbox(0.05, 0.01, 0.01, 0.004), color, { pos: b.pos, parent });
}

export function addFacialHair(parent, { beard, mustache }, color) {
  if (beard) {
    // casca no queixo, abaixo da boca (a boca fica em y ≈ 0.09)
    const g = new THREE.Group();
    g.position.set(0, H.cy, 0);
    g.scale.set(H.rx * 1.04, H.ry * 1.04, H.rz * 1.04);
    parent.add(g);
    mesh(shell(2.35, 0.7, 0, Math.PI, 12, 4), color, { parent: g });
  }
  if (mustache) {
    const s = headSurface(0, 0.135, 0.012);
    mesh(rbox(0.12, 0.028, 0.03, 0.01), color, { pos: s.pos, rot: [s.pitch, 0, 0], parent });
  }
}

// Itens ficam presos na junta da mão. O "grip" é o ponto de pegada.
export function addHeld(handJoint, kind) {
  if (!kind || kind === 'none') return;
  if (HELD_ITEMS_V4.includes(kind)) { addHeldV4(handJoint, kind); return; }
  const wood = '#9b6a3c';
  const steel = '#6b6f76';
  if (kind === 'hammer') {
    // aponta para frente com o braço pendurado; vira "martelo para cima" com o braço levantado
    const g = new THREE.Object3D();
    g.position.set(0, -0.04, 0);
    g.rotation.x = -Math.PI / 2;
    handJoint.add(g);
    mesh(rbox(0.035, 0.3, 0.035, 0.012), wood, { pos: [0, -0.06, 0], parent: g });
    mesh(rbox(0.15, 0.07, 0.07, 0.02), steel, { pos: [0, -0.22, 0], parent: g });
  } else if (kind === 'clipboard') {
    const g = new THREE.Object3D();
    g.position.set(0, -0.02, 0.0);
    handJoint.add(g);
    mesh(rbox(0.22, 0.3, 0.02, 0.008), '#8a5a2b', { pos: [0, -0.1, 0.07], parent: g });
    mesh(rbox(0.18, 0.25, 0.012, 0.004), '#f5f5f0', { pos: [0, -0.1, 0.085], parent: g });
    mesh(rbox(0.08, 0.03, 0.02, 0.006), '#9aa0a6', { pos: [0, 0.04, 0.085], parent: g });
  } else if (kind === 'shovel') {
    const g = new THREE.Object3D();
    g.position.set(0, -0.04, 0);
    handJoint.add(g);
    mesh(rbox(0.035, 0.8, 0.035, 0.012), wood, { pos: [0, -0.2, 0], parent: g });
    mesh(rbox(0.09, 0.04, 0.04, 0.012), wood, { pos: [0, 0.2, 0], parent: g });
    mesh(rbox(0.16, 0.22, 0.025, 0.01), steel, { pos: [0, -0.7, 0], parent: g });
  } else {
    // itens novos: um grupo no ponto de pegada; "frente" = +Z da mão
    const g = new THREE.Object3D();
    g.position.set(0, -0.05, 0.02);
    handJoint.add(g);
    const M = (geo, cor, o) => mesh(geo, cor, { ...o, parent: g });
    switch (kind) {
      case 'livro': M(rbox(0.2, 0.26, 0.05, 0.01), '#c0392b', { pos: [0, -0.04, 0.06] }); M(rbox(0.18, 0.24, 0.052, 0.005), '#fffaf0', { pos: [0.012, -0.04, 0.06] }); break;
      case 'celular': M(rbox(0.07, 0.14, 0.015, 0.008), '#263238', { pos: [0, -0.02, 0.04], rot: [0.3, 0, 0] }); M(rbox(0.058, 0.12, 0.004, 0.002), '#7fd3ff', { pos: [0, -0.02, 0.049], rot: [0.3, 0, 0] }); break;
      case 'tablet': M(rbox(0.2, 0.27, 0.015, 0.012), '#263238', { pos: [0, -0.06, 0.07], rot: [0.5, 0, 0] }); M(rbox(0.18, 0.24, 0.004, 0.004), '#9fe0ff', { pos: [0, -0.06, 0.08], rot: [0.5, 0, 0] }); break;
      case 'giz': M(cylinder(0.012, 0.012, 0.08, 6), '#ffffff', { pos: [0, -0.04, 0.03], rot: [1.2, 0, 0] }); break;
      case 'ponteiro': M(cylinder(0.008, 0.012, 0.6, 6), '#7a4a2b', { pos: [0, -0.02, 0.28], rot: [Math.PI / 2, 0, 0] }); M(sphere(0.018), '#e53935', { pos: [0, -0.02, 0.58] }); break;
      case 'xicara': M(cylinder(0.045, 0.04, 0.08, 10), '#ffffff', { pos: [0, -0.02, 0.06] }); M(cylinder(0.04, 0.04, 0.005, 10), '#6d4c41', { pos: [0, 0.018, 0.06] }); M(torus(0.025, 0.008, Math.PI * 2, 4, 8), '#ffffff', { pos: [0.05, -0.02, 0.06], rot: [0, 0, Math.PI / 2] }); break;
      case 'lupa': M(cylinder(0.012, 0.014, 0.14, 6), '#5d4037', { pos: [0, -0.04, 0] }); M(torus(0.07, 0.012, Math.PI * 2, 4, 14), '#455a64', { pos: [0, -0.18, 0.02] }); break;
      case 'chave': M(rbox(0.03, 0.22, 0.015, 0.006), '#9aa3ad', { pos: [0, -0.08, 0.02] }); M(torus(0.035, 0.012, Math.PI * 1.6, 4, 8), '#9aa3ad', { pos: [0, -0.2, 0.02] }); break;
      case 'regador': M(cylinder(0.08, 0.09, 0.16, 10), '#43a047', { pos: [0, -0.14, 0.12], rot: [0, 0, Math.PI / 2] }); M(cylinder(0.012, 0.02, 0.22, 6), '#43a047', { pos: [0, -0.1, 0.26], rot: [1.0, 0, 0] }); break;
      case 'mala': M(rbox(0.36, 0.26, 0.12, 0.03), '#6d4c41', { pos: [0, -0.18, 0] }); M(torus(0.04, 0.01, Math.PI, 4, 8), '#3e2723', { pos: [0, -0.04, 0] }); break;
      case 'bola': M(ico(1), '#ff7043', { pos: [0, -0.06, 0.12], scale: [0.11, 0.11, 0.11] }); break;
      case 'placa': M(cylinder(0.012, 0.012, 0.6, 6), '#8d6e63', { pos: [0, 0.18, 0] }); M(rbox(0.42, 0.28, 0.02, 0.01), '#ffffff', { pos: [0, 0.55, 0.02] }); break;
      case 'bandeira': M(cylinder(0.01, 0.01, 0.7, 6), '#bdbdbd', { pos: [0, 0.22, 0] }); M(rbox(0.3, 0.2, 0.01, 0.004), '#2fb344', { pos: [0.16, 0.48, 0] }); break;
      case 'microfone': M(cylinder(0.015, 0.022, 0.14, 8), '#263238', { pos: [0, -0.02, 0.03], rot: [0.6, 0, 0] }); M(sphere(0.035), '#9e9e9e', { pos: [0, 0.04, 0.07] }); break;
      case 'colher': M(cylinder(0.008, 0.008, 0.34, 6), '#a1887f', { pos: [0, -0.16, 0.02] }); M(sphere(0.035), '#a1887f', { pos: [0, -0.34, 0.02], scale: [1, 0.4, 1.3] }); break;
      case 'tubo_ensaio': M(cylinder(0.018, 0.018, 0.16, 8), '#e3f2fd', { pos: [0, 0.04, 0.03] }); M(cylinder(0.016, 0.016, 0.08, 8), '#ab47bc', { pos: [0, 0.0, 0.03] }); break;
      case 'flor': M(cylinder(0.006, 0.006, 0.22, 5), '#43a047', { pos: [0, 0.08, 0.02] }); M(sphere(0.04), '#ffd54f', { pos: [0, 0.2, 0.02] }); for (let i = 0; i < 6; i++) M(sphere(0.03), '#ff6b81', { pos: [Math.cos(i) * 0.045, 0.2 + Math.sin(i) * 0.045, 0.02] }); break;
      case 'guarda_chuva': M(cylinder(0.01, 0.01, 0.8, 6), '#424242', { pos: [0, 0.3, 0] }); M(cone(0.5, 0.22, 10), '#e53935', { pos: [0, 0.78, 0] }); break;
      case 'rolo': M(cylinder(0.01, 0.01, 0.3, 6), '#8d6e63', { pos: [0, 0.1, 0] }); M(cylinder(0.04, 0.04, 0.2, 10), '#ffcc80', { pos: [0, 0.27, 0.02], rot: [0, 0, Math.PI / 2] }); break;
      case 'pincel': M(cylinder(0.01, 0.012, 0.22, 6), '#8d6e63', { pos: [0, 0.06, 0] }); M(rbox(0.05, 0.06, 0.02, 0.006), '#e53935', { pos: [0, 0.19, 0] }); break;
      default: break;
    }
  }
}
