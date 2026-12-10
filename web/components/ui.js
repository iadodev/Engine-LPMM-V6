// Pequenos ajudantes de interface (sem bibliotecas).

export const $ = (s, el = document) => el.querySelector(s);

// cria elementos com segurança (texto sempre via textContent, nunca innerHTML com dados)
export function el(tag, attrs = {}, ...filhos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
    else if (k === 'texto') e.textContent = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const f of filhos.flat()) if (f !== null && f !== undefined && f !== false) e.append(f instanceof Node ? f : document.createTextNode(String(f)));
  return e;
}

export function avisar(texto, tipo = '') {
  const caixa = $('#avisos');
  const a = el('div', { class: `aviso ${tipo}`, role: tipo === 'erro' ? 'alert' : 'status', texto });
  caixa.append(a);
  setTimeout(() => a.remove(), tipo === 'erro' ? 9000 : 4500);
}

export function confirmar(titulo, texto, rotuloSim = 'Confirmar') {
  const d = $('#dlg-confirmar');
  $('#dlg-titulo').textContent = titulo;
  $('#dlg-texto').textContent = texto;
  $('#dlg-sim').textContent = rotuloSim;
  return new Promise((ok) => {
    if (typeof d.showModal !== 'function') { ok(window.confirm(`${titulo}\n\n${texto}`)); return; }
    d.returnValue = '';
    d.addEventListener('close', () => ok(d.returnValue === 'sim'), { once: true });
    d.showModal();
  });
}

export const fmtTempo = (s) => {
  if (s === null || s === undefined || !Number.isFinite(s)) return '—';
  s = Math.max(0, Math.round(s));
  const h = Math.floor(s / 3600); const m = Math.floor(s / 60) % 60; const x = s % 60;
  return h ? `${h}h${String(m).padStart(2, '0')}m${String(x).padStart(2, '0')}s` : `${m}:${String(x).padStart(2, '0')}`;
};
export const fmtDur = (s) => (Number.isFinite(s) ? `${s.toFixed(1).replace('.', ',')} s` : '—');
export const fmtBytes = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1).replace('.', ',')} MB` : n >= 1e3 ? `${Math.round(n / 1e3)} KB` : `${n} B`);
export const fmtData = (ms) => new Date(ms).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

// guarda preferências pequenas do aparelho (pode não existir em janela anônima)
export const memoria = {
  ler(k, padrao = null) { try { const v = localStorage.getItem(`mmstudio:${k}`); return v === null ? padrao : JSON.parse(v); } catch { return padrao; } },
  gravar(k, v) { try { localStorage.setItem(`mmstudio:${k}`, JSON.stringify(v)); } catch { /* sem armazenamento */ } },
};
