// Cria o esqueleto do storyboard a partir da narração (economiza tokens: tempos e frases já vêm prontos).
//   node tools/esboco.mjs projects/<nome> [--estrutura tentativa_e_erro] [--fundo campo|auto] [--narrador mundinho] [--musica alegre] [--forcar]
//   opções extras: (padrão "versao": 6, já preenchido: cenário, objetos citados, câmera curta e receita por_dentro)
//                  --v5 (sem os extras V6) · --v4 / --v3 / --v2 (esqueleto vazio) · --fundo auto (sem fundo fixo)
//                  --titulo-tela "TEXTO" (gancho da 1ª cena) · --pergunta "TEXTO?" (última cena) · --audio narracao.wav
// Uma cena por frase (frases curtas são juntadas), cada cena com "frases": [n] e "nota" (o texto falado),
// "mundo" com o narrador, gancho na 1ª cena e pergunta na última. Depois é só preencher objetos e ações.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { objetosDoTexto, intencaoPorDentro, variantePorDentro } from '../engine/diretor.js';
import { inferirCenario } from '../engine/contexto.js';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const valor = (n) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };
const COM_VALOR = ['estrutura', 'fundo', 'narrador', 'musica', 'titulo-tela', 'pergunta', 'audio'];
const projeto = args.find((a, i) => !a.startsWith('--') && !COM_VALOR.includes(args[i - 1]?.replace(/^--/, '')));
if (!projeto) { console.error('Uso: node tools/esboco.mjs projects/<nome> [--estrutura tentativa_e_erro] [--fundo campo] [--narrador mundinho]'); process.exit(1); }
const pasta = path.join(raiz, projeto);
const lerJSON = (a, p = null) => { try { return JSON.parse(fs.readFileSync(a, 'utf8')); } catch { return p; } };
const destino = path.join(pasta, 'storyboard.json');
if (fs.existsSync(destino) && !args.includes('--forcar')) { console.error('Já existe storyboard.json (use --forcar para sobrescrever).'); process.exit(1); }

let frases = lerJSON(path.join(pasta, 'frases.json'), []);
const canal = lerJSON(path.join(raiz, 'config', 'canal.json'), {});
if (!frases.length) {
  // sem voz ainda: estima pelo texto (≈ 2,6 palavras/s)
  const txt = fs.existsSync(path.join(pasta, 'narracao.txt')) ? fs.readFileSync(path.join(pasta, 'narracao.txt'), 'utf8') : '';
  let t = 0;
  frases = txt.split(/(?<=[.!?…])\s+/).map((s) => s.trim()).filter(Boolean).map((texto, i) => { const d = texto.split(/\s+/).length / 2.6; const f = { n: i + 1, texto, inicio: +t.toFixed(2), fim: +(t + d).toFixed(2) }; t += d + 0.3; return f; });
  if (!frases.length) { console.error('Não achei frases.json nem narracao.txt neste projeto.'); process.exit(1); }
  fs.writeFileSync(path.join(pasta, 'frases.json'), JSON.stringify(frases, null, 1));
  console.log('Sem voz ainda: tempos estimados pelo texto (frases.json provisório; a voz gera o definitivo).');
}

// agrupa frases curtas (cena de 2,5 a 5 s)
const grupos = [];
for (const f of frases) {
  const g = grupos[grupos.length - 1];
  if (g && (f.fim - g[0].inicio) < 3.2 && (g[g.length - 1].fim - g[0].inicio) < 2.4) g.push(f); else grupos.push([f]);
}
const narrador = valor('narrador') || canal.elenco?.principal || canal.protagonista || 'mundinho';
const estrutura = valor('estrutura');
const papeis = (i, n) => {
  if (estrutura !== 'tentativa_e_erro') return undefined;
  const k = i / Math.max(1, n - 1);
  return k < 0.12 ? 'tentativa' : k < 0.35 ? 'consequencia (mostre o erro: ícone x, preto e branco, murchar...)' : k < 0.5 ? 'por que deu errado' : k < 0.6 ? 'nova tentativa → erro de novo' : k < 0.85 ? 'jeito certo, passo a passo' : 'resultado + parabéns + pergunta';
};
const fundo = valor('fundo') || canal.fundo || 'campo';
const tituloTela = (valor('titulo-tela') || '').trim();
const pergunta = (valor('pergunta') || '').trim();
const audio = valor('audio');
// sem --titulo-tela/--pergunta ficam os lembretes para o agente preencher; com elas, entra o texto dado (vazio = sem texto)
const lembretes = !args.includes('--titulo-tela') && !args.includes('--pergunta');
const gancho = lembretes ? 'GANCHO EM POUCAS PALAVRAS' : tituloTela;
const perguntaFinal = lembretes ? 'PERGUNTA PARA COMENTAR?' : pergunta;
const versao = args.includes('--v2') ? 2 : args.includes('--v3') ? 3 : args.includes('--v4') ? 4 : args.includes('--v5') ? 5 : 6; // V6 por padrão (V5 + vento, corte, povoado, física e pés V6), já preenchido
const sb = {
  versao,
  titulo: path.basename(pasta),
  ...(estrutura ? { estrutura } : {}),
  narrador: 'guia',
  ritmo: 'continuo',
  ...(audio ? { audio } : {}),
  musica: { estilo: valor('musica') || canal.musica || 'alegre' },
  ambiente: fundo === 'auto' ? {} : { fundo },
  mundo: { objetos: [], personagens: [{ id: 'guia', preset: narrador, pos: [2, 2] }] },
  cenas: grupos.map((g, i) => {
    const c = { frases: g.map((f) => f.n), nota: g.map((f) => f.texto).join(' ') };
    const papel = papeis(i, grupos.length);
    if (papel) c.papel = papel;
    const textos = [];
    if (i === 0 && gancho) textos.push({ texto: gancho, estilo: 'titulo' });
    if (i === grupos.length - 1 && perguntaFinal) textos.push({ texto: perguntaFinal, estilo: 'pergunta' });
    if (textos.length) c.textos = textos;
    c.objetos = [];
    if (versao >= 5) {
      // V5 já preenchido a partir da fala (a "nota" fica intacta): cenário, objetos citados,
      // câmera curta e receita por_dentro quando a fala pede "por dentro / como funciona".
      const texto = c.nota;
      const inf = inferirCenario(texto, { v5: true });
      if (inf.fundo && (fundo === 'auto' || inf.fundo !== fundo)) c.ambiente = { fundo: inf.fundo, ...(inf.horario ? { horario: inf.horario } : {}) };
      else if (inf.horario) c.ambiente = { horario: inf.horario };
      const citados = objetosDoTexto(texto).slice(0, 2);
      const porDentro = intencaoPorDentro(texto) ? citados.map((o) => variantePorDentro(o.asset)).find(Boolean) : null;
      if (porDentro) {
        c.receitas = [{ receita: 'por_dentro', asset: porDentro }];
        c.camera = 'entra:guia';
        delete c.camera; // a receita já mergulha a câmera
      } else if (citados.length) {
        c.objetos = citados.map((o, k) => ({ id: `obj_${o.asset}`, asset: o.asset, pos: k === 0 ? [0, 0] : [-2.4, -0.6] }));
        c.camera = `medio:${c.objetos[0].id}`;
      } else {
        c.camera = 'medio:guia';
      }
    }
    return c;
  }),
};
fs.writeFileSync(destino, JSON.stringify(sb, null, 1));
console.log(`Esboço V${versao}: ${sb.cenas.length} cenas para ${frases.length} frases → ${path.relative(raiz, destino)}.${versao >= 5 ? ' Cenário, objetos citados, câmera e receita por_dentro já preenchidos; confira e ajuste (a "nota" mostra a fala).' : ' Preencha objetos/receitas/ações de cada cena (a "nota" mostra a fala).'}`);
