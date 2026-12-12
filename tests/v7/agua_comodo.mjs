// Autoteste V7 da água que enche o cômodo, da câmera submersa e dos objetos de parede.
// - "agua_subindo" sem tamanho (ou variante "comodo") num cômodo conhecido vira o cômodo inteiro, até o teto;
// - tomada/interruptor/quadro soltos no meio do cômodo vão para a parede do fundo;
// - a câmera dentro da água deixa névoa e fundo na cor da água, e volta ao sair;
// - a reação "nadar" existe e a mesma entrada em V6 não muda.
// Roda sozinho (node tests/v7/agua_comodo.mjs) ou por testarAguaComodoV7().
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { prepararStoryboard } from '../../engine/padroes.js';
import { REACOES } from '../../engine/reacoes.js';
import { aguaNaCamera, aplicarSubmerso } from '../../engine/submerso.js';
import { makeScenery, setProgress } from '../../assets/scenery/index.js';

const copia = (x) => JSON.parse(JSON.stringify(x));
const FRASES = [
  { n: 1, texto: 'O banheiro enche de água.', inicio: 0, fim: 3 },
  { n: 2, texto: 'A tomada dá choque.', inicio: 3, fim: 6 },
];
const BASE = {
  versao: 7, narrador: 'guia',
  mundo: { personagens: [{ id: 'guia', preset: 'mundinho', pos: [0, 0] }] },
  cenas: [
    { frases: [1], ambiente: { fundo: 'banheiro' }, personagens: [{ id: 'guia', acoes: [{ reacao: 'nadar', em: '+1' }] }],
      objetos: [{ id: 'agua', asset: 'agua_subindo', pos: [2, 1], chaves: { etapa: [['+0', 0], ['+2', 1]] } }] },
    { frases: [2], ambiente: { fundo: 'sala_de_estar' },
      objetos: [{ id: 'tomada', asset: 'tomada', pos: [-2, 0.5] }, { id: 'caixa', asset: 'agua_subindo', params: { largura: 2, comprimento: 2 }, pos: [1, 1] }] },
  ],
};

export function testarAguaComodoV7() {
  const falhas = []; const exige = (c, m) => { if (!c) falhas.push(m); };
  const sb = prepararStoryboard(copia(BASE), { frases: FRASES }).sb;
  const agua = sb.cenas[0].objetos.find((o) => o.id === 'agua');
  exige(agua?.params?.largura === 8.9 && agua.params.comprimento === 7.9 && agua.params.altura === 3.4, `água sem tamanho no banheiro não virou o cômodo (${JSON.stringify(agua?.params)})`);
  exige(JSON.stringify(agua?.pos) === '[0,0]', 'água do cômodo não ficou no centro');
  const tomada = sb.cenas[1].objetos.find((o) => o.id === 'tomada');
  const z = tomada?.pos?.length === 3 ? tomada.pos[2] : tomada?.pos?.[1];
  exige(Math.abs(z - (-4.5 + 0.03)) < 1e-6, `tomada não foi para a parede (pos ${JSON.stringify(tomada?.pos)})`);
  const caixa = sb.cenas[1].objetos.find((o) => o.id === 'caixa');
  exige(caixa.params.largura === 2 && JSON.stringify(caixa.pos) === '[1,1]', 'água com tamanho dado foi mexida');
  exige(REACOES.nadar?.clip === 'swim', 'reação nadar sem o clip swim');
  const acoes = sb.cenas[0].personagens.find((p) => p.id === 'guia').acoes;
  exige(acoes.some((a) => a.clip === 'swim'), 'reação nadar não virou ação de nadar');

  const v6 = prepararStoryboard({ ...copia(BASE), versao: 6 }, { frases: FRASES }).sb;
  const a6 = v6.cenas[0].objetos.find((o) => o.id === 'agua');
  exige(!a6.params?.largura && JSON.stringify(a6.pos) === '[2,1]', 'V6 mexeu na água');
  exige(JSON.stringify(v6.cenas[1].objetos.find((o) => o.id === 'tomada').pos) === '[-2,0.5]', 'V6 mexeu na tomada');

  // câmera submersa: a água de 4×4×2 a 1.5 m; câmera dentro, acima e fora
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#ffffff', 10, 60); scene.background = new THREE.Color('#ffffff');
  const obj = makeScenery('agua_subindo', { largura: 4, comprimento: 4, altura: 2 }); setProgress(obj, 0.75);
  const holder = new THREE.Group(); holder.add(obj); scene.add(holder);
  const cena = { ents: { agua: { def: { asset: 'agua_subindo' }, holder } } };
  exige(aguaNaCamera(cena, new THREE.Vector3(0.5, 1, 0.5)), 'câmera dentro da água não foi detectada');
  exige(!aguaNaCamera(cena, new THREE.Vector3(0.5, 1.8, 0.5)), 'câmera acima do nível contou como submersa');
  exige(!aguaNaCamera(cena, new THREE.Vector3(3, 1, 0)), 'câmera fora da água contou como submersa');
  exige(aplicarSubmerso(scene, cena, new THREE.Vector3(0, 1, 0)), 'aplicarSubmerso não aplicou');
  exige(scene.fog.color.getHexString() === '1d6fa5' && scene.fog.far === 6.5 && scene.background.getHexString() === '1d6fa5', 'névoa/fundo submersos errados');
  aplicarSubmerso(scene, cena, new THREE.Vector3(0, 1.9, 0));
  exige(scene.fog.color.getHexString() === 'ffffff' && scene.fog.near === 10 && scene.fog.far === 60 && scene.background.getHexString() === 'ffffff', 'saindo da água o ambiente não voltou');
  return falhas;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const f = testarAguaComodoV7();
  if (f.length) { for (const x of f) console.log('✗ ' + x); process.exit(1); }
  console.log('água no cômodo V7: tudo certo');
}
