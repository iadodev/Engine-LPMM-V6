// Monta o kit para distribuir, em DUAS versões (mesmo código, guia do agente ajustado ao aparelho):
//   npm run empacotar                 → dist/kit-video-3d-computador.zip e dist/kit-video-3d-celular.zip
//   npm run empacotar -- celular      → só uma
// Fica de fora: node_modules, .voz (voz instalada), .env (chaves), renders, voz configurada e logs.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(raiz, 'dist');
fs.mkdirSync(dist, { recursive: true });
const pedidas = process.argv.slice(2).filter((a) => ['computador', 'celular'].includes(a));
const alvos = pedidas.length ? pedidas : ['computador', 'celular'];

const FORA = [
  /(^|\/)node_modules(\/|$)/, /(^|\/)\.voz(\/|$)/, /(^|\/)\.studio(\/|$)/, /(^|\/)\.git(\/|$)/, /(^|\/)dist(\/|$)/, /(^|\/)\.env$/, /^tools\/_tmp(\/|$)/,
  /^projects\/(?!exemplo-casa(\/|$)|exemplo-asfalto(\/|$)|vitrine(\/|$)|vitrine-v3(\/|$)|exemplo-v4(\/|$)|exemplo-v5(\/|$)|dia-e-noite(\/|$))[^/]+/, /^projects\/[^/]+\/render(\/|$)/, /\.log$/, /(^|\/)\.serve/, /^config\/voz\.json$/,
  /^projects\/[^/]+\/narracao\.(base|rvc)\.wav$/, /^tools\/dev(\/|$)/,
  // privacidade: a narração com a voz personalizada não vai dentro do kit (o modelo da voz nunca vai: fica em .voz/)
  /^projects\/dia-e-noite\/(narracao\.(wav|mp3)|voz\.json)$/,
  /^package-lock\.json$/, /(^|\/)\.gitignore$/,
];
const trocaAlvo = (arq, bloco) => {
  const s = fs.readFileSync(arq, 'utf8');
  const a = s.indexOf('<!-- ALVO -->');
  const b = s.indexOf('<!-- /ALVO -->');
  if (a < 0 || b < 0) return;
  fs.writeFileSync(arq, `${s.slice(0, a)}${bloco.trim()}\n${s.slice(b + '<!-- /ALVO -->'.length).replace(/^\n/, '')}`);
};

for (const alvo of alvos) {
  const stage = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'kit-video-3d-')), `kit-video-3d-${alvo}`);
  fs.mkdirSync(stage, { recursive: true });
  // tools/voz/app (app antigo, substituído pelo Render Studio em web/) e os .bat do Windows ficam fora do kit do celular
  const foraAlvo = alvo === 'celular' ? [/^tools\/voz\/app(\/|$)/, /\.bat$/, /^projects\/exemplo-v5(\/|$)/] : [];
  fs.cpSync(raiz, stage, { recursive: true, filter: (src) => { const rel = path.relative(raiz, src).replace(/\\/g, '/'); return !rel || ![...FORA, ...foraAlvo].some((r) => r.test(rel)); } });
  trocaAlvo(path.join(stage, 'AGENTE.md'), fs.readFileSync(path.join(raiz, 'docs', `alvo-${alvo}.md`), 'utf8'));
  trocaAlvo(path.join(stage, 'PROMPT.md'), fs.readFileSync(path.join(raiz, 'docs', `prompt-${alvo}.md`), 'utf8'));
  fs.writeFileSync(path.join(stage, 'VERSAO.txt'), `Kit de Vídeos 3D MundoModelado ${alvo === 'celular' ? 'v4 — versão CELULAR (app do Claude, nuvem)' : 'v5 — versão COMPUTADOR'}\n`);
  const zip = path.join(dist, `kit-video-3d-${alvo}.zip`);
  fs.rmSync(zip, { force: true });
  let r;
  const base = path.dirname(stage);
  const nome = path.basename(stage);
  if (process.platform === 'win32') {
    const tarWin = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe');
    r = fs.existsSync(tarWin)
      ? spawnSync(tarWin, ['-a', '-c', '-f', zip, '-C', base, nome], { encoding: 'utf8' })
      : spawnSync('powershell', ['-NoProfile', '-Command', `Compress-Archive -Path '${stage}' -DestinationPath '${zip}' -Force`], { encoding: 'utf8' });
  } else r = spawnSync('zip', ['-r', '-q', '-X', zip, nome], { cwd: base, encoding: 'utf8' });
  if (r.status !== 0) { console.error(`Não consegui criar ${path.basename(zip)}: ${r.stderr || r.error}`); process.exit(1); }
  let n = 0;
  (function conta(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.isDirectory()) conta(path.join(d, e.name)); else n++; } })(stage);
  fs.rmSync(base, { recursive: true, force: true });
  console.log(`Kit ${alvo}: dist/${path.basename(zip)} (${(fs.statSync(zip).size / 1e6).toFixed(1)} MB, ${n} arquivos).`);
}
