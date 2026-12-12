// Conta os recursos do kit direto do código (não de documentação) e compara com a lista da V3 (catalog/v3_ids.json).
//   node tools/contar.mjs           → tabela no terminal
//   node tools/contar.mjs --json    → JSON (usado no relatório)

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SCENERY, CATEGORIES, PRESETS, CLIPS, EXPRESSIONS, HELD_ITEMS, HAT_TYPES } from '../assets/index.js';
import { PRESETS_V5 } from '../assets/characters/presets_v5.js';
import { FUNDOS_NOMES, FUNDOS_V4_NOMES, FUNDOS_V5_NOMES, FUNDOS_V7_NOMES } from '../engine/fundos.js';
import { ESPECIES_NOMES, ESPECIES_V4 } from '../engine/vegetacao.js';
import { RECEITAS } from '../engine/receitas.js';
import { PROFISSOES_NOMES, CONTEXTOS_NOMES } from '../assets/characters/presets_v4.js';
import { TOP_TYPES, SHOE_TYPES, ACCESSORIES, HAIR_STYLES_V4, HAT_TYPES_V4 } from '../assets/characters/parts_v4.js';
import { PERFIS_NOMES } from '../engine/desempenho.js';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const v3 = JSON.parse(fs.readFileSync(path.join(raiz, 'catalog', 'v3_ids.json'), 'utf8'));
const novos = (todos, antigos) => todos.filter((x) => !antigos.includes(x)).length;
// V5: item novo só conta se aprovado em catalog/aprovacao.json (tools/aprovar.mjs); sem o arquivo, fica pendente.
const iAp = process.argv.indexOf('--aprovacao');
const arqAprovacao = iAp >= 0 ? path.resolve(process.argv[iAp + 1]) : path.join(raiz, 'catalog', 'aprovacao.json');
const aprovacao = (() => { try { return JSON.parse(fs.readFileSync(arqAprovacao, 'utf8')); } catch { return null; } })();
const aprovados = { objeto: new Set(aprovacao?.aprovados?.objeto || []), personagem: new Set(aprovacao?.aprovados?.personagem || []), animacao: new Set(aprovacao?.aprovados?.animacao || []), cenario: new Set(aprovacao?.aprovados?.cenario || []) };
const conta = (ids, tipo, ehNovoV5) => { const v5 = ids.filter(ehNovoV5); const okV5 = v5.filter((id) => aprovados[tipo].has(id)).length; return { total: ids.length - v5.length + okV5, totalBruto: ids.length, v5: { total: v5.length, aprovados: okV5, pendentes: v5.length - okV5 } }; };
const clips = Object.keys(CLIPS);
const clipsContados = clips.filter((k) => !CLIPS[k].v5 || aprovados.animacao.has(k));
const grupos = {};
for (const k of clipsContados) if (!v3.clips.includes(k)) grupos[CLIPS[k].grupo || 'outros'] = (grupos[CLIPS[k].grupo || 'outros'] || 0) + 1;
const objetosIds = Object.keys(SCENERY);
const objetosContados = objetosIds.filter((id) => !SCENERY[id].familia || aprovados.objeto.has(id));
const animaisIds = objetosIds.filter((id) => SCENERY[id].category === 'animais');
const animaisContados = animaisIds.filter((id) => !SCENERY[id].familia || aprovados.objeto.has(id));
const comportamentos = {};
for (const id of animaisContados) for (const c of SCENERY[id].comportamentos || SCENERY[id].behaviors || []) comportamentos[c] = (comportamentos[c] || 0) + 1;
const porCat = {};
for (const id of objetosContados) { const c = (porCat[SCENERY[id].category] ||= { total: 0, novos: 0 }); c.total++; if (!v3.scenery.includes(id)) c.novos++; }
const familias = {};
for (const id of objetosIds) if (SCENERY[id].familia) { const f = (familias[SCENERY[id].familia] ||= { total: 0, aprovados: 0 }); f.total++; if (aprovados.objeto.has(id)) f.aprovados++; }
const personagensC = conta(Object.keys(PRESETS), 'personagem', (id) => !!PRESETS_V5[id]);
const animacoesC = conta(clips, 'animacao', (id) => !!CLIPS[id].v5);
const objetosC = conta(objetosIds, 'objeto', (id) => !!SCENERY[id].familia);
const animaisC = conta(animaisIds, 'objeto', (id) => !!SCENERY[id].familia);
const cenariosC = conta(FUNDOS_NOMES, 'cenario', (id) => FUNDOS_V5_NOMES.includes(id));
const profissoesV5 = [...new Set(Object.keys(PRESETS_V5).map((id) => id.replace(/_(homem|mulher)$/, '')))];
const res = {
  personagens: { ...personagensC, v3: v3.characters.length, novos: novos(Object.keys(PRESETS).filter((id) => !PRESETS_V5[id] || aprovados.personagem.has(id)), v3.characters) },
  animacoes: { ...animacoesC, v3: v3.clips.length, novas: novos(clipsContados, v3.clips), porGrupo: grupos },
  expressoes: { nomes: Object.keys(EXPRESSIONS).length, v3: v3.expressions.length, novosNomes: novos(Object.keys(EXPRESSIONS), v3.expressions) },
  objetos: { ...objetosC, v3: v3.scenery.length, novos: novos(objetosContados, v3.scenery), categorias: Object.keys(CATEGORIES).length, porCategoria: porCat, familias },
  animais: { ...animaisC, novos: animaisContados.filter((id) => !v3.scenery.includes(id)).length, comportamentos },
  plantas: { especies: ESPECIES_NOMES.length, novas: ESPECIES_V4.length, objetosVegetacao: objetosContados.filter((id) => SCENERY[id].category === 'vegetacao').length },
  cenarios: { ...cenariosC, novosV4: FUNDOS_V4_NOMES.length, novosV5: cenariosC.v5, comVersaoV4: ['industrial', 'deserto', 'montanhas', 'polar', 'fundo_do_mar'].length },
  pecas: { roupas: TOP_TYPES.length, calcados: SHOE_TYPES.length, acessorios: ACCESSORIES.length, penteadosNovos: HAIR_STYLES_V4.length, chapeusNovos: HAT_TYPES_V4.length, chapeusTotal: HAT_TYPES.length, itensDeMao: HELD_ITEMS.length, profissoesGerador: PROFISSOES_NOMES.length, profissoesV5: profissoesV5.length, contextosGerador: CONTEXTOS_NOMES.length },
  receitas: Object.keys(RECEITAS).length,
  perfis: PERFIS_NOMES,
  aprovacao: aprovacao ? { existe: true, quando: aprovacao.quando || null, conferidos: aprovacao.conferidos ?? null, reprovados: Object.keys(aprovacao.reprovados || {}).length } : { existe: false, conferidos: 0, reprovados: 0 },
  metasV5: { objetos: 1000, personagens: 200, animacoes: 220, animais: 110, cenarios: 60 },
  leituraObrigatoriaBytes: ['AGENTE.md', 'catalog/RESUMO.md'].reduce((s, f) => s + fs.statSync(path.join(raiz, f)).size, 0),
};
res.metasV5.atingidas = res.objetos.total >= 1000 && res.personagens.total >= 200 && res.animacoes.total >= 220 && res.animais.total >= 110 && res.cenarios.total >= 60;
if (process.argv.includes('--json')) console.log(JSON.stringify(res, null, 1));
else {
  const pend = (x) => (x.v5.pendentes ? `, bruto ${x.totalBruto}, V5 pendente ${x.v5.pendentes}` : '');
  const l = (n, a, b, c) => console.log(`${n.padEnd(24)} ${String(a).padStart(5)}  ${b}`);
  l('personagens', res.personagens.total, `(V3 ${res.personagens.v3}, +${res.personagens.novos}${pend(res.personagens)}; meta 200)`);
  l('animações', res.animacoes.total, `(V3 ${res.animacoes.v3}, +${res.animacoes.novas}: ${Object.entries(grupos).map(([g, n]) => `${g} ${n}`).join(', ')}${pend(res.animacoes)}; meta 220)`);
  l('nomes de expressão', res.expressoes.nomes, `(V3 ${res.expressoes.v3}, +${res.expressoes.novosNomes} incl. apelidos)`);
  l('objetos', res.objetos.total, `(V3 ${res.objetos.v3}, +${res.objetos.novos}, ${res.objetos.categorias} categorias${pend(res.objetos)}; meta 1000)`);
  l('animais', res.animais.total, `(+${res.animais.novos}${pend(res.animais)}; meta 110)`);
  l('espécies de plantas', res.plantas.especies, `(+${res.plantas.novas})`);
  l('cenários', res.cenarios.total, `(+${res.cenarios.novosV4} da V4, V5 aprovados ${res.cenarios.v5.aprovados}/${res.cenarios.v5.total}; meta 60)`);
  l('receitas', res.receitas, '');
  l('leitura obrigatória', `${(res.leituraObrigatoriaBytes / 1024).toFixed(1)} KB`, `(${res.leituraObrigatoriaBytes} bytes; AGENTE.md + RESUMO.md; meta ≤ 14000)`);
  console.log(res.aprovacao.existe ? `aprovação V5: ${res.aprovacao.conferidos} conferidos, ${res.aprovacao.reprovados} reprovados (${res.aprovacao.quando || 'sem data'})` : 'aprovação V5: catalog/aprovacao.json não existe — itens novos NÃO contam (rode node tools/aprovar.mjs --trabalhadores 1)');
  console.log(`metas V5: ${res.metasV5.atingidas ? 'atingidas' : 'NÃO atingidas'} (só com itens aprovados)`);
  console.log(`peças: ${JSON.stringify(res.pecas)}`);
}
