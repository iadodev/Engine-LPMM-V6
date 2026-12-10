// Usa um áudio já gravado (pelo criador, por outro programa…) como narração de um projeto.
//   node tools/voz.mjs importar projects/<nome> <arquivo>
// Escreve os MESMOS arquivos que "gerar": narracao.wav, narracao.falado.txt, palavras.json, frases.json e voz.json.
// O texto de narracao.txt precisa ser o que foi falado (as legendas saem dele).
// Tempo de cada palavra:
//   - com a voz grátis instalada (.voz/venv tem o Whisper): alinhamento real, igual ao do Kokoro;
//   - sem ela: ESTIMADO pelas pausas do áudio (ffmpeg silencedetect) e pelo tamanho das palavras. O voz.json
//     registra "tempos": "estimados" e o Render Studio avisa que as legendas podem ficar fora do lugar.

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { normalizarNarracao } from './normalizar.mjs';
import { caminhosVoz, ambientePython } from './instalar.mjs';
import { lerConfigVoz, duracaoAudio, frasesDePalavras } from './gerar.mjs';
import { etapa } from '../etapas.mjs';

// o Whisper só existe se a voz grátis foi instalada (ele vem junto)
export function whisperDisponivel(raiz) {
  const c = caminhosVoz(raiz);
  if (!fs.existsSync(c.py)) return false;
  const r = spawnSync(c.py, ['-c', 'import faster_whisper'], { encoding: 'utf8', env: ambientePython(raiz), timeout: 60000 });
  return r.status === 0;
}

// trechos com fala = áudio inteiro menos os silêncios detectados pelo ffmpeg
export function trechosDeFala(arq, duracao) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', arq, '-af', 'silencedetect=noise=-35dB:d=0.25', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1 << 26 });
  const log = `${r.stderr || ''}`;
  const silencios = [];
  let ini = null;
  for (const linha of log.split('\n')) {
    const a = linha.match(/silence_start: (-?[\d.]+)/);
    const b = linha.match(/silence_end: ([\d.]+)/);
    if (a) ini = Math.max(0, Number(a[1]));
    if (b && ini !== null) { silencios.push([ini, Number(b[1])]); ini = null; }
  }
  if (ini !== null) silencios.push([ini, duracao]);
  const fala = [];
  let t = 0;
  for (const [s, e] of silencios) { if (s - t > 0.05) fala.push([t, s]); t = Math.max(t, e); }
  if (duracao - t > 0.05) fala.push([t, duracao]);
  return fala.length ? fala : [[0, duracao]];
}

// distribui as palavras nos trechos de fala, proporcional ao tamanho de cada palavra
export function estimarPalavras(texto, trechos) {
  const tokens = texto.split(/\s+/).filter(Boolean);
  if (!tokens.length) return [];
  const peso = (w) => w.replace(/[^\p{L}\p{N}]/gu, '').length + 2 + (/[.!?…]$/.test(w) ? 3 : /[,;:]$/.test(w) ? 1.5 : 0);
  const total = tokens.reduce((s, w) => s + peso(w), 0);
  const falaTotal = trechos.reduce((s, [a, b]) => s + (b - a), 0);
  // converte "segundos de fala acumulados" em tempo real do áudio (pulando os silêncios)
  const real = (x) => {
    let resto = x;
    for (const [a, b] of trechos) { if (resto <= b - a + 1e-9) return { t: a + resto, fimTrecho: b }; resto -= b - a; }
    const [, b] = trechos[trechos.length - 1];
    return { t: b, fimTrecho: b };
  };
  const palavras = [];
  let acc = 0;
  for (const w of tokens) {
    const d = (peso(w) / total) * falaTotal;
    const ini = real(acc + 1e-6);
    const fim = real(acc + d);
    acc += d;
    // não deixa a palavra "atravessar" uma pausa: termina no fim do trecho em que começou
    const fimT = Math.min(fim.t, ini.fimTrecho);
    palavras.push({ palavra: w, inicio: +ini.t.toFixed(3), fim: +Math.max(ini.t + 0.05, fimT).toFixed(3) });
  }
  return palavras;
}

export async function importarNarracao(raiz, projeto, arquivo) {
  const pasta = path.join(raiz, projeto);
  const arqTexto = path.join(pasta, 'narracao.txt');
  if (!fs.existsSync(arquivo)) throw new Error(`Arquivo de áudio não encontrado: ${arquivo}`);
  const bruto = fs.existsSync(arqTexto) ? fs.readFileSync(arqTexto, 'utf8').trim() : '';
  if (!bruto) throw new Error(`Escreva em ${projeto}/narracao.txt o texto que foi falado no áudio (as legendas e as cenas saem dele).`);
  const durOrig = duracaoAudio(arquivo);
  if (!durOrig || durOrig < 0.5) throw new Error('O arquivo enviado não parece ser um áudio válido (o ffprobe não leu a duração).');

  etapa('voz', 'convertendo o áudio para narracao.wav');
  const destino = path.join(pasta, 'narracao.wav');
  const tmp = path.join(pasta, 'narracao.importando.wav');
  const ff = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', arquivo, '-vn', '-ar', '44100', '-ac', '1', '-c:a', 'pcm_s16le', tmp], { encoding: 'utf8' });
  if (ff.status !== 0) { fs.rmSync(tmp, { force: true }); throw new Error(`O ffmpeg não conseguiu converter o áudio: ${(ff.stderr || '').trim().split('\n').slice(-3).join(' ')}`); }
  fs.renameSync(tmp, destino);
  const dur = duracaoAudio(destino);

  const { texto, avisos } = normalizarNarracao(bruto);
  const falado = path.join(pasta, 'narracao.falado.txt');
  fs.writeFileSync(falado, texto + '\n', 'utf8');
  const arqPal = path.join(pasta, 'palavras.json');

  let palavras;
  let tempos;
  if (whisperDisponivel(raiz)) {
    etapa('voz', 'marcando o tempo de cada palavra (Whisper)');
    const c = caminhosVoz(raiz);
    const modelo = lerConfigVoz(raiz).kokoro?.whisper || 'base';
    const al = spawnSync(c.py, [path.join(raiz, 'tools', 'voz', 'py', 'alinhar.py'), '--audio', destino, '--texto', falado, '--saida', arqPal, '--modelo', modelo],
      { encoding: 'utf8', env: ambientePython(raiz), maxBuffer: 1 << 28 });
    if (al.status !== 0) throw new Error(`Falha ao marcar o tempo das palavras: ${(al.stderr || al.stdout).split('\n').slice(-8).join('\n')}`);
    palavras = JSON.parse(fs.readFileSync(arqPal, 'utf8'));
    tempos = 'whisper';
  } else {
    etapa('voz', 'estimando o tempo das palavras pelas pausas do áudio');
    palavras = estimarPalavras(texto, trechosDeFala(destino, dur));
    fs.writeFileSync(arqPal, JSON.stringify(palavras, null, 1));
    tempos = 'estimados';
  }
  const frases = frasesDePalavras(palavras);
  fs.writeFileSync(path.join(pasta, 'frases.json'), JSON.stringify(frases, null, 1));
  const resumo = { provedor: 'importado', audio: 'narracao.wav', duracao: dur ? +dur.toFixed(2) : null, palavras: palavras.length, frases: frases.length, tempos, origem: path.basename(arquivo), numerosPorExtenso: avisos.length };
  fs.writeFileSync(path.join(pasta, 'voz.json'), JSON.stringify({ ...resumo, geradoEm: new Date().toISOString() }, null, 2));
  return resumo;
}
