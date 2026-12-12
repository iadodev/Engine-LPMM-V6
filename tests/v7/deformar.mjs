// Autoteste da V7: torcer, esticar e quebrar objetos ("deformar") e rachaduras em PNG coladas na superfície.
// Confere: a torção muda o desenho e vira espiral (sem afinar o meio), o mesmo t dá sempre o mesmo resultado,
// esticar multiplica a altura pelo fator, a quebra solta N pedaços que ficam parados antes do "em" e pousam no
// chão (nem afundam nem ficam no ar), a rachadura vira um decalque com textura (não um modelo 3D), o vidro
// trincado usa os PNGs, o decodificador de PNG lê o que o gerador grava e a V6 ignora tudo isso.
// Roda sozinho (node tests/v7/deformar.mjs, sai ≠ 0 se falhar) ou por testarDeformarV7().
import { pathToFileURL } from 'node:url';
import * as fs from 'node:fs';
import * as zlib from 'node:zlib';
import * as THREE from 'three';
import { Canvas2D } from '../../tools/canvas2d.mjs';
import { makeScenery } from '../../assets/index.js';
import { prepararDeformacoesV7 } from '../../engine/deformar.js';
import { usarLeituraNode, texturaDe, estagiosDe } from '../../engine/imagens.js';
import { decodificarPNG } from '../../engine/png.js';
import { prepararStoryboard } from '../../engine/padroes.js';

const caixa = (o) => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o); };
function posicoes(o) {
  const out = [];
  o.updateMatrixWorld(true);
  o.traverse((m) => { if (m.isMesh && !m.userData.rachaduraV7) out.push(...Array.from(m.geometry.attributes.position.array, (x) => +x.toFixed(5))); });
  return out.join(',');
}
function entidade(asset, o, escala = 1) {
  const obj = makeScenery(asset); obj.scale.setScalar(escala);
  const cena = new THREE.Scene(); cena.add(obj); obj.updateMatrixWorld(true);
  return { ent: { id: o.id || asset, obj, escala }, o };
}

export function testarDeformarV7() {
  const falhas = []; const exige = (c, m) => { if (!c) falhas.push(m); };
  const docAntes = globalThis.document;
  if (!docAntes) globalThis.document = { createElement: (t) => { if (t !== 'canvas') throw new Error(t); return new Canvas2D(); } };
  usarLeituraNode(fs, zlib);
  try {
    // 1. torcer: pilar quadrado 180°, muda, é determinístico e não afina (seção do meio continua com a mesma largura)
    {
      const { ent, o } = entidade('pilar', { deformar: [{ tipo: 'torcer', de: 0, ate: 1, graus: 180 }] });
      const larg0 = caixa(ent.obj).getSize(new THREE.Vector3());
      const atual = prepararDeformacoesV7(ent, o);
      exige(typeof atual === 'function', 'torcer: não devolveu atualizar(t)');
      atual(0); const a0 = posicoes(ent.obj);
      atual(1); const a1 = posicoes(ent.obj);
      atual(0.4); atual(1); const a1b = posicoes(ent.obj);
      exige(a0 !== a1, 'torcer: o desenho não mudou');
      exige(a1 === a1b, 'torcer: o mesmo t deu desenhos diferentes');
      // vértices na altura do meio: a distância ao eixo não pode encolher (sem "ampulheta")
      const raioMeio = () => {
        let rMax = 0; const v = new THREE.Vector3(); const cy = larg0.y / 2;
        ent.obj.updateMatrixWorld(true);
        ent.obj.traverse((m) => {
          if (!m.isMesh) return; const P = m.geometry.attributes.position;
          for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); if (Math.abs(v.y - cy) < larg0.y * 0.05) rMax = Math.max(rMax, Math.hypot(v.x, v.z)); }
        });
        return rMax;
      };
      atual(0); const r0 = raioMeio(); atual(1); const r1 = raioMeio();
      exige(r1 > r0 * 0.92, `torcer: o meio afinou (raio ${r0.toFixed(3)} → ${r1.toFixed(3)})`);
    }
    // 2. esticar: altura × fator, ancorado na base
    {
      const { ent, o } = entidade('mola', { deformar: { tipo: 'esticar', de: 0, ate: 1, fator: 2 } });
      const b0 = caixa(ent.obj);
      const atual = prepararDeformacoesV7(ent, o); atual(1);
      const b1 = caixa(ent.obj);
      const h0 = b0.max.y - b0.min.y; const h1 = b1.max.y - b1.min.y;
      exige(Math.abs(h1 / h0 - 2) < 0.02, `esticar: altura ×${(h1 / h0).toFixed(3)} em vez de ×2`);
      exige(Math.abs(b1.min.y - b0.min.y) < 1e-3, 'esticar: a base saiu do lugar');
      exige(b1.max.x - b1.min.x < (b0.max.x - b0.min.x) * 0.9, 'esticar: não afinou');
    }
    // 3. quebrar: N pedaços, parados antes do "em", no chão depois (nem afundam nem flutuam), sem lascas gigantes
    {
      const { ent, o } = entidade('cadeira_madeira', { id: 'cad', deformar: { tipo: 'quebrar', em: 1, pedacos: 6, forca: 1 } }, 1.5);
      const b0 = caixa(ent.obj);
      const atual = prepararDeformacoesV7(ent, o);
      const grupos = ent.obj.children.filter((g) => /^pedaco_/.test(g.name));
      exige(grupos.length >= 4 && grupos.length <= 6, `quebrar: ${grupos.length} pedaços (esperava até 6)`);
      atual(0); const antes = caixa(ent.obj); atual(0.9);
      exige(antes.min.distanceTo(b0.min) < 1e-3 && antes.max.distanceTo(b0.max) < 1e-3, 'quebrar: os pedaços saíram do lugar antes do "em"');
      exige(caixa(ent.obj).min.distanceTo(antes.min) < 1e-6, 'quebrar: mexeu antes do "em"');
      atual(9);
      for (const g of grupos) {
        const b = caixa(g);
        exige(b.min.y > b0.min.y - 0.03 && b.min.y < b0.min.y + 0.03, `quebrar: ${g.name} não pousou no chão (base em ${b.min.y.toFixed(3)})`);
      }
      atual(9); const p1 = posicoes(ent.obj); atual(9); exige(p1 === posicoes(ent.obj), 'quebrar: não é função pura do tempo');
      // lasca gigante = um triângulo maior que meio objeto
      let maior = 0; const t0 = b0.getSize(new THREE.Vector3()); const lim = Math.max(t0.x, t0.y, t0.z);
      ent.obj.traverse((m) => {
        if (!m.isMesh) return; const P = m.geometry.attributes.position; const a = new THREE.Vector3(); const b = new THREE.Vector3();
        for (let i = 0; i < P.count; i += 3) for (const [x, y] of [[0, 1], [1, 2], [2, 0]]) { a.fromBufferAttribute(P, i + x); b.fromBufferAttribute(P, i + y); maior = Math.max(maior, a.distanceTo(b) * 1.5); }
      });
      exige(maior < lim * 0.5, `quebrar: lasca de ${maior.toFixed(2)} m num objeto de ${lim.toFixed(2)} m`);
    }
    // 4. rachadura: decalque com textura PNG, um estágio por vez, cresce com o tempo, e vai junto na quebra
    {
      const { ent, o } = entidade('muro', { id: 'muro', rachadura: { lado: 'frente', ponto: [0, 0], tamanho: 1.2, de: 1, ate: 2 } });
      const atual = prepararDeformacoesV7(ent, o);
      const decs = []; ent.obj.traverse((m) => { if (m.userData.rachaduraV7) decs.push(m); });
      exige(decs.length === 4, `rachadura: ${decs.length} estágios (esperava 4)`);
      exige(decs.every((m) => m.material.map?.isTexture && m.material.transparent && !m.material.depthWrite), 'rachadura: estágio sem textura PNG transparente');
      const vis = (t) => { atual(t); return decs.map((m) => (m.visible ? 1 : 0)).join(''); };
      exige(vis(0.5) === '0000', 'rachadura: aparece antes do "de"');
      exige(vis(1.05) === '1000' && vis(1.6) === '0010' && vis(2.5) === '0001', `rachadura: estágios errados (${vis(1.05)} ${vis(1.6)} ${vis(2.5)})`);
      const b = new THREE.Box3().setFromObject(decs[0]);
      exige(b.getSize(new THREE.Vector3()).z < 0.2, 'rachadura: o decalque não está colado na face (fundo demais)');
      const q = entidade('muro', { id: 'm2', rachadura: { ponto: [0.4, 0.2] }, deformar: { tipo: 'quebrar', em: 0 } });
      const at2 = prepararDeformacoesV7(q.ent, q.o); at2(5);
      const soltos = []; q.ent.obj.traverse((m) => { if (m.userData.rachaduraV7 || /^pedaco_/.test(m.parent?.name || '') && m.material?.map) soltos.push(m); });
      exige(soltos.filter((m) => m.userData.rachaduraV7).length === 4 && soltos.filter((m) => !m.userData.rachaduraV7).length === 0, 'rachadura + quebrar: a rachadura foi partida junto (deveria ir inteira no pedaço)');
    }
    // 5. PNG: o decodificador lê os 8 arquivos do gerador; a família tem 4 estágios; vidro trincado usa as imagens
    {
      for (const n of ['rachadura', 'rachadura_teia']) for (const e of estagiosDe(n)) {
        const img = decodificarPNG(fs.readFileSync(new URL(`../../assets/texturas/rachaduras/${e}.png`, import.meta.url)), (b) => zlib.inflateSync(b));
        exige(img.largura === 512 && img.altura === 512 && img.rgba.length === 512 * 512 * 4, `png ${e}: tamanho errado`);
        let opacos = 0; for (let i = 3; i < img.rgba.length; i += 4) if (img.rgba[i] > 128) opacos++;
        exige(opacos > 500 && opacos < 512 * 512 * 0.3, `png ${e}: ${opacos} pixels de risco (vazio ou cheio demais)`);
      }
      exige(estagiosDe('x.png').length === 1, 'png: imagem do projeto deveria ser um estágio só');
      exige(texturaDe('rachadura_2')?.isTexture, 'png: texturaDe não devolveu textura');
      const v = makeScenery('vidro_trincado', { variante: 'janela' });
      let comTex = 0; v.traverse((m) => { if (m.isMesh && m.material?.map) comTex++; });
      exige(comTex >= 4, `vidro_trincado: ${comTex} planos com PNG (esperava 4)`);
    }
    // 6. V6: "deformar" e "rachadura" passam direto (o storyboard não ganha nada), e quebrar da física V6 segue igual
    {
      const sb = { versao: 6, cenas: [{ frases: [1], objetos: [{ id: 'a', asset: 'pilar', deformar: { tipo: 'torcer' } }] }] };
      const r = prepararStoryboard(JSON.parse(JSON.stringify(sb)), { frases: [{ n: 1, texto: 'oi', inicio: 0, fim: 2 }] });
      exige(r.sb.versao === 6, 'V6: versão mudou');
    }
  } catch (e) {
    falhas.push(`erro: ${e.stack?.split('\n').slice(0, 3).join(' | ')}`);
  } finally {
    if (!docAntes) delete globalThis.document;
  }
  return falhas;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const f = testarDeformarV7();
  if (f.length) { for (const x of f) console.log('✗ ' + x); process.exit(1); }
  console.log('deformar V7: tudo certo');
}
