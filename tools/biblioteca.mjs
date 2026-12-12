// V7: biblioteca de objetos criados para vídeos.
// Quando um vídeo pede um objeto que a engine não tem, a IA descreve o objeto em peças no storyboard
// ("objetosNovos": [...], veja npm run ajuda -- objeto). Ao fazer o vídeo, o objeto é guardado aqui:
//   assets/biblioteca/<id>.json      → a definição (uma por arquivo)
//   assets/scenery/v7_biblioteca.js  → gerado a partir dos .json; registra todos como assets comuns
// Depois disso qualquer vídeo usa o objeto só pelo nome ("asset": "<id>"), sem repetir as peças.
//   node tools/biblioteca.mjs guardar projects/<nome>   → guarda os objetosNovos do projeto
//   node tools/biblioteca.mjs lista                     → mostra o que já está na biblioteca
//   node tools/biblioteca.mjs gerar                     → refaz o módulo a partir dos .json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const PASTA_BIBLIOTECA = path.join(raiz, 'assets', 'biblioteca');
const MODULO = path.join(raiz, 'assets', 'scenery', 'v7_biblioteca.js');

export function lerBiblioteca(pasta = PASTA_BIBLIOTECA) {
  if (!fs.existsSync(pasta)) return [];
  return fs.readdirSync(pasta).filter((f) => f.endsWith('.json')).sort()
    .map((f) => JSON.parse(fs.readFileSync(path.join(pasta, f), 'utf8')));
}

export function gerarModulo(pasta = PASTA_BIBLIOTECA, destino = MODULO) {
  const lista = lerBiblioteca(pasta);
  const corpo = [
    '// GERADO por tools/biblioteca.mjs a partir de assets/biblioteca/*.json — não edite à mão.',
    '// V7: objetos que vídeos criaram (objetosNovos) e que ficaram guardados para os próximos.',
    "import { registrarObjetosNovos } from './objetos_novos.js';",
    '',
    `export const BIBLIOTECA = ${JSON.stringify(lista, null, 1)};`,
    '',
    "registrarObjetosNovos(BIBLIOTECA, 'biblioteca');",
    '',
  ].join('\n');
  const antes = fs.existsSync(destino) ? fs.readFileSync(destino, 'utf8') : '';
  if (antes !== corpo) fs.writeFileSync(destino, corpo);
  return lista.length;
}

// guarda os objetosNovos de um storyboard; devolve { novos, atualizados, ignorados }
export async function guardarNaBiblioteca(projeto, { pasta = PASTA_BIBLIOTECA, destino = MODULO } = {}) {
  const sb = JSON.parse(fs.readFileSync(path.join(path.resolve(raiz, projeto), 'storyboard.json'), 'utf8'));
  const r = { novos: [], atualizados: [], ignorados: [] };
  if (!(sb.versao >= 7) || !Array.isArray(sb.objetosNovos) || !sb.objetosNovos.length) return r;
  const { conferirObjetoNovo } = await import(pathToFileURL(path.join(raiz, 'assets', 'scenery', 'objetos_novos.js')).href);
  const { SCENERY } = await import(pathToFileURL(path.join(raiz, 'assets', 'scenery', 'index.js')).href);
  fs.mkdirSync(pasta, { recursive: true });
  for (const d of sb.objetosNovos) {
    if (conferirObjetoNovo(d).length) { r.ignorados.push(`${d?.id}: definição com erro`); continue; }
    if (SCENERY[d.id] && !SCENERY[d.id].objetoNovo) { r.ignorados.push(`${d.id}: a engine já tem um asset com esse nome`); continue; }
    const arq = path.join(pasta, `${d.id}.json`);
    const texto = `${JSON.stringify(d, null, 1)}\n`;
    if (!fs.existsSync(arq)) r.novos.push(d.id);
    else if (fs.readFileSync(arq, 'utf8') !== texto) r.atualizados.push(d.id);
    else continue;
    fs.writeFileSync(arq, texto);
  }
  if (r.novos.length || r.atualizados.length) gerarModulo(pasta, destino);
  return r;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [cmd, alvo] = process.argv.slice(2);
  if (cmd === 'guardar' && alvo) {
    const r = await guardarNaBiblioteca(alvo);
    if (r.novos.length) console.log(`Guardados na biblioteca: ${r.novos.join(', ')}`);
    if (r.atualizados.length) console.log(`Atualizados na biblioteca: ${r.atualizados.join(', ')}`);
    for (const i of r.ignorados) console.log(`Não guardado: ${i}`);
    if (!r.novos.length && !r.atualizados.length && !r.ignorados.length) console.log('Nada novo para guardar (o projeto não tem objetosNovos, ou já estão na biblioteca).');
  } else if (cmd === 'lista') {
    const l = lerBiblioteca();
    console.log(l.length ? l.map((d) => `${d.id} · ${d.nome || d.id} — ${d.descricao || ''}`).join('\n') : 'A biblioteca ainda está vazia.');
  } else if (cmd === 'gerar') {
    console.log(`Módulo refeito: ${gerarModulo()} objetos.`);
  } else {
    console.log('Uso: node tools/biblioteca.mjs guardar projects/<nome> | lista | gerar');
    process.exit(1);
  }
}
