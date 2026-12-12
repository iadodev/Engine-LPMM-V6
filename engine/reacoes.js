// V7: reações do personagem à consequência de um erro, numa linha só no storyboard.
//   "personagens": [{ "id": "guia", "acoes": [{ "reacao": "choque", "em": "+1.2", "dur": 1.4 }] }]
// vira: o clip da reação (assets/animations/clips_v7.js) + rosto + partículas presas no personagem
// + tremor da câmera + som, e depois fica tonto/assustado até o fim da reação.
// Só com "versao": 7. Função pura do storyboard: o mesmo texto dá sempre a mesma cena.

export const REACOES = {
  // nome: { clip, dur padrão, depois (clip curto em seguida), fluxos, tremor, som }
  choque: {
    clip: 'levar_choque', dur: 1.4, depois: 'tonto', som: 'zumbido', tremor: 0.6,
    fluxos: [
      { material: 'fagulha', desloca: [0, 1.15, 0], taxa: 40, dispersao: 0.35, espalha: 1.1, arco: 1.0, vida: 0.5 },
    ],
  },
  afundar: {
    clip: 'afundar', dur: 2.4, som: 'bolha',
    fluxos: [{ material: 'bolha', desloca: [0, 0.3, 0], taxa: 26, dispersao: 0.35, subida: 1.4 }],
  },
  cair: {
    clip: 'cair_de_costas', dur: 0.9, depois: 'tonto', som: 'impacto', tremor: 0.35,
    fluxos: [{ material: 'poeira', desloca: [0, 0.05, -0.2], taxa: 18, dispersao: 0.5, subida: 0.6, so: 0.6 }],
  },
  lancado: {
    clip: 'ser_lancado', dur: 1.6, depois: 'tonto', som: 'boing', tremor: 0.5,
    fluxos: [{ material: 'poeira', desloca: [0, 0.05, 0], taxa: 22, dispersao: 0.6, subida: 0.8, so: 0.5 }],
  },
  soterrado: {
    clip: 'soterrado', dur: 2.2, som: 'impacto', tremor: 0.4,
    fluxos: [{ material: 'terra', desloca: [0, 3.2, 0], destino: [0, 0.6, 0], taxa: 45, dispersao: 0.5, espalha: 0.5 }],
  },
  nadar: {
    clip: 'swim', dur: 3, som: 'bolha', fluxos: [], // as bolhas já vêm da água (agua_subindo)
  },
  escorregar: {
    clip: 'escorregar', dur: 1.1, depois: 'tonto', som: 'boing', tremor: 0.25,
    fluxos: [{ material: 'agua', desloca: [0, 0.05, 0.2], taxa: 30, dispersao: 0.2, espalha: 0.8, arco: 0.6, so: 0.4 }],
  },
};
export const REACOES_NOMES = Object.keys(REACOES);

const r2 = (x) => +x.toFixed(2);

// Expande as reações de uma cena (tempos já absolutos). Devolve a lista de avisos.
export function expandirReacoes(c) {
  const avisos = [];
  for (const p of c.personagens || []) {
    if (!(p.acoes || []).some((a) => a.reacao)) continue;
    const novas = [];
    for (const a of p.acoes) {
      if (!a.reacao) { novas.push(a); continue; }
      const R = REACOES[a.reacao];
      if (!R) { avisos.push(`Reação "${a.reacao}" não existe (opções: ${REACOES_NOMES.join(', ')}).`); continue; }
      if (!p.id) { avisos.push(`Reação "${a.reacao}" num personagem sem "id".`); continue; }
      const de = Number.isFinite(a.em) ? a.em : Number.isFinite(a.de) ? a.de : c.inicio;
      const ate = Math.min(c.fim, Number.isFinite(a.ate) ? a.ate : de + (a.dur ?? R.dur));
      novas.push({ clip: R.clip, de: r2(de), ate: r2(ate), camada: 0, _reacao: a.reacao });
      // depois da reação: tonto (ou o clip pedido) por até 1,4 s, se ainda houver cena
      const depois = a.depois === false ? null : (a.depois || R.depois);
      if (depois && c.fim - ate > 0.3) novas.push({ clip: depois, de: r2(ate), ate: r2(Math.min(c.fim, ate + 1.4)), camada: 0, _reacao: a.reacao });
      for (const f of R.fluxos) {
        const { desloca, destino, so, ...resto } = f;
        (c.fluxos ||= []).push({
          ...resto, origem: { ancora: p.id, desloca },
          ...(destino ? { destino: { ancora: p.id, desloca: destino } } : {}),
          de: r2(de), ate: r2(so ? Math.min(ate, de + so) : ate),
        });
      }
      if (R.tremor && a.tremor !== false) (c.efeitos ||= []).push({ tipo: 'tremor', de: r2(de), ate: r2(Math.min(ate, de + 0.5)), intensidade: R.tremor });
      if (R.som && a.som !== false) (c.sons ||= []).push({ som: R.som, em: r2(de), volume: 0.7 });
    }
    p.acoes = novas;
  }
  return avisos;
}
