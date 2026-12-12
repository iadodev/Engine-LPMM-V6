// Cômodos da V7 por TABELA (só em "versao": 7), no mesmo formato da V5 (engine/interiores_v5.js):
// [L, P, H, parede, piso, tipoPiso, móveis [asset, [x,z] ou [x,y,z], giro°, params, parede|'teto'|null], extras]
// Mobiliados com móveis da engine e objetos da biblioteca (assets/biblioteca), já cheios de detalhe.

const fila = (asset, xs, z, giro = 0, params = {}) => xs.map((x) => [asset, [x, z], giro, params, null]);
const TAB = {
  sala_de_jantar: [10, 8, 3.2, '#fdf3e1', '#a1887f', 'madeira', [['tapete', [0, -1], 0], ['mesa_jantar', [0, -1], 0], ['lustre', [0, 2.19, -1], 0, {}, 'teto'],
    ['cristaleira', [-4.5, -1.2], 90, {}, 'esq'], ['rack', [4.55, -0.8], -90, { principal: '#bcaaa4' }, 'dir'], ['vaso_ceramica', [4.55, 0.5, -1.3], 0], ['fruteira', [4.55, 0.5, -0.2], 0],
    ['quadro', [0, 1.7, -3.9], 0, {}, 'tras'], ['planta_vaso', [-4.3, -3.4], 0], ['luminaria_chao', [4.3, 2.2], 0]]],
  home_office: [9, 8, 3, '#e8eaf6', '#b98a56', 'madeira', [['tapete', [0, -1.6], 0], ['mesa_madeira', [0, -3.0], 0], ['notebook', [-0.35, 0.77, -3.0], 0], ['monitor', [0.4, 0.77, -3.2], 0],
    ['cadeira_escritorio', [0, -2.1], 180], ['estante_madeira', [-4.1, -1.6], 90, {}, 'esq'], ['arquivo_aco', [4.05, -3.1], -90], ['impressora', [4.05, 1.32, -3.1], -90],
    ['quadro_avisos', [2.2, -3.6], 0], ['triturador_papel', [1.15, -3.6], 0], ['luminaria_chao', [-1.6, -3.4], 0], ['pufe', [-2.4, 1.2], 0], ['planta_vaso', [3.9, 2.8], 0]]],
  consultorio_dentista: [10, 8, 3.2, '#e0f7fa', '#e8eef2', 'azulejo', [['cadeira_dentista', [0.6, -1.2], 0], ['banqueta_preto', [1.7, -1.6], 0], ['pia', [4.4, -2.2], -90, {}, 'dir'],
    ['armario_branco', [-4.4, -2.4], 90, {}, 'esq'], ['mesa_branco', [-2.4, -3.3], 0], ['computador', [-2.6, 0.77, -3.4], 0], ['cadeira_preto', [-2.4, -2.4], 180],
    ['cesto_lixo_banheiro', [3.2, -3.5], 0], ['cadeira_branco', [-3.4, 2.4], 90], ['cadeira_branco', [-3.4, 1.6], 90], ['quadro', [1.5, 1.7, -3.9], 0, {}, 'tras'], ['planta_vaso', [4.4, 3.2], 0]]],
  sala_de_jogos: [11, 9, 3.2, '#ede7f6', '#6d4c41', 'madeira', [['tapete', [0, -1], 0], ['mesa_sinuca', [-0.6, -1], 0], ['lustre', [-0.6, 2.19, -1], 0, {}, 'teto'],
    ...fila('fliperama', [-1.4, -0.4], -4.1, 0, {}), ['fliperama', [0.4, -4.1], 0, { principal: '#c62828' }], ['tv', [3.6, -4.2], 0, {}, 'tras'], ['puff', [3.0, -2.4], 0], ['pufe', [4.2, -2.4], 0],
    ['sofa_madeira', [4.3, 1.4], -90, {}, 'dir'], ['estante_madeira', [-5.1, 0.6], 90, {}, 'esq'], ['luminaria_chao', [-5, 3.4], 0], ['quadro', [-3.6, 1.7, -4.4], 0, {}, 'tras']]],
  quarto_casal: [10, 8, 3, '#fce4ec', '#b98a56', 'madeira', [['tapete', [0, -0.6], 0], ['cama_madeira', [0, -2.85], 0], ['criado_mudo_madeira', [-1.15, -3.6], 0], ['criado_mudo_madeira', [1.15, -3.6], 0],
    ['guarda_roupa', [-4.6, -0.5], 90, {}, 'esq'], ['penteadeira', [4.7, -1.2], -90, {}, 'dir'], ['pufe', [3.9, -1.2], 0, { principal: '#f8bbd0' }], ['quadro', [0, 1.9, -3.9], 0, {}, 'tras'],
    ['cesto_roupa', [-4.3, 3], 0], ['luminaria_chao', [-2.2, -3.5], 0], ['planta_vaso', [4.4, 3.2], 0]]],
  mercadinho: [12, 10, 3.4, '#fffde7', '#e8eef2', 'azulejo', [...fila('prateleira_mercado', [-4.2, -1.9, 0.4], -1.2, 0), ...fila('geladeira', [2.6, 3.5, 4.4], -4.5, 0),
    ['balcao', [3.6, 2.8], 0], ['caixa_registradora', [4.5, 1.1, 2.8], 180], ['carrinho_compras', [-0.8, 3], 30], ['caixa_papelao', [5.5, -1.6], 0], ['caixa_papelao', [5.5, -1.6 + 0.45], 20],
    ['caixa_madeira', [2.2, -1.2], 0], ['lixeira_coleta', [-4.6, 4.1], 0], ['vaso_jardim', [5.4, 4.3], 0]],
    (g2, P, c, naP) => { naP(P, 'tras', c(g2, '#e53935', 10, 0.5, 0.12, 0, 2.7, -4.92)); }],
};
export const FUNDOS_V7_NOMES = Object.keys(TAB);
export const DIM_V7 = Object.fromEntries(Object.entries(TAB).map(([k, v]) => [k, v.slice(0, 3)]));
export const CHAO_V7 = { sala_de_jantar: 'madeira', home_office: 'madeira', consultorio_dentista: 'azulejo', sala_de_jogos: 'madeira', quarto_casal: 'madeira', mercadinho: 'piso' };

export function registrarInterioresV7(C, { comodo, caixa, naParede }) {
  for (const [nome, [L, P, H, parede, piso, tipoPiso, moveis, extras]] of Object.entries(TAB)) {
    C[nome] = (g, ctx) => comodo(g, ctx, {
      L, P, H, parede, piso, tipoPiso, rodape: '#9e9e9e', janelas: ['esq', 'dir'], moveis,
      extras: extras ? (g2, paredes) => extras(g2, paredes, caixa, naParede) : null,
      rotas: { tipo: 'interior', corredores: [{ pts: [[-L / 2 + 1.5, P / 2 - 1.4], [L / 2 - 1.5, P / 2 - 1.4]], n: 2, clip: 'stroll' }], assentos: [], postos: [] },
    });
  }
}
