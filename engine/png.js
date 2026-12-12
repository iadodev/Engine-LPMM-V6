// V7: leitor de PNG puro (sem navegador, sem dependência). Recebe os bytes do arquivo e uma função que descomprime
// zlib (Node: zlib.inflateSync; navegador: DecompressionStream('deflate')) e devolve { largura, altura, rgba }.
// Aceita PNG de 8 bits por canal, sem entrelaçamento: cinza, cinza+alfa, RGB, RGBA e paleta (com transparência tRNS).
const ASSINATURA = [137, 80, 78, 71, 13, 10, 26, 10];
const CANAIS = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };

export function lerBlocosPNG(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let i = 0; i < 8; i++) if (b[i] !== ASSINATURA[i]) throw new Error('não é um arquivo PNG');
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let p = 8; let ihdr = null; let paleta = null; let trns = null; const idat = [];
  while (p + 8 <= b.length) {
    const n = dv.getUint32(p); const tipo = String.fromCharCode(b[p + 4], b[p + 5], b[p + 6], b[p + 7]);
    const dados = b.subarray(p + 8, p + 8 + n);
    if (tipo === 'IHDR') ihdr = { largura: dv.getUint32(p + 8), altura: dv.getUint32(p + 12), bits: b[p + 16], cor: b[p + 17], entrelacado: b[p + 20] };
    else if (tipo === 'PLTE') paleta = dados;
    else if (tipo === 'tRNS') trns = dados;
    else if (tipo === 'IDAT') idat.push(dados);
    else if (tipo === 'IEND') break;
    p += 12 + n;
  }
  if (!ihdr) throw new Error('PNG sem cabeçalho');
  if (ihdr.bits !== 8 || ihdr.entrelacado || !CANAIS[ihdr.cor]) throw new Error(`PNG não suportado (use 8 bits por canal, sem entrelaçar; tipo ${ihdr.cor}, ${ihdr.bits} bits)`);
  const total = idat.reduce((s, x) => s + x.length, 0); const z = new Uint8Array(total);
  let o = 0; for (const x of idat) { z.set(x, o); o += x.length; }
  return { ...ihdr, paleta, trns, zlib: z };
}

// bytes descomprimidos (linhas com filtro) → RGBA
export function montarRGBA(info, cru) {
  const { largura: W, altura: H, cor, paleta, trns } = info;
  const c = CANAIS[cor]; const linha = W * c;
  const px = new Uint8Array(W * H * c); let prev = new Uint8Array(linha);
  for (let y = 0; y < H; y++) {
    const f = cru[y * (linha + 1)]; const ent = cru.subarray(y * (linha + 1) + 1, (y + 1) * (linha + 1));
    const cur = px.subarray(y * linha, (y + 1) * linha);
    for (let i = 0; i < linha; i++) {
      const a = i >= c ? cur[i - c] : 0; const up = prev[i]; const ul = i >= c ? prev[i - c] : 0;
      let v = ent[i];
      if (f === 1) v += a; else if (f === 2) v += up; else if (f === 3) v += (a + up) >> 1;
      else if (f === 4) { const pp = a + up - ul; const pa = Math.abs(pp - a); const pb = Math.abs(pp - up); const pc = Math.abs(pp - ul); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : ul; }
      cur[i] = v & 255;
    }
    prev = cur;
  }
  const rgba = new Uint8ClampedArray(W * H * 4);
  for (let k = 0; k < W * H; k++) {
    const s = k * c; const d = k * 4;
    if (cor === 6) { rgba[d] = px[s]; rgba[d + 1] = px[s + 1]; rgba[d + 2] = px[s + 2]; rgba[d + 3] = px[s + 3]; }
    else if (cor === 2) { rgba[d] = px[s]; rgba[d + 1] = px[s + 1]; rgba[d + 2] = px[s + 2]; rgba[d + 3] = 255; }
    else if (cor === 0) { rgba[d] = rgba[d + 1] = rgba[d + 2] = px[s]; rgba[d + 3] = 255; }
    else if (cor === 4) { rgba[d] = rgba[d + 1] = rgba[d + 2] = px[s]; rgba[d + 3] = px[s + 1]; }
    else { const i = px[s]; rgba[d] = paleta[i * 3]; rgba[d + 1] = paleta[i * 3 + 1]; rgba[d + 2] = paleta[i * 3 + 2]; rgba[d + 3] = trns && i < trns.length ? trns[i] : 255; }
  }
  return { largura: W, altura: H, rgba };
}

export function decodificarPNG(bytes, inflar) {
  const info = lerBlocosPNG(bytes);
  return montarRGBA(info, inflar(info.zlib));
}
