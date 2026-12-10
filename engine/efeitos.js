// Efeitos de imagem e transições (baratos: quase tudo é CSS por cima do 3D).
// "efeitos": [
//   { tipo: "pretoebranco", de, ate, zoom }       { tipo: "zoom", de, ate, para }      { tipo: "tremor", de, ate, intensidade }
//   { tipo: "camera_lenta", de, ate, velocidade }  { tipo: "acelerado", de, ate, velocidade }  { tipo: "congelar", de, ate }
//   { tipo: "holofote", de, ate, ancora }          { tipo: "explosao", em, ancora | pos }      { tipo: "confete", de, ate }
//   { tipo: "lupa", de, ate, camera: {alvo, plano}, pos: [x,y], tamanho, rotulo }
//   { tipo: "janela", de, ate, camera: {...}, pos, tamanho, rotulo }   (quadro com moldura e rótulo)
//   { tipo: "tela_dividida", de, ate, a: {camera}, b: {camera}, rotuloA, rotuloB }
//   { tipo: "rebobinar", de, ate, velocidade }    (V6: a cena volta no tempo em cinza, com listras de fita e "◀◀")
// ]
// Transições (campo "transicao" da cena): corte | flash | fade | continua | circulo | deslize | zoom | giro | desfoque
// Réplica sem DOM para o motor Rust: tools/camada2d.mjs (tudo o que mudar aqui muda igual lá).

import * as THREE from 'three';
import { clamp, smooth, hash, CURVAS, popBack } from './util.js';

export const EFEITOS_NOMES = ['pretoebranco', 'zoom', 'tremor', 'camera_lenta', 'acelerado', 'congelar', 'holofote', 'explosao', 'confete', 'lupa', 'janela', 'tela_dividida', 'rebobinar'];
export const TRANSICOES = ['corte', 'flash', 'fade', 'continua', 'circulo', 'deslize', 'zoom', 'giro', 'desfoque'];

// Tempo visual da cena (câmera lenta / acelerado / congelado / rebobinar): mexe na cena e na câmera; o áudio e a legenda seguem o tempo real.
export function tempoVisualCena(def, t) {
  let tv = t;
  for (const f of def.efeitos || []) {
    if (f.tipo === 'rebobinar') { tv -= recuoRebobinar(def, f, t); continue; }
    const vel = f.tipo === 'camera_lenta' ? (f.velocidade ?? 0.35) : f.tipo === 'acelerado' ? (f.velocidade ?? 3) : f.tipo === 'congelar' ? 0 : null;
    if (vel === null || t <= f.de) continue;
    tv -= (1 - vel) * (Math.min(t, f.ate) - f.de);
  }
  return tv;
}
// Rebobinar: dentro do efeito tv = de − (t − de)·velocidade, nunca antes do início da cena (lá ele espera).
// Depois do "ate" o tempo visual segue para a frente a partir do ponto rebobinado: a nova tentativa recomeça dali, sem salto.
function recuoRebobinar(def, f, t) {
  if (!(t > f.de)) return 0;
  const d = Math.min(t, f.ate ?? def.fim) - f.de;
  return d + Math.min((f.velocidade ?? 3) * d, Math.max(0, tempoVisualCena(def, f.de) - def.inicio));
}
// Fita VHS do rebobinar (igual em tools/camada2d.mjs): faixas brancas que correm para baixo e o "◀◀" piscando no alto.
// Faixa: [fase, velocidade (alturas/s), altura (u), alfa].
export const FAIXAS_VHS = [[0.08, 0.31, 46, 0.3], [0.52, 0.47, 18, 0.22], [0.27, 0.73, 30, 0.26], [0.91, 0.59, 10, 0.34]];
export const SVG_REBOBINAR = '<polygon points="48,4 48,46 6,25" fill="#fff" stroke="#111" stroke-width="5" stroke-linejoin="round"/><polygon points="94,4 94,46 52,25" fill="#fff" stroke="#111" stroke-width="5" stroke-linejoin="round"/>';
export const ICONE_REBOBINAR = { x: 0.5, y: 0.11, largura: 180 }; // centro (fração da tela) e largura (u); viewBox 100 × 50
export const yFaixaVHS = (fx, idade) => ((fx[0] + idade * fx[1]) % 1.2) - 0.1;
export const piscaRebobinar = (idade) => (Math.floor(idade * 2) % 2 ? 0.45 : 1);

const PIP_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const PIP_FS = `uniform sampler2D mapa; uniform float circulo; uniform float alfa; varying vec2 vUv;
  void main(){ vec4 c = texture2D(mapa, vUv); float m = 1.0;
    if (circulo > 0.5) { float d = distance(vUv, vec2(0.5)); m = 1.0 - smoothstep(0.49, 0.5, d); }
    gl_FragColor = vec4(c.rgb, m * alfa);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export function criarEfeitos({ W, H, palco, canvas, fx, raiz }) {
  // janela/lupa sem "pos": testa lugares e escolhe o que menos cobre os personagens (rosto pesa mais) e o alvo da câmera
  const CAND = { lupa: [[0.68, 0.36], [0.32, 0.36], [0.7, 0.6], [0.3, 0.6], [0.5, 0.32]], janela: [[0.5, 0.36], [0.5, 0.62], [0.5, 0.3], [0.5, 0.66]] };
  const caixaT = new THREE.Box3();
  const cantoT = new THREE.Vector3();
  function retangulosImportantes(cena) {
    const rets = [];
    const alvo = cena.def.camera?.alvo;
    const cam = palco.camera;
    for (const e of Object.values(cena.ents)) {
      if (!(e.tipo === 'personagem' || e.id === alvo) || !e.holder.visible) continue;
      caixaT.setFromObject(e.holder);
      if (caixaT.isEmpty()) continue;
      let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity; let atras = false;
      for (let i = 0; i < 8; i++) {
        cantoT.set(i & 1 ? caixaT.max.x : caixaT.min.x, i & 2 ? caixaT.max.y : caixaT.min.y, i & 4 ? caixaT.max.z : caixaT.min.z).project(cam);
        if (cantoT.z > 1) { atras = true; break; }
        const px = (cantoT.x * 0.5 + 0.5) * W; const py = (-cantoT.y * 0.5 + 0.5) * H;
        x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
      }
      if (atras) continue;
      if (e.tipo === 'personagem') {
        rets.push([x0, y0, x1, y1, 1.5]);
        rets.push([x0, y0, x1, y0 + (y1 - y0) * 0.3, 4]); // cabeça
      } else rets.push([x0, y0, x1, y1, 1]);
    }
    return rets;
  }
  function posicaoLivre(cena, tipo, tam, proporcao) {
    const lista = CAND[tipo];
    const rets = retangulosImportantes(cena);
    if (!rets.length) return lista[0];
    const w = tam * W; const h = tipo === 'lupa' ? w : w * proporcao;
    let melhor = lista[0]; let menor = Infinity;
    lista.forEach((c, i) => {
      const ax0 = c[0] * W - w / 2; const ay0 = c[1] * H - h / 2; const ax1 = ax0 + w; const ay1 = ay0 + h;
      let custo = i * 0.02 * w * h;
      for (const [x0, y0, x1, y1, peso] of rets) custo += peso * Math.max(0, Math.min(ax1, x1) - Math.max(ax0, x0)) * Math.max(0, Math.min(ay1, y1) - Math.max(ay0, y0));
      if (custo < menor) { menor = custo; melhor = c; }
    });
    return melhor;
  }
  const u = H / 1920;
  const holofote = document.createElement('div');
  holofote.className = 'holofote';
  const confete = document.createElement('div');
  confete.className = 'confete';
  const explosoes = document.createElement('div');
  explosoes.className = 'explosoes';
  const molduras = document.createElement('div');
  molduras.className = 'molduras';
  const rebob = document.createElement('div');
  rebob.className = 'rebobinar';
  rebob.innerHTML = `${FAIXAS_VHS.map(() => '<i></i>').join('')}<svg viewBox="0 0 100 50">${SVG_REBOBINAR}</svg>`;
  const faixasVhs = [...rebob.querySelectorAll('i')];
  const iconeRebob = rebob.querySelector('svg');
  Object.assign(iconeRebob.style, { left: `${ICONE_REBOBINAR.x * W}px`, top: `${ICONE_REBOBINAR.y * H}px`, width: `${ICONE_REBOBINAR.largura * u}px`, height: `${ICONE_REBOBINAR.largura * 0.5 * u}px` });
  raiz.insertBefore(molduras, raiz.firstChild);
  raiz.insertBefore(holofote, raiz.firstChild);
  raiz.insertBefore(rebob, raiz.firstChild);
  raiz.appendChild(explosoes);
  raiz.appendChild(confete);
  const CORES_CONF = ['#ffd60a', '#ff4fa3', '#2fd0ff', '#2fb344', '#ff9800', '#ffffff', '#ab47bc'];
  const pecasConf = Array.from({ length: 90 }, (_, i) => {
    const d = document.createElement('i');
    d.style.background = CORES_CONF[i % CORES_CONF.length];
    confete.appendChild(d);
    return { d, x: hash(i, 1), v: 0.25 + hash(i, 2) * 0.35, g: hash(i, 3) * 6, w: 10 + hash(i, 4) * 14, f: hash(i, 5) * 10 };
  });

  // picture-in-picture (lupa, janela, tela dividida): renderiza outra câmera num alvo e desenha por cima
  const pips = [];
  const orto = new THREE.OrthographicCamera(0, W, H, 0, -1, 1);
  const cenaOrto = new THREE.Scene();
  function pip(i) {
    if (!pips[i]) {
      const rt = new THREE.WebGLRenderTarget(512, 512, { samples: 2, stencilBuffer: true });
      const mat = new THREE.ShaderMaterial({ uniforms: { mapa: { value: rt.texture }, circulo: { value: 0 }, alfa: { value: 1 } }, vertexShader: PIP_VS, fragmentShader: PIP_FS, transparent: true, depthTest: false, depthWrite: false });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
      cenaOrto.add(mesh);
      const cam = new THREE.PerspectiveCamera(38, 1, 0.3, 900);
      const moldura = document.createElement('div');
      moldura.className = 'moldura';
      moldura.innerHTML = '<span></span>';
      molduras.appendChild(moldura);
      pips[i] = { rt, mat, mesh, cam, moldura };
    }
    return pips[i];
  }

  const ativos = (cena, t, tipo) => (cena.def.efeitos || []).filter((f) => f.tipo === tipo && t >= (f.de ?? f.em ?? cena.def.inicio) && t < (f.ate ?? (f.em !== undefined ? f.em + 0.9 : cena.def.fim)));

  return {
    tempoVisual: (cena, t) => tempoVisualCena(cena.def, t),

    // ajuste da câmera na entrada da cena (transição "deslize" = chicote)
    ajustarCamera(cena, t, cam) {
      const tr = cena.def.transicao;
      const idade = t - cena.def.inicio;
      if (tr === 'deslize' && idade < 0.35) {
        const k = 1 - CURVAS.freia(idade / 0.35);
        const dir = new THREE.Vector3().subVectors(cam.look, cam.pos);
        dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), k * 0.6 * (cena.def.lado === 'esquerda' ? -1 : 1));
        cam.look = cam.pos.clone().add(dir);
      }
      return cam;
    },

    // efeitos CSS e sobreposições DOM; devolve se a tela dividida está ativa
    aplicar(cena, t, primeira, projetar, ponto3d) {
      let cinza = 0;
      let zoom = 1;
      let tx = 0;
      let ty = 0;
      let blur = 0;
      let rot = 0;
      for (const f of cena.def.efeitos || []) {
        const de = f.de ?? f.em;
        const ate = f.ate ?? (f.em !== undefined ? f.em + 0.6 : cena.def.fim);
        if (!(t >= de && t < ate)) continue;
        const k = (t - de) / (ate - de);
        const rampa = smooth(clamp(Math.min((t - de) / 0.25, (ate - t) / 0.25), 0, 1));
        if (f.tipo === 'pretoebranco') { cinza = Math.max(cinza, rampa); zoom *= 1 + ((f.zoom ?? 1.12) - 1) * smooth(k); }
        else if (f.tipo === 'zoom') zoom *= 1 + ((f.para ?? 1.2) - 1) * smooth(k);
        else if (f.tipo === 'tremor') { const a = (f.intensidade ?? 0.5) * 9 * u; tx += Math.sin(t * 61) * a; ty += Math.cos(t * 73) * a; }
        else if (f.tipo === 'congelar') { zoom *= 1 + 0.08 * CURVAS.freia(clamp((t - de) / 0.3, 0, 1)); cinza = Math.max(cinza, 0.35 * rampa); }
        else if (f.tipo === 'explosao') { const kk = (t - de) / 0.6; const a = (1 - kk) * 22 * u; tx += Math.sin(t * 71) * a; ty += Math.cos(t * 83) * a; }
        else if (f.tipo === 'rebobinar') cinza = Math.max(cinza, rampa); // a cor volta nos últimos 0,25 s
      }
      // rebobinar: listras de fita correndo + "◀◀" piscando (o primeiro ativo manda)
      const rb = ativos(cena, t, 'rebobinar')[0];
      if (rb) {
        const idade = t - rb.de;
        rebob.style.display = 'block';
        rebob.style.opacity = String(smooth(clamp(Math.min(idade / 0.25, ((rb.ate ?? cena.def.fim) - t) / 0.25), 0, 1)));
        FAIXAS_VHS.forEach((fx, i) => { Object.assign(faixasVhs[i].style, { transform: `translateY(${yFaixaVHS(fx, idade) * H}px)`, height: `${fx[2] * u}px`, opacity: String(fx[3]) }); });
        iconeRebob.style.opacity = String(piscaRebobinar(idade));
      } else rebob.style.display = 'none';
      // transições de entrada
      const tr = cena.def.transicao;
      const idade = t - cena.def.inicio;
      let fxOp = 0;
      let fxBg = 'none';
      if (!primeira) {
        if ((tr === 'flash' || tr === 'fade') && idade < 0.3) { fxBg = tr === 'flash' ? '#fff' : '#000'; fxOp = 1 - idade / 0.3; }
        else if (tr === 'circulo' && idade < 0.5) { const r = CURVAS.freia(idade / 0.5) * Math.hypot(W, H) * 0.55; fxBg = `radial-gradient(circle at 50% 45%, transparent ${r}px, #000 ${r + 2}px)`; fxOp = 1; }
        else if (tr === 'deslize' && idade < 0.35) blur = Math.max(blur, (1 - idade / 0.35) * 14 * u);
        else if (tr === 'zoom' && idade < 0.4) { const k = 1 - CURVAS.freia(idade / 0.4); zoom *= 1 + 0.35 * k; blur = Math.max(blur, k * 10 * u); }
        else if (tr === 'giro' && idade < 0.45) { const k = 1 - CURVAS.freia(idade / 0.45); rot += -14 * k; zoom *= 1 + 0.3 * k; blur = Math.max(blur, k * 6 * u); }
        else if (tr === 'desfoque' && idade < 0.5) blur = Math.max(blur, (1 - smooth(idade / 0.5)) * 18 * u);
      }
      // congelar: clarão rápido no início
      for (const f of ativos(cena, t, 'congelar')) { const kk = (t - f.de) / 0.18; if (kk < 1) { fxBg = '#fff'; fxOp = Math.max(fxOp, 0.7 * (1 - kk)); } }
      fx.style.background = fxBg === 'none' ? '#fff' : fxBg;
      fx.style.opacity = String(fxOp);
      const filtros = [];
      if (cinza > 0.001) filtros.push(`grayscale(${cinza})`, `contrast(${1 + 0.15 * cinza})`);
      if (blur > 0.05) filtros.push(`blur(${blur}px)`);
      canvas.style.filter = filtros.length ? filtros.join(' ') : 'none';
      canvas.style.transform = zoom !== 1 || tx || ty || rot ? `translate(${tx}px, ${ty}px) rotate(${rot}deg) scale(${zoom})` : 'none';

      // holofote: escurece tudo menos o alvo
      const hs = ativos(cena, t, 'holofote');
      if (hs.length) {
        const f = hs[0];
        const [x, y] = f.ancora ? projetar(ponto3d(cena, { ancora: f.ancora, alturaRel: f.alturaRel ?? 0.5 }, t)) : [(f.pos?.[0] ?? 0.5) * W, (f.pos?.[1] ?? 0.45) * H];
        const k = smooth(clamp(Math.min((t - f.de) / 0.35, (f.ate - t) / 0.25), 0, 1));
        const r = (f.raio ?? 0.22) * W;
        holofote.style.display = 'block';
        holofote.style.background = `radial-gradient(circle at ${x}px ${y}px, transparent ${r}px, rgba(0,0,0,${0.72 * k}) ${r * 1.35}px)`;
      } else holofote.style.display = 'none';

      // explosão cartoon: estrela "POW" no ponto
      const ex = ativos(cena, t, 'explosao');
      if (ex.length) {
        let html = '';
        for (const f of ex) {
          const [x, y] = f.ancora ? projetar(ponto3d(cena, { ancora: f.ancora, alturaRel: 0.5 }, t)) : [(f.pos?.[0] ?? 0.5) * W, (f.pos?.[1] ?? 0.45) * H];
          const k = clamp((t - f.em) / 0.6, 0, 1);
          const s = popBack(clamp(k * 2.2, 0, 1)) * (f.tamanho ?? 0.5) * W;
          const pts = Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; const rr = i % 2 ? 0.55 : 1; return `${50 + Math.cos(a) * 48 * rr},${50 + Math.sin(a) * 48 * rr}`; }).join(' ');
          html += `<svg viewBox="0 0 100 100" style="left:${x}px;top:${y}px;width:${s}px;height:${s}px;opacity:${1 - k * k}"><polygon points="${pts}" fill="#ffd60a" stroke="#111" stroke-width="3" stroke-linejoin="round"/><polygon points="${pts}" fill="#ff6d00" transform="translate(50 50) scale(0.6) translate(-50 -50)"/>${f.texto !== '' ? `<text x="50" y="58" font-size="20" text-anchor="middle" fill="#fff" stroke="#111" stroke-width="2.4" paint-order="stroke" font-family="Arial Black, Impact, sans-serif" font-weight="900">${f.texto ?? 'POW!'}</text>` : ''}</svg>`;
          if (k < 0.12) { fx.style.background = '#fff'; fx.style.opacity = String(Math.max(Number(fx.style.opacity), 0.8 * (1 - k / 0.12))); }
        }
        explosoes.innerHTML = html;
        explosoes.style.display = 'block';
      } else if (explosoes.style.display !== 'none') { explosoes.style.display = 'none'; explosoes.innerHTML = ''; }

      // confete caindo (comemoração)
      const cf = ativos(cena, t, 'confete');
      if (cf.length) {
        const f = cf[0];
        confete.style.display = 'block';
        const idade2 = t - f.de;
        for (const p of pecasConf) {
          const y = ((idade2 * p.v + p.f * 0.1) % 1.15) - 0.1;
          const x = p.x + Math.sin(idade2 * 2 + p.g) * 0.03;
          p.d.style.transform = `translate(${x * W}px, ${y * H}px) rotate(${idade2 * 300 + p.g * 60}deg) scaleX(${Math.cos(idade2 * 6 + p.g)})`;
          p.d.style.width = `${p.w * u}px`;
          p.d.style.height = `${p.w * 0.5 * u}px`;
        }
        confete.style.opacity = String(clamp((f.ate - t) / 0.4, 0, 1));
      } else confete.style.display = 'none';

      return ativos(cena, t, 'tela_dividida').length > 0;
    },

    // desenha lupa / janela / tela dividida por cima do quadro já renderizado
    renderPips(cena, t, cameraEm) {
      const lista = [];
      for (const f of cena.def.efeitos || []) {
        if (!(t >= f.de && t < f.ate)) continue;
        if (f.tipo === 'lupa' || f.tipo === 'janela') {
          const tam = f.tamanho ?? (f.tipo === 'lupa' ? 0.42 : 0.5);
          lista.push({ f, cam: f.camera, pos: f.pos || posicaoLivre(cena, f.tipo, tam, f.proporcao ?? 0.75), tam, circ: f.tipo === 'lupa', rot: f.rotulo });
        }
        if (f.tipo === 'tela_dividida') {
          lista.push({ f, cam: f.a?.camera || f.a, metade: 0, rot: f.rotuloA });
          lista.push({ f, cam: f.b?.camera || f.b, metade: 1, rot: f.rotuloB });
        }
      }
      pips.forEach((p, i) => { if (i >= lista.length) { p.mesh.visible = false; p.moldura.style.display = 'none'; } });
      if (!lista.length) return;
      const r = palco.renderer;
      const autoAntes = r.autoClear;
      lista.forEach((it, i) => {
        const p = pip(i);
        const k = smooth(clamp(Math.min((t - it.f.de) / 0.3, (it.f.ate - t) / 0.2), 0, 1));
        let w; let h; let cx; let cy;
        if (it.metade !== undefined) { w = W / 2; h = H; cx = it.metade ? W * 0.75 : W * 0.25; cy = H / 2; }
        else { w = it.tam * W; h = it.circ ? w : w * (it.f.proporcao ?? 0.75); cx = it.pos[0] * W; cy = it.pos[1] * H; }
        const ws = w * (it.metade !== undefined ? 1 : popBack(k));
        const hs = h * (it.metade !== undefined ? 1 : popBack(k));
        const rw = Math.min(1024, Math.round(w * 0.9));
        const rh = Math.min(1024, Math.round(h * 0.9));
        if (p.rt.width !== rw || p.rt.height !== rh) p.rt.setSize(rw, rh);
        const falsa = { ...cena, def: { ...cena.def, camera: it.cam || cena.def.camera, transicao: null }, _obst: {} };
        const c = cameraEm(falsa, t);
        p.cam.aspect = rw / rh;
        p.cam.fov = c.fov;
        p.cam.position.copy(c.pos);
        p.cam.lookAt(c.look);
        p.cam.updateProjectionMatrix();
        r.setRenderTarget(p.rt);
        r.autoClear = true;
        r.render(palco.scene, p.cam);
        p.mesh.visible = true;
        p.mesh.position.set(cx, H - cy, 0);
        p.mesh.scale.set(ws, hs, 1);
        p.mat.uniforms.circulo.value = it.circ ? 1 : 0;
        p.mat.uniforms.alfa.value = it.metade !== undefined ? 1 : Math.min(1, k * 2);
        const m = p.moldura;
        m.style.display = 'block';
        m.className = `moldura${it.circ ? ' circulo' : ''}${it.metade !== undefined ? ' metade' : ''}`;
        Object.assign(m.style, { left: `${cx - ws / 2}px`, top: `${cy - hs / 2}px`, width: `${ws}px`, height: `${hs}px`, opacity: String(it.metade !== undefined ? 1 : Math.min(1, k * 2)) });
        const span = m.firstChild;
        if (span.textContent !== (it.rot || '')) span.textContent = it.rot || '';
        span.style.display = it.rot ? 'block' : 'none';
      });
      r.setRenderTarget(null);
      r.autoClear = false;
      r.render(cenaOrto, orto);
      r.autoClear = autoAntes;
    },
  };
}
