// Consulta o catálogo SEM ler arquivos grandes (economiza tokens).
//   npm run catalogo -- buscar coração        → objetos/personagens/animações/receitas/cenários que combinam (1 linha cada)
//   npm run catalogo -- ver vulcao            → detalhes de um item: tamanho, params, variantes, custo, compatibilidade
//   npm run catalogo -- lista animais         → nomes de uma categoria
//   npm run catalogo -- lista personagens saude | lista animacoes interacoes | lista pecas | lista expressoes | lista cenarios

import * as THREE from 'three';
import {
  SCENERY, CATEGORIES, PRESETS, CLIPS, EXPRESSIONS, makeScenery, sceneryBox, PRESET_CATEGORIAS, HAIR_STYLES, HAT_TYPES, HELD_ITEMS,
  TOP_TYPES, SHOE_TYPES, ACCESSORIES, PROFISSOES_NOMES, CONTEXTOS_NOMES,
} from '../assets/index.js';
import { RECEITAS } from '../engine/receitas.js';
import { MATERIAIS } from '../engine/fluxos.js';
import { FUNDOS_NOMES, FUNDOS_V4_NOMES, FUNDOS_V5_NOMES, FUNDOS_V7_NOMES, INTERNOS } from '../engine/fundos.js';
import { PERFIS } from '../engine/desempenho.js';

const [cmd, ...resto] = process.argv.slice(2);
const termo = resto.join(' ').trim();
const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const curto = (s, n = 110) => { const x = String(s || '').split(/\.\s/)[0].replace(/\.$/, ''); return x.length > n ? `${x.slice(0, n - 1)}…` : x; };
const GRUPOS_CLIP = () => [...new Set(Object.values(CLIPS).map((c) => c.grupo || 'v3'))];
function custo(obj) {
  let malhas = 0; let tris = 0;
  obj.traverse((o) => { if (o.isMesh && o.visible) { malhas++; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
  const nivel = tris > 20000 || malhas > 120 ? 'alto' : tris > 4000 || malhas > 30 ? 'médio' : 'baixo';
  return `custo ${nivel} (${malhas} malhas, ${Math.round(tris)} triângulos) · ${nivel === 'alto' ? 'PC; no celular use poucas cópias' : 'PC e celular'}`;
}

function itens() {
  return [
    ...Object.entries(SCENERY).map(([id, d]) => ({ tipo: 'objeto', id, cat: d.category, texto: `${id} ${d.label || ''} ${d.description} ${CATEGORIES[d.category] || ''} ${d.familia || ''}`, desc: d.description })),
    ...Object.entries(PRESETS).map(([id, p]) => ({ tipo: 'personagem', id, texto: `${id} ${p.role} ${p.categoria || ''}`, desc: p.role })),
    ...Object.entries(CLIPS).map(([id, c]) => ({ tipo: 'animação', id, texto: `${id} ${c.description} ${c.grupo || ''}`, desc: c.description })),
    ...Object.entries(RECEITAS).map(([id, r]) => ({ tipo: 'receita', id, texto: `${id} ${r.tema} ${r.descricao}`, desc: r.descricao })),
    ...FUNDOS_NOMES.map((id) => ({ tipo: 'cenário', id, texto: `${id} cenario fundo ${INTERNOS.has(id) ? 'interior' : ''}`, desc: `cenário${FUNDOS_V7_NOMES.includes(id) ? ' (V7)' : FUNDOS_V5_NOMES.includes(id) ? ' (V5)' : FUNDOS_V4_NOMES.includes(id) ? ' (V4)' : ''}${INTERNOS.has(id) ? ', interior' : ''}: {"ambiente": {"fundo": "${id}"}}` })),
    ...Object.keys(MATERIAIS).map((id) => ({ tipo: 'fluxo', id, texto: id, desc: 'material de partícula (fluxos)' })),
  ];
}

if (cmd === 'buscar' && termo) {
  const ps = norm(termo).split(/\s+/);
  const achados = itens().map((x) => {
    const t = norm(x.texto);
    const pontos = ps.reduce((s, p) => s + (norm(x.id).includes(p) ? 3 : 0) + (t.includes(p) ? 1 : 0), 0);
    return { ...x, pontos };
  }).filter((x) => x.pontos > 0).sort((a, b) => b.pontos - a.pontos).slice(0, 15);
  if (!achados.length) console.log(`Nada com "${termo}". Tente outra palavra, ou componha com "forma", "tubo" e fluxos.`);
  for (const x of achados) console.log(`${x.tipo.padEnd(10)} ${x.id}: ${curto(x.desc)}`);
} else if (cmd === 'ver' && termo) {
  if (SCENERY[termo]) {
    const d = SCENERY[termo];
    const o = makeScenery(termo);
    const s = sceneryBox(o).getSize(new THREE.Vector3());
    console.log(`objeto ${termo} (${CATEGORIES[d.category]}${d.familia ? `, família ${d.familia} da V5` : ''}) ~${s.x.toFixed(2)}×${s.z.toFixed(2)}×${s.y.toFixed(2)} m (larg×prof×alt)`);
    console.log(d.description);
    for (const [k, [v, desc]] of Object.entries(d.params || {})) console.log(`  ${k} = ${JSON.stringify(v)}  ${desc}`);
    if (Object.keys(d.variants || {}).length) console.log(`  variantes: ${Object.keys(d.variants).join(', ')}`);
    const f = [o.userData.setProgress && 'etapa/progress', o.userData.update && 'se mexe sozinho', o.userData.andar && 'anda ao mover'].filter(Boolean);
    let rodas = false; o.traverse((m) => { if (m.userData.wheelRadius) rodas = true; });
    if (rodas) f.push('rodas giram ao mover');
    if (f.length) console.log(`  ${f.join(' · ')}`);
    console.log(`  ${custo(o)}`);
    if (d.partes) {
      console.log(`  partes: ${d.partes.map((p) => `${p.nome} (${p.camada})`).join(', ')}`);
      console.log(`  roteiro: ${d.roteiro.join(' → ')} · fluxos: ${Object.keys(d.fluxos || {}).join(', ') || 'nenhum'} · ciclo ${d.periodo || 4} s`);
      console.log(`  uso: {"receita": "por_dentro", "asset": "${termo}"} (npm run ajuda -- por_dentro)`);
    } else console.log(`  uso: {"id": "x", "asset": "${termo}", "pos": [0, 0]}`);
  } else if (PRESETS[termo]) {
    const p = PRESETS[termo];
    console.log(`personagem ${termo} (${p.categoria || 'outros'}): ${p.role}`);
    console.log(`  chapéu: ${p.config.hat?.type || 'nenhum'} · na mão: ${Object.values(p.config.held || {}).join(', ') || 'nada'} · roupa: ${p.config.top?.type || 'camiseta'} · acessórios: ${(p.config.acessorios || []).map((a) => a.tipo || a).join(', ') || '—'} · altura ~${(1.72 * (p.config.height || 1)).toFixed(2)} m`);
    console.log(`  uso: {"id": "p", "preset": "${termo}", "acoes": [{"clip": "talk"}]} · custo médio · PC e celular`);
  } else if (CLIPS[termo]) {
    const c = CLIPS[termo];
    console.log(`animação ${termo} (${c.loop ? 'loop' : 'segura a pose'}, ${c.duration}s${c.grupo ? `, ${c.grupo}` : ''}): ${c.description}`);
    for (const [k, v] of Object.entries(c.params || {})) console.log(`  ${k} = ${JSON.stringify(v.default)}  ${v.description}`);
    if (c.metersPerSecond) console.log(`  anda a ${c.metersPerSecond} m/s (use em "movimentos" com "clip")`);
    if (termo === 'emocao') console.log(`  emoções: ${c.posturas.join(', ')}  ·  uso: {"emocao": "confuso"} ou {"clip": "talk", "emocao": "curioso"}`);
    else console.log(`  uso: {"clip": "${termo}", "de": "+0.5", "ate": "-0.2"}`);
  } else if (RECEITAS[termo]) {
    const r = RECEITAS[termo];
    console.log(`receita ${termo} (${r.tema}): ${r.descricao}`);
    for (const [k, [v, desc]] of Object.entries(r.params || {})) console.log(`  ${k} = ${JSON.stringify(v)}  ${desc}`);
    console.log(`  uso: "receitas": [{ "receita": "${termo}"${Object.keys(r.params || {}).length ? `, "${Object.keys(r.params)[0]}": ...` : ''} }]`);
  } else if (FUNDOS_NOMES.includes(termo)) {
    console.log(`cenário ${termo}${FUNDOS_V7_NOMES.includes(termo) ? ' (V7: use "versao": 7)' : FUNDOS_V5_NOMES.includes(termo) ? ' (V5: use "versao": 5)' : FUNDOS_V4_NOMES.includes(termo) ? ' (V4: use "versao": 4)' : ''}${INTERNOS.has(termo) ? ' · interior (corte casa de bonecas)' : ''}`);
    console.log(`  uso: "ambiente": {"fundo": "${termo}", "variacao": 0}  · vida automática, detalhe e horário funcionam aqui`);
  } else if (termo === 'expressoes') console.log(Object.keys(EXPRESSIONS).join(', '));
  else if (termo === 'perfis') for (const [k, p] of Object.entries(PERFIS)) console.log(`${k}: qualidade ${p.qualidade}, sombra ${p.sombraMapa}, partículas ×${p.particulas}, vida ×${p.vida}, detalhe ×${p.detalhe}${p.profundidade ? ', profundidade de campo' : ''}`);
  else console.log(`"${termo}" não existe. Use: npm run catalogo -- buscar ${termo}`);
} else if (cmd === 'lista') {
  const [a, b] = termo.split(/\s+/);
  if (a === 'personagens') {
    if (!b) console.log(`Categorias: ${PRESET_CATEGORIAS.join(', ')}\n${Object.keys(PRESETS).join(', ')}`);
    else console.log(Object.entries(PRESETS).filter(([, p]) => (p.categoria || 'outros') === b).map(([id, p]) => `${id}: ${curto(p.role, 80)}`).join('\n') || `Categorias: ${PRESET_CATEGORIAS.join(', ')}`);
  } else if (a === 'animacoes') {
    if (!b) console.log(`Grupos: ${GRUPOS_CLIP().join(', ')}\n${Object.keys(CLIPS).join(', ')}`);
    else console.log(Object.entries(CLIPS).filter(([, c]) => (c.grupo || 'v3') === b).map(([id, c]) => `${id}: ${curto(c.description, 80)}`).join('\n') || `Grupos: ${GRUPOS_CLIP().join(', ')}`);
  } else if (a === 'pecas') {
    console.log(`cabelos (hair.style): ${HAIR_STYLES.join(', ')}\nchapéus (hat.type): ${HAT_TYPES.join(', ')}\nroupa (top.type): ${TOP_TYPES.join(', ')} · top.detail (cor) · top.tie (gravata)\nbaixo (bottom.type): pants, shorts, skirt, saia_longa\ncalçado (calcado): ${SHOE_TYPES.join(', ')}\nacessórios (acessorios): ${ACCESSORIES.join(', ')}\nna mão (held.R / held.L): ${HELD_ITEMS.filter((h) => h !== 'none').join(', ')}\npessoa: profissao ${PROFISSOES_NOMES.join(', ')} · contexto ${CONTEXTOS_NOMES.join(', ')}`);
  } else if (a === 'expressoes') console.log(Object.keys(EXPRESSIONS).join(', '));
  else if (a === 'cenarios') console.log(FUNDOS_NOMES.map((f) => `${f}${FUNDOS_V7_NOMES.includes(f) ? ' (V7)' : FUNDOS_V5_NOMES.includes(f) ? ' (V5)' : FUNDOS_V4_NOMES.includes(f) ? ' (V4)' : ''}${INTERNOS.has(f) ? ' [interior]' : ''}`).join(', '));
  else if (a === 'familias') { const fams = [...new Set(Object.values(SCENERY).map((d) => d.familia).filter(Boolean))]; if (!b) console.log(fams.map((f) => `${f} (${Object.values(SCENERY).filter((d) => d.familia === f).length})`).join(', ')); else console.log(Object.keys(SCENERY).filter((id) => SCENERY[id].familia === b).join(', ') || `Famílias: ${fams.join(', ')}`); }
  else if (a === 'receitas') for (const [id, r] of Object.entries(RECEITAS)) console.log(`${id}: ${curto(r.descricao, 90)}`);
  else {
    const cat = Object.keys(CATEGORIES).find((c) => norm(c) === norm(termo) || norm(CATEGORIES[c]).includes(norm(termo)));
    if (!cat) console.log(`Categorias: ${Object.keys(CATEGORIES).join(', ')}, personagens, animacoes, pecas, expressoes, cenarios, receitas`);
    else console.log(Object.keys(SCENERY).filter((id) => SCENERY[id].category === cat).join(', '));
  }
} else {
  console.log('Uso: npm run catalogo -- buscar <palavra> | ver <nome|perfis|expressoes> | lista <categoria|personagens [cat]|animacoes [grupo]|pecas|expressoes|cenarios|receitas|familias [familia]>');
}
