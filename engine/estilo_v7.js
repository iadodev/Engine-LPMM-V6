// V7: atalhos de estilo de vídeo explicativo (só com "versao": 7). Tudo vira itens que já existem
// (textos, elementos, chaves da legenda), então sai igual no player e no motor Rust.
//
//  - Palavra-chave da legenda pelo sentido: o termo depois de "Esse é o / Essa é a / isso se chama /
//    chamado(a)" e a palavra pedida em "comente X" ficam amarelos sozinhos ("legendas": {"chavesAuto": false} desliga).
//  - "comente": "CANO" na cena → painel amarelo no topo COMENTE "CANO" (ou { "palavra": "CANO", "sabia": true }
//    → SABIA? COMENTE "CANO"; "de"/"ate" opcionais; padrão: do meio ao fim da cena).
//  - elemento { "tipo": "forca", "forca": "peso|pressao|carga|empuxo|atrito|calor", "ancora": "id", "texto": "3 TONELADAS" }
//    → seta grossa na cor da força (peso verde ↓, pressão azul →, carga vermelha ↓, empuxo azul ↑, atrito laranja ←,
//    calor vermelho ↑) + rótulo em pílula branca com bolinha da mesma cor.
//  - elemento { "tipo": "rotulo", "texto": "13.800 VOLTS", "ancora": "id" } → pílula branca com bolinha vermelha.

export const FORCAS = {
  peso: { cor: '#2fb344', direcao: 'baixo' },
  carga: { cor: '#e53935', direcao: 'baixo' },
  pressao: { cor: '#2f80ed', direcao: 'direita' },
  empuxo: { cor: '#2f80ed', direcao: 'cima' },
  atrito: { cor: '#ff9800', direcao: 'esquerda' },
  calor: { cor: '#e53935', direcao: 'cima' },
};

const r2 = (x) => +x.toFixed(2);
const limpa = (w) => String(w).toLowerCase().replace(/[^\p{L}\p{N}-]/gu, '');
const PONTE = new Set(['o', 'a', 'os', 'as', 'um', 'uma', 'chamado', 'chamada', 'chamados', 'chamadas', 'de', 'do', 'da', 'o tal', 'tal']);
const VAZIAS = new Set(['que', 'isso', 'isto', 'ele', 'ela', 'você', 'voce', 'aqui', 'ali', 'lá', 'la', 'só', 'so', 'muito', 'mais', 'por', 'pra', 'para', 'jeito', 'certo', 'errado', 'mesmo', 'assim', 'porque']);

// termos técnicos ditos com "Esse é o X", "Essa é a X", "isso se chama X", "chamado X" e "comente X"
export function chavesDaFala(palavras) {
  const ws = palavras.map((w) => limpa(w.palavra));
  const achadas = [];
  const pega = (i) => {
    while (i < ws.length && PONTE.has(ws[i])) i++;
    if (i < ws.length && ws[i].length >= 3 && !VAZIAS.has(ws[i])) achadas.push(ws[i]);
  };
  for (let i = 0; i < ws.length; i++) {
    const a = ws[i]; const b = ws[i + 1];
    if ((a === 'esse' || a === 'essa' || a === 'este' || a === 'esta' || a === 'isso') && (b === 'é' || b === 'e')) pega(i + 2);
    else if (a === 'se' && (b === 'chama' || b === 'chamam')) pega(i + 2);
    else if (a === 'chamado' || a === 'chamada') pega(i + 1);
    else if (a === 'comente' || a === 'comenta') pega(i + 1);
  }
  return [...new Set(achadas)];
}

export function aplicarEstiloV7(sb, { palavras = [] } = {}) {
  // legenda: termos técnicos em amarelo (sem trocar a cor que o criador já escolheu)
  if (sb.legendas?.chavesAuto !== false && palavras.length) {
    const ch = (sb.legendas.chaves ||= {});
    const ja = new Set(Object.keys(ch).map((k) => k.toLowerCase()));
    for (const k of chavesDaFala(palavras)) if (!ja.has(k)) ch[k] = sb.legendas.corChaves || '#ffd60a';
  }
  for (const c of sb.cenas) {
    if (c.comente) {
      const cm = typeof c.comente === 'string' ? { palavra: c.comente } : c.comente;
      const palavra = String(cm.palavra || '').trim().toUpperCase();
      if (palavra) {
        (c.textos ||= []).push({
          texto: `${cm.sabia ? 'SABIA? ' : ''}COMENTE "${palavra}"`, estilo: 'pergunta',
          de: r2(cm.de ?? (c.inicio + (c.fim - c.inicio) * 0.4)), ate: r2(cm.ate ?? c.fim), animacao: 'pop',
        });
      }
      delete c.comente;
    }
    if (!(c.elementos || []).some((e) => e.tipo === 'forca' || e.tipo === 'rotulo')) continue;
    const out = [];
    for (const e of c.elementos) {
      if (e.tipo === 'rotulo') { const { tipo, ...r } = e; out.push({ ...r, tipo: 'etiqueta', ponto: e.ponto || '#e53935' }); continue; }
      if (e.tipo !== 'forca') { out.push(e); continue; }
      const F = FORCAS[e.forca] || FORCAS.peso;
      const { tipo, forca, texto, ...resto } = e;
      const dir = e.direcao || F.direcao;
      // seta acima do objeto apontando para ele (peso/carga) ou do lado (pressão/atrito); o rótulo logo depois
      const dy = dir === 'baixo' ? -0.07 : dir === 'cima' ? 0.02 : -0.02;
      const dx = dir === 'direita' ? -0.12 : dir === 'esquerda' ? 0.12 : 0;
      out.push({ ...resto, tipo: 'seta', direcao: dir, cor: e.cor || F.cor, pulsa: true, tamanho: e.tamanho ?? 0.2, dx: r2((resto.dx ?? 0) + dx), dy: r2((resto.dy ?? 0) + dy) });
      if (texto) out.push({ ...resto, tipo: 'etiqueta', texto, ponto: e.cor || F.cor, tamanho: undefined, dx: r2((resto.dx ?? 0) + dx), dy: r2((resto.dy ?? 0) + dy - 0.085) });
    }
    c.elementos = out.map((x) => { const y = { ...x }; if (y.tamanho === undefined) delete y.tamanho; return y; });
  }
}
