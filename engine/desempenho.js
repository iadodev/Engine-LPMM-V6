// Desempenho (V4): perfis de qualidade, detecção da capacidade do aparelho e gerenciador adaptativo.
//
// Perfis (storyboard "desempenho": { "perfil": "equilibrado" } · URL ?perfil=ultra · render --perfil alto):
//   economico   → prioriza velocidade (celular simples, nuvem sem placa de vídeo, prévias)
//   equilibrado → bom visual com custo moderado (padrão do preview no celular)
//   alto        → o visual "alta" da V3 (padrão do vídeo final V4)
//   ultra       → para computadores fortes: oclusão em resolução cheia, sombras maiores e suaves, mais detalhes
//   auto        → escolhe pelo aparelho (só no preview; o render sempre usa um perfil fixo para o vídeo ser repetível)
// Sem perfil (projetos V1–V3 sem "desempenho"), nada muda: vale a "qualidade" antiga (basica/media/alta/maxima).
//
// Gerenciador adaptativo (só no preview interativo): mede o tempo dos quadros e, se o aparelho não acompanhar,
// reduz primeiro o que é secundário — detalhes distantes, partículas, sombras, pós-processamento e, por último,
// a resolução. Os elementos principais da explicação nunca somem. Volta a subir quando sobra folga.

// orcamento (V5): desenhos por quadro que o perfil aguenta e teto da memória JS da página no render (MB; passou → reabre a página)
export const PERFIS = {
  economico: { nome: 'economico', qualidade: 'basica', sombraMapa: 1024, sombraSuave: false, particulas: 0.5, vida: 0.5, detalhe: 0.4, vegetacao: 0.55, lodDist: 0.6, resolucao: 1, lotes: true, antialias: false, orcamento: { desenhos: 150, memoriaJS: 300 } },
  equilibrado: { nome: 'equilibrado', qualidade: 'media', sombraMapa: 1536, sombraSuave: false, particulas: 0.8, vida: 0.8, detalhe: 0.7, vegetacao: 0.8, lodDist: 0.85, resolucao: 1, lotes: true, orcamento: { desenhos: 250, memoriaJS: 400 } },
  alto: { nome: 'alto', qualidade: 'alta', sombraMapa: 2048, sombraSuave: false, particulas: 1, vida: 1, detalhe: 1, vegetacao: 1, lodDist: 1, resolucao: 1, lotes: true, orcamento: { desenhos: 400, memoriaJS: 600 } },
  ultra: { nome: 'ultra', qualidade: 'maxima', sombraMapa: 4096, sombraSuave: true, particulas: 1.25, vida: 1.15, detalhe: 1.25, vegetacao: 1.2, lodDist: 1.5, resolucao: 1, lotes: true, profundidade: true, orcamento: { desenhos: 800, memoriaJS: 900 } },
};
export const PERFIS_NOMES = Object.keys(PERFIS);
// nomes antigos de qualidade → perfil equivalente (para quem escrever "perfil": "media")
const ALIAS = { basica: 'economico', media: 'equilibrado', alta: 'alto', maxima: 'ultra', baixo: 'economico', medio: 'equilibrado' };

export function normalizarPerfil(nome) {
  if (!nome) return null;
  const n = String(nome).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  return n === 'auto' ? 'auto' : PERFIS[n] ? n : ALIAS[n] || null;
}

// Mistura o perfil com ajustes manuais do storyboard ("desempenho": { particulas: 0.5, detalhe: 0.8, ... })
export function montarPerfil(nome, ajustes = {}) {
  const base = PERFIS[normalizarPerfil(nome)] || PERFIS.alto;
  const out = { ...base };
  for (const k of ['particulas', 'vida', 'detalhe', 'vegetacao', 'lodDist', 'resolucao', 'sombraMapa']) if (typeof ajustes[k] === 'number') out[k] = ajustes[k];
  if (typeof ajustes.sombraSuave === 'boolean') out.sombraSuave = ajustes.sombraSuave;
  if (ajustes.sombras === 'baixa') out.sombraMapa = 1024; else if (ajustes.sombras === 'media') out.sombraMapa = 1536; else if (ajustes.sombras === 'alta') out.sombraMapa = 2048;
  if (typeof ajustes.profundidade === 'boolean') out.profundidade = ajustes.profundidade;
  return out;
}

// ---------- capacidade do aparelho ----------
export function detectarCapacidade() {
  const nav = typeof navigator !== 'undefined' ? navigator : {};
  let gpu = 'desconhecida'; let maxTextura = 4096; let webgl2 = false;
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    webgl2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
    if (gl) {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      gpu = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
      maxTextura = gl.getParameter(gl.MAX_TEXTURE_SIZE);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch { /* sem WebGL: o player avisa depois */ }
  const ua = nav.userAgent || '';
  const toque = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
  const movel = /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (toque && typeof screen !== 'undefined' && Math.min(screen.width, screen.height) < 900);
  const software = /swiftshader|llvmpipe|software|basic render/i.test(gpu);
  const nucleos = nav.hardwareConcurrency || 4;
  const memoriaGB = nav.deviceMemory || (movel ? 4 : 8);
  let nivel;
  if (software) nivel = 'baixo';
  else if (movel) nivel = memoriaGB >= 6 && nucleos >= 8 && maxTextura >= 8192 ? 'medio' : 'baixo';
  else nivel = nucleos >= 8 && memoriaGB >= 8 ? 'alto' : 'medio';
  const perfil = { baixo: 'economico', medio: 'equilibrado', alto: 'alto' }[nivel];
  return { gpu, software, movel, toque, nucleos, memoriaGB, maxTextura, webgl2, nivel, perfil };
}

// ---------- gerenciador ----------
// níveis de redução (0 = perfil inteiro). Cada nível mantém os anteriores.
export const NIVEIS = [
  'perfil completo',
  'menos detalhes distantes',
  'metade das partículas',
  'sombras menores',
  'sem pós-processamento pesado',
  'resolução 75%',
  'resolução 60%, sem pós-processamento',
];

export function criarGerenciador({ palco, perfil, capacidade, adaptativo = true, alvoFps = null, aoMudar = () => {} }) {
  const alvo = alvoFps || (capacidade?.movel || capacidade?.software ? 24 : 30);
  const st = {
    nivel: 0, ema: 1000 / alvo, ultimo: 0, acimaDesde: 0, abaixoDesde: 0, quadros: 0, renderMs: 0, emaRender: 0,
    carregamentoMs: 0, contagens: { objetos: 0, personagens: 0, particulas: 0, vida: 0 },
  };
  const info = palco.renderer.info;
  info.autoReset = false;
  const ger = {
    alvoFps: alvo,
    get nivel() { return st.nivel; },
    adaptativo,
    definirNivel(n) {
      n = Math.max(0, Math.min(NIVEIS.length - 1, n));
      if (n === st.nivel) return;
      st.nivel = n;
      palco.aplicarNivel?.(n, perfil);
      aoMudar(n, NIVEIS[n]);
    },
    inicioQuadro() { info.reset(); st.t0 = performance.now(); },
    fimQuadro() {
      const ms = performance.now() - st.t0;
      st.renderMs = ms; st.emaRender = st.emaRender ? st.emaRender * 0.9 + ms * 0.1 : ms; st.quadros++;
      st.chamadas = info.render.calls; st.triangulos = info.render.triangles;
    },
    // chamado no laço de reprodução (tempo real entre quadros mostrados)
    marcarExibicao(agora) {
      if (st.ultimo) {
        const dt = Math.min(1000, agora - st.ultimo);
        st.ema = st.ema * 0.9 + dt * 0.1;
        if (ger.adaptativo) {
          const alvoMs = 1000 / alvo;
          if (st.ema > alvoMs * 1.25) { st.abaixoDesde ||= agora; st.acimaDesde = 0; if (agora - st.abaixoDesde > 1500) { ger.definirNivel(st.nivel + 1); st.abaixoDesde = agora; } }
          else if (st.ema < alvoMs * 0.6) { st.acimaDesde ||= agora; st.abaixoDesde = 0; if (agora - st.acimaDesde > 4000 && st.nivel > 0) { ger.definirNivel(st.nivel - 1); st.acimaDesde = agora; } }
          else { st.acimaDesde = 0; st.abaixoDesde = 0; }
        }
      }
      st.ultimo = agora;
    },
    pararExibicao() { st.ultimo = 0; },
    contar(c) { Object.assign(st.contagens, c); },
    definirCarregamento(ms) { st.carregamentoMs = Math.round(ms); },
    resumo() {
      const mem = typeof performance !== 'undefined' && performance.memory ? performance.memory.usedJSHeapSize / 1048576 : null;
      return {
        perfil: perfil?.nome || null, nivel: st.nivel, reducao: NIVEIS[st.nivel], adaptativo: ger.adaptativo, alvoFps: alvo,
        fps: st.ultimo ? +(1000 / st.ema).toFixed(1) : null, quadroMs: +st.emaRender.toFixed(1), ultimoQuadroMs: +st.renderMs.toFixed(1),
        chamadas: st.chamadas ?? null, triangulos: st.triangulos ?? null,
        memoriaMB: mem ? +mem.toFixed(1) : null, geometrias: info.memory.geometries, texturas: info.memory.textures,
        carregamentoMs: st.carregamentoMs, ...st.contagens, capacidade: capacidade ? { gpu: capacidade.gpu, nivel: capacidade.nivel, movel: capacidade.movel, software: capacidade.software } : null,
      };
    },
  };
  return ger;
}
