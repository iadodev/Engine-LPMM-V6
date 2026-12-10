// Autoteste da V5 (ambiente): nuvens sem salto (giro puro de t, até na troca de clima), horizonte distante só onde cabe,
// e céu V1–V4 intocado. Roda sozinho (node tests/v5/fundos.mjs, sai ≠ 0 se falhar) ou pelo npm run check (testarFundos).
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { Canvas2D } from '../../tools/canvas2d.mjs';
import { criarFundos } from '../../engine/fundos.js';

const FRAG_V4_SHA1 = '3a3e63f267d50ba0fd9cea44a3308e17e74bc056'; // shader do domo antes da V5: V1–V4 continuam com ele

function casosFundos() {
  const casos = [];
  const ok = (nome, cond) => casos.push([nome, !!cond]);
  const semDocumento = typeof globalThis.document === 'undefined';
  if (semDocumento) globalThis.document = { createElement: () => new Canvas2D() }; // canvas sem navegador, como o exportador
  try {
    const f = criarFundos(new THREE.Scene(), { lotes: true });
    const amb = (extra) => f.aplicar({}, { fundo: 'campo', clima: 'limpo', horario: 'dia', ...extra });
    const camPos = new THREE.Vector3(0, 6, 14); const camLook = new THREE.Vector3(0, 1, 0);
    const M = new THREE.Matrix4(); const P = new THREE.Vector3();
    const posNuvens = (t, a) => {
      f.atualizar(t, camPos, camLook, a);
      f.nuvens.updateMatrixWorld(true);
      const out = [];
      f.nuvens.traverse((o) => { if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); P.setFromMatrixPosition(M.premultiply(o.matrixWorld)); out.push(P.x, P.y, P.z); } });
      return Float64Array.from(out);
    };
    const passo = (pa, pb) => { let m = 0; for (let i = 0; i < pa.length; i += 3) m = Math.max(m, Math.hypot(pb[i] - pa[i], pb[i + 1] - pa[i + 1], pb[i + 2] - pa[i + 2])); return m; };

    // (1) nuvens: |pos(t+1/24) − pos(t)| ≤ vel_máx·(1/24)·1,01 em 0–600 s, no limpo, na tempestade e na troca de cena entre os dois
    const aTemp = amb({ v5: true, clima: 'tempestade' }); const aLimpo = amb({ v5: true });
    const p0 = posNuvens(0, aLimpo);
    let raio = 0;
    for (let i = 0; i < p0.length; i += 3) raio = Math.max(raio, Math.hypot(p0[i] - camLook.x, p0[i + 2] - camLook.z));
    const lim = f.nuvens.userData.giro * raio * (1 / 24) * 1.01 + 1e-6;
    let pior = 0; let pior01 = 0;
    for (const a of [aLimpo, aTemp]) {
      for (let t = 0; t <= 600; t += 0.5) {
        const p = posNuvens(t, a);
        pior = Math.max(pior, passo(p, posNuvens(t + 1 / 24, a)));
        pior01 = Math.max(pior01, passo(p, posNuvens(t + 0.01, a)));
      }
    }
    pior = Math.max(pior, passo(posNuvens(300 - 1 / 24, aLimpo), posNuvens(300, aTemp)));
    ok(`nuvens sem salto: pior passo ${pior.toFixed(4)} m ≤ ${lim.toFixed(4)} m por quadro (1/24 s), ${p0.length / 3} bolhas até ${raio.toFixed(0)} m, limpo/tempestade/troca`, pior <= lim);
    ok(`nuvens: nenhuma anda mais de 0,1 m entre t e t+0,01 s (pior ${pior01.toFixed(4)} m)`, pior01 <= 0.1);
    const tempos = Array.from({ length: 40 }, (_, i) => (i * 37.3) % 600);
    const emOrdem = tempos.map((t) => posNuvens(t, aLimpo));
    const foraDeOrdem = tempos.map((_, i) => tempos.length - 1 - i).map((i) => [i, posNuvens(tempos[i], i % 2 ? aTemp : aLimpo)]);
    ok('nuvens calculadas fora de ordem (e com outro clima) = mesmos bytes', foraDeOrdem.every(([i, p]) => Buffer.from(p.buffer).equals(Buffer.from(emOrdem[i].buffer))));
    ok('nuvens: camada V5 (alta + formatos novos) só na V5', (amb({ v4: true }), !f.nuvens.userData.v5.visible) && (amb({ v5: true }), f.nuvens.userData.v5.visible));

    // (2) horizonte: V5 exterior; some em interior, espaço, fundo de água, cenário com relevo próprio, V4 e com horizonte:false
    const vis = (extra) => (amb(extra), f.horizonte.visible);
    ok('horizonte visível no campo V5', vis({ v5: true, v4: true }));
    ok('horizonte some em interior, espaço, fundo do mar, montanhas, V4 e com ambiente.horizonte:false',
      !vis({ v5: true, v4: true, fundo: 'interior' }) && !vis({ v5: true, fundo: 'espaco' }) && !vis({ v5: true, fundo: 'fundo_do_mar' })
      && !vis({ v5: true, fundo: 'montanhas' }) && !vis({ v4: true }) && !vis({ v5: true, horizonte: false }));
    const anel = (nome) => f.horizonte.getObjectByName(`horizonte:${nome}`);
    ok('horizonte: prédios na cidade, colinas no campo', (amb({ v5: true, fundo: 'cidade' }), anel('predios').visible && !anel('colinas').visible)
      && (amb({ v5: true }), anel('colinas').visible && !anel('predios').visible));
    const eco = criarFundos(new THREE.Scene(), { lotes: true, texturaLeve: true }); // perfil econômico
    eco.aplicar({}, { fundo: 'cidade', clima: 'limpo', horario: 'dia', v5: true });
    ok('perfil econômico: só o anel distante', eco.horizonte.visible && eco.horizonte.children.filter((m) => m.visible).map((m) => m.name).join() === 'horizonte:montanhas');
    // (3) custo
    const tris = f.horizonte.children.map((m) => m.geometry.attributes.position.count / 3);
    ok(`horizonte ≤ 6000 triângulos (montanhas ${tris[0]}, colinas ${tris[1]}, prédios ${tris[2]}: ${tris.reduce((s, n) => s + n, 0)} no total)`, tris.reduce((s, n) => s + n, 0) <= 6000);
    ok('horizonte é material padrão (MeshBasicMaterial + vertexColors, sem névoa, fora do GTAO), desenha igual no Rust',
      f.horizonte.children.every((m) => m.material.type === 'MeshBasicMaterial' && m.material.vertexColors && !m.material.fog && !m.castShadow && m.userData.semAO === true));
    // cor segue o céu: noite escurece, perspectiva aérea puxa a base para o horizonte
    amb({ v5: true }); const corDia = anel('montanhas').geometry.attributes.color.array.slice(0, 3);
    amb({ v5: true, horario: 'noite' }); const corNoite = anel('montanhas').geometry.attributes.color.array.slice(0, 3);
    ok('horizonte muda de cor com o céu (noite mais escura que o dia)', corNoite[0] + corNoite[1] + corNoite[2] < (corDia[0] + corDia[1] + corDia[2]) * 0.5);

    // (4) céu: V1–V4 com os mesmos uniforms e o mesmo shader de antes; V5 com 3 tons e halo apontando para o disco do sol
    const sha1 = (s) => createHash('sha1').update(s).digest('hex');
    const a4 = amb({ v4: true, horario: 'amanhecer' }); f.atualizar(3, camPos, camLook, a4);
    ok('céu V1–V4 idêntico (só topo/horizonte, shader de antes)', Object.keys(f.domo.material.uniforms).sort().join() === 'horizonte,topo' && sha1(f.domo.material.fragmentShader) === FRAG_V4_SHA1);
    const a5 = amb({ v5: true, horario: 'amanhecer' }); f.atualizar(3, camPos, camLook, a5);
    const u = f.domo.material.uniforms;
    ok('céu V5: meio/solDir/solCor/brilhoSol e halo na direção do disco do sol',
      Object.keys(u).sort().join() === 'brilhoSol,horizonte,meio,solCor,solDir,topo' && u.brilhoSol.value > 0
      && u.solDir.value.distanceTo(f.sol.position.clone().sub(camPos).normalize()) < 1e-9);
    const a5n = amb({ v5: true, horario: 'noite' }); f.atualizar(3, camPos, camLook, a5n);
    ok('céu V5 à noite: sem halo', u.brilhoSol.value === 0);
    ok('céu volta ao material antigo quando a cena é V4', (amb({ v4: true }), Object.keys(f.domo.material.uniforms).sort().join() === 'horizonte,topo'));
  } finally {
    if (semDocumento) delete globalThis.document;
  }
  return casos;
}

export function testarFundos() {
  return casosFundos().filter(([, c]) => !c).map(([n]) => n);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const casos = casosFundos();
  for (const [n, c] of casos) console.log(`${c ? '✓' : '✗'} ${n}`);
  const falhas = casos.filter(([, c]) => !c).length;
  console.log(falhas ? `${falhas} falha(s)` : 'fundos: tudo certo');
  process.exit(falhas ? 1 : 0);
}
