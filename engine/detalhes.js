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
import { makeScenery, SCENERY } from '../assets/index.js';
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
// V7: cada cômodo ganha os objetos dele (inclusive os da biblioteca de objetos criados para vídeos)
const COMODOS_V7 = {
  banheiro: ['cesto_roupa', 'desentupidor', 'balde', 'tapete_banheiro', 'pilha_toalhas', 'papel_higienico', 'planta_vaso', 'lixeira', 'cesto_lixo_banheiro'],
  cozinha: ['lixeira_cozinha', 'vassoura', 'rodo', 'balde', 'planta_vaso', 'caixa_papelao', 'garrafa_agua', 'cesto_lixo_banheiro'],
  lavanderia: ['cesto_roupa', 'balde', 'rodo', 'vassoura', 'caixa_papelao', 'pilha_toalhas', 'escada_dobravel'],
  quarto: ['tapete', 'abajur', 'cesto_roupa', 'puff', 'mochila', 'urso', 'planta_vaso', 'cabideiro', 'pufe', 'luminaria_chao'],
  sala: ['tapete', 'puff', 'planta_vaso', 'vaso_flores', 'luminaria', 'estante_livros', 'abajur', 'cabideiro', 'pufe', 'revisteiro', 'vaso_ceramica', 'luminaria_chao'],
  trabalho: ['planta_vaso', 'lixeira', 'luminaria', 'estante_livros', 'caixa_papelao', 'cabideiro', 'bebedouro', 'arquivo_aco', 'triturador_papel', 'quadro_avisos'],
  escola: ['mochila', 'estante_livros', 'lixeira', 'planta_vaso', 'caixa_papelao', 'vassoura', 'quadro_avisos', 'lixeira_coleta'],
  oficina: ['caixa_madeira', 'caixa_ferramentas', 'balde', 'vassoura', 'caixa_papelao', 'extintor', 'cavalete', 'galao_combustivel', 'pneu', 'maleta_ferramentas'],
  loja: ['planta_vaso', 'lixeira', 'caixa_papelao', 'vassoura', 'extintor', 'vaso_flores', 'lixeira_coleta', 'vaso_jardim'],
};
// V7: os cenários abertos também ganham objetos da biblioteca (só na versão 7; a V6 continua igual)
const EXTRAS_FORA_V7 = {
  urbano: ['lixeira_coleta', 'vaso_jardim', 'bebedouro_passaro'],
  rural: ['regador', 'casinha_cachorro', 'vaso_jardim', 'cavalete', 'churrasqueira'],
  praia: ['guarda_sol', 'cadeira_praia'],
  obra: ['cavalete', 'galao_combustivel', 'pneu', 'maleta_ferramentas', 'escada_dobravel', 'balde'],
};
const COMODO_DO_FUNDO = {
  banheiro: 'banheiro', cozinha: 'cozinha', padaria: 'cozinha', restaurante: 'cozinha', lavanderia: 'lavanderia',
  quarto: 'quarto', quarto_crianca: 'quarto', interior: 'sala', sala_de_estar: 'sala', apartamento: 'sala', estudio: 'sala',
  escritorio: 'trabalho', recepcao: 'trabalho', consultorio: 'trabalho', hospital: 'trabalho', laboratorio: 'trabalho',
  sala_de_aula: 'escola', biblioteca: 'escola', auditorio: 'escola', oficina: 'oficina', garagem: 'oficina', fabrica: 'oficina',
  sala_de_jantar: 'sala', sala_de_jogos: 'sala', quarto_casal: 'quarto', home_office: 'trabalho', consultorio_dentista: 'trabalho', mercadinho: 'loja',
  supermercado: 'loja', farmacia: 'loja', loja_roupas: 'loja', shopping: 'loja', academia: 'loja', salao_beleza: 'loja', museu: 'loja', cinema: 'loja',
};
export function temaV7(fundo, interno) {
  const base = TEMAS[interno ? 'interior' : TEMA_DO_FUNDO[fundo] || 'rural'];
  if (!base) return base;
  if (!interno) {
    const extras = (EXTRAS_FORA_V7[TEMA_DO_FUNDO[fundo] || 'rural'] || []).filter((id) => SCENERY[id]);
    return extras.length ? { ...base, itens: [...base.itens, ...extras] } : base;
  }
  const itens = [...new Set([...(COMODOS_V7[COMODO_DO_FUNDO[fundo] || 'sala'] || []), 'planta_vaso'])].filter((id) => SCENERY[id]);
  return { ...base, itens, n: 7 };
}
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
  const tema = ctx.versao >= 7 ? temaV7(fundo, interno) : TEMAS[interno ? 'interior' : TEMA_DO_FUNDO[fundo] || 'rural'];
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
  const v7Dentro = ctx.versao >= 7 && tema.interno && dim;
  const ocupados = v7Dentro ? [...(ctx.pegadasAtuais?.() || [])] : [];
  // V7: objeto alto (estante, arquivo, luminária…) vai para a parede de trás ou do lado mais perto, de frente para dentro
  const encostar = (x, z, h, cx) => {
    if (h < 1.2) return { pos: [x, z], giro: null };
    const L = dim.L ?? 10; const Pp = dim.P ?? 10; const prof = (cx.max.z - cx.min.z) / 2 + 0.06;
    const op = [[Math.abs(z + Pp / 2), [x, -Pp / 2 + prof], 0], [Math.abs(x + L / 2), [-L / 2 + prof, z], Math.PI / 2], [Math.abs(x - L / 2), [L / 2 - prof, z], -Math.PI / 2]];
    op.sort((a, b) => a[0] - b[0]);
    return { pos: op[0][1], giro: op[0][2] };
  };
  for (const [x, z] of pontos) {
    if (n >= alvoN) break;
    const asset = tema.itens[Math.floor(rnd() * tema.itens.length)];
    let o; try { o = makeScenery(asset, tema.cor && asset === 'pedregulho' ? { cor: tema.cor } : {}); } catch { continue; }
    const caixa = new THREE.Box3().setFromObject(o); const h = caixa.max.y - caixa.min.y;
    if (corredor(x, z, 1.6) || tapa(x, z, h)) continue;
    let px = x; let pz = z; let giro = rnd() * Math.PI * 2;
    if (v7Dentro) { // V7: nada em cima dos móveis do cômodo; o que é alto encosta na parede, de frente para dentro
      const enc = encostar(x, z, h, caixa);
      if (!enc) continue;
      [px, pz] = enc.pos; if (enc.giro !== null) giro = enc.giro;
      const sx = (caixa.max.x - caixa.min.x) / 2; const sz = (caixa.max.z - caixa.min.z) / 2; const r = enc.giro !== null ? 0 : Math.hypot(sx, sz) - Math.max(sx, sz);
      const ex = (enc.giro !== null && Math.abs(Math.sin(enc.giro)) > 0.5 ? sz : sx) + r; const ez = (enc.giro !== null && Math.abs(Math.sin(enc.giro)) > 0.5 ? sx : sz) + r;
      const ret = { x0: px - ex, x1: px + ex, z0: pz - ez, z1: pz + ez };
      if (ocupados.some((b) => ret.x0 < b.x1 + 0.15 && ret.x1 > b.x0 - 0.15 && ret.z0 < b.z1 + 0.15 && ret.z1 > b.z0 - 0.15)) continue;
      ocupados.push(ret);
    }
    if (ctx.lotes && assetParado(o)) fundirEstatico(o, { chave: `${asset}|det` });
    o.position.set(px, 0, pz); o.rotation.y = giro;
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
