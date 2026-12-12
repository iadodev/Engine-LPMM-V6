// Autoteste V7: objetos criados para um vídeo ("objetosNovos", em peças) viram assets, são guardados na biblioteca
// (assets/biblioteca + módulo gerado), não apagam assets da engine; todo cenário V7 é detalhado (padrão 1, mínimo 0.8)
// e cada cômodo ganha os objetos dele; a mesma entrada em V6 não muda.
// Roda sozinho (node tests/v7/biblioteca.mjs) ou por testarBibliotecaV7().
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { prepararStoryboard } from '../../engine/padroes.js';
import { makeScenery, SCENERY } from '../../assets/index.js';
import { conferirObjetoNovo } from '../../assets/scenery/objetos_novos.js';
import { BIBLIOTECA } from '../../assets/scenery/v7_biblioteca.js';
import { lerBiblioteca, guardarNaBiblioteca } from '../../tools/biblioteca.mjs';
import { temaV7 } from '../../engine/detalhes.js';

const copia = (x) => JSON.parse(JSON.stringify(x));
const FRASES = [{ n: 1, texto: 'O regador molha a planta.', inicio: 0, fim: 4 }];
const REGADOR = {
  id: 'regador_teste', nome: 'Regador', categoria: 'interior', descricao: 'Regador de plantas', cores: { principal: '#43a047' }, variantes: { azul: { principal: '#1e88e5' } },
  pecas: [
    { forma: 'cilindro', raio: 0.12, raioTopo: 0.1, altura: 0.22, cor: '$principal' },
    { forma: 'tubo', pontos: [[0.1, 0.05, 0], [0.3, 0.25, 0]], raio: 0.015, cor: '$principal' },
    { forma: 'toro', raio: 0.08, espessura: 0.012, arco: 180, pos: [0, 0.22, 0], cor: '#2e7d32', nome: 'alca' },
    { forma: 'esfera', raio: 0.02, pos: [0.3, 0.25, 0], cor: '#2e7d32', repetir: { n: 3, passo: [0, 0, 0.03] } },
    { forma: 'placa', tam: [0.1, 0.06], pos: [0, 0.08, 0.121], cor: '#ffffff', opacidade: 0.8 },
  ],
};
const sb = (extra = {}, cena = {}) => ({ versao: 7, ...extra, cenas: [{ frases: [1], diretor: false, ambiente: { fundo: 'banheiro' }, ...cena }] });
const prep = (s) => prepararStoryboard(copia(s), { frases: FRASES }).sb;
const vertices = (g) => { const v = []; g.updateMatrixWorld(true); g.traverse((o) => { if (o.isMesh) { const p = o.geometry.attributes.position; const w = new THREE.Vector3(); for (let i = 0; i < p.count; i += 7) { w.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); v.push(+w.x.toFixed(5), +w.y.toFixed(5), +w.z.toFixed(5)); } } }); return v; };

export async function testarBibliotecaV7() {
  const falhas = []; const exige = (c, m) => { if (!c) falhas.push(m); };

  // 1. conferência das peças
  exige(conferirObjetoNovo(REGADOR).length === 0, `regador válido recusado: ${conferirObjetoNovo(REGADOR).join('; ')}`);
  exige(conferirObjetoNovo({ id: 'X y', pecas: [] }).length >= 2, 'id ruim e sem peças passou');
  exige(conferirObjetoNovo({ id: 'coisa', pecas: [{ forma: 'pirâmide' }, { forma: 'caixa', tam: [1, 1] }, { forma: 'cilindro', raio: 0.1 }] }).length === 3, 'forma, tam e altura errados não foram todos apontados');

  // 2. objetosNovos no storyboard V7 viram asset comum (com variante), sempre iguais
  const s = prep(sb({ objetosNovos: [REGADOR] }, { objetos: [{ id: 'r', asset: 'regador_teste', variante: 'azul' }] }));
  exige(SCENERY.regador_teste?.objetoNovo?.origem === 'video', 'objeto novo não foi registrado');
  const a = makeScenery('regador_teste', { variant: 'azul' }); const b = makeScenery('regador_teste', { variant: 'azul' });
  exige(JSON.stringify(vertices(a)) === JSON.stringify(vertices(b)), 'objeto novo muda de uma montagem para outra');
  const caixa = new THREE.Box3().setFromObject(a);
  exige(Math.abs(caixa.min.y) < 0.002 && caixa.max.y > 0.2 && caixa.max.y < 0.4, `objeto novo fora do chão ou do tamanho (${caixa.min.y.toFixed(3)}..${caixa.max.y.toFixed(3)})`);
  let nan = false; let malhas = 0; let azul = false;
  a.traverse((o) => { if (o.isMesh) { malhas++; if ([...o.geometry.attributes.position.array].some((x) => !Number.isFinite(x))) nan = true; if (o.material.color?.getHexString() === '1e88e5') azul = true; } });
  exige(!nan && malhas >= 4, `malhas do objeto novo: ${malhas}${nan ? ' (com NaN)' : ''}`);
  exige(azul, 'variante azul não pintou a cor $principal');
  let separadas = 0; makeScenery('regador_teste', { variant: 'azul', pecasSeparadas: true }).traverse((o) => { if (o.isMesh) separadas++; });
  exige(separadas >= 7 && separadas > malhas, `pecasSeparadas não separou as peças (${separadas} contra ${malhas})`);
  exige(s.cenas[0].objetos.some((o) => o.asset === 'regador_teste'), 'objeto da cena sumiu');

  // 3. não apaga asset da engine
  const mesaAntes = SCENERY.mesa;
  prep(sb({ objetosNovos: [{ ...REGADOR, id: 'mesa' }] }));
  exige(SCENERY.mesa === mesaAntes, 'objeto novo trocou um asset da engine');

  // 4. biblioteca: os .json, o módulo gerado e o registro batem
  const lidos = lerBiblioteca();
  exige(lidos.length >= 10 && JSON.stringify(lidos) === JSON.stringify(BIBLIOTECA), 'módulo v7_biblioteca.js fora de sincronia com assets/biblioteca (rode: node tools/biblioteca.mjs gerar)');
  for (const d of lidos) {
    exige(conferirObjetoNovo(d).length === 0, `biblioteca: ${d.id} com erro`);
    exige(SCENERY[d.id]?.objetoNovo, `biblioteca: ${d.id} não virou asset`);
    try { const g = makeScenery(d.id); const bb = new THREE.Box3().setFromObject(g); exige(Math.abs(bb.min.y) < 0.01, `biblioteca: ${d.id} não está no chão (${bb.min.y.toFixed(3)})`); } catch (e) { falhas.push(`biblioteca: ${d.id} não monta (${e.message})`); }
  }

  // 5. guardar: o vídeo grava o objeto novo e o módulo (numa pasta de teste)
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bib-v7-'));
  try {
    const proj = path.join(tmp, 'proj'); fs.mkdirSync(proj);
    fs.writeFileSync(path.join(proj, 'storyboard.json'), JSON.stringify(sb({ objetosNovos: [REGADOR, { ...REGADOR, id: 'mesa' }] })));
    const op = { pasta: path.join(tmp, 'bib'), destino: path.join(tmp, 'mod.js') };
    const r1 = await guardarNaBiblioteca(proj, op);
    exige(r1.novos.join() === 'regador_teste' && r1.ignorados.length === 1, `guardar: ${JSON.stringify(r1)}`);
    exige(fs.existsSync(path.join(op.pasta, 'regador_teste.json')) && fs.readFileSync(op.destino, 'utf8').includes('regador_teste'), 'guardar não gravou o .json ou o módulo');
    const r2 = await guardarNaBiblioteca(proj, op);
    exige(!r2.novos.length && !r2.atualizados.length, 'guardar de novo duplicou');
    fs.writeFileSync(path.join(proj, 'storyboard.json'), JSON.stringify({ ...sb({ objetosNovos: [REGADOR] }), versao: 6 }));
    const r3 = await guardarNaBiblioteca(proj, { ...op, pasta: path.join(tmp, 'bib6') });
    exige(!r3.novos.length && !fs.existsSync(path.join(tmp, 'bib6')), 'V6 guardou objeto na biblioteca');
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }

  // 6. cenário sempre detalhado na V7; V6 igual
  exige(prep(sb()).cenas[0].detalhe === 1, 'V7 sem detalhe não ficou em 1');
  exige(prep(sb({ detalhe: 0.3 })).cenas[0].detalhe === 0.8 && prep(sb({}, { detalhe: false })).cenas[0].detalhe === 0.8, 'V7 aceitou cenário pouco detalhado');
  exige(prep(sb({ detalhe: 1.4 })).cenas[0].detalhe === 1.4, 'V7 cortou detalhe alto');
  exige(prep({ ...sb(), versao: 6 }).cenas[0].detalhe === 0.6 && prep({ ...sb({}, { detalhe: false }), versao: 6 }).cenas[0].detalhe === undefined, 'V6 mudou o detalhe');

  // 7. cada cômodo com os objetos dele (todos existem)
  const ban = temaV7('banheiro', true);
  exige(ban.n >= 7 && ['desentupidor', 'cesto_roupa', 'pilha_toalhas'].every((id) => ban.itens.includes(id)), `banheiro sem os objetos do banheiro (${ban.itens})`);
  for (const f of ['cozinha', 'quarto', 'sala_de_estar', 'escritorio', 'sala_de_aula', 'garagem', 'farmacia', 'lavanderia']) {
    const t = temaV7(f, true);
    exige(t.itens.length >= 4 && t.itens.every((id) => SCENERY[id]), `${f}: tema com objeto que não existe ou curto demais`);
  }
  exige(temaV7('campo', false)?.itens.includes('fardo_feno'), 'cenário aberto perdeu o tema V4');
  return falhas;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const f = await testarBibliotecaV7();
  console.log(f.length ? `✗ ${f.join('\n✗ ')}` : '✓ biblioteca e cenário detalhado da V7 ok');
  process.exit(f.length ? 1 : 0);
}
