// Conferência do pacote binário .mmcena v1 (etapa 4 da V5 Rust).
//
// Lê o binário (docs/FORMATO-PACOTE-V1.md), reconstrói as matrizes mundo a
// partir das matrizes LOCAIS + hierarquia e compara contra o JSON de trilhas
// da etapa 3 (tools/exportar-cena.mjs --trilhas). Também confere: cabeçalho e
// sha256, tabela de seções, manifesto embutido = arquivo ao lado, registries
// compartilhados de geometria/material (= união das cenas do JSON), hashes dos
// dados crus (position/uv/skin/índice/instâncias batem com os hashes do JSON),
// câmera/luzes/fundo/névoa por quadro, visibilidade/material/geometria/
// instâncias por quadro e a lista de não exportados.
//
// Normal (i8) e cor (u8) são quantizadas: o original não volta do binário,
// então aqui se confere tamanho/codificação e o erro máximo DECLARADO no
// manifesto (medido na escrita contra o original) contra o teto teórico.
//
// Uso:
//   node tools/conferir-pacote.mjs /tmp/pacote.mmcena /tmp/pacote-trilhas.json
// Saída: resumo + PASS/FAIL; código de saída 0 só se tudo conferir.

import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { resolve } from 'node:path';

const [caminhoBin, caminhoJson] = process.argv.slice(2);
if (!caminhoBin || !caminhoJson) {
  console.error('Uso: node tools/conferir-pacote.mjs <pacote.mmcena> <pacote-trilhas.json>');
  process.exit(2);
}
let buf; let json;
try {
  buf = readFileSync(resolve(caminhoBin));
  json = JSON.parse(readFileSync(resolve(caminhoJson), 'utf8'));
} catch (e) {
  console.error(`FAIL: não deu pra ler os arquivos de entrada (${e.message})`);
  process.exit(1);
}
if (buf.length < 96) {
  console.error(`FAIL: pacote truncado (${buf.length} B, menor que o cabeçalho de 96 B)`);
  process.exit(1);
}
const sha = (dados) => createHash('sha256').update(dados).digest('hex');
const falhas = [];
const conferir = (cond, msg) => { if (!cond) falhas.push(msg); };
const igualJson = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ---------- cabeçalho + tabela de seções ----------
conferir(buf.length >= 96, 'arquivo menor que o cabeçalho de 96 B');
conferir(buf.toString('latin1', 0, 8) === 'MMCENA\0\0', 'magic não é MMCENA');
const versao = buf.readUInt32LE(8);
const tamCabecalho = buf.readUInt32LE(12);
const flags = buf.readUInt32LE(16); // etapa 12: bit0 = seção em deflate cru
conferir((flags & ~1) === 0, `flags do cabeçalho desconhecidas: ${flags}`);
const nSecoes = buf.readUInt32LE(20);
conferir(versao === 1, `versão do formato ${versao} != 1`);
conferir(tamCabecalho === 96, `tamanho do cabeçalho ${tamCabecalho} != 96`);
const manifestoOffset = Number(buf.readBigUInt64LE(24));
const manifestoTamanho = Number(buf.readBigUInt64LE(32));
const shaCabecalho = buf.toString('hex', 48, 80);
conferir(sha(buf.subarray(tamCabecalho)) === shaCabecalho, 'sha256 do cabeçalho não bate com o conteúdo');

if (tamCabecalho + nSecoes * 32 > buf.length) {
  console.error(`FAIL: tabela de seções (${nSecoes} seções) passa do fim do arquivo (${buf.length} B)`);
  process.exit(1);
}
const secoes = new Map();
for (let i = 0; i < nSecoes; i++) {
  const p = tamCabecalho + i * 32;
  const tipo = buf.readUInt32LE(p);
  const tamanhoDescomprimido = buf.readUInt32LE(p + 4); // etapa 12; 0 = crua
  const offset = Number(buf.readBigUInt64LE(p + 8));
  const tamanho = Number(buf.readBigUInt64LE(p + 16)); // tamanho no arquivo
  const count = Number(buf.readBigUInt64LE(p + 24));
  conferir(offset % 8 === 0, `seção tipo ${tipo} desalinhada (offset ${offset})`);
  conferir(offset + tamanho <= buf.length, `seção tipo ${tipo} passa do fim do arquivo`);
  conferir(!secoes.has(tipo), `seção tipo ${tipo} duplicada`);
  conferir(tamanhoDescomprimido === 0 || (flags & 1) === 1,
    `seção tipo ${tipo} comprimida sem flags bit0`);
  let dados = buf.subarray(offset, offset + tamanho);
  if (tamanhoDescomprimido) {
    try { dados = inflateRawSync(dados); } catch { dados = Buffer.alloc(0); }
    conferir(dados.length === tamanhoDescomprimido,
      `seção tipo ${tipo}: descompactada com ${dados.length} B, declarado ${tamanhoDescomprimido}`);
  }
  secoes.set(tipo, { tipo, offset, tamanho, tamanhoDescomprimido, count, dados });
}
for (const tipo of [1, 2, 3, 4]) conferir(secoes.has(tipo), `seção tipo ${tipo} ausente`);
const ordenadas = [...secoes.values()].sort((a, b) => a.offset - b.offset);
for (let i = 1; i < ordenadas.length; i++) {
  conferir(ordenadas[i].offset >= ordenadas[i - 1].offset + ordenadas[i - 1].tamanho,
    `seções ${ordenadas[i - 1].tipo} e ${ordenadas[i].tipo} se sobrepõem`);
}

// ---------- manifesto ----------
const secManifesto = secoes.get(1);
if (!secManifesto || !secoes.has(2) || !secoes.has(3) || !secoes.has(4)) {
  console.error('FAIL: seção obrigatória ausente (manifesto/geometria/instâncias/trilhas)');
  process.exit(1);
}
conferir(secManifesto.offset === manifestoOffset && secManifesto.tamanho === manifestoTamanho,
  'offset/tamanho do manifesto no cabeçalho != tabela de seções');
let manifesto;
try { manifesto = JSON.parse(secManifesto.dados.toString('utf8')); } catch (e) {
  console.error(`FAIL: manifesto do pacote não é JSON válido (${e.message})`);
  process.exit(1);
}
conferir(manifesto.formato === 'mundomodelado-pacote-cena-binario', 'formato do manifesto inesperado');
conferir(manifesto.versaoFormato === 1, 'versaoFormato do manifesto != 1');
conferir(manifesto.endianness === 'little', 'endianness do manifesto != little');
conferir(manifesto.projeto === json.projeto, 'projeto do manifesto != JSON');
conferir(manifesto.hashPacoteTrilhas === json.hashPacote, 'hashPacoteTrilhas != hashPacote do JSON');
const caminhoManifestoLado = `${resolve(caminhoBin)}.manifesto.json`;
if (existsSync(caminhoManifestoLado)) {
  conferir(readFileSync(caminhoManifestoLado).equals(secManifesto.dados),
    'manifesto ao lado do binário difere da seção MANIFESTO');
}
for (const s of manifesto.secoes) {
  const sec = [...secoes.values()].find((x) => x.tipo === s.tipo);
  // tamanho do manifesto = conteúdo lógico (descomprimido), como antes
  if (s.tamanho !== undefined) conferir(sec && sec.dados.length === s.tamanho, `tamanho da seção ${s.nome} no manifesto != conteúdo da seção`);
  if (s.tamanhoArquivo !== undefined) {
    conferir(sec && sec.tamanho === s.tamanhoArquivo, `tamanhoArquivo da seção ${s.nome} no manifesto != tabela`);
    conferir(s.codificacao === 'deflate-cru' && sec.tamanhoDescomprimido === s.tamanho,
      `seção ${s.nome}: codificação/tamanhoDescomprimido incoerentes`);
  }
}

const secGeo = secoes.get(2).dados;
const secInst = secoes.get(3).dados;
const secTrilhas = secoes.get(4).dados;
const f64s = (secao, offset, n) => {
  const out = new Array(n);
  for (let i = 0; i < n; i++) out[i] = secao.readDoubleLE(offset + i * 8);
  return out;
};
const dentro = (secao, offset, tamanho, rotulo) => {
  conferir(Number.isInteger(offset) && offset >= 0 && offset + tamanho <= secao.length,
    `${rotulo}: offset/tamanho fora da seção (${offset}+${tamanho} > ${secao.length})`);
};

// ---------- registries compartilhados ----------
const geoJsonPorHash = new Map();
const matJsonPorHash = new Map();
for (const tr of json.trilhas) {
  for (const g of tr.base.geometrias) if (!geoJsonPorHash.has(g.hash)) geoJsonPorHash.set(g.hash, g);
  for (const m of tr.base.materiais) if (!matJsonPorHash.has(m.hash)) matJsonPorHash.set(m.hash, m);
}
conferir(manifesto.geometrias.length === geoJsonPorHash.size,
  `registry de geometrias ${manifesto.geometrias.length} != união do JSON ${geoJsonPorHash.size}`);
conferir(manifesto.materiais.length === matJsonPorHash.size,
  `registry de materiais ${manifesto.materiais.length} != união do JSON ${matJsonPorHash.size}`);
conferir(secoes.get(2).count === manifesto.geometrias.length, 'count da seção GEOMETRIA != registry');

let atributosCrusConferidos = 0;
for (const g of manifesto.geometrias) {
  const gj = geoJsonPorHash.get(g.hash);
  conferir(!!gj, `geometria ${g.hash.slice(0, 8)} do binário não está no JSON`);
  if (!gj) continue;
  conferir(g.tipo === gj.tipo && g.vertices === gj.vertices && g.indices === gj.indices,
    `geometria ${g.hash.slice(0, 8)}: tipo/vértices/índices diferem do JSON`);
  conferir(igualJson(g.grupos, gj.grupos) && igualJson(g.drawRange, gj.drawRange) && igualJson(g.morphs, gj.morphs),
    `geometria ${g.hash.slice(0, 8)}: grupos/drawRange/morphs diferem do JSON`);
  for (const [nome, a] of Object.entries(g.atributos)) {
    const aj = gj.atributos[nome];
    conferir(!!aj, `geometria ${g.hash.slice(0, 8)}: atributo ${nome} não está no JSON`);
    if (!aj) continue;
    conferir(a.itemSize === aj.itemSize && a.count === aj.count && a.tipoOriginal === aj.tipo,
      `geometria ${g.hash.slice(0, 8)} atributo ${nome}: itemSize/count/tipo diferem`);
    conferir(a.hashOriginal === aj.hash, `geometria ${g.hash.slice(0, 8)} atributo ${nome}: hashOriginal difere`);
    dentro(secGeo, a.offset, a.tamanho, `geometria ${g.hash.slice(0, 8)} atributo ${nome}`);
    const blob = secGeo.subarray(a.offset, a.offset + a.tamanho);
    if (a.codificacao === 'cru') {
      conferir(sha(blob) === aj.hash, `geometria ${g.hash.slice(0, 8)} atributo ${nome}: dados crus não batem com o hash do JSON`);
      atributosCrusConferidos++;
    } else if (a.codificacao === 'normal-i8' || a.codificacao === 'cor-u8') {
      const escala = a.codificacao === 'normal-i8' ? 127 : 255;
      conferir(a.tamanho === a.count * a.itemSize, `geometria ${g.hash.slice(0, 8)} atributo ${nome}: tamanho quantizado errado`);
      conferir(a.erroMaximo <= 0.5 / escala + 1e-12 || a.clampados > 0,
        `geometria ${g.hash.slice(0, 8)} atributo ${nome}: erroMaximo ${a.erroMaximo} acima do teto teórico sem clamp`);
    } else {
      falhas.push(`geometria ${g.hash.slice(0, 8)} atributo ${nome}: codificação desconhecida ${a.codificacao}`);
    }
  }
  conferir(Object.keys(g.atributos).length === Object.keys(gj.atributos).length,
    `geometria ${g.hash.slice(0, 8)}: número de atributos difere do JSON`);
  if (gj.indice) {
    conferir(!!g.indice && g.indice.count === gj.indice.count, `geometria ${g.hash.slice(0, 8)}: índice ausente/count difere`);
    if (g.indice) {
      dentro(secGeo, g.indice.offset, g.indice.tamanho, `geometria ${g.hash.slice(0, 8)} índice`);
      conferir(g.indice.tamanho === g.indice.count * 4, `geometria ${g.hash.slice(0, 8)}: índice u32 com tamanho errado`);
      // reconstrói o tipo original pra conferir o hash do JSON
      const u32 = new Uint32Array(g.indice.count);
      for (let i = 0; i < g.indice.count; i++) u32[i] = secGeo.readUInt32LE(g.indice.offset + i * 4);
      const original = gj.indice.tipo === 'Uint16Array' ? Uint16Array.from(u32)
        : gj.indice.tipo === 'Uint32Array' ? u32 : null;
      conferir(original && sha(Buffer.from(original.buffer)) === gj.indice.hash,
        `geometria ${g.hash.slice(0, 8)}: índice reconstruído não bate com o hash do JSON`);
    }
  } else conferir(g.indice === null, `geometria ${g.hash.slice(0, 8)}: índice no binário sem índice no JSON`);
}
for (const m of manifesto.materiais) {
  conferir(igualJson(m, matJsonPorHash.get(m.hash)), `material ${m.hash.slice(0, 8)} difere do JSON`);
  // etapa 10: planos de corte e stencil (campos aditivos, só fora do padrão)
  if (m.planosCorte !== undefined) {
    conferir(Array.isArray(m.planosCorte) && m.planosCorte.length === m.planosDeCorte
      && m.planosCorte.every((p) => Array.isArray(p) && p.length === 4 && p.every(Number.isFinite)),
    `material ${m.hash.slice(0, 8)}: planosCorte inválido`);
  }
  if (m.stencilWrite !== undefined) {
    conferir(m.stencilWrite === true && Number.isInteger(m.stencilRef)
      && [m.stencilFunc, m.stencilFail, m.stencilZFail, m.stencilZPass].every(Number.isInteger),
    `material ${m.hash.slice(0, 8)}: stencil inválido`);
  }
}

// etapa 11: texturas de canvas — seção TEXTURAS (deflate cru) confere com
// o hash dos pixels declarado no material; pacote antigo sem a seção vale
let texturasConferidas = 0;
{
  const hashesReferenciados = new Set();
  // camada 2D: sprites dos elementos por quadro também moram no registry
  for (const cena of manifesto.cenas) {
    for (const estado of cena.camada2d?.estados || []) {
      for (const el of estado) if (el.forma === 'imagem' && el.textura) hashesReferenciados.add(el.textura);
    }
  }
  for (const m of manifesto.materiais) {
    for (const k of ['map', 'alphaMap', 'emissiveMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'bumpMap', 'normalMap', 'lightMap']) {
      if (m[k]?.pixelsHash) hashesReferenciados.add(m[k].pixelsHash);
    }
  }
  const registry = manifesto.texturas || [];
  conferir(registry.length === hashesReferenciados.size,
    `registry de texturas ${registry.length} != hashes referenciados ${hashesReferenciados.size}`);
  if (registry.length) {
    conferir(secoes.has(5), 'texturas no manifesto sem seção TEXTURAS');
    conferir(secoes.get(5)?.count === registry.length, 'count da seção TEXTURAS != registry');
  }
  const secTex = secoes.get(5)?.dados;
  for (const t of registry) {
    conferir(hashesReferenciados.has(t.hash), `textura ${t.hash.slice(0, 8)} no registry sem material/camada2d que a use`);
    conferir(t.formato === 'RGBA8' && t.codificacao === 'deflate-cru', `textura ${t.hash.slice(0, 8)}: formato/codificação inesperados`);
    conferir(t.tamanhoDescomprimido === t.largura * t.altura * 4, `textura ${t.hash.slice(0, 8)}: tamanhoDescomprimido != largura*altura*4`);
    if (!secTex) break;
    dentro(secTex, t.offset, t.tamanho, `textura ${t.hash.slice(0, 8)}`);
    let pixels = null;
    try { pixels = inflateRawSync(secTex.subarray(t.offset, t.offset + t.tamanho)); } catch { /* falha abaixo */ }
    conferir(!!pixels && pixels.length === t.tamanhoDescomprimido && sha(pixels) === t.hash,
      `textura ${t.hash.slice(0, 8)}: pixels descompactados não batem com o hash`);
    if (pixels) texturasConferidas++;
  }
}

// quantização declarada contra o teto teórico (sem clamp no exemplo)
for (const [nome, q] of Object.entries(manifesto.quantizacao)) {
  conferir(q.erroMaximo <= 0.5 / q.escala + 1e-12 || q.clampados > 0,
    `quantização ${nome}: erroMaximo ${q.erroMaximo} acima do teto teórico sem clamp`);
}

// ---------- matrizes: local + hierarquia -> mundo ----------
const multiplicar = (a, b) => { // coluna-maior, como o three: a * b
  const c = new Array(16);
  for (let col = 0; col < 4; col++) {
    for (let lin = 0; lin < 4; lin++) {
      c[col * 4 + lin] = a[lin] * b[col * 4] + a[4 + lin] * b[col * 4 + 1]
        + a[8 + lin] * b[col * 4 + 2] + a[12 + lin] * b[col * 4 + 3];
    }
  }
  return c;
};
const IDENTIDADE = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
let erroMaximoMatriz = 0;
let matrizesComparadas = 0;
let quadrosComparados = 0;
let elementos2dConferidos = 0;
let estadosEfeitosConferidos = 0;
// Soma de conferencia comparavel ao carregador Rust (etapa 5): sha256 dos
// bits f64 little-endian de todas as matrizes mundo reconstruídas, na ordem
// cena -> quadro -> no -> componente.
const somaMatrizes = createHash('sha256');
const bufF64 = Buffer.alloc(8);

conferir(manifesto.cenas.length === json.trilhas.length, 'número de cenas do manifesto != JSON');
manifesto.cenas.forEach((cenaBin, ci) => {
  const tr = json.trilhas[ci];
  const base = tr.base;
  const nQuadros = tr.tempos.length;
  // camada 2D: manifesto = JSON de trilhas; quadros cobrem a cena e cada
  // estado referenciado existe com elementos válidos
  conferir(igualJson(cenaBin.camada2d ?? null, tr.camada2d ?? null), `cena ${ci}: camada2d do manifesto difere do JSON`);
  if (cenaBin.camada2d) {
    const c2 = cenaBin.camada2d;
    conferir(c2.quadros.length === nQuadros, `cena ${ci}: camada2d.quadros ${c2.quadros.length} != quadros da cena ${nQuadros}`);
    conferir(c2.quadros.every((q) => q === null || (Number.isInteger(q) && q >= 0 && q < c2.estados.length)),
      `cena ${ci}: camada2d.quadros referencia estado inexistente`);
    for (const estado of c2.estados) {
      for (const el of estado) {
        conferir(['imagem', 'retangulo', 'anel', 'linha', 'circulo', 'poligono'].includes(el.forma),
          `cena ${ci}: elemento 2D com forma desconhecida ${el.forma}`);
        if (el.forma === 'imagem') {
          conferir((manifesto.texturas || []).some((tx) => tx.hash === el.textura),
            `cena ${ci}: sprite 2D ${String(el.textura).slice(0, 8)} fora do registry de texturas`);
        }
      }
    }
    elementos2dConferidos += c2.estados.reduce((soma, estado) => soma + estado.length, 0);
  }
  // efeitos: manifesto = JSON; quadros cobrem a cena; anotação válida
  conferir(igualJson(cenaBin.efeitos ?? null, tr.efeitos ?? null), `cena ${ci}: efeitos do manifesto difere do JSON`);
  if (cenaBin.efeitos) {
    const ef = cenaBin.efeitos;
    conferir(ef.quadros.length === nQuadros, `cena ${ci}: efeitos.quadros ${ef.quadros.length} != quadros da cena ${nQuadros}`);
    conferir(ef.quadros.every((q) => q === null || (Number.isInteger(q) && q >= 0 && q < ef.estados.length)),
      `cena ${ci}: efeitos.quadros referencia estado inexistente`);
    for (const estado of ef.estados) {
      const c = estado.canvas || {};
      conferir(['cinza', 'blur', 'zoom', 'tx', 'ty', 'rot'].every((k) => Number.isFinite(c[k])),
        `cena ${ci}: efeitos.canvas inválido`);
      conferir(typeof estado.dividida === 'boolean' && Array.isArray(estado.pips),
        `cena ${ci}: efeitos.dividida/pips inválido`);
      for (const pip of estado.pips || []) {
        conferir(['lupa', 'janela', 'metade'].includes(pip.tipo)
          && [pip.x, pip.y, pip.largura, pip.altura, pip.alfa].every(Number.isFinite)
          && pip.largura > 0 && pip.altura > 0
          && pip.camera?.posicao?.length === 3 && pip.camera?.alvo?.length === 3
          && Number.isFinite(pip.camera?.fov),
        `cena ${ci}: pip inválido em efeitos`);
      }
    }
    estadosEfeitosConferidos += ef.estados.length;
  }
  conferir(igualJson(cenaBin.cena, tr.cena) && cenaBin.fps === tr.fps
    && cenaBin.quadroInicial === tr.quadroInicial && cenaBin.quadroFinalExclusivo === tr.quadroFinalExclusivo,
  `cena ${ci}: identificação/fps/quadros diferem do JSON`);
  conferir(igualJson(cenaBin.tempos, tr.tempos), `cena ${ci}: tempos diferem`);
  conferir(igualJson(cenaBin.eventosNos, tr.eventosNos), `cena ${ci}: eventosNos diferem`);
  conferir(cenaBin.nos.length === base.nos.length, `cena ${ci}: número de nós difere`);
  conferir(cenaBin.matrizesLocaisBase.quantidade === base.nos.length, `cena ${ci}: matrizesLocaisBase.quantidade difere`);
  dentro(secTrilhas, cenaBin.matrizesLocaisBase.offset, base.nos.length * 128, `cena ${ci} matrizesLocaisBase`);

  const animadoJson = new Map(tr.nosAnimados.map((a) => [a.no, a]));
  const trilhaBin = new Map(cenaBin.trilhasNos.map((t) => [t.no, t]));

  // nós da base: identidade, hierarquia, refs e instâncias
  cenaBin.nos.forEach((n, i) => {
    const nj = base.nos[i];
    conferir(n.i === nj.i && n.pai === nj.pai && n.nome === nj.nome && n.tipo === nj.tipo && n.visivel === nj.visivel,
      `cena ${ci} nó ${i}: i/pai/nome/tipo/visivel diferem do JSON`);
    conferir(n.pai < i, `cena ${ci} nó ${i}: pai ${n.pai} não vem antes na hierarquia`);
    conferir((n.camadas ?? 1) === (nj.camadas ?? 1), `cena ${ci} nó ${i}: camadas diferem do JSON`);
    conferir(igualJson(n.ossos ?? null, nj.ossos ?? null), `cena ${ci} nó ${i}: ossos diferem do JSON`);
    conferir(igualJson(n.matrizLigacao ?? null, nj.matrizLigacao ?? null), `cena ${ci} nó ${i}: matrizLigacao difere do JSON`);
    conferir(igualJson(n.ossosInversas ?? null, nj.ossosInversas ?? null), `cena ${ci} nó ${i}: ossosInversas diferem do JSON`);
    if (n.ossos) {
      conferir(n.ossos.length > 0 && n.ossos.every((o) => o >= 0 && o < cenaBin.nos.length),
        `cena ${ci} nó ${i}: ossos fora dos nós da cena`);
      const geo = n.geometriaIndice === null ? null : manifesto.geometrias[n.geometriaIndice];
      conferir(!!geo?.atributos?.skinIndex && !!geo?.atributos?.skinWeight,
        `cena ${ci} nó ${i}: SkinnedMesh sem skinIndex/skinWeight na geometria`);
    }
    const geoHash = n.geometriaIndice === null ? null : manifesto.geometrias[n.geometriaIndice]?.hash;
    conferir(geoHash === (nj.geometria ?? null), `cena ${ci} nó ${i}: geometria difere do JSON`);
    const matHashes = n.materiaisIndices === null ? null : n.materiaisIndices.map((x) => manifesto.materiais[x]?.hash);
    conferir(igualJson(matHashes, nj.materiais ?? null), `cena ${ci} nó ${i}: materiais diferem do JSON`);
    if (nj.instancias) {
      conferir(!!n.instancias && n.instancias.count === nj.instancias.count, `cena ${ci} nó ${i}: instâncias da base ausentes/count difere`);
      if (n.instancias) {
        dentro(secInst, n.instancias.matrizesOffset, n.instancias.matrizesTamanho, `cena ${ci} nó ${i} instâncias`);
        conferir(sha(secInst.subarray(n.instancias.matrizesOffset, n.instancias.matrizesOffset + n.instancias.matrizesTamanho)) === nj.instancias.matrizesHash,
          `cena ${ci} nó ${i}: matrizes de instância da base não batem com o hash do JSON`);
        if (nj.instancias.coresHash) {
          conferir(n.instancias.coresOffset !== null
            && sha(secInst.subarray(n.instancias.coresOffset, n.instancias.coresOffset + n.instancias.coresTamanho)) === nj.instancias.coresHash,
          `cena ${ci} nó ${i}: cores de instância da base não batem com o hash do JSON`);
        } else conferir(n.instancias.coresOffset === null, `cena ${ci} nó ${i}: cores de instância no binário sem cores no JSON`);
      }
    } else conferir(n.instancias === null, `cena ${ci} nó ${i}: instâncias no binário sem instâncias no JSON`);
  });

  // trilhas por nó (locais, visibilidade, materiais, geometrias, instâncias)
  const locaisPorNo = cenaBin.nos.map((n, i) => {
    const baseLocal = f64s(secTrilhas, cenaBin.matrizesLocaisBase.offset + i * 128, 16);
    const t = trilhaBin.get(i);
    if (!t?.matrizLocal) return () => baseLocal;
    dentro(secTrilhas, t.matrizLocal.offset, t.matrizLocal.quadros * 128, `cena ${ci} nó ${i} trilha local`);
    const dados = f64s(secTrilhas, t.matrizLocal.offset, t.matrizLocal.quadros * 16);
    return (ordem) => (ordem < t.inicioOrdem ? baseLocal : dados.slice((ordem - t.inicioOrdem) * 16, (ordem - t.inicioOrdem) * 16 + 16));
  });

  for (let ordem = 0; ordem < nQuadros; ordem++) {
    quadrosComparados++;
    const mundo = new Array(cenaBin.nos.length);
    cenaBin.nos.forEach((n, i) => {
      const local = locaisPorNo[i](ordem);
      mundo[i] = n.pai < 0 ? local : multiplicar(mundo[n.pai], local);
      const esperado = animadoJson.get(i)?.matrizes[ordem] ?? base.nos[i].matrizMundo;
      for (let k = 0; k < 16; k++) {
        const erro = Math.abs(mundo[i][k] - esperado[k]);
        if (erro > erroMaximoMatriz) erroMaximoMatriz = erro;
      }
      matrizesComparadas++;
      for (let k = 0; k < 16; k++) {
        bufF64.writeDoubleLE(mundo[i][k]);
        somaMatrizes.update(bufF64);
      }
    });
  }
  conferir(erroMaximoMatriz <= 2e-6, `erro máximo de matriz mundo ${erroMaximoMatriz} acima de 2e-6 (JSON arredonda a 1e-6)`);

  cenaBin.nos.forEach((n, i) => {
    const t = trilhaBin.get(i);
    const aj = animadoJson.get(i);
    // visibilidade
    for (let ordem = 0; ordem < nQuadros; ordem++) {
      let vis = n.visivel;
      if (t?.visibilidade && ordem >= t.inicioOrdem) {
        vis = secTrilhas[t.visibilidade.offset + (ordem - t.inicioOrdem)] === 1;
      }
      const esperado = aj?.visibilidade ? aj.visibilidade[ordem] : base.nos[i].visivel;
      if (vis !== esperado) { falhas.push(`cena ${ci} nó ${i} quadro ${ordem}: visibilidade difere`); break; }
    }
    // projeta sombra (castShadow por quadro; pacote antigo sem a trilha = base)
    for (let ordem = 0; ordem < nQuadros; ordem++) {
      let projeta = n.castShadow ?? base.nos[i].castShadow ?? false;
      if (t?.projetaSombra && ordem >= t.inicioOrdem) {
        projeta = secTrilhas[t.projetaSombra.offset + (ordem - t.inicioOrdem)] === 1;
      }
      const esperado = aj?.projetaSombra ? aj.projetaSombra[ordem] : (base.nos[i].castShadow ?? false);
      if (projeta !== esperado) { falhas.push(`cena ${ci} nó ${i} quadro ${ordem}: projetaSombra difere`); break; }
    }
    // materiais
    if (t?.materiais || aj?.materiais) {
      for (let ordem = 0; ordem < nQuadros; ordem++) {
        let hashes = base.nos[i].materiais ?? null;
        if (t?.materiais && ordem >= t.inicioOrdem) {
          const q = ordem - t.inicioOrdem;
          const contagem = secTrilhas.readUInt16LE(t.materiais.offsetContagens + q * 2);
          if (contagem === 65535) hashes = null;
          else {
            let pos = 0;
            for (let a = 0; a < q; a++) {
              const c = secTrilhas.readUInt16LE(t.materiais.offsetContagens + a * 2);
              if (c !== 65535) pos += c;
            }
            hashes = [];
            for (let a = 0; a < contagem; a++) {
              hashes.push(manifesto.materiais[secTrilhas.readUInt32LE(t.materiais.offsetIndices + (pos + a) * 4)]?.hash);
            }
          }
        }
        const esperado = aj?.materiais ? aj.materiais[ordem] : (base.nos[i].materiais ?? null);
        if (!igualJson(hashes, esperado)) { falhas.push(`cena ${ci} nó ${i} quadro ${ordem}: materiais diferem`); break; }
      }
    }
    // geometrias
    if (t?.geometrias || aj?.geometrias) {
      for (let ordem = 0; ordem < nQuadros; ordem++) {
        let hash = base.nos[i].geometria ?? null;
        if (t?.geometrias && ordem >= t.inicioOrdem) {
          const idx = secTrilhas.readInt32LE(t.geometrias.offset + (ordem - t.inicioOrdem) * 4);
          hash = idx < 0 ? null : manifesto.geometrias[idx]?.hash;
        }
        const esperado = aj?.geometrias ? aj.geometrias[ordem] : (base.nos[i].geometria ?? null);
        if (hash !== esperado) { falhas.push(`cena ${ci} nó ${i} quadro ${ordem}: geometria difere`); break; }
      }
    }
    // instâncias: base + eventos, hash por quadro contra o JSON
    const eventos = t?.instanciasEventos || [];
    for (const ev of eventos) {
      dentro(secInst, ev.matrizesOffset, ev.matrizesTamanho, `cena ${ci} nó ${i} evento de instâncias`);
      conferir(sha(secInst.subarray(ev.matrizesOffset, ev.matrizesOffset + ev.matrizesTamanho)) === ev.matrizesHash,
        `cena ${ci} nó ${i} evento ordem ${ev.ordem}: matrizes não batem com o hash declarado`);
      if (ev.coresHash) {
        conferir(ev.coresOffset !== null
          && sha(secInst.subarray(ev.coresOffset, ev.coresOffset + ev.coresTamanho)) === ev.coresHash,
        `cena ${ci} nó ${i} evento ordem ${ev.ordem}: cores não batem com o hash declarado`);
      }
    }
    if (aj?.instancias || eventos.length) {
      for (let ordem = 0; ordem < nQuadros; ordem++) {
        let atual = n.instancias
          ? { count: n.instancias.count, matrizesHash: n.instancias.matrizesHash, coresHash: n.instancias.coresHash } : null;
        for (const ev of eventos) if (ev.ordem <= ordem) atual = { count: ev.count, matrizesHash: ev.matrizesHash, coresHash: ev.coresHash };
        const esperado = aj?.instancias ? aj.instancias[ordem] : atual;
        if (!igualJson(atual, esperado)) { falhas.push(`cena ${ci} nó ${i} quadro ${ordem}: instâncias diferem do JSON`); break; }
      }
    }
  });

  // câmera / luzes / fundo+névoa por quadro (f64 exato dos valores do JSON)
  const cam = f64s(secTrilhas, cenaBin.camera.offset, cenaBin.camera.quadros * 7);
  conferir(cenaBin.camera.quadros === nQuadros, `cena ${ci}: quadros de câmera diferem`);
  tr.camera.forEach((c, ordem) => {
    const v = cam.slice(ordem * 7, ordem * 7 + 7);
    conferir(igualJson(v, [...c.posicao, ...c.alvo, c.fov]), `cena ${ci} quadro ${ordem}: câmera difere`);
  });
  const luz = f64s(secTrilhas, cenaBin.luzes.offset, cenaBin.luzes.quadros * cenaBin.luzes.porQuadro * 16);
  conferir(cenaBin.luzes.quadros === nQuadros, `cena ${ci}: quadros de luzes diferem`);
  tr.luzes.forEach((quadro, ordem) => {
    conferir(quadro.length === cenaBin.luzes.porQuadro, `cena ${ci} quadro ${ordem}: número de luzes difere`);
    quadro.forEach((l, li) => {
      conferir(cenaBin.luzes.tipos[li] === l.tipo, `cena ${ci} luz ${li}: tipo difere`);
      const v = luz.slice((ordem * cenaBin.luzes.porQuadro + li) * 16, (ordem * cenaBin.luzes.porQuadro + li) * 16 + 16);
      // componente null no JSON = ausente (ex.: left da câmera de sombra
      // perspectiva de PointLight) = NaN no binário (etapa 15)
      const esperado = [...l.cor, l.intensidade, ...l.posicao,
        ...(l.alvo ?? [NaN, NaN, NaN]).map((x) => x ?? NaN),
        ...(l.sombraCamera ?? [NaN, NaN, NaN, NaN, NaN, NaN]).map((x) => x ?? NaN)];
      conferir(v.every((x, k) => x === esperado[k] || (Number.isNaN(x) && Number.isNaN(esperado[k]))),
        `cena ${ci} quadro ${ordem} luz ${li}: valores diferem`);
    });
  });
  const fn = f64s(secTrilhas, cenaBin.fundoNevoa.offset, cenaBin.fundoNevoa.quadros * 8);
  tr.fundoNevoa.forEach((f, ordem) => {
    const v = fn.slice(ordem * 8, ordem * 8 + 8);
    const esperado = [...(f.fundo ?? [NaN, NaN, NaN]),
      ...(f.nevoa ? [...f.nevoa.cor, f.nevoa.near, f.nevoa.far] : [NaN, NaN, NaN, NaN, NaN])];
    conferir(v.every((x, k) => x === esperado[k] || (Number.isNaN(x) && Number.isNaN(esperado[k]))),
      `cena ${ci} quadro ${ordem}: fundo/névoa diferem`);
  });
});

// não exportados: tudo do JSON está no manifesto ou foi removido por exportação
const naoExportadoBin = new Set(manifesto.naoExportado);
const removidos = new Set(manifesto.naoExportadoRemovidosPorExportacao || []);
for (const tr of json.trilhas) {
  for (const item of tr.naoExportado) {
    conferir(naoExportadoBin.has(item) || removidos.has(item),
      `não exportado sumiu do manifesto: ${item}`);
  }
}

console.log(`binario: ${resolve(caminhoBin)} (${buf.length} B)`);
for (const s of ordenadas) console.log(`  secao tipo=${s.tipo} offset=${s.offset} tamanho=${s.dados.length} tamanhoArquivo=${s.tamanho} count=${s.count}`);
console.log(`geometrias=${manifesto.geometrias.length} materiais=${manifesto.materiais.length} atributosCrusConferidos=${atributosCrusConferidos} texturasConferidas=${texturasConferidas}`);
console.log(`cenas=${manifesto.cenas.length} quadrosComparados=${quadrosComparados} matrizesComparadas=${matrizesComparadas} elementos2dConferidos=${elementos2dConferidos} estadosEfeitosConferidos=${estadosEfeitosConferidos}`);
console.log(`erroMaximoMatrizMundo=${erroMaximoMatriz}`);
console.log(`somaMatrizesMundo=${somaMatrizes.digest('hex')}`);
console.log(`quantizacao normal-i8 erroMaximoDeclarado=${manifesto.quantizacao.normal.erroMaximo} clampados=${manifesto.quantizacao.normal.clampados}`);
console.log(`quantizacao cor-u8 erroMaximoDeclarado=${manifesto.quantizacao.cor.erroMaximo} clampados=${manifesto.quantizacao.cor.clampados}`);
console.log(`naoExportado=${manifesto.naoExportado.length} removidosPorExportacao=${removidos.size}`);
if (falhas.length) {
  console.log(`FAIL (${falhas.length}):`);
  for (const f of falhas.slice(0, 50)) console.log(`  - ${f}`);
  process.exit(1);
}
console.log('PASS round-trip binario x JSON de trilhas');
