// Interiores da V4 (cômodos em escala real, corte "casa de bonecas", com gente trabalhando): shopping, biblioteca,
// estação espacial e auditório. Usam o mesmo construtor de cômodos da V3 (engine/fundos.js → comodo).

import * as THREE from 'three';

export function registrarInterioresV4(C, { comodo, caixa, naParede }) {
  C.shopping = (g, ctx) => {
    const mov = [];
    for (const [x, cor] of [[-5.5, '#e53935'], [-1.8, '#1e88e5'], [1.8, '#43a047'], [5.5, '#ff9800']]) mov.push(['vaso_flores', [x + 1.2, 0, -6.6], 0, {}, 'tras']);
    comodo(g, ctx, {
      L: 18, P: 14, H: 5, parede: '#fafafa', rodape: '#9e9e9e', piso: '#eceff1', tipoPiso: 'azulejo', janelas: ['esq', 'dir'],
      moveis: [...mov, ['escada_rolante', [7.2, 2.0], -90, {}, null], ['quiosque', [-2, 1.5], 0, { cor: '#ab47bc' }, null], ['fonte', [3, 1.5], 0, {}, null],
        ['banco_praca', [-6, 4], 180, {}, null], ['banco_praca', [0, 5], 180, {}, null], ['planta_vaso', [-8.4, -6.2], 0, { tipo: 'palmeirinha' }, 'tras'], ['planta_vaso', [8.4, -6.2], 0, { tipo: 'palmeirinha' }, 'tras'],
        ['lixeira_reciclagem', [-8.2, 3], 90, {}, 'esq'], ['totem_informativo', [6, -1], 0, {}, null]],
      extras(g2, paredes) {
        // fachadas das lojas no fundo: vitrine de vidro + letreiro colorido
        for (const [x, cor] of [[-6.5, '#e53935'], [-2.2, '#1e88e5'], [2.2, '#43a047'], [6.5, '#ff9800']]) {
          naParede(paredes, 'tras', caixa(g2, '#b3e5fc', 3.6, 2.6, 0.08, x, 0, -6.92));
          naParede(paredes, 'tras', caixa(g2, cor, 3.8, 0.7, 0.15, x, 2.8, -6.9));
          for (let k = 0; k < 3; k++) naParede(paredes, 'tras', caixa(g2, ['#fdd835', '#f48fb1', '#80deea'][k], 0.5, 0.9, 0.3, x - 1 + k, 0, -6.6));
        }
        caixa(g2, '#bdbdbd', 18, 0.25, 4, 0, 3.2, -5); // mezanino
        for (const x of [-8.8, -3, 3, 8.8]) caixa(g2, '#e0e0e0', 0.4, 3.2, 0.4, x, 0, -3.2);
      },
      rotas: { tipo: 'interior', corredores: [{ pts: [[-8, 3], [8, 3]], n: 3, clip: 'stroll' }, { pts: [[8, 0], [-8, 0]], n: 2, item: 'sacola' }, { pts: [[-7, -4], [7, -4]], n: 2, clip: 'andar_celular' }],
        assentos: [{ x: -6, z: 3.7, giro: Math.PI, altura: 0.45, acao: 'sit_phone' }, { x: 0, z: 4.7, giro: Math.PI, altura: 0.45, acao: 'sit_talk' }], postos: [{ x: -2, z: 0.2, acao: 'type_stand', perfil: 'lojista', giro: Math.PI }] },
    });
  };
  C.biblioteca = (g, ctx) => {
    const mov = []; const assentos = [];
    for (const x of [-5, -2.5, 2.5, 5]) mov.push(['estante_livros', [x, -4.6], 0, { largura: 2 }, 'tras']);
    for (const z of [-1.5, 1.4]) mov.push(['estante_livros', [-6.6, z], 90, { largura: 2 }, 'esq'], ['estante_livros', [6.6, z], -90, { largura: 2 }, 'dir']);
    for (const [x, z] of [[-2.2, 0], [2.2, 0], [-2.2, 2.6], [2.2, 2.6]]) {
      mov.push(['mesa', [x, z], 0, { largura: 1.6, profundidade: 0.8, cor: '#8d6e63' }, null], ['cadeira', [x - 0.45, z + 0.65], 180, {}, null], ['cadeira', [x + 0.45, z - 0.65], 0, {}, null], ['luminaria_mesa', [x + 0.5, 0.76, z - 0.1], 0, {}, null]);
      assentos.push({ x: x - 0.45, z: z + 0.6, giro: Math.PI, altura: 0.47, acao: 'sit_read' }, { x: x + 0.45, z: z - 0.6, giro: 0, altura: 0.47, acao: 'study' });
    }
    comodo(g, ctx, {
      L: 15, P: 11, H: 4, parede: '#efe6d8', rodape: '#5d4037', piso: '#a1887f', tipoPiso: 'madeira', janelas: ['esq', 'dir'],
      moveis: [...mov, ['balcao', [5.5, 4.2], 180, { largura: 2.4, cor: '#5d4037', texto: 'EMPRÉSTIMO' }, null], ['globo_terrestre', [-5.5, 4], 0, {}, null], ['relogio_parede', [0, 2.8, -5.42], 0, {}, 'tras']],
      extras(g2) { caixa(g2, '#c62828', 4, 0.02, 6, 0, 0, 1.3); },
      rotas: { tipo: 'interior', assentos, postos: [{ x: 5.5, z: 4.9, giro: Math.PI, acao: 'type_stand', perfil: 'secretaria' }, { x: -4, z: -3.8, giro: Math.PI, acao: 'browse' }], corredores: [{ pts: [[-6, 4.5], [6, 4.5]], n: 1, clip: 'andar_lendo' }] },
    });
  };
  C.estacao_espacial = (g, ctx) => {
    comodo(g, ctx, {
      L: 12, P: 9, H: 3.2, parede: '#cfd8dc', rodape: '#455a64', piso: '#90a4ae', tipoPiso: 'azulejo', janelas: [],
      moveis: [['monitor', [-3, 0.9, -4.1], 0, {}, 'tras'], ['monitor', [-1.6, 0.9, -4.1], 0, {}, 'tras'], ['rack_servidores', [5.2, -3.6], 0, {}, 'tras'], ['robo_humanoide', [3.5, 1.5], -40, {}, null],
        ['oculos_vr', [2, 0.9, -3.9], 0, {}, 'tras'], ['planta_vaso', [-5.3, 3.3], 0, { tipo: 'costela' }, 'esq'], ['bateria_grande', [-5.2, -2.5], 0, {}, 'esq']],
      extras(g2, paredes) {
        naParede(paredes, 'tras', caixa(g2, '#eceff1', 8, 0.9, 0.6, -1, 0, -4.15));
        // janela redonda com a Terra lá fora
        const jan = new THREE.Mesh(new THREE.CircleGeometry(0.9, 24), new THREE.MeshBasicMaterial({ color: '#0b1433' }));
        jan.position.set(3, 1.9, -4.38); g2.add(jan); naParede(paredes, 'tras', jan);
        const terra = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#1e88e5', emissive: '#1e88e5', emissiveIntensity: 0.6 }));
        terra.position.set(3.2, 1.45, -4.45); terra.rotation.x = Math.PI / 2; g2.add(terra); naParede(paredes, 'tras', terra);
        for (let i = 0; i < 6; i++) { const l = caixa(g2, '#80deea', 0.12, 0.04, 0.02, -4 + i * 0.4, 1.3, -3.84); l.material = new THREE.MeshStandardMaterial({ color: '#80deea', emissive: '#00e5ff', emissiveIntensity: 1.2 }); naParede(paredes, 'tras', l); }
        for (const x of [-5.9, 5.9]) for (let y = 0.6; y < 3; y += 0.8) caixa(g2, '#b0bec5', 0.1, 0.06, 9, x, y, 0);
      },
      rotas: { tipo: 'interior', postos: [{ x: -2.3, z: -3.4, giro: Math.PI, acao: 'type_stand', perfil: 'astronauta' }, { x: 0.5, z: 1.5, giro: 0.5, acao: 'swim', perfil: 'astronauta' }, { x: 4.4, z: -2.8, giro: Math.PI, acao: 'repair', perfil: 'astronauta' }] },
    });
  };
  C.auditorio = (g, ctx) => {
    const mov = []; const assentos = [];
    for (let fila = 0; fila < 4; fila++) for (let i = -3; i <= 3; i++) { if (i === 0) continue; const x = i * 1.1; const z = 0.5 + fila * 1.3; mov.push(['cadeira', [x, fila * 0.25, z], 180, {}, null]); if ((i + fila) % 2) assentos.push({ x, z: z - 0.05, giro: Math.PI, altura: 0.47 + fila * 0.25, acao: (i + fila) % 3 ? 'listen' : 'study' }); }
    comodo(g, ctx, {
      L: 14, P: 12, H: 4.4, parede: '#e8eaf6', rodape: '#3949ab', piso: '#7986cb', tipoPiso: 'azulejo', janelas: ['esq'],
      moveis: [...mov, ['lousa', [0, -5.85], 0, { largura: 4.5, texto: 'AULA DE HOJE' }, 'tras'], ['mesa', [-2.5, -3.6], 0, { largura: 1.6, profundidade: 0.7 }, null], ['notebook', [-2.5, 0.76, -3.6], 180, {}, null]],
      extras(g2) { for (let fila = 0; fila < 4; fila++) caixa(g2, '#5c6bc0', 10, fila * 0.25, 1.3, 0, 0, 0.5 + fila * 1.3); caixa(g2, '#5d4037', 8, 0.3, 2.6, 0, 0, -4.6); },
      rotas: { tipo: 'interior', assentos, postos: [{ x: 1, z: -4.4, giro: 0, acao: 'teach', perfil: 'professor_jovem' }] },
    });
  };
  return C;
}
