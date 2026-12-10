// V4 — cada espécie de planta como objeto individual (categoria "vegetacao"), com ESTÁGIOS DE CRESCIMENTO:
//   "etapa": [[t, 0], [t2, 1]]  → a planta cresce de muda a adulta; frutos e flores aparecem só no fim (≥ 0,85).
// Mesma geometria das espécies da vegetação automática (engine/vegetacao.js): uma ou cem custam quase o mesmo.
// Balança de leve com o vento (função do tempo).

import * as THREE from 'three';
import { register, SCENERY } from './kit.js';
import { geometriasEspecie, ESPECIES_NOMES } from '../../engine/vegetacao.js';

const DESC = {
  carvalho: 'Carvalho de copa larga', mangueira: 'Mangueira com mangas', ipe_amarelo: 'Ipê-amarelo florido', ipe_roxo: 'Ipê-roxo florido', ipe_rosa: 'Ipê-rosa florido',
  pinheiro: 'Pinheiro em camadas', araucaria: 'Araucária (pinheiro-do-paraná)', eucalipto: 'Eucalipto alto', salgueiro: 'Salgueiro-chorão', bambu: 'Moita de bambu',
  arbusto_florido: 'Arbusto com flores', samambaia: 'Samambaia', flores: 'Canteiro de flores', capim: 'Tufo de capim', cogumelos: 'Cogumelos', cacto: 'Cacto', cacto_redondo: 'Cacto redondo',
  acacia: 'Acácia de copa achatada (savana africana)', coqueiro: 'Coqueiro com cocos (praia, tropical)', bananeira: 'Bananeira com cacho de bananas', jaqueira: 'Jaqueira com jacas no tronco', cajueiro: 'Cajueiro com cajus',
  laranjeira: 'Laranjeira com laranjas', macieira: 'Macieira com maçãs', limoeiro: 'Limoeiro com limões', abacateiro: 'Abacateiro com abacates', jabuticabeira: 'Jabuticabeira (frutos no tronco)',
  cerejeira: 'Cerejeira florida (rosa)', mangue: 'Árvore de mangue com raízes aéreas', bordo: 'Bordo de outono (folhas vermelhas e laranja)', betula: 'Bétula de tronco branco',
  abeto: 'Abeto (pinheiro de Natal)', cipreste: 'Cipreste alto e estreito', pinheiro_neve: 'Pinheiro com neve (polar, inverno)', palmeira_imperial: 'Palmeira-imperial altíssima',
  palmeira_leque: 'Palmeira de folhas em leque', buriti: 'Buriti (palmeira do cerrado)', mandacaru: 'Mandacaru (cacto da caatinga)', saguaro: 'Cacto saguaro com braços (deserto)',
  palma_cacto: 'Palma (cacto de raquetes) com flores', suculenta: 'Suculenta em roseta', babosa: 'Babosa (aloe vera)', topiaria: 'Arbusto podado em bola (jardim)',
  hortensia: 'Hortênsia azul', azaleia: 'Azaleia rosa', roseira: 'Roseira de rosas vermelhas', tulipas: 'Canteiro de tulipas', lirios: 'Lírios brancos', margaridas: 'Margaridas',
  lavanda: 'Lavanda roxa', canteiro_girassol: 'Canteiro de girassóis altos', touceira: 'Touceira de capim alto', samambaia_xaxim: 'Samambaia gigante (xaxim)',
  vitoria_regia: 'Vitória-régia (folhas gigantes na água)', taboa: 'Taboa (planta de brejo)', aguape: 'Aguapé flutuante com flor', alga_marinha: 'Alga marinha alta (fundo do mar)',
  espada_sao_jorge: 'Espada-de-são-jorge no vaso', costela_adao: 'Costela-de-adão no vaso', bonsai: 'Bonsai', pe_milho: 'Pé de milho com espiga', pe_trigo: 'Moita de trigo',
  pe_cafe: 'Pé de café com grãos vermelhos', cana: 'Cana-de-açúcar', tomateiro: 'Tomateiro com tomates', morangueiro: 'Morangueiro com morangos', parreira: 'Parreira com uvas',
  algodoeiro: 'Algodoeiro com capulhos', pe_alface: 'Pé de alface na horta', trevo: 'Trevos rasteiros', musgo: 'Musgo', folhagem: 'Folhagem de sombra',
};
const NAO_PLANTA = new Set(['pedra', 'tronco_caido']);
let matV = null;

for (const nome of ESPECIES_NOMES) {
  if (NAO_PLANTA.has(nome)) continue;
  const id = SCENERY[nome] ? `planta_${nome}` : nome;
  register(id, {
    category: 'vegetacao', label: nome,
    description: `${DESC[nome] || nome}. Cresce com "etapa" (0 = muda, 1 = adulta; frutos/flores no fim) e balança com o vento.`,
    params: { estagio: [1, 'crescimento 0 (muda) … 1 (adulta)'], variacao: [0, 'forma 0, 1 ou 2'], escala: [1, 'tamanho'], vento: [true, 'balança com o vento'] },
    variants: { muda: { estagio: 0.15 }, jovem: { estagio: 0.55 }, grande: { escala: 1.4 } },
    make(g, p) {
      const geo = geometriasEspecie(nome, p.variacao);
      matV ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true });
      const r = new THREE.Group();
      g.add(r);
      for (const parte of ['tronco', 'copa']) if (geo[parte]) r.add(new THREE.Mesh(geo[parte], matV));
      const frutos = geo.frutos ? new THREE.Mesh(geo.frutos, matV) : null;
      if (frutos) r.add(frutos);
      const crescer = (e) => {
        const k = 0.12 + 0.88 * e; const ky = 0.08 + 0.92 * e;
        r.scale.set(k * p.escala, ky * p.escala, k * p.escala);
        if (frutos) frutos.visible = e >= 0.85;
      };
      crescer(p.estagio);
      g.userData.setProgress = crescer;
      if (p.vento) g.userData.update = (t) => { r.rotation.z = Math.sin(t * 1.4 + p.variacao * 1.7) * 0.014; r.rotation.x = Math.cos(t * 1.1 + p.variacao) * 0.009; };
    },
  });
}
