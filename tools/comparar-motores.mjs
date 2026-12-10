// Compara a IMAGEM do motor JS (Chrome) com a do motor Rust (wgpu), quadro a
// quadro, nos mesmos tempos — etapa 16 da migração V5 Rust.
//   node tools/comparar-motores.mjs projects/<nome>              → 1 quadro por cena, 540×960
//   node tools/comparar-motores.mjs projects/<nome> --quadros 12 → 12 quadros espalhados
//   node tools/comparar-motores.mjs projects/<nome> --tempos 1.2,5,9.5
//   opções: --w 540 --h 960 | --limiar 8 | --saida pasta | --pular-js | --pular-rust
//           --qualidade media --perfil equilibrado (repassados ao player JS)
//   node tools/comparar-motores.mjs --a js.bmp --b rust.bmp      → só dois arquivos (BMP/PNG/PPM)
//   node tools/comparar-motores.mjs --a pasta-js --b pasta-rust  → pares de mesmo nome nas pastas
//
// Como funciona, um lado de cada vez (metade da memória num PC de 8 GB):
//   JS   — mesmo caminho do tools/comparar.mjs: Chrome headless, renderAt(t) e
//          leitura dos pixels do canvas 3D (sem JPEG: a diferença medida é do
//          motor, não da compressão). Grava js-NNN.bmp.
//   Rust — exporta o pacote .mmcena (tools/exportar-cena.mjs, sem navegador) e
//          roda `mundomodelado-render desenhar --sem-2d` por quadro (comparação
//          justa: ver declarado no fim). Grava rust-NNN.bmp.
//   Diferença por quadro: média (0–255), maior diferença de canal e % de pixels
//   acima do limiar (padrão 8, mesma régua do comparar.mjs) e acima de 32;
//   o canal alfa não entra (os dois lados são opacos).
//   Pior quadro < 1% acima do limiar = VISUALMENTE IGUAL (sai 0); 1–5% = PERTO,
//   olhar a folha; > 5% = DIFERENTE (PERTO e DIFERENTE saem 3).
//   Erro/incompleto sai 1, uso sai 2. Rodada nova apaga js-*.bmp/rust-*.bmp/
//   folha.* anteriores da saída do lado que vai rodar (lado --pular-* preserva
//   os dele): quadro velho nunca vira PASS de uma rodada que falhou.
// Folha lado a lado do pior quadro (JS | Rust | diferença em vermelho ×8):
//   folha.bmp sempre; folha.png também, se houver ffmpeg. Sem ffmpeg, sem
//   Chrome ou sem o exe, o lado que der roda e o relatório diz o que faltou —
//   nada quebra em silêncio. Node puro, nenhuma dependência nova (BMP/PNG/PPM
//   lidos e BMP escrito aqui mesmo; JPEG só via ffmpeg, se houver).
// Declarado: a camada 2D/legendas queimadas não entra em nenhum dos lados.
// O Rust exporta e desenha a camada 2D (e o filtro CSS do canvas), mas aqui
// ele roda com --sem-2d para desligar os dois: o JS lê só o canvas 3D, onde
// o DOM (legendas/rótulos/marca/passos/escurecido) e o CSS não aparecem.
// O que está no canvas dos dois lados fica: 3D + pós do palco + PiP/tela
// dividida (o renderPips do JS desenha no próprio canvas). Ver naoExportado
// no relatório. O comparar.mjs continua sendo o JS × JS; este é JS × Rust.

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { inflateSync } from 'node:zlib';
import { fileURLToPath, pathToFileURL } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rel = (a) => { const r = path.relative(raiz, a).replace(/\\/g, '/'); return !r ? '.' : r.startsWith('..') ? a : r; };

// ---------- argumentos ----------
const USO = `Uso:
  node tools/comparar-motores.mjs projects/<nome> [--quadros N | --tempos 1.2,5,9.5]
      [--w 540 --h 960] [--limiar 8] [--saida pasta] [--pular-js] [--pular-rust]
      [--qualidade media] [--perfil equilibrado]
  node tools/comparar-motores.mjs --a <arq|pasta> --b <arq|pasta>
      [--limiar 8] [--saida pasta] [--folha folha.png]
Saída do projeto (padrão): <projeto>/render/comparacao-motores/ com js-NNN.bmp,
rust-NNN.bmp, folha.bmp/png, relatorio.txt e relatorio.json.`;

function analisarArgs(args) {
  const op = { projeto: null, a: null, b: null, quadros: null, tempos: null, w: 540, h: 960, limiar: 8, saida: null, folha: null, pularJs: false, pularRust: false, qualidade: null, perfil: null };
  const comValor = { '--a': 'a', '--b': 'b', '--quadros': 'quadros', '--tempos': 'tempos', '--w': 'w', '--h': 'h', '--limiar': 'limiar', '--saida': 'saida', '--folha': 'folha', '--qualidade': 'qualidade', '--perfil': 'perfil' };
  const fornecidas = new Set();
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--ajuda' || a === '-h' || a === '--help') { console.log(USO); process.exit(0); }
    else if (a === '--pular-js' || a === '--pular-rust') { fornecidas.add(a); if (a === '--pular-js') op.pularJs = true; else op.pularRust = true; }
    else if (comValor[a]) { const v = args[++i]; if (v === undefined) throw new Error(`${a} pede um valor.\n${USO}`); fornecidas.add(a); op[comValor[a]] = v; }
    else if (!a.startsWith('--') && !op.projeto) op.projeto = a;
    else throw new Error(`opção "${a}" não existe aqui.\n${USO}`);
  }
  op.w = Number(op.w); op.h = Number(op.h); op.limiar = Number(op.limiar);
  if (!Number.isInteger(op.w) || op.w < 16 || !Number.isInteger(op.h) || op.h < 16) throw new Error('--w/--h pedem inteiros >= 16 (padrão 540×960, o tamanho da prévia).');
  if (!(op.limiar >= 0 && op.limiar <= 255)) throw new Error('--limiar pede um número de 0 a 255 (padrão 8).');
  if (op.tempos !== null) {
    op.tempos = String(op.tempos).split(',').map((s) => Number(s.trim()));
    if (!op.tempos.length || op.tempos.some((t) => !Number.isFinite(t) || t < 0)) throw new Error('--tempos pede tempos em segundos separados por vírgula, ex.: --tempos 1.2,5,9.5');
  }
  if (op.quadros !== null) {
    op.quadros = Number(op.quadros);
    if (!Number.isInteger(op.quadros) || op.quadros < 1) throw new Error('--quadros pede um inteiro >= 1.');
  }
  if (op.folha !== null && /\.[a-z0-9]+$/i.test(op.folha) && !/\.(png|bmp)$/i.test(op.folha)) throw new Error('--folha pede um destino .png ou .bmp (a folha sai sempre em .bmp e também em .png se houver ffmpeg).');
  if ((op.a || op.b) && op.projeto) throw new Error('Use ou o projeto ou --a/--b, não os dois.\n' + USO);
  if ((op.a && !op.b) || (op.b && !op.a)) throw new Error('--a e --b andam juntos.\n' + USO);
  if (!op.projeto && !op.a) throw new Error(USO);
  // opção do outro modo não é ignorada em silêncio
  const soProjeto = ['--quadros', '--tempos', '--w', '--h', '--pular-js', '--pular-rust', '--qualidade', '--perfil'];
  if (op.a) { const erradas = soProjeto.filter((o) => fornecidas.has(o)); if (erradas.length) throw new Error(`${erradas.join(', ')} só vale no modo projeto (com --a/--b valem --limiar, --saida e --folha).\n${USO}`); }
  if (op.projeto && fornecidas.has('--folha')) throw new Error('No modo projeto a folha vai para <saida>/folha.bmp|png; --folha só vale com --a/--b.\n' + USO);
  return op;
}

// ---------- imagem: BMP/PNG/PPM puros, resto via ffmpeg se houver ----------
// teto de sanidade: 1080×1920 tem 2,1 Mpx e a folha tripla 6,2 Mpx; acima
// disso é cabeçalho quebrado tentando alocar GB num PC de 8 GB
const MAX_PIXELS = 64 * 1024 * 1024;
function conferirTamanho(largura, altura, formato) {
  if (!(largura > 0) || !(altura > 0)) throw new Error(`${formato} com tamanho inválido (${largura}×${altura})`);
  if (largura * altura > MAX_PIXELS) throw new Error(`${formato} de ${largura}×${altura} é grande demais para comparar aqui (teto ${MAX_PIXELS} pixels)`);
}

export function lerBmp(buf) {
  if (buf.length < 54 || buf[0] !== 0x42 || buf[1] !== 0x4d) throw new Error('não é BMP (assinatura BM ausente)');
  const dados = buf.readUInt32LE(10);
  const largura = buf.readInt32LE(18); const alturaBruta = buf.readInt32LE(22);
  const bpp = buf.readUInt16LE(28); const compressao = buf.readUInt32LE(30);
  if (bpp !== 24 && bpp !== 32) throw new Error(`BMP de ${bpp} bits não suportado (só 24/32); converta com ffmpeg`);
  if (compressao !== 0) throw new Error('BMP comprimido não suportado; converta com ffmpeg');
  const altura = Math.abs(alturaBruta); const deCima = alturaBruta < 0;
  conferirTamanho(largura, altura, 'BMP');
  const passo = Math.floor((largura * bpp + 31) / 32) * 4;
  if (dados < 54 || dados + passo * altura > buf.length) throw new Error(`BMP truncado (${largura}×${altura} pede ${dados + passo * altura} B, arquivo tem ${buf.length} B)`);
  const px = new Uint8Array(largura * altura * 4);
  for (let y = 0; y < altura; y++) {
    const linha = dados + (deCima ? y : altura - 1 - y) * passo;
    for (let x = 0; x < largura; x++) {
      const i = linha + x * (bpp / 8); const o = (y * largura + x) * 4;
      px[o] = buf[i + 2]; px[o + 1] = buf[i + 1]; px[o + 2] = buf[i]; px[o + 3] = bpp === 32 ? buf[i + 3] : 255;
    }
  }
  return { largura, altura, px };
}

export function escreverBmp({ largura, altura, px }) {
  const passo = Math.floor((largura * 24 + 31) / 32) * 4;
  const buf = Buffer.alloc(54 + passo * altura);
  buf.write('BM', 0, 'ascii'); buf.writeUInt32LE(buf.length, 2); buf.writeUInt32LE(54, 10);
  buf.writeUInt32LE(40, 14); buf.writeInt32LE(largura, 18); buf.writeInt32LE(altura, 22);
  buf.writeUInt16LE(1, 26); buf.writeUInt16LE(24, 28); buf.writeUInt32LE(passo * altura, 34);
  for (let y = 0; y < altura; y++) {
    const linha = 54 + (altura - 1 - y) * passo;
    for (let x = 0; x < largura; x++) {
      const i = (y * largura + x) * 4; const o = linha + x * 3;
      buf[o] = px[i + 2]; buf[o + 1] = px[i + 1]; buf[o + 2] = px[i];
    }
  }
  return buf;
}

export function lerPng(buf) {
  const assinatura = [137, 80, 78, 71, 13, 10, 26, 10];
  if (buf.length < 8 || assinatura.some((v, i) => buf[i] !== v)) throw new Error('não é PNG (assinatura ausente)');
  let largura = 0; let altura = 0; let bits = 8; let tipo = 6; let entrelacado = 0;
  let paleta = null; const idats = [];
  for (let p = 8; p + 8 <= buf.length;) {
    const tam = buf.readUInt32BE(p); const nome = buf.toString('ascii', p + 4, p + 8);
    if (p + 12 + tam > buf.length) throw new Error(`PNG truncado (chunk ${nome} passa do fim do arquivo)`);
    const dados = buf.subarray(p + 8, p + 8 + tam);
    if (nome === 'IHDR') { if (tam < 13) throw new Error('PNG com IHDR curto demais'); largura = dados.readUInt32BE(0); altura = dados.readUInt32BE(4); bits = dados[8]; tipo = dados[9]; entrelacado = dados[12]; }
    else if (nome === 'PLTE') paleta = dados;
    else if (nome === 'IDAT') idats.push(dados);
    else if (nome === 'IEND') break;
    p += 12 + tam;
  }
  if (!largura || !idats.length) throw new Error('PNG sem IHDR/IDAT legível');
  conferirTamanho(largura, altura, 'PNG');
  if (entrelacado) throw new Error('PNG entrelaçado (Adam7) não suportado aqui; converta com ffmpeg para BMP/PNG comum');
  if (bits !== 8 && bits !== 16) throw new Error(`PNG de ${bits} bits não suportado (só 8/16); converta com ffmpeg`);
  if (tipo === 3 && bits !== 8) throw new Error('PNG de paleta que não é de 8 bits não suportado aqui; converta com ffmpeg');
  const canais = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[tipo];
  if (!canais) throw new Error(`PNG tipo de cor ${tipo} não suportado; converta com ffmpeg`);
  if (tipo === 3 && !paleta) throw new Error('PNG de paleta sem PLTE');
  const bytesCanal = bits / 8; const passoPx = canais * bytesCanal; const passoLinha = largura * passoPx;
  const cru = inflateSync(Buffer.concat(idats));
  if (cru.length < altura * (passoLinha + 1)) throw new Error('PNG truncado (IDAT curto)');
  const linhas = Buffer.alloc(altura * passoLinha);
  for (let y = 0; y < altura; y++) {
    const filtro = cru[y * (passoLinha + 1)]; const entrada = y * (passoLinha + 1) + 1; const saida = y * passoLinha;
    for (let x = 0; x < passoLinha; x++) {
      const a = x >= passoPx ? linhas[saida + x - passoPx] : 0;
      const b = y > 0 ? linhas[saida - passoLinha + x] : 0;
      const c = x >= passoPx && y > 0 ? linhas[saida - passoLinha + x - passoPx] : 0;
      let v = cru[entrada + x];
      if (filtro === 1) v += a; else if (filtro === 2) v += b; else if (filtro === 3) v += (a + b) >> 1;
      else if (filtro === 4) { const p = a + b - c; const pa = Math.abs(p - a); const pb = Math.abs(p - b); const pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      else if (filtro !== 0) throw new Error(`PNG com filtro ${filtro} desconhecido`);
      linhas[saida + x] = v & 255;
    }
  }
  const px = new Uint8Array(largura * altura * 4);
  for (let i = 0; i < largura * altura; i++) {
    const s = i * passoPx; const o = i * 4; const canal = (k) => linhas[s + k * bytesCanal]; // 16 bits: fica o byte alto
    if (tipo === 0) { px[o] = px[o + 1] = px[o + 2] = canal(0); px[o + 3] = 255; }
    else if (tipo === 2) { px[o] = canal(0); px[o + 1] = canal(1); px[o + 2] = canal(2); px[o + 3] = 255; }
    else if (tipo === 3) { const k = linhas[s] * 3; px[o] = paleta[k] ?? 0; px[o + 1] = paleta[k + 1] ?? 0; px[o + 2] = paleta[k + 2] ?? 0; px[o + 3] = 255; }
    else if (tipo === 4) { px[o] = px[o + 1] = px[o + 2] = canal(0); px[o + 3] = canal(1); }
    else { px[o] = canal(0); px[o + 1] = canal(1); px[o + 2] = canal(2); px[o + 3] = canal(3); }
  }
  return { largura, altura, px };
}

export function lerPpm(buf) {
  const texto = buf.toString('latin1', 0, Math.min(buf.length, 4096));
  // separadores com comentários entre tokens; depois do maxval vai UM
  // separador só (\r\n conta como um) e os pixels começam logo em seguida
  const sep = String.raw`(?:[ \t\r\n]+|#[^\n]*\n[ \t\r\n]*)+`;
  const m = texto.match(new RegExp(`^P6${sep}(\\d+)${sep}(\\d+)${sep}(\\d+)(?:\\r\\n|[ \\t\\r\\n])`));
  if (!m) throw new Error('não é PPM P6 legível');
  const largura = Number(m[1]); const altura = Number(m[2]);
  conferirTamanho(largura, altura, 'PPM');
  if (Number(m[3]) !== 255) throw new Error('PPM com maxval diferente de 255 não suportado');
  const inicio = m[0].length; const px = new Uint8Array(largura * altura * 4);
  if (buf.length < inicio + largura * altura * 3) throw new Error('PPM truncado');
  for (let i = 0; i < largura * altura; i++) { px.set([buf[inicio + i * 3], buf[inicio + i * 3 + 1], buf[inicio + i * 3 + 2], 255], i * 4); }
  return { largura, altura, px };
}

const temFfmpeg = () => spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).status === 0;

export function lerImagem(arq) {
  if (!fs.existsSync(arq)) throw new Error(`não achei ${arq}`);
  const buf = fs.readFileSync(arq);
  const ext = path.extname(arq).toLowerCase();
  let erroPuro = null;
  try {
    if (ext === '.bmp') return lerBmp(buf);
    if (ext === '.png') return lerPng(buf);
    if (ext === '.ppm') return lerPpm(buf);
  } catch (e) { erroPuro = e; if (!temFfmpeg()) throw new Error(`${path.basename(arq)}: ${e.message} (e não há ffmpeg para converter)`); }
  // JPEG ou formato que o leitor puro não pegou: ffmpeg converte p/ BMP temporário
  if (!temFfmpeg()) throw new Error(`${path.basename(arq)}: formato ${ext || '(sem extensão)'} precisa de ffmpeg para converter, e ele não está no PATH. Converta para BMP/PNG e tente de novo.`);
  const tmp = path.join(os.tmpdir(), `comparar-motores-${process.pid}-${path.basename(arq)}.bmp`);
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', arq, tmp], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`${path.basename(arq)}: ${erroPuro ? `${erroPuro.message}; ` : ''}ffmpeg também não converteu: ${(r.stderr || '').split('\n').filter(Boolean).slice(-1)[0] || `código ${r.status}`}`);
  try { return lerBmp(fs.readFileSync(tmp)); } finally { fs.rmSync(tmp, { force: true }); }
}

// ---------- diferença ----------
export function diferenca(a, b, limiar = 8) {
  if (a.largura !== b.largura || a.altura !== b.altura) throw new Error(`tamanhos diferentes: ${a.largura}×${a.altura} × ${b.largura}×${b.altura} (compare no mesmo tamanho; no projeto use --w/--h)`);
  const px = a.largura * a.altura;
  if (!px) throw new Error('imagem vazia (0 pixels) não dá para comparar');
  let soma = 0; let max = 0; let acima = 0; let acima32 = 0;
  for (let i = 0; i < a.px.length; i += 4) {
    const dr = Math.abs(a.px[i] - b.px[i]); const dg = Math.abs(a.px[i + 1] - b.px[i + 1]); const db = Math.abs(a.px[i + 2] - b.px[i + 2]);
    const d = (dr + dg + db) / 3;
    soma += d; if (Math.max(dr, dg, db) > max) max = Math.max(dr, dg, db);
    if (d > limiar) acima++; if (d > 32) acima32++;
  }
  return { media: +(soma / px).toFixed(3), max, pct: +((acima / px) * 100).toFixed(3), pct32: +((acima32 / px) * 100).toFixed(3), identico: soma === 0 };
}

function folhaTripla(a, b) {
  const { largura: W, altura: H } = a; const sep = 4; const largura = W * 3 + sep * 2;
  const px = new Uint8Array(largura * H * 4).fill(255);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    const d = Math.min(255, Math.round(((Math.abs(a.px[i] - b.px[i]) + Math.abs(a.px[i + 1] - b.px[i + 1]) + Math.abs(a.px[i + 2] - b.px[i + 2])) / 3) * 8));
    px.set([a.px[i], a.px[i + 1], a.px[i + 2], 255], (y * largura + x) * 4);
    px.set([b.px[i], b.px[i + 1], b.px[i + 2], 255], (y * largura + W + sep + x) * 4);
    px.set([d, 0, 0, 255], (y * largura + (W + sep) * 2 + x) * 4);
  }
  return { largura, altura: H, px };
}

// grava folha.bmp sempre; folha.png se houver ffmpeg. Devolve o que gravou + avisos.
function gravarFolha(a, b, destinoSemExt) {
  const bmp = `${destinoSemExt}.bmp`;
  fs.mkdirSync(path.dirname(bmp), { recursive: true });
  fs.rmSync(`${destinoSemExt}.png`, { force: true }); // png de rodada anterior não fica fingindo ser desta
  fs.writeFileSync(bmp, escreverBmp(folhaTripla(a, b)));
  const gravados = [bmp]; const avisos = [];
  if (temFfmpeg()) {
    const png = `${destinoSemExt}.png`;
    const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', bmp, png], { encoding: 'utf8' });
    if (r.status === 0) gravados.push(png); else avisos.push(`ffmpeg não gerou a folha.png (${(r.stderr || '').split('\n').filter(Boolean).slice(-1)[0] || 'erro'}); ficou a folha.bmp`);
  } else avisos.push('sem ffmpeg: folha só em .bmp (folha.png não gerada)');
  return { gravados, avisos };
}

function veredito(piorPct) { return piorPct < 1 ? 'VISUALMENTE IGUAL' : piorPct < 5 ? 'PERTO — olhar a folha' : 'DIFERENTE'; }

// ---------- modo arquivos (--a × --b) ----------
function modoArquivos(op) {
  const pares = []; const avisos = [];
  const ehPasta = (p) => fs.existsSync(p) && fs.statSync(p).isDirectory();
  if (ehPasta(op.a) && ehPasta(op.b)) {
    const imagens = (p) => fs.readdirSync(p).filter((n) => /\.(bmp|png|ppm|jpe?g)$/i.test(n));
    const emA = imagens(op.a); const emB = new Set(imagens(op.b));
    const nomes = emA.filter((n) => emB.has(n)).sort();
    if (!nomes.length) throw new Error(`nenhum par de mesmo nome (.bmp/.png/.ppm/.jpg) entre ${op.a} e ${op.b}`);
    const semPar = [...emA.filter((n) => !emB.has(n)), ...[...emB].filter((n) => !emA.includes(n))].sort();
    if (semPar.length) avisos.push(`${semPar.length} imagem(ns) sem par de mesmo nome ficaram fora da comparação: ${semPar.join(', ')}`);
    for (const n of nomes) pares.push({ nome: n, arqA: path.join(op.a, n), arqB: path.join(op.b, n) });
  } else if (!ehPasta(op.a) && !ehPasta(op.b)) pares.push({ nome: `${path.basename(op.a)} × ${path.basename(op.b)}`, arqA: op.a, arqB: op.b });
  else throw new Error('--a e --b precisam ser os dois arquivos ou as duas pastas');

  const quadros = []; let pior = null;
  for (const p of pares) {
    const a = lerImagem(p.arqA); const b = lerImagem(p.arqB);
    const d = diferenca(a, b, op.limiar);
    quadros.push({ nome: p.nome, largura: a.largura, altura: a.altura, ...d });
    console.log(`${p.nome}: ${a.largura}×${a.altura} · média ${d.media} · máx ${d.max} · ${d.pct}% dos pixels > ${op.limiar} · ${d.pct32}% > 32${d.identico ? ' · IDÊNTICO pixel a pixel' : ''}`);
    if (!pior || d.pct > pior.d.pct) pior = { d, a, b, nome: p.nome };
  }
  let folha = [];
  const destinoFolha = op.folha ? op.folha.replace(/\.(png|bmp)$/i, '') : op.saida ? path.join(op.saida, 'folha') : null;
  if (destinoFolha) { const f = gravarFolha(pior.a, pior.b, destinoFolha); folha = f.gravados; avisos.push(...f.avisos); }
  const v = veredito(pior.d.pct);
  console.log(`Pior: ${pior.nome} → ${pior.d.pct}% acima de ${op.limiar} · ${v}${folha.length ? ` · folha: ${folha.map(rel).join(', ')}` : ''}`);
  for (const aviso of avisos) console.log(`Aviso: ${aviso}`);
  if (op.saida) {
    fs.mkdirSync(op.saida, { recursive: true });
    const relatorio = { modo: 'arquivos', a: op.a, b: op.b, limiar: op.limiar, quadros, pior: { nome: pior.nome, ...pior.d }, veredito: v, folha: folha.map(rel), avisos };
    fs.writeFileSync(path.join(op.saida, 'relatorio.json'), JSON.stringify(relatorio, null, 2));
    console.log(`Relatório: ${rel(path.join(op.saida, 'relatorio.json'))}`);
  }
  return pior.d.pct < 1 ? 0 : 3;
}

// ---------- modo projeto (JS × Rust) ----------
async function quadrosJs(op, tempos, saida) {
  let puppeteer; let acharNavegador;
  try { puppeteer = (await import('puppeteer-core')).default; } catch { throw new Error('puppeteer-core não está instalado (rode npm install no kit) — lado JS pulado'); }
  try { ({ acharNavegador } = await import('./navegador.mjs')); } catch (e) { throw new Error(`não carreguei tools/navegador.mjs (${e.message}) — lado JS pulado`); }
  let exeChrome;
  try { exeChrome = acharNavegador(); } catch (e) { throw new Error(`Chrome/Edge/Chromium não encontrado (${e.message}) — lado JS pulado; rode onde há Chrome ou compare arquivos prontos com --a/--b`); }
  if (!exeChrome) throw new Error('Chrome/Edge/Chromium não encontrado nesta máquina — lado JS pulado; rode onde há Chrome (ou aponte CHROME_PATH) ou compare arquivos prontos com --a/--b');
  const { startServer } = await import('./serve.mjs');
  const { server, port } = await startServer(0);
  let browser;
  try {
    try {
      browser = await puppeteer.launch({ executablePath: exeChrome, headless: 'new', args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--hide-scrollbars'], defaultViewport: { width: op.w, height: op.h } });
    } catch (e) { throw new Error(`o navegador não abriu (${exeChrome}): ${e.message} — lado JS pulado`); }
    const page = await browser.newPage();
    const extra = `${op.qualidade ? `&qualidade=${encodeURIComponent(op.qualidade)}` : ''}${op.perfil ? `&perfil=${encodeURIComponent(op.perfil)}` : ''}`;
    await page.goto(`http://127.0.0.1:${port}/engine/player.html?projeto=${encodeURIComponent(op.projeto)}&render=1&w=${op.w}&h=${op.h}${extra}`);
    await page.waitForFunction('window.__pronto === true || window.__erro', { timeout: 300000 });
    const erro = await page.evaluate('window.__erro'); if (erro) throw new Error(`player JS: ${erro}`);
    for (const [k, t] of tempos.entries()) {
      const lido = await page.evaluate((x) => {
        window.renderAt(x);
        const c = document.getElementById('tela');
        const p = document.createElement('canvas'); p.width = c.width; p.height = c.height;
        const g = p.getContext('2d'); g.drawImage(c, 0, 0);
        return { largura: c.width, altura: c.height, dados: Array.from(g.getImageData(0, 0, p.width, p.height).data) };
      }, t);
      if (lido.largura !== op.w || lido.altura !== op.h) throw new Error(`canvas JS saiu ${lido.largura}×${lido.altura}, esperado ${op.w}×${op.h} (ajuste --w/--h)`);
      fs.writeFileSync(path.join(saida, `js-${String(k).padStart(3, '0')}.bmp`), escreverBmp({ largura: op.w, altura: op.h, px: Uint8Array.from(lido.dados) }));
    }
  } finally { if (browser) await browser.close().catch(() => {}); server.close(); }
}

async function quadrosRust(op, tempos, sb, saida) {
  const { acharExe, quadroDaCapa } = await import('./render-rust.mjs');
  const { exe, origem } = acharExe(); // mesma busca do render-rust; erro já vem explicado. Antes de exportar: sem exe, não gasta a exportação
  console.log(`Motor rust: ${rel(exe)} (${origem})`);
  const pacote = path.join(saida, 'pacote.mmcena');
  const exp = spawnSync(process.execPath, [path.join(raiz, 'tools', 'exportar-cena.mjs'), op.projeto, '--binario', '--saida', pacote], { cwd: raiz, stdio: 'inherit' });
  if (exp.status !== 0) throw new Error('a exportação do pacote .mmcena falhou (acima) — lado Rust pulado');
  const mapa = [];
  for (const [k, t] of tempos.entries()) {
    const { cena, quadro } = quadroDaCapa(sb, t);
    mapa.push({ cena, quadro });
    const destino = path.join(saida, `rust-${String(k).padStart(3, '0')}.bmp`);
    // --sem-2d: comparação justa com o canvas 3D que o lado JS lê (sem
    // camada 2D nem filtro CSS; PiP/tela dividida ficam, estão no canvas)
    const r = spawnSync(exe, ['desenhar', pacote, String(cena), String(quadro), destino, String(op.w), String(op.h), '--sem-2d'], { cwd: raiz, stdio: 'inherit' });
    if (r.status !== 0 || !fs.existsSync(destino)) throw new Error(`o exe falhou no quadro t=${t}s (cena ${cena}, quadro ${quadro}, código ${r.status ?? '?'}) — lado Rust incompleto`);
  }
  return mapa;
}

async function modoProjeto(op) {
  const pasta = path.resolve(raiz, op.projeto);
  const lerJSON = (arq, padrao = null) => { try { return JSON.parse(fs.readFileSync(arq, 'utf8')); } catch { return padrao; } };
  const bruto = lerJSON(path.join(pasta, 'storyboard.json'));
  if (!bruto) throw new Error(`Não achei (ou não li) ${op.projeto}/storyboard.json. Confira o caminho do projeto.`);
  const { prepararStoryboard } = await import('../engine/padroes.js');
  const palavras = lerJSON(path.join(pasta, bruto.palavras || 'palavras.json'), []);
  const frases = lerJSON(path.join(pasta, 'frases.json'), []);
  const canal = bruto.creditos === false ? null : lerJSON(path.join(raiz, 'config', 'canal.json'));
  const { sb } = prepararStoryboard(bruto, { frases, palavras, canal, lerArquivo: (n) => { try { return fs.readFileSync(path.join(pasta, n), 'utf8'); } catch { return null; } } });

  if (!(sb.duracao > 0) || !(sb.formato?.fps > 0)) throw new Error(`storyboard de ${op.projeto} sem duração/fps utilizável (duracao=${sb.duracao}, fps=${sb.formato?.fps})`);
  const tempos = (op.tempos ?? (op.quadros ? Array.from({ length: op.quadros }, (_, i) => ((i + 0.5) / op.quadros) * sb.duracao) : sb.cenas.map((c) => (c.inicio + c.fim) / 2)))
    .map((t) => Math.min(Math.max(t, 0), Math.max(0, sb.duracao - 1 / sb.formato.fps)));
  if (!tempos.length) throw new Error(`storyboard de ${op.projeto} sem cenas para amostrar; passe --tempos ou --quadros`);
  const saida = op.saida ? path.resolve(raiz, op.saida) : path.join(pasta, 'render', 'comparacao-motores');
  fs.mkdirSync(saida, { recursive: true });
  console.log(`${op.projeto}: ${tempos.length} quadros em ${op.w}×${op.h} · tempos ${tempos.map((t) => t.toFixed(2)).join(', ')}s · saída ${rel(saida)}`);

  // quadro/folha de rodada anterior não entra nesta: apaga o do lado que vai
  // rodar (e a folha, que é refeita); lado --pular-* preserva os dele de propósito
  const apagarPadrao = (padrao) => { for (const n of fs.readdirSync(saida)) if (padrao.test(n)) fs.rmSync(path.join(saida, n), { force: true }); };
  apagarPadrao(/^folha\.(bmp|png)$/);
  if (!op.pularJs) apagarPadrao(/^js-\d+\.bmp$/);
  if (!op.pularRust) { apagarPadrao(/^rust-\d+\.bmp$/); apagarPadrao(/^pacote\.mmcena(\.manifesto\.json)?$/); }

  const avisos = []; let mapaRust = null;
  if (op.pularJs) avisos.push('lado JS pulado (--pular-js): usando js-NNN.bmp que já estiverem na saída');
  else { try { await quadrosJs(op, tempos, saida); } catch (e) { avisos.push(e.message); } }
  if (op.pularRust) avisos.push('lado Rust pulado (--pular-rust): usando rust-NNN.bmp que já estiverem na saída');
  else { try { mapaRust = await quadrosRust(op, tempos, sb, saida); } catch (e) { avisos.push(e.message); } }

  const quadros = []; let pior = null;
  for (const [k, t] of tempos.entries()) {
    const arqJs = path.join(saida, `js-${String(k).padStart(3, '0')}.bmp`);
    const arqRust = path.join(saida, `rust-${String(k).padStart(3, '0')}.bmp`);
    const temJs = fs.existsSync(arqJs); const temRust = fs.existsSync(arqRust);
    if (!temJs || !temRust) { quadros.push({ t: +t.toFixed(3), faltou: !temJs && !temRust ? 'js+rust' : !temJs ? 'js' : 'rust' }); continue; }
    let a; let b;
    try { a = lerImagem(arqJs); b = lerImagem(arqRust); } catch (e) { quadros.push({ t: +t.toFixed(3), faltou: 'leitura', erro: e.message }); continue; }
    if (a.largura !== op.w || a.altura !== op.h || b.largura !== op.w || b.altura !== op.h) {
      quadros.push({ t: +t.toFixed(3), faltou: 'tamanho', erro: `js ${a.largura}×${a.altura}, rust ${b.largura}×${b.altura}, esperado ${op.w}×${op.h} (quadro reaproveitado de outro tamanho? rode sem --pular-* ou ajuste --w/--h)` });
      continue;
    }
    const d = diferenca(a, b, op.limiar);
    const linha = { t: +t.toFixed(3), ...(mapaRust?.[k] ?? {}), ...d };
    quadros.push(linha);
    console.log(`t=${linha.t}s${mapaRust ? ` (cena ${mapaRust[k].cena}, quadro ${mapaRust[k].quadro})` : ''}: média ${d.media} · máx ${d.max} · ${d.pct}% dos pixels > ${op.limiar} · ${d.pct32}% > 32${d.identico ? ' · IDÊNTICO' : ''}`);
    if (!pior || d.pct > pior.d.pct) pior = { d, a, b, t: linha.t };
  }
  for (const aviso of avisos) console.log(`Aviso: ${aviso}`);

  const manifesto = lerJSON(path.join(saida, 'pacote.mmcena.manifesto.json'));
  const naoExportado = manifesto?.naoExportado ?? null;
  let folha = [];
  if (pior) { const f = gravarFolha(pior.a, pior.b, path.join(saida, 'folha')); folha = f.gravados; for (const aviso of f.avisos) { avisos.push(aviso); console.log(`Aviso: ${aviso}`); } }
  const completo = quadros.length === tempos.length && quadros.every((q) => !q.faltou);
  const v = pior ? veredito(pior.d.pct) : 'SEM COMPARAÇÃO (faltou um lado)';
  const relatorio = { modo: 'projeto', projeto: op.projeto, largura: op.w, altura: op.h, limiar: op.limiar, sem2d: true, tempos: tempos.map((t) => +t.toFixed(3)), quadros, pior: pior ? { t: pior.t, ...pior.d } : null, veredito: v, completo, folha: folha.map(rel), naoExportado, avisos, declarado: 'camada 2D/legendas queimadas e filtro CSS do canvas fora dos dois lados (JS lê só o canvas 3D; Rust exporta/desenha a camada 2D, mas a comparação roda com --sem-2d; PiP/tela dividida ficam, estão no canvas dos dois lados)' };
  fs.writeFileSync(path.join(saida, 'relatorio.json'), JSON.stringify(relatorio, null, 2));
  const txt = [`${op.projeto} · JS × Rust · ${op.w}×${op.h} · limiar ${op.limiar}`, ...quadros.map((q) => q.faltou ? `t=${q.t}s: sem comparação (${q.faltou}${q.erro ? `: ${q.erro}` : ''})` : `t=${q.t}s: média ${q.media} · máx ${q.max} · ${q.pct}% > ${op.limiar} · ${q.pct32}% > 32${q.identico ? ' · IDÊNTICO' : ''}`), `Veredito: ${v}${pior ? ` (pior t=${pior.t}s, ${pior.d.pct}%)` : ''}`, ...(naoExportado ? [`Não exportado p/ o Rust: ${naoExportado.join('; ') || '(nada)'}`] : []), ...avisos.map((a) => `Aviso: ${a}`), relatorio.declarado];
  fs.writeFileSync(path.join(saida, 'relatorio.txt'), txt.join('\n') + '\n');
  console.log(`${v}${pior ? ` · pior quadro t=${pior.t}s → ${pior.d.pct}% acima de ${op.limiar} (média ${pior.d.media})` : ''} · relatório${folha.length ? ' e folha' : ''} em ${rel(saida)}`);
  if (!completo) return 1;
  return pior.d.pct < 1 ? 0 : 3;
}

async function main() {
  let op;
  try { op = analisarArgs(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exit(2); }
  try { process.exit(op.a ? modoArquivos(op) : await modoProjeto(op)); }
  catch (e) { console.error(`Falhou: ${e.message}`); process.exit(1); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
