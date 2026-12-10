// Galeria visual do catálogo: uma imagem por categoria com todos os objetos e seus nomes.
//   node tools/miniaturas.mjs                 → catalog/galeria/<categoria>.jpg + catalog/galeria.html
//   node tools/miniaturas.mjs animais natureza → só essas categorias
//   node tools/miniaturas.mjs fundos           → todos os cenários com um personagem no centro
// A IA pode abrir UMA imagem por categoria (barato) em vez de ler o código dos assets.

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SCENERY, CATEGORIES, PRESET_NAMES, PRESETS, CLIPS, makeScenery } from '../assets/index.js';
import { FUNDOS_NOMES } from '../engine/fundos.js';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const iT = argv.indexOf('--trabalhadores'); // PC com pouca memória: --trabalhadores 1 (repassado ao render)
const extraRender = iT >= 0 ? ['--trabalhadores', argv[iT + 1]] : [];
const pedidas = argv.filter((a, i) => !a.startsWith('--') && i !== iT + 1);
const cats = Object.keys(CATEGORIES).filter((c) => !pedidas.length || pedidas.includes(c));
const destino = path.join(raiz, 'catalog', 'galeria');
fs.mkdirSync(destino, { recursive: true });

function storyboard(ids) {
  return {
    versao: 5, creditos: false, qualidade: 'media', ambiente: { fundo: 'campo', decoracao: false, nuvens: false },
    cenas: ids.map((id) => ({
      dur: 1,
      objetos: [{ id: 'a', asset: id, pos: [0, 0], ...(SCENERY[id].category === 'pordentro' ? { dentro: [[0, 1]] } : {}) }], // V5: mostra o miolo
      textos: [{ texto: id, estilo: 'rodape', y: 0.8 }],
      camera: { tipo: 'enquadrar', alvo: 'a', plano: 'geral', angulo: 32, elevacao: 16, fov: 34, antiParede: false },
    })),
  };
}

const feitas = [];
const pastaObj = path.join(destino, 'itens');
fs.mkdirSync(pastaObj, { recursive: true });
// recorta cada quadro da folha (células de 270×480 com 4 px entre elas) em uma miniatura por item
function recortar(cat, ids, pre = '') {
  const folha = path.join(destino, `${cat}.jpg`);
  const cols = Math.min(6, ids.length);
  ids.forEach((id, k) => {
    const x = (k % cols) * 274; const y = Math.floor(k / cols) * 484;
    spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', folha, '-vf', `crop=270:480:${x}:${y},crop=270:440:0:40,scale=180:-2`, '-q:v', '5', path.join(pastaObj, `${pre}${id}.jpg`)]);
  });
}
const EXPRESSOES_PT = ['neutro', 'feliz', 'rindo', 'triste', 'bravo', 'surpreso', 'preocupado', 'pensativo', 'sonolento', 'nojo', 'assustado', 'empolgado', 'orgulhoso',
  'confuso', 'curioso', 'concentrado', 'duvida', 'aliviado', 'desconfiado', 'timido', 'entediado', 'determinado', 'chocado', 'envergonhado', 'maroto', 'cansado', 'apaixonado', 'chorando'];
const PREFIXO = { personagens: 'p_', fundos: 'f_', animacoes: 'a_', expressoes: 'e_' };
const extras = ['personagens', 'fundos', 'animacoes', 'expressoes'].filter((c) => !pedidas.length || pedidas.includes(c));
for (const cat of [...cats, ...extras]) {
  let sb;
  let ids;
  if (cat === 'fundos') {
    sb = { versao: 5, creditos: false, qualidade: 'media', contexto: false, diretor: false, detalhe: 0.5,
      cenas: (ids = FUNDOS_NOMES).map((f) => ({ dur: 1, ambiente: { fundo: f }, personagens: [{ id: 'p', preset: 'mundinho', pos: [0, 0], acoes: [{ clip: 'idle' }] }], textos: [{ texto: f, estilo: 'rodape', y: 0.8 }],
        camera: { tipo: 'fixa', pos: [4.5, 5.5, 15], olha: [0, 1.2, -1.5] } })) };
  } else if (cat === 'personagens') {
    sb = { versao: 5, creditos: false, qualidade: 'media', ambiente: { fundo: 'campo', decoracao: false, nuvens: false },
      cenas: (ids = PRESET_NAMES).map((p) => ({ dur: 1, personagens: [{ id: 'p', preset: p, acoes: [{ clip: 'idle' }] }], textos: [{ texto: p, estilo: 'rodape', y: 0.8 }], camera: { tipo: 'enquadrar', alvo: 'p', plano: 'geral', angulo: 20, elevacao: 8 } })) };
  } else if (cat === 'animacoes') {
    const segura = { selfie: 'celular', photo: 'camera_foto', drink: 'garrafa', read_book: 'livro', sit_read: 'livro', flip_pan: 'frigideira', mop: 'esfregao', use_tool: 'chave_inglesa', spray_water: 'mangueira', repair: 'chave_inglesa', scan_items: 'leitor', lay_brick: 'tijolo', plant: 'muda', hammer: 'hammer', dig: 'shovel' };
    sb = { versao: 5, creditos: false, qualidade: 'media', vida: false, contexto: false, diretor: false, detalhe: false, ambiente: { fundo: 'campo', decoracao: false, nuvens: false },
      cenas: (ids = Object.keys(CLIPS)).map((n) => ({ dur: 1, personagens: [{ id: 'p', preset: 'mundinho', overrides: { held: { R: segura[n] || 'none' } }, acoes: [{ clip: n, ...(n === 'emocao' ? { params: { emocao: 'confuso' } } : {}) }] }], textos: [{ texto: n, estilo: 'rodape', y: 0.82 }], camera: { tipo: 'enquadrar', alvo: 'p', plano: 'geral', angulo: 28, elevacao: 8 } })) };
  } else if (cat === 'expressoes') {
    sb = { versao: 5, creditos: false, qualidade: 'media', vida: false, contexto: false, diretor: false, detalhe: false, ambiente: { fundo: 'campo', decoracao: false, nuvens: false },
      cenas: (ids = EXPRESSOES_PT).map((e) => ({ dur: 1, personagens: [{ id: 'p', preset: 'mundinho', acoes: [{ clip: 'idle', expressao: e }] }], textos: [{ texto: e, estilo: 'rodape', y: 0.82 }], camera: { tipo: 'enquadrar', alvo: 'p', plano: 'close', angulo: 10, elevacao: 4 } })) };
  } else {
    ids = Object.keys(SCENERY).filter((id) => SCENERY[id].category === cat);
    if (!ids.length) continue;
    sb = storyboard(ids);
  }
  const proj = path.join('projects', '_miniaturas', cat);
  fs.mkdirSync(path.join(raiz, proj), { recursive: true });
  fs.writeFileSync(path.join(raiz, proj, 'storyboard.json'), JSON.stringify(sb));
  const r = spawnSync(process.execPath, [path.join(raiz, 'tools', 'render.mjs'), proj, '--folha', ...extraRender], { cwd: raiz, encoding: 'utf8' });
  if (r.status !== 0) { console.error(`${cat}: falhou\n${r.stderr || r.stdout}`); continue; }
  fs.copyFileSync(path.join(raiz, proj, 'render', 'folha.jpg'), path.join(destino, `${cat}.jpg`));
  recortar(cat, ids, PREFIXO[cat] || '');
  feitas.push(cat);
  console.log(`${cat}: ${sb.cenas.length} itens → catalog/galeria/${cat}.jpg`);
}
fs.rmSync(path.join(raiz, 'projects', '_miniaturas'), { recursive: true, force: true });

// página da galeria: um cartão por recurso (imagem, nome, categoria, descrição, animações, parâmetros, exemplo,
// compatibilidade PC/celular e custo), com busca e filtros. Os dados vêm de catalog/catalog.json (npm run catalog).
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cat = JSON.parse(fs.readFileSync(path.join(raiz, 'catalog', 'catalog.json'), 'utf8'));
const itensG = [
  ...cat.scenery.map((s) => ({ tipo: 'objeto', id: s.id, img: `${s.id}.jpg`, cat: CATEGORIES[s.category] || s.category, desc: s.description, v4: s.v4 || s.v5, v5: s.v5, custo: s.custo?.nivel, compat: s.custo?.compat,
    anim: [s.update && 'se mexe sozinho', s.setProgress && 'etapa 0..1', (s.wheels || s.anda) && 'anda/rodas ao mover'].filter(Boolean).join(' · '),
    params: Object.entries(s.params).slice(0, 5).map(([k, v]) => `${k}=${JSON.stringify(v.default)}`).join(' · '), vars: s.variants.join(', '),
    ex: JSON.stringify({ id: 'x', asset: s.id, pos: [0, 0] }), extra: `${s.custo?.malhas} malhas · ${s.custo?.triangulos} triângulos · ${s.custo?.desenhos} desenhos` })),
  ...cat.characters.map((c) => ({ tipo: 'personagem', id: c.id, img: `p_${c.id}.jpg`, cat: c.categoria, desc: c.role, v4: c.v4 || c.v5, v5: c.v5, custo: 'medio', compat: 'pc e celular',
    anim: `todas as ${cat.clips.length} animações`, params: [c.hat && `chapéu ${c.hat}`, `cabelo ${c.hair}`, Object.values(c.held).length && `na mão ${Object.values(c.held).join(', ')}`, c.acessorios?.length && c.acessorios.join(', ')].filter(Boolean).join(' · '),
    ex: JSON.stringify({ id: 'p', preset: c.id, acoes: [{ clip: 'talk' }] }) })),
  ...cat.fundos.map((f) => ({ tipo: 'cenário', id: f.id, img: `f_${f.id}.jpg`, cat: f.interno ? 'interior' : f.vivo ? 'mundo vivo' : 'fundo', desc: `Cenário ${f.id}${f.interno ? ' (interior, corte casa de bonecas)' : ''}${f.vivo ? ' com vida automática' : ''}.`, v5: f.v5, v4: f.v5 || f.id && ['centro', 'bairro', 'comunidade', 'rua_comercial', 'escola', 'universidade', 'aeroporto', 'estacao_trem', 'porto', 'plantacao', 'floresta_temperada', 'savana', 'fundo_rio', 'shopping', 'biblioteca', 'estacao_espacial', 'auditorio'].includes(f.id),
    custo: f.custo.nivel, compat: f.custo.compat, anim: f.vivo ? 'pessoas, carros e animais andando' : '', params: 'variacao, horario, clima, detalhe', ex: JSON.stringify({ ambiente: { fundo: f.id } }) })),
  ...cat.clips.map((c) => ({ tipo: 'animação', id: c.id, img: `a_${c.id}.jpg`, cat: c.grupo, desc: c.description, v4: c.v4 || c.v5, v5: c.v5, custo: 'baixo', compat: 'pc e celular', anim: `${c.loop ? 'repete' : 'uma vez (segura a pose)'} · ${c.durationS}s${c.metersPerSecond ? ` · anda a ${c.metersPerSecond} m/s` : ''}`,
    params: Object.entries(c.params).map(([k, v]) => `${k}=${JSON.stringify(v.default)}`).join(' · '), ex: JSON.stringify({ clip: c.id, de: '+0.5', ate: '-0.2' }) })),
  ...EXPRESSOES_PT.map((e, i) => ({ tipo: 'expressão', id: e, img: `e_${e}.jpg`, cat: i < 13 ? 'V3' : 'V4', desc: `Expressão "${e}" (rosto; combine com {"emocao": …} para o corpo).`, v4: i >= 13, custo: 'baixo', compat: 'pc e celular', anim: 'pisca e fala junto', params: '', ex: JSON.stringify({ clip: 'talk', expressao: e }) })),
];
const cartao = (x) => `<div class="c" data-t="${esc(x.tipo)}" data-c="${esc(x.cat)}" data-k="${esc(x.custo)}" data-v="${x.v4 ? 1 : 0}" data-b="${esc(`${x.id} ${x.cat} ${x.desc}`.toLowerCase())}"><img loading="lazy" src="galeria/itens/${esc(x.img)}" alt=""><div><b>${esc(x.id)}</b>${x.v5 ? ' <i>V5</i>' : x.v4 ? ' <i>V4</i>' : ''} <small>${esc(x.tipo)} · ${esc(x.cat)}</small><p>${esc(x.desc)}</p>${x.anim ? `<p class="a">▶ ${esc(x.anim)}</p>` : ''}${x.params ? `<p class="m">${esc(x.params)}</p>` : ''}${x.vars ? `<p class="m">variantes: ${esc(x.vars)}</p>` : ''}<p class="m">💻📱 ${esc(x.compat)} · custo <b class="k${esc(x.custo)}">${esc(x.custo)}</b>${x.extra ? ` · ${esc(x.extra)}` : ''}</p><pre>${esc(x.ex)}</pre></div></div>`;
const opc = (l) => [...new Set(l)].sort().map((v) => `<option>${esc(v)}</option>`).join('');
fs.writeFileSync(path.join(raiz, 'catalog', 'galeria.html'), `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Galeria MundoModelado</title>
<style>:root{color-scheme:dark}body{margin:0;font:14px system-ui,sans-serif;background:#14161a;color:#eee}header{padding:10px 12px;background:#1d2026;position:sticky;top:0;z-index:2;display:grid;grid-template-columns:minmax(0,1fr);gap:8px}h1{font-size:16px;margin:0}.f{display:flex;flex-wrap:wrap;gap:6px}select,input{padding:9px;border-radius:10px;border:1px solid #333;background:#0f1114;color:#eee;font:inherit;min-height:40px}select{flex:1 1 130px;min-width:0;max-width:100%}input[type=search]{flex:1 1 220px}label{display:flex;align-items:center;gap:6px}main{padding:10px 12px}.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,320px),1fr));gap:10px}.c{display:flex;gap:10px;background:#1e2127;border-radius:12px;padding:8px}.c img{width:90px;height:200px;object-fit:cover;border-radius:8px;flex:none;background:#000}.c p{margin:4px 0;color:#ccc}.c small{color:#999}.c i{color:#14161a;background:#ffd60a;border-radius:6px;padding:0 5px;font-style:normal;font-size:11px}.a{color:#4fc3f7!important}.m{font-size:12px;color:#aaa!important}.kbaixo{color:#81c784}.kmedio{color:#ffd54f}.kalto{color:#ef9a9a}pre{white-space:pre-wrap;word-break:break-all;background:#0f1114;padding:6px;border-radius:6px;font-size:11px;margin:4px 0 0}#n{color:#999}</style>
<header><h1>Galeria do MundoModelado V5 <span id="n"></span></h1><div class="f"><input id="q" type="search" placeholder="buscar (ex.: coração, semáforo, pastar, aeroporto)…">
<select id="ft"><option value="">tudo</option>${opc(itensG.map((x) => x.tipo))}</select><select id="fc"><option value="">todas as categorias</option>${opc(itensG.map((x) => x.cat))}</select>
<select id="fk"><option value="">qualquer custo</option><option>baixo</option><option>medio</option><option>alto</option></select><label><input type="checkbox" id="fv"> só novidades V4/V5</label> <a href="sons/index.html" style="color:#ffd60a;align-self:center">sons</a></div></header>
<main><div class="g" id="g">${itensG.map(cartao).join('')}</div></main>
<script>const els=[...document.querySelectorAll('.c')];const n=document.getElementById('n');function f(){const t=q.value.toLowerCase(),a=ft.value,c=fc.value,k=fk.value,v=fv.checked;let m=0;for(const e of els){const ok=(!t||e.dataset.b.includes(t))&&(!a||e.dataset.t===a)&&(!c||e.dataset.c===c)&&(!k||e.dataset.k===k)&&(!v||e.dataset.v==='1');e.style.display=ok?'':'none';if(ok)m++}n.textContent='('+m+' de '+els.length+')'}for(const x of [q,ft,fc,fk,fv])x.oninput=f;f();</script>`);
console.log(`Galeria: catalog/galeria.html (${itensG.length} cartões: ${cat.scenery.length} objetos, ${cat.characters.length} personagens, ${cat.fundos.length} cenários, ${cat.clips.length} animações, ${EXPRESSOES_PT.length} expressões).`);
