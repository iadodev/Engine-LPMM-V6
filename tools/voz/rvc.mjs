// Voz personalizada com RVC (Applio), 100% no computador do criador (sem enviar áudio para fora).
// Tudo fica em .voz/: o Applio em .voz/applio, o Python dele em .voz/applio-env, as vozes em .voz/rvc/<nome>/.
// Pensado para notebook SEM placa NVIDIA (ex.: Dell Latitude 3400 com Intel UHD 620): usa só a CPU.
//
//   instalarApplio(raiz)                          baixa o Applio (versão testada) + PyTorch para CPU + ~0,75 GB de modelos base
//   importarAudio(raiz, arquivo, nome, {autorizo}) guarda o áudio de demonstração (exige declaração de autorização)
//   treinarVoz(raiz, nome, {epocas})              prepara, extrai e treina (CPU) — mostra o progresso e salva a cada 10 épocas
//   extrairVoz(raiz, nome)                        gera o modelo a partir do último ponto salvo (se o treino for interrompido)
//   perfilVoz(raiz, nome)                         mede o tom médio e a variação de entonação da voz original (perfil.json)
//   converterVoz(raiz, entrada, saida, {nome, tom:'auto', ajuste, animacao, indice, protecao})
//   listarVozes(raiz) · apagarVoz(raiz, nome)

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { acharPython } from './diagnostico.mjs';

export const APPLIO_REPO = 'https://github.com/IAHispano/Applio';
export const APPLIO_COMMIT = 'b04a24baec709cbfac1e4bb9e960dde730906b62'; // versão testada (nov/2026)
const HF = 'https://huggingface.co/IAHispano/Applio/resolve/main/Resources';
// só o necessário para treinar a 40 kHz com HiFi-GAN e converter (≈ 0,75 GB em vez dos 1,9 GB do pacote completo)
const MODELOS_BASE = [
  ['pretrained_v2/f0G40k.pth', 'rvc/models/pretraineds/hifi-gan/f0G40k.pth', 70],
  ['pretrained_v2/f0D40k.pth', 'rvc/models/pretraineds/hifi-gan/f0D40k.pth', 137],
  ['predictors/rmvpe.pt', 'rvc/models/predictors/rmvpe.pt', 173],
  ['embedders/contentvec/pytorch_model.bin', 'rvc/models/embedders/contentvec/pytorch_model.bin', 361],
  ['embedders/contentvec/config.json', 'rvc/models/embedders/contentvec/config.json', 0],
];

export function caminhosRvc(raiz) {
  const base = path.join(raiz, '.voz');
  const applio = path.join(base, 'applio');
  const env = path.join(base, 'applio-env');
  const py = process.platform === 'win32' ? path.join(env, 'Scripts', 'python.exe') : path.join(env, 'bin', 'python');
  return { base, applio, env, py, vozes: path.join(base, 'rvc') };
}
const log = (m) => console.log(m);
const ambiente = () => ({ ...process.env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8', HF_HUB_DISABLE_SYMLINKS_WARNING: '1', OMP_NUM_THREADS: String(os.cpus().length) });
function rodar(cmd, args, opts = {}) { const r = spawnSync(cmd, args, { encoding: 'utf8', env: ambiente(), maxBuffer: 1 << 28, ...opts }); return r; }
export const applioInstalado = (raiz) => { const c = caminhosRvc(raiz); return fs.existsSync(c.py) && fs.existsSync(path.join(c.applio, 'core.py')) && MODELOS_BASE.every(([, d]) => fs.existsSync(path.join(c.applio, d))); };

async function baixar(url, destino, mb) {
  if (fs.existsSync(destino) && (mb === 0 || fs.statSync(destino).size > mb * 0.9e6)) { log(`  já existe: ${path.basename(destino)}`); return; }
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  log(`  baixando ${path.basename(destino)}${mb ? ` (~${mb} MB)` : ''}…`);
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Download falhou (${r.status}) em ${url}`);
  const tmp = `${destino}.parcial`;
  await pipeline(Readable.fromWeb(r.body), fs.createWriteStream(tmp));
  fs.renameSync(tmp, destino);
}

// ---------- instalação ----------
export async function instalarApplio(raiz, { forcar = false } = {}) {
  const c = caminhosRvc(raiz);
  log('Voz personalizada (Applio/RVC) — instalação local, só CPU');
  const py = acharPython();
  if (!py || !py.compativel) throw Object.assign(new Error('Precisa do Python 3.10, 3.11 ou 3.12 (recomendado 3.11). No Windows: instale pelo python.org marcando "Add python.exe to PATH" e rode de novo.'), { codigo: 4 });
  if (rodar('git', ['--version']).status !== 0) throw Object.assign(new Error('Precisa do Git. No Windows: winget install Git.Git (ou git-scm.com) e rode de novo.'), { codigo: 4 });
  if (rodar('ffmpeg', ['-version']).status !== 0) throw Object.assign(new Error('Precisa do ffmpeg (Windows: winget install ffmpeg).'), { codigo: 4 });
  fs.mkdirSync(c.base, { recursive: true });
  // 1. código do Applio na versão testada
  if (forcar) fs.rmSync(c.applio, { recursive: true, force: true });
  if (!fs.existsSync(path.join(c.applio, 'core.py'))) {
    log('1/4 Baixando o Applio (código)…');
    let r = rodar('git', ['clone', '--filter=blob:none', APPLIO_REPO, c.applio], { stdio: 'inherit' });
    if (r.status !== 0) throw new Error('Não consegui baixar o Applio do GitHub.');
    r = rodar('git', ['-C', c.applio, 'checkout', '-q', APPLIO_COMMIT]);
    if (r.status !== 0) log('  (aviso) não achei a versão testada; seguindo com a versão atual do Applio.');
  } else log('1/4 Applio já baixado.');
  // 2. Python isolado + PyTorch de CPU (bem menor que a versão com CUDA)
  if (!fs.existsSync(c.py)) {
    log('2/4 Criando o Python isolado da voz…');
    const [cmd, ...pre] = py.cmd;
    const r = rodar(cmd, [...pre, '-m', 'venv', c.env], { stdio: 'inherit' });
    if (r.status !== 0) throw new Error('Não consegui criar o ambiente Python.');
  }
  log('   Instalando PyTorch (CPU) e bibliotecas do Applio — alguns minutos e ~1,2 GB…');
  let r = rodar(c.py, ['-m', 'pip', 'install', '-q', '--upgrade', 'pip'], { stdio: 'inherit' });
  r = rodar(c.py, ['-m', 'pip', 'install', '-q', 'torch==2.11.0', 'torchaudio==2.11.0', '--index-url', 'https://download.pytorch.org/whl/cpu'], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error('Falha ao instalar o PyTorch (CPU).');
  const req = fs.readFileSync(path.join(c.applio, 'requirements-engine.txt'), 'utf8').split('\n')
    .filter((l) => l.trim() && !/^\s*#/.test(l) && !/^(torch|torchaudio)==|nvidia-|onnxruntime-gpu/.test(l.trim()))
    .map((l) => l.replace(/;\s*sys_platform\s*!=\s*"win32"/, ''));
  const arqReq = path.join(c.base, 'applio-req-cpu.txt');
  fs.writeFileSync(arqReq, req.join('\n') + '\n');
  r = rodar(c.py, ['-m', 'pip', 'install', '-q', '-r', arqReq], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error('Falha ao instalar as bibliotecas do Applio.');
  // 3. modelos base
  log('3/4 Baixando os modelos base (~0,75 GB)…');
  for (const [remoto, local, mb] of MODELOS_BASE) await baixar(`${HF}/${remoto}`, path.join(c.applio, local), mb);
  // 4. teste
  log('4/4 Testando…');
  r = rodar(c.py, ['core.py', '--version'], { cwd: c.applio });
  if (r.status !== 0) throw new Error(`O Applio não abriu: ${(r.stderr || r.stdout).split('\n').slice(-6).join('\n')}`);
  log(`Pronto! Applio ${r.stdout.trim()} instalado em .voz/applio (CPU). Próximo passo: importe o áudio da voz (node tools/voz.mjs rvc importar <arquivo> --nome <voz> --autorizo).`);
}

// ---------- áudio de demonstração ----------
export function importarAudio(raiz, arquivo, nome, { autorizo = false, quem = '', substituir = false } = {}) {
  if (!autorizo) throw Object.assign(new Error('Só use a SUA voz ou uma voz com autorização do dono. Para confirmar, rode de novo com --autorizo (fica registrado em consentimento.json).'), { codigo: 3 });
  if (!/^[a-z0-9_-]{2,40}$/i.test(nome || '')) throw new Error('Nome da voz inválido (use letras, números, _ ou -).');
  if (!fs.existsSync(arquivo)) throw new Error(`Arquivo não encontrado: ${arquivo}`);
  const c = caminhosRvc(raiz);
  const pasta = path.join(c.vozes, nome);
  const dados = path.join(pasta, 'dados');
  if (substituir) fs.rmSync(dados, { recursive: true, force: true });
  fs.mkdirSync(dados, { recursive: true });
  // vários áudios da mesma voz deixam o modelo mais parecido: cada novo áudio é ACRESCENTADO (amostra.wav, amostra2.wav…)
  const hash = crypto.createHash('sha256').update(fs.readFileSync(arquivo)).digest('hex');
  const arqCons = path.join(pasta, 'consentimento.json');
  const antigo = fs.existsSync(arqCons) && !substituir ? JSON.parse(fs.readFileSync(arqCons, 'utf8')) : null;
  const audios = antigo ? (antigo.audios || [{ arquivo: 'amostra.wav', arquivoOriginal: antigo.arquivoOriginal, sha256: antigo.sha256, duracao: antigo.duracao, data: antigo.data }]) : [];
  if (audios.some((a) => a.sha256 === hash)) throw new Error(`Este áudio já foi importado na voz "${nome}".`);
  const existentes = fs.readdirSync(dados).filter((f) => /^amostra\d*\.wav$/.test(f));
  const nomeArq = existentes.length ? `amostra${existentes.length + 1}.wav` : 'amostra.wav';
  const destino = path.join(dados, nomeArq);
  const r = rodar('ffmpeg', ['-y', '-loglevel', 'error', '-i', arquivo, '-ac', '1', '-ar', '44100', destino]);
  if (r.status !== 0) throw new Error(`Não consegui ler o áudio: ${r.stderr}`);
  const dur = Number(rodar('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', destino]).stdout.trim());
  audios.push({ arquivo: nomeArq, arquivoOriginal: path.basename(arquivo), sha256: hash, duracao: +dur.toFixed(1), data: new Date().toISOString() });
  const total = audios.reduce((t, a) => t + (a.duracao || 0), 0);
  fs.writeFileSync(arqCons, JSON.stringify({
    voz: nome, quem: quem || antigo?.quem || '', duracao: +total.toFixed(1), audios,
    declaracao: 'Declaro que esta voz é minha ou que tenho autorização do titular para criar e usar um modelo dela. O áudio e o modelo ficam só neste computador.',
    data: antigo?.data || new Date().toISOString(), atualizado: new Date().toISOString(),
  }, null, 2));
  fs.rmSync(path.join(pasta, 'perfil.json'), { force: true }); // o perfil de tom é refeito com todos os áudios
  const avisos = [];
  if (total < 30) avisos.push('áudio muito curto (menos de 30 s): a voz vai sair pouco parecida. Ideal: 2 a 10 minutos.');
  else if (total < 90) avisos.push('áudio curto: funciona, mas 2 a 10 minutos de fala limpa dão resultado melhor.');
  if (audios.length > 1) avisos.push(`a voz agora tem ${audios.length} áudios (${Math.round(total)} s no total). Treine de novo para aproveitar: o treino continua de onde parou.`);
  return { voz: nome, duracao: +dur.toFixed(1), total: +total.toFixed(1), audios: audios.length, pasta: path.relative(raiz, pasta), avisos };
}

// ---------- treino (CPU) ----------
export function estadoTreino(raiz, nome) {
  const arq = path.join(caminhosRvc(raiz).vozes, nome, 'treino.json');
  return fs.existsSync(arq) ? JSON.parse(fs.readFileSync(arq, 'utf8')) : null;
}
function salvarEstado(raiz, nome, dados) {
  const arq = path.join(caminhosRvc(raiz).vozes, nome, 'treino.json');
  fs.writeFileSync(arq, JSON.stringify({ ...(estadoTreino(raiz, nome) || {}), ...dados, atualizado: new Date().toISOString() }, null, 2));
}
export async function treinarVoz(raiz, nome, { epocas = 60, lote = 8, doZero = false, aoProgresso = null } = {}) {
  const c = caminhosRvc(raiz);
  if (!applioInstalado(raiz)) throw new Error('O Applio não está instalado. Rode: node tools/voz.mjs rvc instalar');
  const pasta = path.join(c.vozes, nome);
  if (!fs.existsSync(path.join(pasta, 'dados', 'amostra.wav'))) throw new Error(`Importe o áudio primeiro: node tools/voz.mjs rvc importar <arquivo> --nome ${nome} --autorizo`);
  const nucleos = Math.max(1, Math.min(8, os.cpus().length));
  const etapa = (txt, p) => { salvarEstado(raiz, nome, { etapa: txt, progresso: p, epocas }); aoProgresso?.({ etapa: txt, progresso: p }); log(`${txt}`); };
  // o treino CONTINUA do último ponto salvo (útil ao acrescentar áudios); --do-zero recomeça
  const logs = path.join(c.applio, 'logs', nome);
  if (doZero) fs.rmSync(logs, { recursive: true, force: true });
  for (const d of ['sliced_audios', 'sliced_audios_16k', 'f0', 'f0_voiced', 'extracted']) fs.rmSync(path.join(logs, d), { recursive: true, force: true });
  const ja = fs.existsSync(path.join(logs, 'G_2333333.pth')) ? (estadoTreino(raiz, nome)?.epocaModelo || 0) : 0;
  if (ja && ja >= epocas) throw new Error(`A voz "${nome}" já tem ${ja} épocas. Para treinar mais, peça um total maior (ex.: --epocas ${ja + 20}) ou recomece com --do-zero.`);
  if (ja) log(`Continuando o treino da época ${ja} até a ${epocas} (com todos os áudios da voz).`);
  etapa('1/4 Preparando o áudio (cortes e normalização)…', 0.02);
  let r = rodar(c.py, ['core.py', 'preprocess', '--model-name', nome, '--dataset-path', path.join(pasta, 'dados'), '--sample-rate', '40000', '--cpu-cores', String(nucleos), '--cut-preprocess', 'Automatic', '--chunk-len', '3.0', '--overlap-len', '0.3', '--normalization-mode', 'post'], { cwd: c.applio });
  if (r.status !== 0) throw new Error(`Falha no preparo: ${(r.stderr || r.stdout).split('\n').slice(-6).join('\n')}`);
  etapa('2/4 Extraindo tom (RMVPE) e características da voz (ContentVec)…', 0.06);
  r = rodar(c.py, ['core.py', 'extract', '--model-name', nome, '--f0-method', 'rmvpe', '--cpu-cores', String(nucleos), '--sample-rate', '40000', '--embedder-model', 'contentvec'], { cwd: c.applio });
  if (r.status !== 0) throw new Error(`Falha na extração: ${(r.stderr || r.stdout).split('\n').slice(-6).join('\n')}`);
  try { perfilVoz(raiz, nome, { refazer: true }); } catch (e) { log(`  (aviso) perfil de tom não calculado: ${e.message}`); }
  etapa(`3/4 Treinando ${ja ? `da época ${ja + 1} até a ${epocas}` : `${epocas} épocas`} na CPU (pode levar horas; salva a cada 10)…`, 0.1);
  await new Promise((ok, falha) => {
    const p = spawn(c.py, ['core.py', 'train', '--model-name', nome, '--vocoder', 'HiFi-GAN', '--sample-rate', '40000', '--batch-size', String(lote), '--total-epoch', String(epocas), '--save-every-epoch', '10', '--save-only-latest', '--pretrained', '--gpu', '', '--index-algorithm', 'Auto'], { cwd: c.applio, env: ambiente() });
    const logArq = fs.createWriteStream(path.join(pasta, 'treino.log'));
    let ultimo = 0;
    const ler = (d) => { const s = d.toString(); logArq.write(s); const m = [...s.matchAll(/epoch=(\d+)/g)].pop(); if (m && Number(m[1]) !== ultimo) { ultimo = Number(m[1]); const prog = 0.1 + 0.85 * Math.max(0, (ultimo - ja) / Math.max(1, epocas - ja)); salvarEstado(raiz, nome, { epoca: ultimo, progresso: +prog.toFixed(3) }); aoProgresso?.({ etapa: `época ${ultimo}/${epocas}`, progresso: prog }); process.stdout.write(`\r   época ${ultimo}/${epocas}   `); } };
    p.stdout.on('data', ler); p.stderr.on('data', ler);
    p.on('close', (code) => { logArq.end(); process.stdout.write('\n'); code === 0 ? ok() : falha(new Error(`O treino parou (código ${code}). Veja ${path.relative(raiz, path.join(pasta, 'treino.log'))}. O que já foi treinado pode ser aproveitado: node tools/voz.mjs rvc extrair ${nome}`)); });
  });
  etapa('4/4 Gerando o índice e o modelo final…', 0.96);
  return extrairVoz(raiz, nome);
}
export function extrairVoz(raiz, nome) {
  const c = caminhosRvc(raiz);
  const pasta = path.join(c.vozes, nome);
  const logs = path.join(c.applio, 'logs', nome);
  if (!fs.existsSync(logs)) throw new Error(`Não há treino da voz "${nome}".`);
  const rIdx = rodar(c.py, ['core.py', 'index', '--model-name', nome, '--index-algorithm', 'Auto'], { cwd: c.applio });
  if (rIdx.status !== 0) log('  (aviso) não consegui gerar o índice; a voz funciona, só um pouco menos parecida.');
  const pth = path.join(pasta, `${nome}.pth`);
  const r = rodar(c.py, [path.join(raiz, 'tools', 'voz', 'py', 'rvc_extrair.py'), '--applio', c.applio, '--nome', nome, '--saida', pth]);
  const res = (() => { try { return JSON.parse(r.stdout.trim().split('\n').pop()); } catch { return { ok: false }; } })();
  if (!res.ok) throw new Error(`Não consegui gerar o modelo: ${(r.stderr || r.stdout).split('\n').slice(-6).join('\n')}`);
  const idx = fs.readdirSync(logs).find((f) => f.endsWith('.index'));
  if (idx) fs.copyFileSync(path.join(logs, idx), path.join(pasta, `${nome}.index`));
  salvarEstado(raiz, nome, { etapa: 'pronto', progresso: 1, epocaModelo: res.epoca, modelo: path.basename(pth) });
  return { voz: nome, epoca: res.epoca, modelo: path.relative(raiz, pth), indice: idx ? path.relative(raiz, path.join(pasta, `${nome}.index`)) : null };
}

// ---------- perfil de tom (altura média e "animação" da voz original) ----------
export function perfilVoz(raiz, nome, { refazer = false } = {}) {
  const c = caminhosRvc(raiz);
  const pasta = path.join(c.vozes, nome);
  const arq = path.join(pasta, 'perfil.json');
  if (!refazer && fs.existsSync(arq)) return JSON.parse(fs.readFileSync(arq, 'utf8'));
  const dados = path.join(pasta, 'dados');
  const audios = fs.existsSync(dados) ? fs.readdirSync(dados).filter((f) => /\.wav$/i.test(f)).map((f) => path.join(dados, f)) : [];
  if (!audios.length) throw new Error(`A voz "${nome}" não tem áudios importados.`);
  const r = rodar(c.py, [path.join(raiz, 'tools', 'voz', 'py', 'rvc_perfil.py'), '--applio', c.applio, '--saida', arq, ...audios]);
  if (r.status !== 0 || !fs.existsSync(arq)) throw new Error(`Não consegui medir o tom da voz: ${(r.stderr || r.stdout).split('\n').slice(-4).join('\n')}`);
  return JSON.parse(fs.readFileSync(arq, 'utf8'));
}

// ---------- conversão ----------
// tom: 'auto' (altura média da voz original) ou semitons fixos · ajuste: semitons somados ao tom
// animacao: 0 = entonação da voz base · 1 = mesma variação de tom da voz original (padrão) · até 1,5
export function converterVoz(raiz, entrada, saida, { nome, tom = 'auto', ajuste = 0, animacao = 1, indice = 0.6, protecao = 0.4 } = {}) {
  const c = caminhosRvc(raiz);
  const pasta = path.join(c.vozes, nome);
  const pth = path.join(pasta, `${nome}.pth`);
  if (!fs.existsSync(pth)) throw new Error(`A voz "${nome}" ainda não tem modelo. Treine com: node tools/voz.mjs rvc treinar ${nome}`);
  const idx = path.join(pasta, `${nome}.index`);
  let perfil = null;
  try { perfil = perfilVoz(raiz, nome); } catch (e) { log(`  (aviso) ${e.message} Seguindo sem o ajuste automático de tom.`); }
  const t0 = Date.now();
  const tomArg = tom === 'auto' || tom === undefined || tom === null || tom === '' ? 'auto' : String(Number(tom) || 0);
  const r = rodar(c.py, [path.join(raiz, 'tools', 'voz', 'py', 'rvc_converter.py'), '--applio', c.applio, '--entrada', path.resolve(entrada), '--saida', path.resolve(saida),
    '--pth', pth, ...(fs.existsSync(idx) ? ['--index', idx] : []), ...(perfil ? ['--perfil', path.join(pasta, 'perfil.json')] : []),
    '--tom', tomArg, '--ajuste', String(Number(ajuste) || 0), '--animacao', String(animacao ?? 1), '--indice', String(indice), '--protecao', String(protecao)]);
  const info = (() => { try { return JSON.parse(r.stdout.trim().split('\n').pop()); } catch { return null; } })();
  if (r.status !== 0 || !fs.existsSync(saida)) throw new Error(`Falha na conversão de voz: ${(r.stderr || r.stdout).split('\n').slice(-8).join('\n')}`);
  return { saida, segundos: +((Date.now() - t0) / 1000).toFixed(1), ...(info ? { tom: info.tom, animacao: info.animacao, tomFinalHz: info.tomFinalHz, faixaFinal: info.faixaFinal, faixaOriginal: info.faixaOriginal } : {}) };
}

export function listarVozes(raiz) {
  const c = caminhosRvc(raiz);
  if (!fs.existsSync(c.vozes)) return [];
  return fs.readdirSync(c.vozes).filter((n) => fs.statSync(path.join(c.vozes, n)).isDirectory()).map((n) => {
    const pasta = path.join(c.vozes, n);
    const con = fs.existsSync(path.join(pasta, 'consentimento.json')) ? JSON.parse(fs.readFileSync(path.join(pasta, 'consentimento.json'), 'utf8')) : {};
    const est = estadoTreino(raiz, n) || {};
    return { voz: n, pronta: fs.existsSync(path.join(pasta, `${n}.pth`)), duracaoAudio: con.duracao, autorizada: !!con.declaracao, etapa: est.etapa || (fs.existsSync(path.join(pasta, 'dados')) ? 'importada' : '?'), progresso: est.progresso ?? 0, epoca: est.epocaModelo ?? est.epoca ?? 0 };
  });
}
export function apagarVoz(raiz, nome) {
  const c = caminhosRvc(raiz);
  if (!/^[a-z0-9_-]{2,40}$/i.test(nome || '')) throw new Error('Nome inválido.');
  const alvos = [path.join(c.vozes, nome), path.join(c.applio, 'logs', nome)];
  for (const a of alvos) fs.rmSync(a, { recursive: true, force: true });
  return { apagada: nome };
}
