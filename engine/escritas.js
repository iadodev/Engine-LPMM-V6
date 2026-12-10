// Textos escritos no mundo 3D: paredes, placas, lousa, chão, telas (aceita acentos e qualquer fonte).
// "escritas": [{ "texto": "PERIGO", "ancora": "casa", "face": "frente", "altura": 2, "estilo": "pintura",
//                "animacao": "escrevendo", "de": 3, "ate": 8 }]
// face: frente | tras | esquerda | direita | topo   (sem ancora: "pos": [x,y,z] e "giro"; "deitado": true no chão)
// estilo: pintura | grafite | giz | placa | neon | letreiro | chao | tela
// animacao: aparece (padrão) | escrevendo (letra por letra) | pintando (pincelada) | pisca (neon)

import * as THREE from 'three';
import { clamp, popBack, DEG, norm3 } from './util.js';

const FONTE = '"Montserrat ExtraBold", "Poppins ExtraBold", "Arial Black", "Segoe UI Black", Impact, sans-serif';
const PW = new THREE.Vector3();
const EW = new THREE.Vector3();
const MAO = '"Comic Sans MS", "Chalkboard SE", "Segoe Print", "Marker Felt", cursive';

const ESTILOS = {
  pintura: { cor: '#d9473a', fonte: FONTE },
  grafite: { cor: '#ff4fa3', contorno: '#111', sombra: '#2fd0ff', fonte: FONTE, inclina: -4 },
  giz: { cor: '#f4f4ee', fonte: MAO, giz: true },
  placa: { cor: '#1d2733', fundo: '#ffd60a', borda: '#1d2733', fonte: FONTE },
  neon: { cor: '#7ff6ff', brilho: '#22d3ff', fonte: MAO, emissivo: true },
  letreiro: { cor: '#ffffff', contorno: '#c0392b', relevo: '#7a1d14', fonte: FONTE },
  chao: { cor: '#ffd60a', fonte: FONTE },
  tela: { cor: '#e8fff0', fundo: '#14324a', fonte: FONTE, emissivo: true },
};

// W×H = tamanho "cheio" (o da V4); k = fração real do canvas (V5: resolução pelo tamanho na tela)
function desenhar(ctx, W, H, e, est, texto, revela = 1, k = 1) {
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const pad = H * 0.12;
  if (est.fundo) {
    ctx.fillStyle = est.borda || est.fundo;
    const r = H * 0.14;
    ctx.beginPath(); ctx.roundRect(0, 0, W, H, r); ctx.fill();
    ctx.fillStyle = e.fundo || est.fundo;
    ctx.beginPath(); ctx.roundRect(H * 0.06, H * 0.06, W - H * 0.12, H - H * 0.12, r * 0.7); ctx.fill();
  }
  const linhas = String(texto).split('\n');
  const fs = (H - pad * 2) / linhas.length * 0.82;
  ctx.font = `900 ${fs}px ${est.fonte}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.save();
  if (revela < 1) { ctx.beginPath(); ctx.rect(0, 0, W * revela, H); ctx.clip(); }
  linhas.forEach((ln, i) => {
    const y = pad + fs / 0.82 * (i + 0.5) + (H - pad * 2 - (fs / 0.82) * linhas.length) / 2;
    const x = W / 2;
    if (est.inclina) { ctx.save(); ctx.translate(x, y); ctx.rotate(est.inclina * DEG); ctx.translate(-x, -y); }
    if (est.relevo) { ctx.fillStyle = est.relevo; ctx.fillText(ln, x + fs * 0.05, y + fs * 0.07); }
    if (est.sombra) { ctx.fillStyle = est.sombra; ctx.fillText(ln, x + fs * 0.06, y + fs * 0.06); }
    if (est.contorno) { ctx.lineWidth = fs * 0.14; ctx.strokeStyle = est.contorno; ctx.lineJoin = 'round'; ctx.strokeText(ln, x, y); }
    if (est.brilho) { ctx.shadowColor = est.brilho; ctx.shadowBlur = fs * 0.35 * k; }
    ctx.fillStyle = e.cor || est.cor;
    ctx.fillText(ln, x, y);
    ctx.shadowBlur = 0;
    if (est.inclina) ctx.restore();
  });
  if (est.giz) { // textura de giz: risquinhos apagando um pouco
    ctx.globalCompositeOperation = 'destination-out';
    let s = 3;
    const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < W * H / 900; i++) { ctx.fillStyle = `rgba(0,0,0,${0.15 + r() * 0.35})`; ctx.fillRect(r() * W, r() * H, 1 + r() * 3, 1); }
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
}

export function criarEscrita(e, cenaDef) {
  const est = { ...(ESTILOS[e.estilo] || ESTILOS.pintura) };
  const texto = String(e.texto ?? '');
  const linhas = texto.split('\n');
  const maior = Math.max(...linhas.map((l) => l.length), 1);
  const H = 256 * Math.min(2, linhas.length);
  const W = Math.min(4096, Math.max(256, Math.round(maior * 150 * (est.fundo ? 1.1 : 1) + 120)));
  // V5: o canvas nasce pequeno e cresce/diminui (potências de 2, no máximo o tamanho da V4) conforme o tamanho
  // da placa na tela em cada quadro: 160 placas pequenas no fundo não ocupam mais ~6 MB cada.
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  let tex = null;
  let escala = 0; // fração do canvas cheio (W) que existe agora
  let ultTxt = null;
  let ultRev = 1;
  const nivel = (w) => {
    if (w === canvas.width && tex) return;
    canvas.width = w;
    canvas.height = Math.max(1, Math.round((H * w) / W));
    escala = w / W;
    tex?.dispose();
    tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    mat.map = tex;
    if (ultTxt !== null) desenhar(ctx, W, H, e, est, ultTxt, ultRev, escala);
  };
  const mat = est.emissivo
    ? new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false })
    : new THREE.MeshStandardMaterial({ transparent: true, roughness: est.giz ? 1 : 0.7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  nivel(Math.min(W, 128));
  const largura = e.largura ?? Math.min(6, 0.42 * maior + 0.6) * (e.tamanho ?? 1);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(largura, (largura * H) / W), mat);
  mesh.userData.ehEscrita = true;
  mesh.renderOrder = 2;
  const de = e.de ?? cenaDef.inicio;
  const ate = e.ate ?? cenaDef.fim;
  const anim = e.animacao || 'aparece';
  const durAnim = e.duracao ?? Math.min(2.5, 0.12 * texto.length + 0.4);
  let ultimo = null;
  let preso = false;

  const posicionar = (ent) => {
    // coloca a placa na face do objeto (coordenadas locais do holder, sem a escala)
    const s = ent.escala || 1;
    // atualiza a posição de toda a cadeia ANTES de medir (senão a caixa sai com a posição antiga e o texto flutua longe)
    ent.holder.updateWorldMatrix(true, true);
    const b = new THREE.Box3().setFromObject(ent.obj || ent.holder);
    const inv = new THREE.Matrix4().copy(ent.holder.matrixWorld).invert();
    b.applyMatrix4(inv);
    const off = 0.03 / s;
    const [dx, dy] = e.desloca || [0, 0];
    const alt = e.altura !== undefined ? e.altura / s : b.min.y + (b.max.y - b.min.y) * 0.62;
    const f = e.face || 'frente';
    if (f === 'frente') { mesh.position.set((b.min.x + b.max.x) / 2 + dx, alt + dy, b.max.z + off); }
    else if (f === 'tras') { mesh.position.set((b.min.x + b.max.x) / 2 - dx, alt + dy, b.min.z - off); mesh.rotation.y = Math.PI; }
    else if (f === 'direita') { mesh.position.set(b.max.x + off, alt + dy, (b.min.z + b.max.z) / 2 - dx); mesh.rotation.y = Math.PI / 2; }
    else if (f === 'esquerda') { mesh.position.set(b.min.x - off, alt + dy, (b.min.z + b.max.z) / 2 + dx); mesh.rotation.y = -Math.PI / 2; }
    else if (f === 'topo') { mesh.position.set((b.min.x + b.max.x) / 2 + dx, b.max.y + off, (b.min.z + b.max.z) / 2 + dy); mesh.rotation.x = -Math.PI / 2; }
    mesh.scale.setScalar(1 / s);
    ent.holder.add(mesh);
  };

  if (!e.ancora) {
    const p = norm3(e.pos || [0, 1.5, 0], 1.5);
    mesh.position.set(p[0], p[1], p[2]);
    mesh.rotation.y = (e.giro || 0) * DEG;
    if (e.deitado || e.estilo === 'chao') { mesh.rotation.x = -Math.PI / 2; mesh.position.y = Math.max(p[1], 0.02); }
  }

  return {
    mesh,
    atualizar(t, cena) {
      if (e.ancora && !preso) {
        const ent = cena.ents[e.ancora];
        if (ent) { mesh.removeFromParent(); posicionar(ent); preso = true; }
      }
      const dentro = t >= de && t < ate;
      mesh.visible = dentro;
      if (!dentro) return;
      const k = clamp((t - de) / durAnim, 0, 1);
      let txt = texto;
      let revela = 1;
      if (anim === 'escrevendo') txt = texto.slice(0, Math.ceil(texto.length * k));
      if (anim === 'pintando') revela = k;
      const chave = `${txt}|${revela.toFixed(3)}`;
      if (chave !== ultimo) { ultTxt = txt; ultRev = revela; desenhar(ctx, W, H, e, est, txt, revela, escala); tex.needsUpdate = true; ultimo = chave; }
      let op = clamp((ate - t) / 0.2, 0, 1);
      if (anim === 'pisca') op *= (t * 7) % 1 < 0.12 && k < 1 ? 0.25 : 0.8 + 0.2 * Math.sin(t * 20);
      mat.opacity = op;
      if (anim === 'aparece') {
        const esc = clamp(popBack(clamp((t - de) / 0.35, 0, 1)), 0.001, 1.2);
        const base = e.ancora ? 1 / (cena.ents[e.ancora]?.escala || 1) : 1;
        mesh.scale.setScalar(base * esc);
      }
    },
    // chamado depois da câmera do quadro: só depende dela (mesmo t → mesma resolução → mesma imagem)
    resolucao(camera, alturaTela, cheia = false) {
      if (!mesh.visible) return;
      let w = W;
      if (!cheia) {
        mesh.updateWorldMatrix(true, false);
        mesh.getWorldPosition(PW);
        mesh.getWorldScale(EW);
        const d = Math.max(0.05, camera.position.distanceTo(PW));
        const px = (largura * EW.x * alturaTela) / (2 * d * Math.tan((camera.fov * DEG) / 2)) * 1.5;
        // perto da câmera (precisa de mais da metade): o tamanho exato da V4, para a placa sair igual
        w = px > W / 2 ? W : Math.max(Math.min(W, 128), 2 ** Math.ceil(Math.log2(Math.max(1, px))));
      }
      nivel(w);
    },
  };
}
