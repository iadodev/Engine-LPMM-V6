// Autoteste da V7 (estilo dos vídeos explicativos curtos): reações do mascote, setas de força, pílulas, COMENTE,
// palavra-chave da legenda, lugar real do objeto e câmera com o narrador grande. Confere também que a mesma
// entrada com "versao": 6 não muda nada disso. Roda sozinho (node tests/v7/estilo.mjs) ou por testarEstiloV7().
import { pathToFileURL } from 'node:url';
import { prepararStoryboard } from '../../engine/padroes.js';
import { expandirReacoes, REACOES } from '../../engine/reacoes.js';
import { chavesDaFala } from '../../engine/estilo_v7.js';
import { CLIPS } from '../../assets/animations/clips.js';

const copia = (x) => JSON.parse(JSON.stringify(x));
const palavrasDe = (frases) => frases.flatMap((f) => {
  const ws = f.texto.split(/\s+/); const d = (f.fim - f.inicio) / ws.length;
  return ws.map((palavra, i) => ({ palavra, inicio: +(f.inicio + i * d).toFixed(3), fim: +(f.inicio + (i + 1) * d).toFixed(3) }));
});

const FRASES = [
  { n: 1, texto: 'Você liga o chuveiro, mas o banheiro alaga.', inicio: 0, fim: 4 },
  { n: 2, texto: 'Então você coloca uma curva no cano. Esse é o sifão.', inicio: 4, fim: 8 },
  { n: 3, texto: 'Parabéns, você construiu um encanamento. Comente sifão!', inicio: 8, fim: 12 },
];
const BASE = {
  versao: 7, narrador: 'guia', ambiente: { fundo: 'campo' },
  mundo: { personagens: [{ id: 'guia', preset: 'mundinho', pos: [1.5, 0.5] }] },
  cenas: [
    { frases: [1], personagens: [{ id: 'guia', acoes: [{ reacao: 'afundar', em: '+1' }] }],
      objetos: [{ id: 'agua', asset: 'agua_subindo', params: { largura: 2, comprimento: 2, altura: 1.5 }, pos: [0, 0] }] },
    { frases: [2], personagens: [{ id: 'guia', acoes: [{ reacao: 'choque', em: '+0.5' }] }],
      objetos: [{ id: 'cano', asset: 'tubo', pos: [0, -1] }],
      elementos: [{ tipo: 'forca', forca: 'peso', ancora: 'cano', texto: '3 KG' }, { tipo: 'rotulo', texto: 'SIFÃO', ancora: 'cano' }] },
    { frases: [3], comente: 'sifão', ambiente: { fundo: 'cozinha' },
      objetos: [{ id: 'agua2', asset: 'agua_subindo', pos: [0, 0] }] },
  ],
};

export function testarEstiloV7() {
  const falhas = [];
  const exige = (cond, msg) => { if (!cond) falhas.push(msg); };

  // 1. clips das reações: existem, poses com números finitos e iguais no mesmo t
  for (const [nome, R] of Object.entries(REACOES)) {
    for (const clip of [R.clip, R.depois].filter(Boolean)) {
      const c = CLIPS[clip];
      if (!c) { falhas.push(`reação ${nome}: clip ${clip} não existe`); continue; }
      for (const t of [0, 0.37, 1.1, 2.3]) {
        const a = JSON.stringify(c.pose(0, t, {})); const b = JSON.stringify(c.pose(0, t, {}));
        exige(a === b, `clip ${clip} muda no mesmo t`);
        exige(!/NaN|null/.test(a), `clip ${clip} dá número inválido em t=${t}`);
      }
    }
  }

  // 2. expandirReacoes numa cena com tempos absolutos
  const cena = { inicio: 10, fim: 15, personagens: [{ id: 'guia', acoes: [{ reacao: 'choque', em: 11 }, { reacao: 'nao_existe', em: 12 }] }] };
  const avisos = expandirReacoes(cena);
  const acoes = cena.personagens[0].acoes;
  exige(acoes.some((a) => a.clip === 'levar_choque' && a.de === 11 && a.ate === 12.4), 'choque não virou levar_choque 11–12,4 s');
  exige(acoes.some((a) => a.clip === 'tonto' && a.de === 12.4), 'choque sem "tonto" depois');
  exige(!acoes.some((a) => a.reacao), 'sobrou "reacao" crua nas ações');
  exige((cena.fluxos || []).length > 0 && cena.fluxos.every((f) => f.origem?.ancora === 'guia'), 'partículas do choque não ficaram presas no personagem');
  exige((cena.efeitos || []).some((e) => e.tipo === 'tremor' && e.de === 11), 'choque sem tremor');
  exige((cena.sons || []).some((s) => s.som === 'zumbido' && s.em === 11), 'choque sem som');
  exige(avisos.some((a) => a.includes('nao_existe')), 'reação inexistente sem aviso');

  // 3. palavra-chave da legenda pelo sentido
  const ch = chavesDaFala(palavrasDe([{ texto: 'Esse é o sifão. Isso se chama vaso comunicante, chamado de cano. Comente ralo', inicio: 0, fim: 6 }]));
  exige(['sifão', 'vaso', 'cano', 'ralo'].every((k) => ch.includes(k)), `chaves da fala: ${ch.join(', ')}`);

  // 4. storyboard V7 completo
  const { sb } = prepararStoryboard(copia(BASE), { frases: FRASES, palavras: palavrasDe(FRASES) });
  const [c1, c2, c3] = sb.cenas;
  exige(c1.ambiente?.fundo === 'banheiro', `água pequena no campo devia ir para o banheiro (foi ${c1.ambiente?.fundo})`);
  exige(c3.ambiente?.fundo === 'cozinha', 'fundo escolhido na cena não pode mudar');
  exige(c1.personagens[0].acoes.some((a) => a.clip === 'afundar'), 'afundar não virou clip');
  exige(c2.camera?.anguloAuto === true && c2.camera?.plano === 'medio' && c2.camera.alvos.includes('guia') && c2.camera.alvos.includes('cano'), 'câmera V7 (objeto + narrador em plano médio) não foi montada');
  const els = c2.elementos || [];
  exige(els.some((e) => e.tipo === 'seta' && e.direcao === 'baixo' && e.cor === '#2fb344'), 'força peso não virou seta verde para baixo');
  exige(els.some((e) => e.tipo === 'etiqueta' && e.texto === '3 KG'), 'força sem pílula com o número');
  exige(els.some((e) => e.tipo === 'etiqueta' && e.texto === 'SIFÃO' && e.ponto === '#e53935'), 'rótulo sem pílula com bolinha vermelha');
  exige((c3.textos || []).some((t) => t.texto === 'COMENTE "SIFÃO"' && t.de >= c3.inicio && t.ate <= c3.fim + 1e-6), 'COMENTE não apareceu na última cena');
  exige(!('comente' in c3), 'sobrou "comente" cru na cena');
  exige(sb.legendas.chaves?.['sifão'], 'termo "sifão" não ficou amarelo na legenda');

  // 5. sem voz: as chaves saem do texto das frases
  const semVoz = prepararStoryboard(copia(BASE), { frases: FRASES }).sb;
  exige(semVoz.legendas.chaves?.['sifão'], 'sem voz, o termo da frase não ficou amarelo');

  // 6. mesma entrada em V6: nada da V7
  const v6 = prepararStoryboard({ ...copia(BASE), versao: 6 }, { frases: FRASES, palavras: palavrasDe(FRASES) }).sb;
  exige(v6.cenas[0].ambiente?.fundo !== 'banheiro', 'V6 trocou o cenário (só a V7 pode)');
  exige(!v6.cenas[1].camera?.anguloAuto, 'V6 ganhou a câmera V7');
  exige(!(v6.cenas[2].textos || []).some((t) => /COMENTE/.test(t.texto)), 'V6 ganhou o painel COMENTE');
  exige(!(v6.cenas[1].elementos || []).some((e) => e.tipo === 'seta'), 'V6 converteu a força');
  exige(!v6.legendas.chaves?.['sifão'], 'V6 ganhou chave automática na legenda');

  // 7. determinismo: a mesma entrada dá o mesmo storyboard
  const de_novo = prepararStoryboard(copia(BASE), { frases: FRASES, palavras: palavrasDe(FRASES) }).sb;
  exige(JSON.stringify(de_novo) === JSON.stringify(sb), 'mesma entrada deu storyboard diferente');
  return falhas;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const f = testarEstiloV7();
  if (f.length) { for (const x of f) console.log('✗ ' + x); process.exit(1); }
  console.log('estilo V7: tudo certo');
}
