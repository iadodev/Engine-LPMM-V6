// Interiores da V5 por TABELA (só em "versao": 5). Mesmo construtor de cômodos (corte "casa de bonecas"),
// mobiliados com as famílias da V5 (sofa_madeira, cadeira_preto, estante_branco...) e objetos que já existiam.
// Cada linha: [L, P, H, parede, piso, tipoPiso, móveis [asset, [x,z] ou [x,y,z], giro°, params, parede|null], extras(g2, paredes, caixa, naParede)]

const fila = (asset, xs, z, giro = 0, params = {}) => xs.map((x) => [asset, [x, z], giro, params, null]);
const TAB = {
  sala_de_estar: [11, 9, 3.2, '#f3e3c9', '#b98a56', 'madeira', [['sofa_madeira', [0, -3.2], 0], ['poltrona_madeira', [3.4, -1.6], -50], ['rack_madeira', [-4.7, -0.6], 90, {}, 'esq'], ['tv', [-4.7, 0.5, -0.6], 90], ['tapete', [0, -1.2], 0], ['luminaria', [2.2, -3.8], 0], ['planta_vaso', [-4.8, -3.6], 0], ['estante_madeira', [4.6, -1], -90, {}, 'dir'], ['quadro', [0, 1.6, -4.4], 0, {}, 'tras']]],
  consultorio: [10, 8, 3.2, '#e8f4f8', '#e8eef2', 'azulejo', [['mesa_branco', [-2, -2.2], 0], ['computador', [-2.3, 0.77, -2.4], 0], ['cadeira_preto', [-2, -3.1], 0], ['cadeira_branco', [-2.4, -1.2], 180], ['cadeira_branco', [-1.4, -1.2], 180], ['cama_branco', [3, -2.4], 90], ['esqueleto', [4.3, -3.4], -30], ['armario_branco', [-4.6, -2], 90, {}, 'esq'], ['planta_vaso', [4.5, 3.2], 0]]],
  farmacia: [11, 9, 3.4, '#f1f8f1', '#e8eef2', 'azulejo', [...fila('prateleira_mercado', [-3.8, -1.3, 1.3, 3.8], -4, 0), ['balcao', [0, -1], 0], ['totem_informativo', [-4.4, 2], 30], ['vaso_flores', [4.5, 3.4], 0], ['balanca', [4.2, 0], -90]],
    (g2, P, c, naP) => { naP(P, 'tras', c(g2, '#2e7d32', 9, 0.6, 0.12, 0, 2.6, -4.42)); }],
  padaria: [11, 9, 3.4, '#fbeed8', '#c9a77c', 'madeira', [['balcao', [-1.5, -1.4], 0], ['balcao', [1.5, -1.4], 0], ['forno', [-3.8, -3.8], 0, {}, 'tras'], ['prateleira_mercado', [1.8, -3.9], 0], ['mesa_madeira', [3.2, 2], 0], ['cadeira_madeira', [2.5, 2], 90], ['cadeira_madeira', [3.9, 2], -90], ['vaso_flores', [-4.6, 3.4], 0]]],
  academia: [12, 10, 3.6, '#eceff1', '#455a64', 'azulejo', [...fila('bicicleta', [-4, -2.5, -1], -3.6, 90), ['espelho', [2.5, -4.85], 0, {}, 'tras'], ['banco_preto', [2.5, -1.5], 0], ['tapete', [-2.5, 2.3], 0], ['tapete', [2.5, 2.3], 0], ['banqueta_preto', [5, -3], 0], ['balanca', [-5.2, 1.5], 90], ['planta_vaso', [5.3, 4], 0]],
    (g2, P, c, naP) => { for (const x of [-5.5, -4.5]) c(g2, '#212121', 0.08, 1.1, 0.08, x, 0, -4.6); c(g2, '#9e9e9e', 1.4, 0.06, 0.06, -5, 1.1, -4.6); }],
  salao_beleza: [10, 8, 3.2, '#fde4ec', '#f5f5f5', 'azulejo', [...fila('espelho', [-3, 0, 3], -3.85, 0, {}).map((m) => [...m.slice(0, 4), 'tras']), ...fila('cadeira_preto', [-3, 0, 3], -2.8, 180), ['pia', [4.4, -1], -90, {}, 'dir'], ['armario_branco', [-4.6, 0], 90, {}, 'esq'], ['vaso_flores', [4.3, 3], 0], ['sofa_branco', [0, 2.6], 180]]],
  oficina: [13, 10, 4.2, '#cfd8dc', '#8d8d8d', 'azulejo', [['carro_sedan', [-3.2, -1.8], 30], ['caixa_ferramentas', [-5, -4.2], 0, {}, 'tras'], ['caixa_ferramentas_aberta', [-3, -2.8], 0], ['banqueta_preto', [1.6, 1.4], 0], ['carrinho_mao', [4.6, -3.4], -30], ['prateleira_mercado', [4.2, -4.5], 0], ['lixeira_reciclagem', [5.8, 3], -90]]],
  garagem: [10, 9, 3.2, '#e0e0e0', '#9e9e9e', 'azulejo', [['carro_hatch', [-2.6, -1.8], 0], ['bicicleta', [3.6, -3.4], 20], ['caixa_ferramentas', [3.6, -4.1], 0, {}, 'tras'], ['armario_preto', [-4.4, -3.2], 90, {}, 'esq'], ['maquina_lavar', [4.4, 1], -90, {}, 'dir']]],
  lavanderia: [9, 8, 3, '#e0f7fa', '#e8eef2', 'azulejo', [...fila('maquina_lavar', [-2.4, -1.2, 0], -3.5, 0), ['varal', [2.6, -1.6], 0], ['ferro_passar', [2.8, 1.8], 0], ['armario_branco', [4.1, -2.8], -90, {}, 'dir'], ['banco_madeira', [-2, 1.8], 0]]],
  quarto_crianca: [9, 8, 3, '#e3f2fd', '#c9a27a', 'madeira', [['cama_branco', [-2.6, -2.6], 0], ['criado_mudo_branco', [-0.9, -3.4], 0], ['berco', [2.8, -2.8], 0], ['estante_branco', [4.1, 0], -90, {}, 'dir'], ['tapete', [0, 0.6], 0], ['bicicleta_infantil', [1, 2.4], 40], ['luminaria', [-4, 1.6], 0]]],
  estudio: [10, 8, 3.2, '#263238', '#37474f', 'madeira', [['mesa_preto', [0, -2.6], 0], ['monitor', [-0.4, 0.77, -2.8], 0], ['monitor', [0.5, 0.77, -2.8], 0], ['cadeira_escritorio', [0, -1.6], 180], ['camera', [0, 1.5], 180, { tipo: 'foto' }], ...fila('luminaria', [-2.6, 2.6], 0.6, 0), ['sofa_preto', [3.2, 2.2], -110], ['planta_vaso', [-4.2, -3.4], 0]]],
  museu: [14, 11, 4.4, '#f5f0e6', '#d7ccc8', 'madeira', [['esqueleto', [0, -2.2], 0], ...fila('quadro', [-4.5, -1.5, 1.5, 4.5], -5.35, 0).map((m) => [m[0], [m[1][0], 1.6, m[1][1]], 0, {}, 'tras']), ...fila('banco_madeira', [-3, 3], 1.8, 0), ['totem_informativo', [-5.6, 2.6], 30], ['vaso_flores', [6.2, 4.4], 0], ['estante_madeira', [6.5, -2.5], -90, {}, 'dir']]],
  cinema: [13, 11, 4.6, '#311b2b', '#4a148c', 'azulejo', [...[-1, 1.2, 3.4].flatMap((z, k) => fila('poltrona_preto', [-3.6, -1.2, 1.2, 3.6], z, 180).map((m) => [m[0], [m[1][0] + (k % 2) * 0.4, m[1][1]], 180, {}, null]))],
    (g2, P, c, naP) => { naP(P, 'tras', c(g2, '#f5f5f5', 10, 4, 0.1, 0, 0.5, -5.42)); naP(P, 'tras', c(g2, '#7b1fa2', 11, 0.5, 0.14, 0, 4.1, -5.4)); }],
  loja_roupas: [11, 9, 3.4, '#fafafa', '#c9a27a', 'madeira', [...fila('varal', [-3, 2], -2.8, 0), ['espelho', [4.6, -1], -90, {}, 'dir'], ['balcao', [-3.6, 2], 90], ['sapateira_madeira', [0, -4.1], 0, {}, 'tras'], ['banqueta_madeira', [3, 1.6], 0], ['vaso_flores', [-4.8, -3.8], 0]]],
};
export const FUNDOS_V5_NOMES = Object.keys(TAB);
// V7: largura, profundidade e altura de cada cômodo (o diretor enche o cômodo de água e encosta objetos de parede)
export const DIM_V5 = Object.fromEntries(Object.entries(TAB).map(([k, v]) => [k, v.slice(0, 3)]));
export const CHAO_V5 = { sala_de_estar: 'madeira', consultorio: 'piso', farmacia: 'piso', padaria: 'madeira', academia: 'piso', salao_beleza: 'piso', oficina: 'concreto', garagem: 'concreto', lavanderia: 'azulejo', quarto_crianca: 'madeira', estudio: 'madeira', museu: 'madeira', cinema: 'carpete', loja_roupas: 'madeira' };

export function registrarInterioresV5(C, { comodo, caixa, naParede }) {
  for (const [nome, [L, P, H, parede, piso, tipoPiso, moveis, extras]] of Object.entries(TAB)) {
    C[nome] = (g, ctx) => comodo(g, ctx, {
      L, P, H, parede, piso, tipoPiso, rodape: '#9e9e9e', janelas: ['esq', 'dir'], moveis,
      extras: extras ? (g2, paredes) => extras(g2, paredes, caixa, naParede) : null,
      rotas: { tipo: 'interior', corredores: [{ pts: [[-L / 2 + 1.5, P / 2 - 1.4], [L / 2 - 1.5, P / 2 - 1.4]], n: 2, clip: 'stroll' }], assentos: [], postos: [] },
    });
  }
}
