// Aprova as miniaturas dos itens NOVOS da V5 (famílias de objetos, animais, personagens, animações e cenários):
// monta um projeto temporário com uma cena por item e roda o inspetor (render --conferir).
// Reprova quem sai do quadro/cortado, flutua ou atravessa o chão, ou deixa a tela vazia/cinza.
//   node tools/aprovar.mjs [--trabalhadores 1]  → catalog/aprovacao.json (usado por tools/contar.mjs)

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SCENERY, PRESETS, CLIPS } from '../assets/index.js';
import { PRESETS_V5 } from '../assets/characters/presets_v5.js';
import { FUNDOS_V5_NOMES } from '../engine/fundos.js';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const iT = argv.indexOf('--trabalhadores');
const trab = iT >= 0 ? argv[iT + 1] : '1';
const TIPOS = new Set(['principal', 'flutua', 'camera']); // o que reprova uma miniatura (cena parada não conta: é um retrato)

const cam = (alvo) => ({ tipo: 'enquadrar', alvo, plano: 'geral', angulo: 32, elevacao: 16, fov: 34, antiParede: false });
const itens = [
  ...Object.keys(SCENERY).filter((id) => SCENERY[id].familia).map((id) => ['objeto', id, { objetos: [{ id: 'a', asset: id, pos: [0, 0] }], camera: cam('a') }]),
  ...Object.keys(PRESETS_V5).filter((id) => PRESETS[id]).map((id) => ['personagem', id, { personagens: [{ id: 'p', preset: id, acoes: [{ clip: 'idle' }] }], camera: { ...cam('p'), angulo: 20, elevacao: 8 } }]),
  ...Object.keys(CLIPS).filter((n) => CLIPS[n].v5).map((n) => ['animacao', n, { personagens: [{ id: 'p', preset: 'mundinho', acoes: [{ clip: n }] }], camera: { ...cam('p'), angulo: 28, elevacao: 8 } }]),
  ...FUNDOS_V5_NOMES.map((f) => ['cenario', f, { ambiente: { fundo: f }, personagens: [{ id: 'p', preset: 'mundinho', pos: [0, 0], acoes: [{ clip: 'idle' }] }], camera: { tipo: 'fixa', pos: [4.5, 5.5, 15], olha: [0, 1.2, -1.5] } }]),
];
const sb = { versao: 5, creditos: false, qualidade: 'media', contexto: false, diretor: false, detalhe: false, vida: false, ambiente: { fundo: 'campo', decoracao: false, nuvens: false },
  cenas: itens.map(([, , c]) => ({ dur: 1, ...c })) };
const proj = path.join('projects', '_aprovar');
fs.rmSync(path.join(raiz, proj), { recursive: true, force: true });
fs.mkdirSync(path.join(raiz, proj), { recursive: true });
fs.writeFileSync(path.join(raiz, proj, 'storyboard.json'), JSON.stringify(sb));
console.log(`Conferindo ${itens.length} miniaturas novas (uma cena por item)...`);
const r = spawnSync(process.execPath, [path.join(raiz, 'tools', 'render.mjs'), proj, '--conferir', '--trabalhadores', trab], { cwd: raiz, encoding: 'utf8', maxBuffer: 64 << 20 });
if (r.status !== 0) { console.error((r.stderr || r.stdout).trim().split(/\r?\n/).slice(-4).join('\n')); process.exit(1); }
const insp = JSON.parse(fs.readFileSync(path.join(raiz, proj, 'render', 'inspecao.json'), 'utf8'));
const reprovados = {};
for (const q of insp.problemas) if (TIPOS.has(q.tipo)) { const [tipo, id] = itens[q.cena - 1]; reprovados[`${tipo}:${id}`] ||= q.msg; }
const aprovados = { objeto: [], personagem: [], animacao: [], cenario: [] };
for (const [tipo, id] of itens) if (!reprovados[`${tipo}:${id}`]) aprovados[tipo].push(id);
fs.writeFileSync(path.join(raiz, 'catalog', 'aprovacao.json'), JSON.stringify({ quando: new Date().toISOString(), conferidos: itens.length, aprovados, reprovados }, null, 1));
fs.rmSync(path.join(raiz, proj), { recursive: true, force: true });
console.log(`Aprovados: ${Object.entries(aprovados).map(([k, v]) => `${k} ${v.length}`).join(' · ')} · reprovados ${Object.keys(reprovados).length}`);
for (const [k, m] of Object.entries(reprovados).slice(0, 30)) console.log(`✗ ${k}: ${m}`);
