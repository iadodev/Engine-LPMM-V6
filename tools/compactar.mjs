// Deixa o storyboard curto SEM mudar o vídeo (no fim confere que a expansão dá exatamente as mesmas cenas):
//   node tools/compactar.mjs projects/<nome>                → mostra quanto economiza e as dicas
//   node tools/compactar.mjs projects/<nome> --v5           → usa os atalhos da V5 (passa para "versao": 5)
//   ... --gravar                                            → grava (o original fica em storyboard.original.json)
// Sempre: itens repetidos em muitas cenas → "mundo"; tempos explícitos das cenas → "dur" e tempos internos relativos ("+1.2").
// V5: objetos/personagens numerados (casa_1, casa_2...) que formam grade/fileira → "gerar"; etiquetas de cada membro →
//     "rotulos" (lista longa vai para um .txt); "nota" igual à fala sai; cena com a frase seguinte perde "frases";
//     formato compacto (1 item por linha, 1 cena por linha).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { prepararStoryboard } from '../engine/padroes.js';
import { expandirV5 } from '../engine/geradores.js';
import { formatarCompacto } from './formato.mjs';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const projeto = args.find((a) => !a.startsWith('--'));
if (!projeto) { console.error('Uso: node tools/compactar.mjs projects/<nome> [--v5] [--gravar]'); process.exit(1); }
const pasta = path.join(raiz, projeto);
const arq = path.join(pasta, 'storyboard.json');
const lerJSON = (a, p) => { try { return JSON.parse(fs.readFileSync(a, 'utf8')); } catch { return p; } };
const orig = lerJSON(arq, null);
if (!orig) { console.error(`Não li ${projeto}/storyboard.json.`); process.exit(1); }
const frases = lerJSON(path.join(pasta, 'frases.json'), []);
const palavras = lerJSON(path.join(pasta, orig.palavras || 'palavras.json'), []);
const canal = orig.creditos === false ? null : lerJSON(path.join(raiz, 'config', 'canal.json'), null);
const novosArquivos = {}; // .txt criados pela compactação (só gravados com --gravar)
const lerArquivo = (n) => novosArquivos[n] ?? fs.readFileSync(path.join(pasta, n), 'utf8');
const v5 = args.includes('--v5') || orig.versao >= 5;
const sb = JSON.parse(JSON.stringify(orig));
const cenas = (sb.cenas ||= []);
const k = (x) => JSON.stringify(x);
const num = (x) => typeof x === 'number' && Number.isFinite(x);
const canon = (v) => (Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((c) => [c, canon(v[c])])) : typeof v === 'number' ? +v.toFixed(3) : v);
const dicas = [];

// 1) mundo: itens idênticos presentes em ≥ 40% das cenas (o "mundo" que já existe é mantido)
sb.mundo ||= {};
for (const parte of ['objetos', 'personagens']) {
  const contagem = new Map();
  for (const c of cenas) for (const x of c[parte] || []) if (!x.gerar) contagem.set(k(x), (contagem.get(k(x)) || 0) + 1);
  for (const [chave, n] of contagem) {
    if (n < Math.max(2, cenas.length * 0.4)) continue;
    const item = JSON.parse(chave);
    if (!item.id || (sb.mundo[parte] || []).some((x) => x.id === item.id)) continue;
    const temOutraVersao = cenas.some((c) => (c[parte] || []).some((x) => x.id === item.id && k(x) !== chave));
    if (temOutraVersao) continue;
    (sb.mundo[parte] ||= []).push(item);
    for (const c of cenas) {
      const lista = c[parte] || [];
      const i = lista.findIndex((x) => k(x) === chave);
      if (i >= 0) lista.splice(i, 1);
      else if (c.mundo !== false) (c.oculta ||= []).push(item.id);
      if (c[parte] && !c[parte].length) delete c[parte];
    }
  }
}
if (!Object.keys(sb.mundo).length) delete sb.mundo;

// 2) cenas com início e fim explícitos → "dur"; tempos internos → relativos ao início da cena
const TEMPO = new Set(['de', 'ate', 'em', 'aparece', 'some']);
const rel = (v, ini) => (typeof v === 'number' ? `+${+(v - ini).toFixed(3)}` : v);
function relativos(no, ini, chave = '') {
  if (Array.isArray(no)) {
    if (['etapa'].includes(chave) && Array.isArray(no[0])) { for (const kf of no) kf[0] = rel(kf[0], ini); return; }
    for (const x of no) relativos(x, ini);
    return;
  }
  if (no && typeof no === 'object') for (const [c, v] of Object.entries(no)) { if (TEMPO.has(c) && typeof v === 'number') no[c] = rel(v, ini); else if (c !== 'camera') relativos(v, ini, c); }
}
if (cenas.length && cenas.every((c) => num(c.inicio) && num(c.fim))) {
  for (const c of cenas) {
    const ini = c.inicio;
    for (const parte of ['objetos', 'personagens', 'fluxos', 'rastros', 'textos', 'elementos', 'efeitos']) if (c[parte]) relativos(c[parte], ini);
    c.dur = +(c.fim - c.inicio).toFixed(3);
    delete c.inicio; delete c.fim;
  }
  const d = sb.duracao ?? orig.duracao;
  delete sb.duracao;
  if (d !== undefined) { sb.duracao = d; cenas[cenas.length - 1].fim = d; delete cenas[cenas.length - 1].dur; }
}

// 3) V5: grades e fileiras numeradas → "gerar" (só se o gerador reproduz cada item exatamente)
const ciclo = (l) => { for (let p = 1; p <= l.length; p++) if (l.every((x, i) => k(x) === k(l[i % p]))) return l.slice(0, p); return l; };
const progressao = (l) => (l.length > 2 && l.every(num) && l.every((x, i) => i < 2 || Math.abs(x - l[i - 1] - (l[1] - l[0])) < 1e-9) ? { de: l[0], passo: +(l[1] - l[0]).toFixed(6) } : null);
const expandirSo = (parte, spec) => { const t = { versao: 5, mundo: { [parte]: [JSON.parse(k(spec))] }, cenas: [] }; expandirV5(t, {}); return t.mundo[parte]; };
const mesmo = (a, b) => k(canon(a)) === k(canon(b));

function ajustarGerador(os, nome, pre, parte) {
  const base = { nome };
  if (pre !== `${nome}_`) base.ids = `${pre}{n}`;
  const variar = {};
  let giros = null;
  for (const c of new Set(os.flatMap((o) => Object.keys(o)))) {
    if (c === 'id' || c === 'pos') continue;
    const vals = os.map((o) => o[c]);
    if (vals.some((v) => v === undefined)) return null;
    if (vals.every((v) => k(v) === k(vals[0]))) { base[c] = vals[0]; continue; }
    if (c === 'giro') { giros = vals; continue; }
    if (c === 'asset' || c === 'preset') { base[`${c}s`] = ciclo(vals); continue; }
    variar[c] = progressao(vals) || ciclo(vals);
  }
  if (os.every((o) => o.preset === 'pessoa')) { // a semente das pessoas geradas já anda de 7 em 7 a partir de "semente" (100)
    const s = variar.semente || (base.semente !== undefined ? null : undefined);
    if (s?.passo === 7) { delete variar.semente; if (s.de !== 100) base.semente = s.de; } else if (base.semente !== undefined) { variar.semente = [base.semente]; delete base.semente; }
  }
  if (Object.keys(variar).length) base.variar = variar;
  const P = os.map((o) => o.pos);
  if (P.some((p) => !Array.isArray(p) || p.length !== 2)) return null;
  const sub = (a, b) => [+(a[0] - b[0]).toFixed(6), +(a[1] - b[1]).toFixed(6)];
  const formas = [];
  if (P.length >= 3) {
    const d1 = sub(P[1], P[0]); const d2 = sub(P[2], P[1]);
    if (k(d1) === k(d2)) formas.push({ gerar: 'fileira', origem: P[0], passo: d1 });
    else { const passo = sub(P[2], P[0]).map((x) => +(x / 2).toFixed(6)); formas.push({ gerar: 'fileira', origem: P[0], passo, zigue: sub(d1, passo) }); }
  }
  for (let L = 2; L <= 6 && P.length >= L * 2; L++) formas.push({ gerar: 'grade', linhas: L, origem: P[0], passo: [+(P[L][0] - P[0][0]).toFixed(6), +(P[1][1] - P[0][1]).toFixed(6)] });
  const giroOpc = giros ? [{ virar: 'rua' }, { variar: { ...variar, giro: ciclo(giros) } }] : [{}];
  let melhor = null;
  for (const f of formas) for (const g of giroOpc) {
    const { gerar, ...resto } = f;
    const spec = { gerar, ...base, n: os.length, ...resto, ...g };
    if (spec.variar && !Object.keys(spec.variar).length) delete spec.variar;
    try { if (mesmo(expandirSo(parte, spec), os) && (!melhor || k(spec).length < k(melhor).length)) melhor = spec; } catch { /* forma não serve */ }
  }
  return melhor;
}

const grupos = new Map(); // nome → ids (dos geradores criados aqui)
function geradores(lista, parte, onde) {
  const por = new Map();
  for (const o of lista) { const m = /^(.*?[^\d])(\d+)$/.exec(o.id || ''); if (m && !o.gerar && o.pos) { const g = por.get(m[1]) || []; g.push({ o, n: +m[2] }); por.set(m[1], g); } }
  let saida = lista;
  for (const [pre, g] of por) {
    if (g.length < 6) continue;
    g.sort((a, b) => a.n - b.n);
    if (g.some((x, i) => x.n !== i + 1)) continue;
    const nome = pre.replace(/_$/, '') || 'grupo';
    const os = g.map((x) => x.o);
    const spec = ajustarGerador(os, nome, pre, parte);
    if (!spec) continue;
    dicas.push(`${onde}: ${os.length} ${parte} ${os[0].id}…${os[os.length - 1].id} parecem uma ${spec.gerar} → use "gerar"`);
    if (!v5) continue;
    const ids = new Set(os.map((o) => o.id));
    const i0 = saida.findIndex((o) => ids.has(o.id));
    saida = saida.filter((o, i) => i === i0 || !ids.has(o.id));
    saida[i0] = spec;
    grupos.set(nome, os.map((o) => o.id));
    for (const o of os) posBase.set(o.id, o.pos);
  }
  return saida;
}
const posBase = new Map();

// o grupo inteiro anda junto na cena (mesmo tempo, mesmo deslocamento, ou alternando o sentido) → "grupos"
function movimentosDeGrupo(c, onde) {
  for (const [nome, ids] of grupos) {
    for (const parte of ['objetos', 'personagens']) {
      const its = ids.map((id) => (c[parte] || []).find((x) => x.id === id));
      if (its.some((x) => !x || Object.keys(x).some((q) => q !== 'id' && q !== 'movimentos') || x.movimentos?.length !== 1)) continue;
      const m0 = its[0].movimentos[0];
      if (its.some((x) => { const m = x.movimentos[0]; return Object.keys(m).some((q) => !['de', 'ate', 'para'].includes(q)) || k(m.de) !== k(m0.de) || k(m.ate) !== k(m0.ate) || m.para?.length !== 2; })) continue;
      const d = (x) => { const p = posBase.get(x.id); return [+(x.movimentos[0].para[0] - p[0]).toFixed(6), +(x.movimentos[0].para[1] - p[1]).toFixed(6)]; };
      const d0 = d(its[0]);
      const alterna = its.some((x) => k(d(x)) !== k(d0));
      if (its.some((x, i) => k(d(x)) !== k(i % 2 && alterna ? d0.map((v) => +(-v).toFixed(6) || 0) : d0))) continue;
      const g = { grupo: nome, andar: d0[1] === 0 ? d0[0] : d0 };
      if (alterna) g.alternar = true;
      if (m0.de !== undefined && m0.de !== '+0') g.de = m0.de;
      if (m0.ate !== undefined) g.ate = m0.ate;
      dicas.push(`${onde}: ${ids.length} ${parte} de "${nome}" andam juntos → use "grupos"`);
      if (!v5) continue;
      const fora = new Set(its);
      c[parte] = c[parte].filter((x) => !fora.has(x));
      if (!c[parte].length) delete c[parte];
      (c.grupos ||= []).push(g);
    }
  }
}

// etiquetas de cada membro de um grupo → um "rotulos" (lista longa vai para um arquivo .txt)
function rotulos(es, onde) {
  let saida = es;
  for (const [nome, ids] of grupos) {
    const daqui = saida.filter((e) => e && ids.includes(e.ancora) && e.id && e.texto !== undefined);
    if (daqui.length < 4) continue;
    const pre = daqui[0].id.slice(0, daqui[0].id.length - daqui[0].ancora.length);
    const resto = (e) => { const r = { ...e }; delete r.id; delete r.texto; delete r.ancora; return k(canon(r)); };
    if (!daqui.every((e) => e.id === pre + e.ancora && resto(e) === resto(daqui[0]))) continue;
    const r = JSON.parse(resto(daqui[0]));
    if (r.estilo === 'placa') delete r.estilo;
    if (r.face === 'frente') delete r.face;
    const textos = ids.map((id) => daqui.find((e) => e.ancora === id)?.texto ?? '');
    const spec = { rotulos: nome, textos, ...(pre !== 'tag_' ? { ids: `${pre}{id}` } : {}), ...r };
    // confere sozinho: as etiquetas expandidas têm que ser as originais
    if (!mesmo(rotulosExpandidos(spec, ids), daqui.sort((a, b) => ids.indexOf(a.ancora) - ids.indexOf(b.ancora)))) continue;
    dicas.push(`${onde}: ${daqui.length} etiquetas de "${nome}" → use "rotulos"`);
    if (!v5) continue;
    if (textos.length > 30) {
      let n = `rotulos-${nome}.txt`;
      for (let j = 2; fs.existsSync(path.join(pasta, n)) || novosArquivos[n]; j++) n = `rotulos-${nome}-${j}.txt`;
      novosArquivos[n] = `${textos.join('\n')}\n`;
      spec.textos = `arquivo:${n}`;
    }
    const ok = new Set(daqui);
    const i0 = saida.findIndex((e) => ok.has(e));
    saida = saida.filter((e, i) => i === i0 || !ok.has(e));
    saida[i0] = spec;
  }
  return saida;
}
function rotulosExpandidos(spec, ids) {
  // o nome do grupo ainda não existe aqui: usa a própria lista de ids
  const t = { versao: 5, mundo: { objetos: ids.map((id) => ({ id })), escritas: [{ ...spec, rotulos: ids }] }, cenas: [] };
  expandirV5(t, {});
  return t.mundo.escritas;
}

if (sb.mundo) {
  for (const parte of ['objetos', 'personagens']) if (sb.mundo[parte]) sb.mundo[parte] = geradores(sb.mundo[parte], parte, 'mundo');
  if (sb.mundo.escritas) sb.mundo.escritas = rotulos(sb.mundo.escritas, 'mundo');
}
cenas.forEach((c, i) => { for (const parte of ['objetos', 'personagens']) if (c[parte]) c[parte] = geradores(c[parte], parte, `cena ${i + 1}`); });
cenas.forEach((c, i) => movimentosDeGrupo(c, `cena ${i + 1}`));

// 4) V5: "nota" igual à fala e "frases" que só repetem a sequência saem (cena sem tempo pega a próxima frase)
if (v5) {
  sb.versao = 5;
  let ult = 0;
  for (const c of cenas) {
    const ns = [].concat(c.frases ?? c.frase ?? []);
    const fala = ns.map((n) => (frases.find((f) => f.n === n) || frases[n - 1])?.texto).join(' ').trim();
    if (typeof c.nota === 'string' && fala && c.nota.trim() === fala) delete c.nota;
    if (ns.length === 1 && ns[0] === ult + 1 && !num(c.inicio) && !num(c.fim) && !num(c.dur) && c.frase === undefined) delete c.frases;
    if (ns.length) ult = Math.max(...ns.filter(num));
  }
}
sb.versao ??= orig.versao ?? 1;

// 5) confere: expandir o curto tem que dar as mesmas cenas do original ("nota" e a ordem dos itens não mudam o vídeo)
const norm = (s) => {
  const x = prepararStoryboard(s, { frases, palavras, canal, lerArquivo }).sb;
  return x.cenas.map((c) => {
    const o = { ...c };
    for (const p of ['objetos', 'personagens', 'escritas']) if (o[p]) o[p] = [...o[p]].sort((a, b) => String(a.id).localeCompare(String(b.id)));
    for (const d of ['oculta', 'dur', 'mundo', 'nota', 'frase', 'frases']) delete o[d];
    return o;
  });
};
let igual = false;
try { igual = k(canon(norm(orig))) === k(canon(norm(sb))); } catch (e) { console.log(`Não consegui expandir: ${e.message}`); }
const texto = v5 ? formatarCompacto(sb) : JSON.stringify(sb, null, 1);
const tamA = fs.statSync(arq).size;
const tamB = Buffer.byteLength(texto);
const extra = Object.values(novosArquivos).reduce((s, t) => s + Buffer.byteLength(t), 0);
console.log(`${projeto}: ${tamA} → ${tamB} bytes (${Math.round((1 - tamB / tamA) * 100)}% menor${extra ? ` + ${extra} bytes em ${Object.keys(novosArquivos).join(', ')}` : ''}) · vídeo idêntico: ${igual ? 'sim' : 'NÃO'}`);
for (const d of dicas.slice(0, 8)) console.log(`  dica: ${d}`);
if (dicas.length > 8) console.log(`  ... e mais ${dicas.length - 8} dicas`);
if (!v5 && dicas.some((d) => d.includes('"gerar"'))) console.log('  → com --v5 a compactação usa "gerar" e "rotulos" sozinha.');
if (!igual) { console.log('Não gravei: a conversão mudaria o vídeo.'); process.exit(1); }
if (args.includes('--gravar')) {
  fs.writeFileSync(path.join(pasta, 'storyboard.original.json'), fs.readFileSync(arq));
  for (const [n, t] of Object.entries(novosArquivos)) fs.writeFileSync(path.join(pasta, n), t);
  fs.writeFileSync(arq, texto);
  console.log('Gravado (o original ficou em storyboard.original.json).');
}
