// Detalhamento automático (V4): enriquece a cena com objetos secundários, vegetação rasteira e luz ambiente,
// escolhidos pelo tipo de cenário — sem atrapalhar a explicação.
//
// Regras de composição:
//  - nada perto de quem/o que está na cena (raio de folga por tamanho);
//  - nada no corredor câmera → alvo (em 3 instantes da cena) e nada que fique NA FRENTE do assunto no quadro;
//  - objetos secundários são "LOD": somem quando ficam longe da câmera (e mais cedo se o aparelho estiver lento).
// Intensidade: cena ou vídeo "detalhe": 0 … 1.5 (padrão 0.6 na versão 4) · "detalhe": false desliga.
// Tudo é determinístico (semente pela cena): o mesmo storyboard gera sempre o mesmo resultado.

import * as THREE from 'three';
import { makeScenery } from '../assets/index.js';
import { semente } from './util.js';
import { espalhar, vegetar } from './vegetacao.js';
import { fundirEstatico, assetParado } from './lotes.js';

export const DETALHE_PADRAO = 0.6;
const TEMAS = {
  urbano: { itens: ['lixeira', 'hidrante', 'banco_praca', 'placa_rua', 'bicicletario', 'lixeira_reciclagem', 'parquimetro', 'cone', 'container_lixo', 'planta_vaso'], bioma: 'urbano', n: 9, chao: 20 },
  rural: { itens: ['fardo_feno', 'pilha_madeira', 'carrinho_mao', 'caixa_madeira', 'toco', 'pedregulho', 'seixos'], bioma: 'frutifero', n: 8, chao: 50 },
  floresta: { itens: ['toco', 'pedregulho', 'seixos', 'formigueiro', 'tronco', 'musgo'], bioma: 'temperado', n: 8, chao: 70 },
  tropical: { itens: ['toco', 'pedregulho', 'seixos', 'bananeira', 'folhagem'], bioma: 'tropical', n: 8, chao: 70 },
  praia: { itens: ['concha', 'estrela_mar', 'monte_areia', 'seixos', 'coqueiro'], bioma: 'tropical', n: 7, chao: 10 },
  deserto: { itens: ['pedregulho', 'seixos', 'mandacaru', 'palma_cacto', 'suculenta'], bioma: 'arido', n: 7, chao: 30 },
  polar: { itens: ['pedregulho', 'seixos'], bioma: 'polar', n: 5, chao: 8, cor: '#e3f2fd' },
  obra: { itens: ['cone', 'pilha_tijolos', 'saco_cimento', 'carrinho_mao', 'pilha_madeira', 'vergalhoes', 'placa_seguranca', 'cacamba_entulho'], bioma: null, n: 8, chao: 0 },
  mar: { itens: ['recife_coral', 'concha', 'estrela_mar', 'seixos'], bioma: 'submarino', n: 8, chao: 30 },
  interior: { itens: ['planta_vaso', 'vaso_flores', 'puff', 'lixeira_cozinha', 'luminaria'], bioma: null, n: 4, chao: 0, interno: true },
  espaco: null,
};
const TEMA_DO_FUNDO = {
  cidade: 'urbano', centro: 'urbano', bairro: 'urbano', rua_comercial: 'urbano', comunidade: 'urbano', parque: 'urbano', escola: 'urbano', universidade: 'urbano', aeroporto: 'urbano', estacao_trem: 'urbano', porto: 'urbano', industrial: 'urbano',
  campo: 'rural', fazenda: 'rural', plantacao: 'rural', montanhas: 'floresta', floresta: 'floresta', floresta_temperada: 'floresta', selva: 'tropical', savana: 'deserto',
  praia: 'praia', litoral: 'praia', deserto: 'deserto', polar: 'polar', obra: 'obra', fundo_do_mar: 'mar', fundo_rio: 'mar', espaco: 'espaco', lua: 'espaco',
};
const P = new THREE.Vector3();
const distSeg = (px, pz, ax, az, bx, bz) => { const dx = bx - ax; const dz = bz - az; const l2 = dx * dx + dz * dz || 1; const k = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2)); return Math.hypot(px - (ax + dx * k), pz - (az + dz * k)); };

export function criarDetalhes(cena, ctx, intensidade) {
  let atualizar = null; let pronto = false;
  return (t) => {
    if (!pronto) { pronto = true; atualizar = montar(cena, ctx, intensidade); }
    atualizar?.(t);
  };
}

function montar(cena, ctx, intensidade) {
  const fundo = ctx.fundoDe?.(cena.def) || 'campo';
  const interno = ctx.ehInterno?.(fundo);
  const tema = TEMAS[interno ? 'interior' : TEMA_DO_FUNDO[fundo] || 'rural'];
  if (!tema || intensidade <= 0) return null;
  const k = intensidade * (ctx.perfil?.detalhe ?? 1);
  const rnd = semente(4242 + Math.round((cena.def.inicio || 0) * 10));
  const grp = new THREE.Group(); grp.name = 'detalhes'; cena.grp.add(grp);

  // ---- composição: zonas proibidas ----
  const ents = Object.values(cena.ents);
  const zonas = ents.map((e) => ({ x: e.pos0[0], z: e.pos0[2], r: Math.max(e.tamanho[0], e.tamanho[2]) / 2 + 1.6 }));
  for (const e of ents) for (const m of e.def.movimentos || []) if (Array.isArray(m.para)) zonas.push({ x: m.para[0], z: m.para.length === 3 ? m.para[2] : m.para[1], r: 1.6 });
  const cams = [];
  for (const tt of [cena.def.inicio + 0.05, (cena.def.inicio + cena.def.fim) / 2, cena.def.fim - 0.05]) { try { cams.push(ctx.cameraEm(cena, tt)); } catch { /* sem câmera */ } }
  const corredor = (x, z, folga) => cams.some((c) => distSeg(x, z, c.pos.x, c.pos.z, c.look.x, c.look.z) < folga);
  // "não fica na frente do assunto": projeta no quadro do meio da cena
  const cam = new THREE.PerspectiveCamera(cams[1]?.fov ?? 38, ctx.aspecto || 9 / 16, 0.5, 900);
  if (cams[1]) { cam.position.copy(cams[1].pos); cam.lookAt(cams[1].look); cam.updateMatrixWorld(); }
  const alvo = cams[1] ? cams[1].look.clone().project(cam) : null;
  const distAlvo = cams[1] ? cams[1].pos.distanceTo(cams[1].look) : 0;
  const tapa = (x, z, h) => {
    if (!cams[1]) return false;
    P.set(x, h * 0.5, z); const d = cams[1].pos.distanceTo(P); if (d > distAlvo) return false;
    P.project(cam); return Math.abs(P.x - alvo.x) < 0.45 && Math.abs(P.y - alvo.y) < 0.55 && P.z < 1;
  };
  const centro = ents.length ? [ents.reduce((s, e) => s + e.pos0[0], 0) / ents.length, ents.reduce((s, e) => s + e.pos0[2], 0) / ents.length] : [0, 0];
  const evitar = [...zonas];
  for (const c of cams) for (let i = 0; i <= 6; i++) { const u = i / 6; evitar.push({ x: c.pos.x + (c.look.x - c.pos.x) * u, z: c.pos.z + (c.look.z - c.pos.z) * u, r: 1.8 }); }

  // ---- objetos secundários (em anel, fora do caminho) ----
  const secundarios = [];
  const dim = ctx.dimAtual?.();
  const raioMax = tema.interno ? Math.max(2.5, Math.min((dim?.L ?? 10), (dim?.P ?? 10)) / 2 - 0.9) : 24;
  const pontos = espalhar(rnd, Math.round(tema.n * k * 1.6), { centro, raio: raioMax, raioMin: tema.interno ? 1.8 : 4 }, { evitar, distMin: tema.interno ? 1.6 : 3 });
  let n = 0; const alvoN = Math.round(tema.n * k);
  for (const [x, z] of pontos) {
    if (n >= alvoN) break;
    const asset = tema.itens[Math.floor(rnd() * tema.itens.length)];
    let o; try { o = makeScenery(asset, tema.cor && asset === 'pedregulho' ? { cor: tema.cor } : {}); } catch { continue; }
    const caixa = new THREE.Box3().setFromObject(o); const h = caixa.max.y - caixa.min.y;
    if (corredor(x, z, 1.6) || tapa(x, z, h)) continue;
    if (ctx.lotes && assetParado(o)) fundirEstatico(o, { chave: `${asset}|det` });
    o.position.set(x, 0, z); o.rotation.y = rnd() * Math.PI * 2;
    o.userData.secundario = true;
    grp.add(o); secundarios.push(o); n++;
  }
  // ---- vegetação rasteira do bioma (instanciada) ----
  // V6: em manchas, mais densa perto da câmera, e o vento anda mesmo em cenário sem árvores (animarVeg)
  const v6 = ctx.versao >= 6; const animarVeg = [];
  if (tema.bioma && tema.chao) {
    const r = vegetar(grp, { animar: v6 ? animarVeg : ctx.animarDetalhe || [], v6 }, { bioma: tema.bioma, area: [centro[0] - 26, centro[1] - 30, centro[0] + 26, centro[1] + 12], evitar, densidade: k, arvores: 0, chao: tema.chao, semente: 4300 + Math.round((cena.def.inicio || 0) * 10), ...(v6 && cams[1] ? { foco: [cams[1].pos.x, cams[1].pos.z] } : {}) });
    for (const m of r.malhas) { m.userData.secundario = true; m.castShadow = false; }
  }
  // ---- luz ambiente noturna em cenários urbanos (só se o perfil aguenta) ----
  const luzes = [];
  if (!tema.interno && TEMA_DO_FUNDO[fundo] === 'urbano' && ctx.perfil && ctx.perfil.nome !== 'economico') {
    for (const [x, z] of [[centro[0] - 7, centro[1] - 5], [centro[0] + 8, centro[1] - 6]]) { const l = new THREE.PointLight('#ffd9a0', 0, 18, 1.6); l.position.set(x, 4.2, z); grp.add(l); luzes.push(l); }
  }
  ctx.contagemDetalhes = (ctx.contagemDetalhes || 0) + secundarios.length;

  const limiteBase = 45 * (ctx.perfil?.lodDist ?? 1);
  return (t) => {
    const c = ctx.cameraEm(cena, t).pos;
    const nivel = ctx.nivel?.() ?? 0;
    const lim = nivel >= 1 ? limiteBase * 0.55 : limiteBase;
    for (const o of secundarios) o.visible = o.position.distanceTo(c) < lim;
    const noite = ctx.noiteAtual?.() ?? 0;
    for (const l of luzes) l.intensity = noite > 0.3 && nivel < 3 ? 6 * noite : 0;
    for (const f of animarVeg) f(t);
  };
}
