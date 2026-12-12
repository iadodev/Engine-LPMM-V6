// Autoteste V7: fluxo que corre num cano fica dentro do cano (gota + dispersão dentro do raio; tubo opaco vira corte),
// "dentro": "id" usa os pontos do cano (com pos e giro), fluxo fora de cano não muda, faísca num fio não deixa o fio
// transparente, receitas com cano/veia/fio também ficam dentro, e a mesma entrada em V6 não muda.
// Roda sozinho (node tests/v7/fluxo_cano.mjs) ou por testarFluxoCanoV7().
import { pathToFileURL } from 'node:url';
import { prepararStoryboard } from '../../engine/padroes.js';
import { MATERIAIS } from '../../engine/fluxos.js';
import { caminhoDoCano } from '../../assets/scenery/cano_geo.js';
import { makeScenery } from '../../assets/index.js';

const copia = (x) => JSON.parse(JSON.stringify(x));
const FRASES = [{ n: 1, texto: 'A água passa pelo sifão.', inicio: 0, fim: 4 }];
const SIFAO = [[0, 0.95, 0], [0, 0.45, 0], [0.1, 0.3, 0], [0.3, 0.3, 0], [0.4, 0.45, 0], [0.4, 0.6, 0]];
const cena = (extra) => ({ versao: 7, cenas: [{ frases: [1], diretor: false, ambiente: { fundo: 'campo' }, ...extra }] });
const prep = (sb) => prepararStoryboard(copia(sb), { frases: FRASES }).sb.cenas[0];
// maior distância de uma gota até o eixo do cano: centro (dispersão) + raio da gota (tamanho × 1,3)
const alcance = (f) => (f.dispersao ?? 0.25) + 1.3 * (f.tamanho ?? MATERIAIS[f.material].tam);

export function testarFluxoCanoV7() {
  const falhas = []; const exige = (c, m) => { if (!c) falhas.push(m); };

  // 1. caminho igual aos pontos do cano (no mundo): gotas dentro e cano em corte
  const mundo = SIFAO.map(([x, y, z]) => [x + 1, y, z - 2]);
  const c1 = prep(cena({ objetos: [{ id: 'sifao', asset: 'tubo', variante: 'cobre', params: { raio: 0.06, pontos: SIFAO }, pos: [1, -2] }],
    fluxos: [{ material: 'agua', caminho: mundo, taxa: 30 }] }));
  exige(alcance(c1.fluxos[0]) <= 0.06 * 0.9 + 1e-9, `água sai do sifão (alcance ${alcance(c1.fluxos[0])} > raio 0,06)`);
  exige(c1.objetos[0].opacidade === 0.4, 'sifão opaco não virou corte transparente');

  // 2. "dentro": pontos do cano com pos e giro
  const c2 = prep(cena({ objetos: [{ id: 'cano', asset: 'tubo', params: { raio: 0.1, pontos: [[0, 1, 0], [1, 1, 0]] }, pos: [2, 1, 3], giro: 90 }],
    fluxos: [{ material: 'agua', dentro: 'cano' }] }));
  const cam = c2.fluxos[0].caminho;
  exige(JSON.stringify(cam) === JSON.stringify([[2, 2, 3], [2, 2, 2]]), `"dentro" não pegou os pontos do cano girado (${JSON.stringify(cam)})`);
  exige(alcance(c2.fluxos[0]) <= 0.09 + 1e-9 && c2.fluxos[0].dentro === undefined, '"dentro": gota fora do cano ou chave sobrou');

  // 3. fluxo que não segue cano nenhum: igual ao que foi escrito
  const c3 = prep(cena({ objetos: [{ id: 'sifao', asset: 'tubo', params: { raio: 0.06, pontos: SIFAO } }],
    fluxos: [{ material: 'agua', caminho: [[5, 1, 5], [6, 1, 5]] }] }));
  exige(c3.fluxos[0].dispersao === undefined && c3.fluxos[0].tamanho === undefined && c3.objetos[0].opacidade === undefined, 'fluxo longe do cano foi mexido');

  // 4. faísca num fio: corre junto do fio e o fio continua da cor dele
  const c4 = prep(cena({ objetos: [{ id: 'fio', asset: 'tubo', params: { raio: 0.05, pontos: [[0, 2, 0], [4, 2, 0]] } }],
    fluxos: [{ material: 'eletricidade', caminho: [[0, 2, 0], [4, 2, 0]] }] }));
  exige(c4.fluxos[0].dispersao <= 0.05 && c4.objetos[0].opacidade === undefined && c4.objetos[0].params.conexoes === false, 'faísca longe do fio, fio transparente ou com porcas');

  // 5. receitas com cano, veia e fio
  for (const receita of ['agua_no_cano', 'tanque_enchendo', 'coracao_batendo', 'vento_energia']) {
    const c = prep(cena({ receitas: [{ receita, id: 'r' }] }));
    const canos = (c.objetos || []).filter((o) => Array.isArray(o.params?.pontos));
    const igual = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1e-3;
    const segue = (f, o) => igual(f.caminho[0], o.params.pontos[0]) && igual(f.caminho.at(-1), o.params.pontos.at(-1));
    const noCano = (c.fluxos || []).filter((f) => Array.isArray(f.caminho) && canos.some((o) => segue(f, o)));
    exige(noCano.length, `${receita}: nenhum fluxo seguindo o cano (teste desatualizado?)`);
    for (const f of noCano) {
      const o = canos.find((x) => segue(f, x));
      exige(alcance(f) <= o.params.raio + 1e-9, `${receita}: ${f.material} sai do cano (${alcance(f).toFixed(3)} > ${o.params.raio})`);
    }
  }

  // 6. cano de verdade: o tubo vira modelo "cano" (uma malha contínua, sem esferas), a água segue as curvas
  // (nenhum ponto do caminho fica longe do eixo do cano) e ganha uma coluna de água dentro
  {
    const o = c1.objetos[0];
    exige(o.params.modelo === 'cano' && o.params.liquido, `sifão sem modelo de cano ou sem água dentro (${JSON.stringify(o.params)})`);
    const cam1 = c1.fluxos[0].caminho;
    exige(cam1.length > SIFAO.length + 4, `a água não segue as curvas do cano (${cam1.length} pontos)`);
    const linha = caminhoDoCano(mundo, 0.06);
    exige(cam1.every((p) => linha.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1e-6)), 'caminho da água diferente do eixo do cano');
    const g = makeScenery('tubo', o.params);
    const nomes = []; g.traverse((m) => { if (m.isMesh) nomes.push(m.name || m.geometry.type); });
    exige(!nomes.some((n) => /Sphere/.test(n)) && nomes.filter((n) => n === 'cano').length === 1, `cano montado com esferas ou em pedaços (${nomes.join(',')})`);
    exige(nomes.includes('liquido') && nomes.filter((n) => n === 'luva').length >= 4 && nomes.filter((n) => n === 'porca').length === 2, `cano sem água, luvas ou porcas (${nomes.join(',')})`);
    const fio = makeScenery('tubo', { modelo: 'cano', conexoes: false, raio: 0.05, pontos: [[0, 1, 0], [1, 1, 0], [1, 1, 1]] });
    let n = 0; fio.traverse((m) => { if (m.isMesh) n++; }); exige(n === 1, `fio fino ganhou luvas/porcas (${n} malhas)`);
  }

  // 7. V6: nada muda
  const v6 = prepararStoryboard({ ...copia(cena({ objetos: [{ id: 'sifao', asset: 'tubo', params: { raio: 0.06, pontos: SIFAO } }],
    fluxos: [{ material: 'agua', caminho: SIFAO }] })), versao: 6 }, { frases: FRASES }).sb.cenas[0];
  exige(v6.fluxos[0].dispersao === undefined && v6.objetos[0].opacidade === undefined && v6.objetos[0].params.modelo === undefined, 'V6 mexeu no fluxo ou no cano');
  return falhas;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const f = testarFluxoCanoV7();
  if (f.length) { for (const x of f) console.log('✗ ' + x); process.exit(1); }
  console.log('fluxo no cano V7: tudo certo');
}
