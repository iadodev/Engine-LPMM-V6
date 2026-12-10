// Placa com texto desenhado em canvas (lousa, telas, letreiros). No Node (testes) vira uma placa lisa.
import * as THREE from 'three';

export function placaTexto(parent, texto, w, h, { cor = '#ffffff', fundo = null, fonte = '900 {s}px "Arial Black", Impact, sans-serif', emissivo = false, pos = [0, 0, 0], rot = [0, 0, 0] } = {}) {
  let mat;
  if (typeof document === 'undefined' || !texto) {
    mat = new THREE.MeshBasicMaterial({ color: fundo || '#333333' });
    if (!fundo) mat.visible = false;
  } else {
    const c = document.createElement('canvas');
    const R = 512;
    c.width = R;
    c.height = Math.max(64, Math.round((R * h) / w));
    const g = c.getContext('2d');
    if (fundo) { g.fillStyle = fundo; g.fillRect(0, 0, c.width, c.height); }
    const linhas = String(texto).split('\n');
    const s = Math.min(c.height / (linhas.length * 1.25), (R * 0.9) / Math.max(...linhas.map((l) => l.length * 0.62), 1));
    g.font = fonte.replace('{s}', s);
    g.fillStyle = cor;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    linhas.forEach((l, i) => g.fillText(l, R / 2, c.height / 2 + (i - (linhas.length - 1) / 2) * s * 1.2));
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    mat = new THREE.MeshBasicMaterial({ map: tex, transparent: !fundo, toneMapped: !emissivo });
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(...pos);
  m.rotation.set(...rot);
  m.castShadow = false;
  parent.add(m);
  return m;
}
