// Autoteste da V5 (mundo vivo): LOD em 3 níveis, rotinas/filas/reação determinísticas e
// garantia de não invasão do sujeito nem do corredor da câmera. Usado pelo npm run check.
import { polilinhaVida, pontoLivreVida, nivelLOD, agendaRotina, posicaoRotina, posicaoFila, reacaoVida } from '../../engine/vida.js';
import { cuesAutomaticos } from '../../tools/som/audio.mjs';

export function testarVida() {
  const casos = [];
  const ok = (nome, cond) => casos.push([nome, !!cond]);
  // LOD em 3 níveis
  ok('LOD completo perto / leve longe / fora >140m', nivelLOD(5) === 'completo' && nivelLOD(40) === 'leve' && nivelLOD(200) === 'fora');
  ok('LOD respeita o limite de completos', nivelLOD(5, { usados: 6, limite: 6 }) === 'leve' && nivelLOD(40, { detalhe: true, usados: 6, limite: 6 }) === 'completo');
  // zonas e corredor: nada dentro
  const zonas = [{ x: 0, z: 0, r: 3 }];
  const corredores = [[0, 14, 0, 0]]; // câmera em (0,14) olhando o sujeito em (0,0)
  ok('ponto livre fora da zona e do corredor', pontoLivreVida(8, -8, zonas, corredores) && !pontoLivreVida(1, 0, zonas, corredores) && !pontoLivreVida(0.5, 8, zonas, corredores));
  // rotina casa → ponto → trabalho: caminho livre inteiro, determinística, com esperas
  const pl = polilinhaVida([[-30, -12], [30, -12]]);
  const agenda = agendaRotina(pl, 7, 1.1);
  let invasao = 0; const clips = new Set();
  for (let t = 0; t < agenda.ciclo; t += 0.25) { const q = posicaoRotina(pl, agenda, t); clips.add(q.clip); if (!pontoLivreVida(q.x, q.z, zonas, corredores)) invasao++; }
  ok('rotina não entra no sujeito nem no corredor', invasao === 0);
  ok('rotina tem andar e espera (casa/ponto/trabalho)', clips.has('walk') && clips.has('browse') && clips.has('talk'));
  ok('rotina determinística', JSON.stringify(posicaoRotina(pl, agenda, 13.7)) === JSON.stringify(posicaoRotina(pl, agendaRotina(pl, 7, 1.1), 13.7)));
  // caminho que cruza o corredor é recusado pelo mesmo critério usado na montagem
  const plRuim = polilinhaVida([[-10, 8], [10, 8]]);
  let cruza = false;
  for (let k = 0; k <= 40; k++) { const q = posicaoRotina(plRuim, agendaRotina(plRuim, 0, 10), (k / 40) * agendaRotina(plRuim, 0, 10).ciclo); if (!pontoLivreVida(q.x, q.z, zonas, corredores)) cruza = true; }
  ok('caminho cruzando o corredor é detectado', cruza);
  // fila avança um passo e fica fora da zona
  const base = { x: 10, z: -6 };
  const f0 = posicaoFila(base, Math.PI, 0, 0); const f1 = posicaoFila(base, Math.PI, 0, 8);
  ok('fila avança e não invade', f1.z !== f0.z && pontoLivreVida(f0.x, f0.z, zonas, corredores) && pontoLivreVida(f1.x, f1.z, zonas, corredores));
  // reação a eventos
  ok('reação: confete aplaude, explosão assusta e foge', reacaoVida([{ tipo: 'confete', de: 5 }], 6)?.clip === 'clap'
    && reacaoVida([{ tipo: 'explosao', de: 5 }], 5.3)?.clip === 'surprised'
    && reacaoVida([{ tipo: 'explosao', de: 5 }], 6.5)?.fugir === true
    && reacaoVida([{ tipo: 'confete', de: 5 }], 20) === null);
  // som ambiente V5 por cenário (loop baixinho); V4 não ganha
  const sb5 = { versao: 5, ambiente: { fundo: 'cidade' }, cenas: [{ inicio: 0, fim: 10, objetos: [], elementos: [], textos: [], efeitos: [], personagens: [], fluxos: [] }] };
  const sb4 = { ...sb5, versao: 4 };
  ok('som ambiente V5 (motor na cidade) e nada na V4', cuesAutomaticos(sb5).some((c) => c.som === 'motor' && c.vol <= 0.07 && c.ate === 10) && !cuesAutomaticos(sb4).some((c) => c.som === 'motor'));
  return casos.filter(([, c]) => !c).map(([n]) => n);
}
