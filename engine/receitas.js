// Receitas: uma linha no storyboard vira uma cena animada completa (objetos + fluxos + ações + câmera).
// JS puro (sem Three.js). Uso na cena: "receitas": [{ "receita": "caminhao_despeja", "pos": [0, 0] }]
// Cada receita: { tema, descricao, params: { nome: [padrão, descrição] }, gerar(p, ctx) → pedaço da cena }.
// ctx: { inicio, fim, dur, id, rel(fração) }. Os ids criados começam com p.id (padrão: nome da receita).

const R = {};
export const RECEITAS = R;
const P3 = (p, y = 0) => (p.length === 2 ? [p[0], y, p[1]] : p);
const soma = (a, b) => a.map((v, i) => v + (b[i] || 0));

R.caminhao_despeja = {
  tema: 'obra', descricao: 'Caminhão basculante levanta a caçamba e despeja material; o monte cresce.',
  params: { pos: [[0, 0], 'posição do caminhão [x,z]'], giro: [90, 'direção do caminhão'], material: ['pedra', 'pedra, brita, areia, terra'] },
  gerar(p, c) {
    const id = p.id;
    const [x, , z] = P3(p.pos);
    const g = (p.giro * Math.PI) / 180;
    const atras = [x - 5.5 * Math.sin(g), z - 5.5 * Math.cos(g)];
    return {
      foco: `${id}_cam`,
      objetos: [
        { id: `${id}_cam`, asset: 'caminhao_cacamba', pos: [x, z], giro: p.giro, etapa: [[c.rel(0.05), 0], [c.rel(0.45), 1]] },
        { id: `${id}_monte`, asset: 'monte', params: { material: p.material === 'brita' ? 'pedra' : p.material }, pos: atras, etapa: [[c.rel(0.2), 0.05], [c.rel(0.95), 1]] },
      ],
      fluxos: [{ material: p.material, origem: { ancora: `${id}_cam`, desloca: [0, 1.6, -4.6] }, destino: { ancora: `${id}_monte`, desloca: [0, 1, 0] }, taxa: 45, de: c.rel(0.25), ate: c.rel(0.9) }],
      sons: [{ som: 'motor', de: c.inicio, ate: c.fim, volume: 0.25 }],
    };
  },
};

R.escavadeira_cava = {
  tema: 'obra', descricao: 'Escavadeira cava em ciclo e o monte de terra cresce ao lado, com poeira.',
  params: { pos: [[0, 0], 'posição [x,z]'] },
  gerar(p, c) {
    const [x, , z] = P3(p.pos);
    return {
      foco: `${p.id}_esc`,
      objetos: [
        { id: `${p.id}_esc`, asset: 'escavadeira', pos: [x, z] },
        { id: `${p.id}_monte`, asset: 'monte', params: { material: 'terra' }, pos: [x + 6, z], etapa: [[c.inicio, 0.2], [c.fim, 0.9]] },
      ],
      fluxos: [{ material: 'poeira', origem: [x + 5.5, 0.8, z], taxa: 8 }],
      sons: [{ som: 'motor', de: c.inicio, ate: c.fim, volume: 0.3 }],
    };
  },
};

R.agua_no_cano = {
  tema: 'casa', descricao: 'Cano transparente com água correndo por dentro (serve para fio com eletricidade: material "eletricidade").',
  params: { pontos: [[[0, 4, 0], [0, 1.2, 0], [4, 1.2, 0], [4, 1.2, 2]], 'pontos do cano [x,y,z]'], material: ['agua', 'agua, eletricidade, ar, luz...'], cor: ['#3d8ee0', 'cor do cano'], raio: [0.18, 'raio do cano'] },
  gerar(p) {
    return {
      foco: `${p.id}_cano`,
      objetos: [{ id: `${p.id}_cano`, asset: 'tubo', pos: [0, 0, 0], opacidade: 0.4, params: { pontos: p.pontos, raio: p.raio, cor: p.cor } }],
      fluxos: [{ material: p.material, caminho: p.pontos, taxa: 30, velocidade: 3 }],
    };
  },
};

R.fogo = {
  tema: 'geral', descricao: 'Fogueira/chama acesa com fumaça e fagulhas.',
  params: { pos: [[0, 0, 0], 'posição [x,y,z]'], tamanho: [1, 'tamanho'] },
  gerar(p) {
    const o = P3(p.pos);
    const k = p.tamanho;
    return {
      fluxos: [
        { material: 'fogo', origem: o, dispersao: 0.25 * k, tamanho: 0.4 * k, taxa: 26 },
        { material: 'fumaca', origem: soma(o, [0, 1.2 * k, 0]), taxa: 5, tamanho: 0.7 * k },
        { material: 'fagulha', origem: o, destino: soma(o, [0.4, 2.2 * k, 0]), taxa: 10, arco: 0.6 },
      ],
      sons: [{ som: 'fogo', volume: 0.35 }],
    };
  },
};

R.fumaca = {
  tema: 'geral', descricao: 'Fumaça subindo de um ponto ou de um objeto (chaminé, escapamento).',
  params: { ancora: [null, 'id do objeto (opcional)'], desloca: [[0, 3, 0], 'ponto relativo ao objeto'], pos: [[0, 3, 0], 'ponto no mundo (sem âncora)'], material: ['fumaca', 'fumaca, vapor, poeira'] },
  gerar(p) {
    return { fluxos: [{ material: p.material, origem: p.ancora ? { ancora: p.ancora, desloca: p.desloca } : p.pos }] };
  },
};

// ---------------------------------------------------------------- receitas novas
const D = (p, dx = 0, dz = 0) => { const q = P3(p.pos || [0, 0]); return [q[0] + dx, q[2] + dz]; };
const D3 = (p, dx = 0, dy = 0, dz = 0) => { const q = P3(p.pos || [0, 0]); return [q[0] + dx, q[1] + dy, q[2] + dz]; };

R.cai_do_ceu = {
  tema: 'geral', descricao: 'Vários objetos caem do céu e quicam no chão, um depois do outro (frutas, esterco, moedas, caixas...).',
  params: { asset: ['caixa_madeira', 'objeto que cai'], n: [5, 'quantos'], pos: [[0, 0], 'centro'], raio: [2, 'espalhamento'], params: [{}, 'params do asset'], rosto: [false, 'objetos com olhinhos'], permanece: [false, 'continuam nas cenas seguintes'] },
  gerar(p, c) {
    const objetos = Array.from({ length: p.n }, (_, i) => { const a = i * 2.4; const r = p.raio * Math.sqrt((i + 0.5) / p.n); return { id: `${p.id}_${i}`, asset: p.asset, params: p.params, pos: D(p, Math.cos(a) * r, Math.sin(a) * r), giro: i * 47, aparece: c.inicio + 0.15 + i * Math.min(0.35, (c.dur * 0.6) / p.n), entrada: 'cai_do_ceu', ...(p.rosto ? { rosto: { expressao: 'feliz', fase: i } } : {}), ...(p.permanece ? { permanece: true } : {}) }; });
    return { objetos, foco: `${p.id}_0`, camera: { tipo: 'fixa', pos: D3(p, 0, 3.5, p.raio * 3 + 6), olha: D3(p, 0, 0.6, 0), fov: 40 } };
  },
};
R.construir = {
  tema: 'obra', descricao: 'Um objeto se monta peça por peça enquanto um personagem martela ao lado (poeira).',
  params: { asset: ['casa_simples', 'o que é construído'], pos: [[0, 0], 'posição'], preset: ['construtor', 'personagem'], params: [{}, 'params do asset'] },
  gerar(p, c) {
    return {
      foco: `${p.id}_obj`,
      objetos: [{ id: `${p.id}_obj`, asset: p.asset, params: p.params, pos: D(p), montagem: [[c.rel(0.05), 0], [c.rel(0.9), 1]] }],
      personagens: [{ id: `${p.id}_quem`, preset: p.preset, pos: D(p, 3.2, 2.2), giro: -60, overrides: { held: { R: 'hammer' } }, acoes: [{ clip: 'hammer' }] }],
      fluxos: [{ material: 'poeira', origem: D3(p, 0, 0.3, 0), taxa: 6, dispersao: 1.5 }],
    };
  },
};
R.erro = {
  tema: 'tentativa_e_erro', descricao: 'Momento do ERRO: preto e branco, ícone X, texto vermelho e tremor (use na consequência de uma tentativa errada).',
  params: { texto: ['DEU ERRADO', 'texto vermelho'], alvo: [null, 'id do objeto/personagem afetado (opcional)'] },
  gerar(p, c) {
    return {
      textos: [{ texto: p.texto, estilo: 'erro', animacao: 'palavras', de: c.rel(0.1) }],
      elementos: [{ tipo: 'icone', icone: 'x', ...(p.alvo ? { ancora: p.alvo, alturaRel: 1.1 } : { pos: [0.78, 0.33] }), de: c.rel(0.15), tamanho: 0.2 }],
      efeitos: [{ tipo: 'pretoebranco', de: c.rel(0.2), ate: c.fim, zoom: 1.08 }, { tipo: 'tremor', de: c.rel(0.15), ate: c.rel(0.3), intensidade: 0.5 }],
    };
  },
};
R.acerto = {
  tema: 'tentativa_e_erro', descricao: 'Momento do ACERTO: ícone V, estrelinhas e texto verde.',
  params: { texto: ['AGORA SIM!', 'texto verde'], alvo: [null, 'id do objeto que deu certo (opcional)'] },
  gerar(p, c) {
    return {
      textos: [{ texto: p.texto, estilo: 'acerto', animacao: 'quica', de: c.rel(0.1) }],
      elementos: [{ tipo: 'icone', icone: 'v', ...(p.alvo ? { ancora: p.alvo, alturaRel: 1.1 } : { pos: [0.78, 0.33] }), de: c.rel(0.15), tamanho: 0.2 }],
      ...(p.alvo ? { fluxos: [{ material: 'estrelas', origem: { ancora: p.alvo, desloca: [0, 1.5, 0] }, destino: { ancora: p.alvo, desloca: [0, 3, 0] }, taxa: 10 }] } : {}),
    };
  },
};
R.parabens = {
  tema: 'tentativa_e_erro', descricao: 'Final de vitória: personagem comemora, confete cai e "PARABÉNS!" na tela.',
  params: { quem: ['guia', 'id do personagem (do mundo) ou preset novo'], texto: ['PARABÉNS!', 'texto'], preset: ['mundinho', 'preset se "quem" não existir'] },
  gerar(p, c) {
    const existe = (c.cena.personagens || []).some((x) => x.id === p.quem);
    return {
      foco: p.quem,
      personagens: [existe ? { id: p.quem, acoes: [{ clip: 'cheer', expressao: 'happy' }], viraPara: [{ em: c.inicio, alvo: 'camera' }] } : { id: p.quem, preset: p.preset, acoes: [{ clip: 'cheer', expressao: 'happy' }] }],
      textos: [{ texto: p.texto, estilo: 'acerto', animacao: 'quica' }],
      efeitos: [{ tipo: 'confete', de: c.inicio, ate: c.fim }],
      camera: { tipo: 'enquadrar', alvo: p.quem, plano: 'medio', angulo: 8, deriva: 10, aproxima: 0.9 },
    };
  },
};
R.tempo_passa = {
  tema: 'geral', descricao: 'Marca a passagem do tempo: "3 DIAS DEPOIS" com relógio, e o mundo acelera.',
  params: { texto: ['3 DIAS DEPOIS', 'texto'], acelera: [true, 'acelera a animação no começo'] },
  gerar(p, c) {
    return { textos: [{ texto: p.texto, estilo: 'tempo', de: c.inicio, ate: Math.min(c.fim, c.inicio + 2.5) }], ...(p.acelera ? { efeitos: [{ tipo: 'acelerado', de: c.inicio, ate: Math.min(c.fim, c.inicio + 1.2), velocidade: 4 }] } : {}) };
  },
};
R.comparacao = {
  tema: 'geral', descricao: 'Dois objetos lado a lado para comparar (pequeno × grande, antes × depois), com etiquetas e X/V.',
  params: { asset: ['arvore_frutifera', 'objeto'], escalaA: [0.6, 'escala do lado A'], escalaB: [1.3, 'escala do lado B'], rotuloA: ['PEQUENO', 'etiqueta A'], rotuloB: ['ENORME', 'etiqueta B'], certo: ['B', 'qual lado é o certo: A, B ou nenhum'], params: [{}, 'params'] },
  gerar(p, c) {
    const a = `${p.id}_a`; const b = `${p.id}_b`;
    const el = [{ tipo: 'etiqueta', texto: p.rotuloA, ancora: a, alturaRel: 1.15, ponto: p.certo === 'A' ? '#2fb344' : '#e53935', de: c.rel(0.15) }, { tipo: 'etiqueta', texto: p.rotuloB, ancora: b, alturaRel: 1.15, ponto: p.certo === 'B' ? '#2fb344' : '#e53935', de: c.rel(0.35) }];
    if (p.certo === 'A' || p.certo === 'B') el.push({ tipo: 'icone', icone: 'v', ancora: p.certo === 'A' ? a : b, alturaRel: 0.5, dx: 0.12, de: c.rel(0.6), tamanho: 0.14 }, { tipo: 'icone', icone: 'x', ancora: p.certo === 'A' ? b : a, alturaRel: 0.5, dx: 0.12, de: c.rel(0.6), tamanho: 0.14 });
    return {
      objetos: [{ id: a, asset: p.asset, params: p.params, pos: D(p, -2.2), escala: p.escalaA, aparece: c.inicio + 0.05, entrada: 'sobe_do_chao' }, { id: b, asset: p.asset, params: p.params, pos: D(p, 2.2), escala: p.escalaB, aparece: c.rel(0.25), entrada: 'sobe_do_chao' }],
      elementos: el,
      camera: { tipo: 'fixa', pos: D3(p, 0, 3, 11), olha: D3(p, 0, 1.6, 0), fov: 42 },
    };
  },
};
R.lupa_detalhe = {
  tema: 'geral', descricao: 'Lupa redonda mostrando de perto um detalhe enquanto a cena mostra o geral (micróbios, peça, textura).',
  params: { alvo: ['', 'id do objeto a ampliar'], rotulo: ['DE PERTO', 'texto embaixo'], pos: [[0.68, 0.34], 'posição na tela'] },
  gerar(p, c) { return { efeitos: [{ tipo: 'lupa', de: c.rel(0.1), ate: c.fim, camera: { alvo: p.alvo, plano: 'close', elevacao: 10 }, rotulo: p.rotulo, pos: p.pos }] }; },
};
R.janela_corte = {
  tema: 'geral', descricao: 'Quadro com moldura e rótulo mostrando outro ponto de vista (ex.: debaixo da terra, "RAIZ").',
  params: { alvo: ['', 'id do objeto mostrado na janela'], rotulo: ['RAIZ', 'rótulo'], elevacao: [-6, 'ângulo da câmera da janela'], pos: [[0.5, 0.3], 'posição na tela'] },
  gerar(p, c) { return { efeitos: [{ tipo: 'janela', de: c.rel(0.1), ate: c.fim, camera: { alvo: p.alvo, plano: 'close', elevacao: p.elevacao }, rotulo: p.rotulo, pos: p.pos }] }; },
};
R.cheiro = {
  tema: 'geral', descricao: 'Mau cheiro visível (ondas verdes) saindo de um objeto, e um personagem com nojo.',
  params: { alvo: ['', 'id do objeto fedido'], quem: [null, 'id do personagem que sente (opcional)'] },
  gerar(p, c) {
    return {
      fluxos: [{ material: 'cheiro', origem: { ancora: p.alvo, desloca: [0, 0.6, 0] }, taxa: 4 }],
      ...(p.quem ? { personagens: [{ id: p.quem, acoes: [{ clip: 'shake_head', expressao: 'nojo', de: c.rel(0.2) }] }] } : {}),
      elementos: [{ tipo: 'icone', icone: 'nojo', ancora: p.alvo, alturaRel: 1.4, de: c.rel(0.25), tamanho: 0.14 }],
    };
  },
};
R.explicar = {
  tema: 'geral', descricao: 'Personagem aponta e explica um objeto, que ganha etiqueta com linha-guia.',
  params: { quem: ['guia', 'id do personagem'], alvo: ['', 'id do objeto'], rotulo: ['', 'etiqueta no objeto'] },
  gerar(p, c) {
    return {
      foco: p.quem,
      personagens: [{ id: p.quem, acoes: [{ clip: 'present', de: c.inicio, ate: c.fim }], olhaPara: [{ em: c.inicio, alvo: 'camera' }] }],
      ...(p.rotulo ? { elementos: [{ tipo: 'etiqueta', texto: p.rotulo, ancora: p.alvo, linha: true, dx: 0.12, dy: -0.12, de: c.rel(0.2) }] } : {}),
    };
  },
};
R.engrenagens = {
  tema: 'maquinas', descricao: 'Duas engrenagens girando juntas (mecanismo, transmissão).',
  params: { pos: [[0, 0], 'posição'], altura: [1.4, 'altura do centro'] },
  gerar(p) {
    return { camera: { tipo: 'fixa', pos: D3(p, 0, p.altura + 0.5, 7), olha: D3(p, 0, p.altura, 0), fov: 40 },
      foco: `${p.id}_a`,
      objetos: [{ id: `${p.id}_a`, asset: 'engrenagem', pos: D3(p, -1.05, p.altura - 1.2, 0), params: { raio: 1, dentes: 12, velocidade: 60 } }, { id: `${p.id}_b`, asset: 'engrenagem', variante: 'vermelha', pos: D3(p, 1.05, p.altura - 1.2, 0), params: { raio: 1, dentes: 12, velocidade: -60, fase: 15 } }],
    };
  },
};
R.esteira_transporte = {
  tema: 'industria', descricao: 'Esteira levando material até um monte que cresce no fim.',
  params: { material: ['pedra', 'pedra, areia, grao, carvao...'], pos: [[0, 0], 'posição'] },
  gerar(p, c) {
    return {
      foco: `${p.id}_est`,
      objetos: [{ id: `${p.id}_est`, asset: 'esteira', pos: D(p), params: { material: p.material, inclinacao: 12 } }, { id: `${p.id}_m`, asset: 'monte', pos: D(p, 4.2), params: { material: p.material }, etapa: [[c.inicio, 0.2], [c.fim, 0.8]] }],
      fluxos: [{ material: p.material, origem: D3(p, 3.1, 1.5, 0), destino: D3(p, 4.2, 0.6, 0), taxa: 25 }],
    };
  },
};
R.tanque_enchendo = {
  tema: 'geral', descricao: 'Tanque transparente enchendo por um cano (nível sobe).',
  params: { liquido: ['#3fa5e0', 'cor do líquido'], pos: [[0, 0], 'posição'] },
  gerar(p, c) {
    const cano = [D3(p, -3, 3.4, 0), D3(p, 0, 3.4, 0), D3(p, 0, 2.8, 0)];
    return {
      foco: `${p.id}_t`,
      objetos: [{ id: `${p.id}_t`, asset: 'tanque', pos: D(p), params: { liquido: p.liquido }, etapa: [[c.inicio, 0.1], [c.fim, 0.9]] }, { id: `${p.id}_cano`, asset: 'tubo', pos: [0, 0, 0], params: { pontos: cano, raio: 0.15, cor: '#9aa7b5' }, opacidade: 0.45 }],
      fluxos: [{ material: 'agua', caminho: cano, taxa: 30, velocidade: 3 }, { material: 'agua', origem: D3(p, 0, 2.8, 0), destino: D3(p, 0, 1, 0), taxa: 30 }],
    };
  },
};
R.misturar = {
  tema: 'geral', descricao: 'Misturador girando a massa e um personagem mexendo com colher.',
  params: { conteudo: ['#9a8f7a', 'cor do conteúdo'], pos: [[0, 0], 'posição'], preset: ['cozinheiro', 'preset'] },
  gerar(p) {
    return {
      foco: `${p.id}_m`,
      objetos: [{ id: `${p.id}_m`, asset: 'misturador', pos: D(p), params: { conteudo: p.conteudo } }],
      personagens: [{ id: `${p.id}_q`, preset: p.preset, pos: D(p, 0, 2.2), giro: 180, acoes: [{ clip: 'stir' }] }],
      fluxos: [{ material: 'vapor', origem: D3(p, 0, 2.2, 0), taxa: 5 }],
    };
  },
};
R.vista_explodida = {
  tema: 'geral', descricao: 'Vista explodida: as peças do objeto se afastam (mostrar por dentro) e voltam.',
  params: { asset: ['carro_sedan', 'objeto'], pos: [[0, 0], 'posição'], params: [{}, 'params'] },
  gerar(p, c) {
    return {
      foco: `${p.id}_obj`,
      objetos: [{ id: `${p.id}_obj`, asset: p.asset, params: p.params, pos: D(p), explodir: [[c.rel(0.1), 0], [c.rel(0.45), 1], [c.rel(0.75), 1], [c.rel(0.98), 0]], anim: { gira: 20 } }],
      camera: { tipo: 'enquadrar', alvo: `${p.id}_obj`, plano: 'geral', angulo: 30, elevacao: 22, deriva: -15, aproxima: 1.25 },
    };
  },
};
R.corte_interno = {
  tema: 'geral', descricao: 'Objeto se abre ao meio (corte) para mostrar o interior.',
  params: { asset: ['casa_simples', 'objeto'], pos: [[0, 0], 'posição'], eixo: ['z', 'x | y | z'], params: [{}, 'params'] },
  gerar(p, c) {
    return { foco: `${p.id}_obj`, objetos: [{ id: `${p.id}_obj`, asset: p.asset, params: p.params, pos: D(p), corte: { eixo: p.eixo, de: c.rel(0.1), ate: c.rel(0.55) } }] };
  },
};
R.contador_dado = {
  tema: 'dados', descricao: 'Número grande contando até o valor (ex.: 0 → 1 bilhão) com rótulo e unidade.',
  params: { valor: [1000, 'valor final'], unidade: ['', 'unidade (kg, m, R$...)'], rotulo: ['', 'texto acima'], abreviar: [true, 'mil/milhão/bilhão'], pos: [[0.5, 0.3], 'posição na tela'] },
  gerar(p, c) { return { elementos: [{ tipo: 'contador', valorAte: p.valor, unidade: p.unidade, rotulo: p.rotulo, abreviar: p.abreviar, pos: p.pos, de: c.rel(0.05) }] }; },
};
R.grafico_comparacao = {
  tema: 'dados', descricao: 'Gráfico de barras (ou pizza/linha) animado com os dados.',
  params: { dados: [[{ rotulo: 'A', valor: 3 }, { rotulo: 'B', valor: 7 }], '[{ rotulo, valor, cor? }]'], forma: ['barras', 'barras | pizza | linha'], titulo: ['', 'título'], pos: [[0.5, 0.32], 'posição'] },
  gerar(p, c) { return { elementos: [{ tipo: 'grafico', forma: p.forma, titulo: p.titulo, dados: p.dados, pos: p.pos, de: c.rel(0.05) }] }; },
};
R.coracao_batendo = {
  tema: 'corpo', descricao: 'Coração batendo com o sangue correndo por um vaso (células vermelhas).',
  params: { pos: [[0, 0], 'posição'], bpm: [72, 'batidas por minuto'] },
  gerar(p) {
    // veia (azul) chega por baixo à esquerda; artéria (vermelha) sai por cima à direita; nada passa na frente do coração
    const veia = [D3(p, -2.6, 0.2, -0.5), D3(p, -1.5, 0.6, -0.3), D3(p, -0.5, 1.0, -0.1)];
    const arteria = [D3(p, 0.3, 1.9, -0.1), D3(p, 1.3, 2.4, -0.3), D3(p, 2.6, 2.6, -0.5)];
    return {
      foco: `${p.id}_c`,
      objetos: [
        { id: `${p.id}_c`, asset: 'coracao', pos: D(p), params: { bpm: p.bpm, tamanho: 2 } },
        { id: `${p.id}_v`, asset: 'vaso_sanguineo', pos: [0, 0, 0], params: { pontos: veia, raio: 0.17, cor: '#5c6bc0' } },
        { id: `${p.id}_a`, asset: 'vaso_sanguineo', pos: [0, 0, 0], params: { pontos: arteria, raio: 0.19 } },
      ],
      fluxos: [{ material: 'celulas', caminho: veia, taxa: 14, velocidade: 1.6, tamanho: 0.1 }, { material: 'celulas', caminho: arteria, taxa: 16, velocidade: 2.2, tamanho: 0.1 }],
      ambiente: { fundo: 'laboratorio' },
      camera: { tipo: 'enquadrar', alvo: `${p.id}_c`, plano: 'geral', angulo: 10, elevacao: 6, deriva: -8, aproxima: 1.35 },
    };
  },
};
R.respiracao = {
  tema: 'corpo', descricao: 'Pulmões respirando: ar (azul) entrando e CO₂ saindo.',
  params: { pos: [[0, 0], 'posição'] },
  gerar(p) {
    return {
      foco: `${p.id}_p`,
      objetos: [{ id: `${p.id}_p`, asset: 'pulmao', pos: D(p), params: { tamanho: 1.6 } }],
      fluxos: [{ material: 'oxigenio', origem: D3(p, 0, 3.2, 1.2), destino: D3(p, 0, 2.1, 0), taxa: 14 }, { material: 'co2', origem: D3(p, 0.3, 2.3, 0.3), taxa: 6 }],
      ambiente: { fundo: 'laboratorio' },
      camera: { tipo: 'enquadrar', alvo: `${p.id}_p`, plano: 'geral', angulo: 10, elevacao: 6, deriva: 10 },
    };
  },
};
R.sistema_solar = {
  tema: 'espaco', descricao: 'Sistema solar com planetas orbitando, câmera de drone no espaço.',
  params: { velocidade: [2, 'velocidade das órbitas'] },
  gerar(p) { return { foco: `${p.id}_s`, objetos: [{ id: `${p.id}_s`, asset: 'sistema_solar', pos: [0, 0], params: { velocidade: p.velocidade } }], ambiente: { fundo: 'espaco' }, camera: { tipo: 'drone', alvo: `${p.id}_s`, raio: 22, altura: 12, graus: 50 } }; },
};
R.foguete_decola = {
  tema: 'espaco', descricao: 'Foguete decolando com fogo, fumaça e tremor (câmera de baixo para cima).',
  params: { pos: [[0, 0], 'posição'] },
  gerar(p, c) {
    return {
      foco: `${p.id}_f`,
      objetos: [{ id: `${p.id}_f`, asset: 'foguete', pos: D(p), etapa: [[c.rel(0.25), 0], [c.fim, 0.7]] }],
      fluxos: [
        { material: 'fogo', origem: { ancora: `${p.id}_f`, desloca: [0, 2.6, 0] }, taxa: 45, tamanho: 0.55, subida: -2.6, vento: [0, 0], dispersao: 0.15, de: c.rel(0.1) },
        { material: 'fumaca', origem: { ancora: `${p.id}_f`, desloca: [0, 1.6, 0] }, taxa: 14, tamanho: 0.45, subida: -1.5, vento: [0.3, 0], dispersao: 0.3, de: c.rel(0.2) },
        { material: 'fumaca', origem: D3(p, 0, 0.4, 0), taxa: 8, tamanho: 0.55, espalha: 2.2, dispersao: 1.6, de: c.rel(0.1), ate: c.rel(0.7) },
      ],
      efeitos: [{ tipo: 'tremor', de: c.rel(0.15), ate: c.rel(0.6), intensidade: 0.6 }],
      camera: { tipo: 'enquadrar', alvo: `${p.id}_f`, plano: 'geral', elevacao: 4, angulo: 20 },
    };
  },
};
R.ciclo_agua = {
  tema: 'natureza', descricao: 'Ciclo da água: sol esquenta o lago, vapor sobe, vira nuvem e chove de volta.',
  params: {},
  gerar(p, c) {
    return {
      foco: `${p.id}_lago`,
      objetos: [
        { id: `${p.id}_lago`, asset: 'lago', pos: [0, 0], params: { raio: 4 } },
        { id: `${p.id}_sol`, asset: 'sol', pos: [-7, -4], params: { tamanho: 2.5, altura: 9 } },
        { id: `${p.id}_nuvem`, asset: 'nuvem_chuva', pos: [4, -2], params: { altura: 9, largura: 5 }, aparece: c.rel(0.3), entrada: 'pop' },
        { id: `${p.id}_m`, asset: 'montanha', pos: [7, -8], params: { altura: 8 } },
      ],
      fluxos: [{ material: 'vapor', origem: [0, 0.2, 0], dispersao: 2.5, subida: 8, taxa: 12 }, { material: 'luz', origem: [-7, 9, -4], destino: [0, 0.3, 0], taxa: 8 }],
      elementos: [{ tipo: 'seta_curva', a: [0, 1, 0], b: [3.5, 8, -2], cor: '#ffffff', de: c.rel(0.2), texto: 'evapora' }],
      camera: { tipo: 'fixa', pos: [0, 6, 18], olha: [0, 4, -2], fov: 44 },
    };
  },
};
R.fotossintese = {
  tema: 'natureza', descricao: 'Fotossíntese: luz do sol e CO₂ entram na árvore, oxigênio sai.',
  params: {},
  gerar(p, c) {
    return {
      foco: `${p.id}_arv`,
      objetos: [{ id: `${p.id}_arv`, asset: 'arvore_redonda', pos: [0, 0], params: { height: 6 } }, { id: `${p.id}_sol`, asset: 'sol', pos: [-6, -3], params: { tamanho: 2, altura: 8 } }],
      fluxos: [{ material: 'luz', origem: [-6, 8, -3], destino: [0, 4.5, 0], taxa: 10 }, { material: 'co2', origem: [4, 3.5, 1], destino: [0.8, 4, 0], modo: 'jato', taxa: 6 }, { material: 'oxigenio', origem: [-0.5, 4.5, 0.5], destino: [-4, 6, 2], taxa: 8 }],
      elementos: [{ tipo: 'etiqueta', texto: 'CO₂ entra', pos: [0.75, 0.42], ponto: '#90a4ae', de: c.rel(0.2) }, { tipo: 'etiqueta', texto: 'O₂ sai', pos: [0.25, 0.3], ponto: '#4fc3f7', de: c.rel(0.45) }],
    };
  },
};
R.circuito_eletrico = {
  tema: 'ciencia', descricao: 'Circuito: liga o interruptor, a eletricidade corre pelo fio e a lâmpada acende.',
  params: { pos: [[0, 0], 'posição'] },
  gerar(p, c) {
    const fio = [D3(p, -0.4, 0.2, 0.2), D3(p, 0.6, 0.15, 0.2), D3(p, 0.6, 0.15, -0.3), D3(p, -0.8, 0.15, -0.3), D3(p, -0.8, 0.2, 0.2)];
    return {
      foco: `${p.id}_c`,
      objetos: [{ id: `${p.id}_c`, asset: 'circuito', pos: D(p), etapa: [[c.rel(0.3), 0], [c.rel(0.4), 1]] }],
      fluxos: [{ material: 'eletricidade', caminho: fio, taxa: 30, velocidade: 2, de: c.rel(0.38) }],
      camera: { tipo: 'enquadrar', alvo: `${p.id}_c`, plano: 'geral', elevacao: 35, angulo: 15 },
      ambiente: { fundo: 'sala_de_aula' },
    };
  },
};
R.vento_energia = {
  tema: 'energia', descricao: 'Vento gira a turbina eólica e a energia viaja pelo fio até uma casa (que acende).',
  params: {},
  gerar(p, c) {
    const fio = [[0, 2, 0], [6, 2.5, 4], [12, 2.5, 6]];
    return {
      foco: `${p.id}_t`,
      objetos: [{ id: `${p.id}_t`, asset: 'turbina_eolica', pos: [0, 0], params: { altura: 14, velocidade: 120 } }, { id: `${p.id}_casa`, asset: 'casa_simples', pos: [13, 7], giro: -60, brilho: [[c.rel(0.6), 0], [c.rel(0.7), 0.5]], brilhoCor: '#ffe066' }, { id: `${p.id}_fio`, asset: 'tubo', pos: [0, 0, 0], params: { pontos: fio, raio: 0.05, cor: '#263238' } }],
      fluxos: [{ material: 'ar', origem: [-8, 12, 0], destino: [0, 14, 0], taxa: 20, dispersao: 2 }, { material: 'eletricidade', caminho: fio, taxa: 20, velocidade: 6, de: c.rel(0.3) }],
      camera: { tipo: 'fixa', pos: [5, 9, 32], olha: [5, 7, 0], fov: 50 },
    };
  },
};
R.painel_solar_energia = {
  tema: 'energia', descricao: 'Luz do sol chega nos painéis e vira eletricidade.',
  params: {},
  gerar(p, c) {
    return {
      foco: `${p.id}_p`,
      objetos: [{ id: `${p.id}_p`, asset: 'painel_solar', pos: [0, 0], params: { linhas: 3 } }, { id: `${p.id}_sol`, asset: 'sol', pos: [-5, -6], params: { tamanho: 2, altura: 9 } }],
      fluxos: [{ material: 'luz', origem: [-5, 9, -6], destino: [0, 1.2, 0], taxa: 14, dispersao: 1.5, espalha: 2.5 }, { material: 'eletricidade', caminho: [[2.5, 0.9, 0], [4, 0.3, 0], [7, 0.3, 0]], taxa: 20, velocidade: 3, de: c.rel(0.3) }],
    };
  },
};
R.vulcao_erupcao = {
  tema: 'natureza', descricao: 'Vulcão entra em erupção: lava, fogo, fumaça, fagulhas e tremor.',
  params: { pos: [[0, 0], 'posição'] },
  gerar(p, c) {
    return {
      foco: `${p.id}_v`,
      objetos: [{ id: `${p.id}_v`, asset: 'vulcao', pos: D(p), etapa: [[c.rel(0.1), 0], [c.rel(0.8), 1]] }],
      fluxos: [{ material: 'fumaca', origem: D3(p, 0, 10, 0), taxa: 8, tamanho: 2.5, de: c.rel(0.1) }, { material: 'fogo', origem: D3(p, 0, 9.8, 0), taxa: 30, tamanho: 1, de: c.rel(0.3) }, { material: 'fagulha', origem: D3(p, 0, 10, 0), destino: D3(p, 3, 6, 2), taxa: 20, arco: 1.5, de: c.rel(0.35) }],
      efeitos: [{ tipo: 'tremor', de: c.rel(0.3), ate: c.rel(0.55), intensidade: 0.6 }],
    };
  },
};
R.planta_cresce = {
  tema: 'natureza', descricao: 'Horta crescendo enquanto um personagem rega.',
  params: { tipo: ['tomate', 'tomate | alface | folha'], pos: [[0, 0], 'posição'], preset: ['agricultor', 'preset'] },
  gerar(p, c) {
    return {
      foco: `${p.id}_h`,
      objetos: [{ id: `${p.id}_h`, asset: 'horta', pos: D(p), params: { tipo: p.tipo }, etapa: [[c.inicio, 0.1], [c.fim, 1]] }],
      personagens: [{ id: `${p.id}_q`, preset: p.preset, pos: D(p, -2.4, 0.4), giro: 90, overrides: { held: { R: 'regador' } }, acoes: [{ clip: 'water' }] }],
      fluxos: [{ material: 'agua', origem: { ancora: `${p.id}_q`, desloca: [0, 0.9, 0.75] }, destino: D3(p, -0.9, 0.4, 0.3), taxa: 25 }],
    };
  },
};
R.composteira = {
  tema: 'natureza', descricao: 'Compostagem: pilha em camadas crescendo, termômetro subindo (60 °C) e vapor.',
  params: { pos: [[0, 0], 'posição'] },
  gerar(p, c) {
    return {
      foco: `${p.id}_pilha`,
      objetos: [{ id: `${p.id}_pilha`, asset: 'pilha_compostagem', pos: D(p), etapa: [[c.inicio, 0.2], [c.rel(0.7), 1]], corte: { eixo: 'z', de: c.rel(0.5), ate: c.rel(0.8) } }, { id: `${p.id}_t`, asset: 'termometro', pos: D(p, 0.7, -0.3), etapa: [[c.rel(0.4), 0.2], [c.fim, 0.85]] }],
      fluxos: [{ material: 'vapor', origem: D3(p, 0, 1.7, 0), taxa: 5, tamanho: 0.3, de: c.rel(0.5) }],
      textos: [{ texto: '60 °C', estilo: 'dado', de: c.rel(0.6) }],
    };
  },
};
R.cozinhar = {
  tema: 'casa', descricao: 'Cozinha: fogão aceso, panela fervendo (bolhas e vapor) e cozinheiro mexendo.',
  params: { pos: [[0, 0], 'posição'], conteudo: ['#ffb74d', 'cor da comida'] },
  gerar(p) {
    return { camera: { tipo: 'fixa', pos: D3(p, 1.6, 1.9, 3.4), olha: D3(p, 0, 1.0, 0.3), fov: 42 },
      foco: `${p.id}_f`,
      objetos: [{ id: `${p.id}_f`, asset: 'fogao', pos: D(p), params: { acesas: 1 } }, { id: `${p.id}_pan`, asset: 'panela', pos: D3(p, -0.18, 0.9, -0.15), params: { conteudo: p.conteudo } }],
      personagens: [{ id: `${p.id}_q`, preset: 'cozinheiro', pos: D(p, 0, 1.1), giro: 180, acoes: [{ clip: 'stir' }] }],
      fluxos: [{ material: 'vapor', origem: D3(p, -0.18, 1.3, -0.15), taxa: 8, tamanho: 0.3 }, { material: 'bolha', origem: D3(p, -0.18, 1.15, -0.15), taxa: 12, dispersao: 0.1 }],
      ambiente: { fundo: 'cozinha' },
    };
  },
};
R.animal_passeia = {
  tema: 'animais', descricao: 'Um animal anda por um caminho curvo (as patas andam sozinhas) e a câmera acompanha.',
  params: { animal: ['cachorro', 'asset do animal'], caminho: [[[0, 0], [3, 2], [6, 0]], 'pontos [x,z] do passeio'], inicio: [[-3, 0], 'onde começa [x,z]'] },
  gerar(p, c) {
    return {
      foco: `${p.id}_a`,
      objetos: [{ id: `${p.id}_a`, asset: p.animal, pos: p.inicio, movimentos: [{ de: c.rel(0.05), ate: c.rel(0.95), caminho: p.caminho }] }],
      camera: { tipo: 'segue', alvo: `${p.id}_a`, angulo: 130, distancia: 6, altura: 2.2 },
    };
  },
};
R.bando_passaros = {
  tema: 'animais', descricao: 'Bando de pássaros cruzando o céu batendo as asas.',
  params: { n: [5, 'quantos'], altura: [6, 'altura do voo'] },
  gerar(p, c) {
    return { camera: { tipo: 'fixa', pos: [0, 3, 14], olha: [0, p.altura - 1, 0], fov: 50 }, objetos: Array.from({ length: p.n }, (_, i) => ({ id: `${p.id}_${i}`, asset: 'passaro', params: { voando: true, altura: p.altura + (i % 3) * 0.8 }, escala: 1.4, pos: [-14 - i * 1.6, (i % 2) * 2 - 3], movimentos: [{ de: c.inicio, ate: c.fim, para: [16 - i * 1.6, (i % 2) * 2 - 3] }] })) };
  },
};
R.cardume = {
  tema: 'animais', descricao: 'Cardume de peixes nadando no fundo do mar.',
  params: { n: [7, 'quantos peixes'] },
  gerar(p, c) {
    const cores = ['#ff8f00', '#1e88e5', '#fdd835'];
    // cada peixe dá voltas numa elipse dentro do quadro (o quadro vertical é estreito: nada de atravessar a tela)
    const volta = (i) => { const f = (i * Math.PI * 2) / p.n; const rx = 0.9 + (i % 3) * 0.3; const rz = 1.4 + (i % 2) * 0.5; return Array.from({ length: 9 }, (_, k) => { const a = f + (k * Math.PI * 2) / 8; return [+(Math.cos(a) * rx).toFixed(2), +(Math.sin(a) * rz - 0.4).toFixed(2)]; }); };
    return { camera: { tipo: 'fixa', pos: [0, 2.1, 7.5], olha: [0, 1.5, -0.4], fov: 46 }, ambiente: { fundo: 'fundo_do_mar' }, foco: `${p.id}_0`,
      objetos: Array.from({ length: p.n }, (_, i) => { const v = volta(i); return { id: `${p.id}_${i}`, asset: 'peixe', params: { cor: cores[i % 3], altura: 0.9 + (i % 3) * 0.55 }, escala: 1.3, pos: v[0], movimentos: [{ de: c.inicio, ate: c.fim, caminho: v.slice(1) }] }; }),
      fluxos: [{ material: 'bolha', origem: [0, 0.5, -0.4], dispersao: 1.5, taxa: 8 }] };
  },
};
R.chuva_forte = {
  tema: 'natureza', descricao: 'Tempestade: céu escuro, chuva forte, nuvem com raio e trovão.',
  params: {},
  gerar() { return { ambiente: { clima: 'tempestade' }, objetos: [{ id: 'nuvem_tempestade', asset: 'nuvem_chuva', pos: [2, -4], params: { trovoada: true, altura: 9, largura: 6 } }] }; },
};
R.dinheiro_chove = {
  tema: 'dados', descricao: 'Chuva de dinheiro e um personagem comemorando (lucro, economia).',
  params: { preset: ['empresario', 'preset'] },
  gerar(p, c) {
    return {
      foco: `${p.id}_q`,
      personagens: [{ id: `${p.id}_q`, preset: p.preset, acoes: [{ clip: 'cheer', expressao: 'happy' }] }],
      fluxos: [{ material: 'dinheiro', area: [-3, -2, 3, 2], altura: 6, taxa: 18, de: c.inicio }],
      camera: { tipo: 'enquadrar', alvo: `${p.id}_q`, plano: 'geral', elevacao: 8 },
    };
  },
};
R.sinal_wifi = {
  tema: 'tecnologia', descricao: 'Roteador mandando ondas de sinal até um celular gigante.',
  params: {},
  gerar(p, c) {
    return { camera: { tipo: 'fixa', pos: [2, 2.6, 8], olha: [2, 1, 0], fov: 44 },
      foco: `${p.id}_r`,
      objetos: [{ id: `${p.id}_r`, asset: 'roteador', pos: [0, 0], params: { tamanho: 1.5 } }, { id: `${p.id}_cel`, asset: 'celular', pos: [4, 0], giro: -30, params: { texto: 'conectado!', cor: '#2e7d32' }, aparece: c.rel(0.3) }],
      fluxos: [{ material: 'sinal', origem: [0, 1, 0], taxa: 3 }, { material: 'dados', caminho: [[0, 1.2, 0], [2, 1.8, 0], [4, 1.2, 0]], taxa: 20, velocidade: 3 }],
    };
  },
};
R.escrever_lousa = {
  tema: 'escola', descricao: 'Professor escrevendo na lousa (o texto aparece letra por letra, em giz).',
  params: { texto: ['H₂O', 'o que escreve'], preset: ['professor', 'preset'] },
  gerar(p, c) {
    return {
      ambiente: { fundo: 'sala_de_aula' },
      foco: `${p.id}_l`,
      // a lousa da receita fica na parede do fundo, por cima da lousa que já vem na sala de aula
      objetos: [{ id: `${p.id}_l`, asset: 'lousa', pos: [0, -4.7], params: { largura: 3.6 } }],
      personagens: [{ id: `${p.id}_q`, preset: p.preset, pos: [1.4, -3.9], giro: 170, viraPara: [{ em: c.rel(0.75), alvo: 'camera' }], acoes: [{ clip: 'write_board', de: c.rel(0.05), ate: c.rel(0.75) }, { clip: 'present', de: c.rel(0.75) }] }],
      escritas: [{ texto: p.texto, ancora: `${p.id}_l`, face: 'frente', altura: 1.65, estilo: 'giz', animacao: 'escrevendo', de: c.rel(0.1), duracao: c.dur * 0.6, largura: 1.5 }],
      camera: { tipo: 'fixa', pos: [0.2, 1.8, 3.2], olha: [0.1, 1.5, -4.6], fov: 44 },
    };
  },
};
R.raio_x = {
  tema: 'geral', descricao: 'Objeto fica translúcido (raio-X) para ver o que tem dentro, com contorno de destaque.',
  params: { alvo: ['', 'id do objeto'] },
  gerar(p, c) { return { objetos: [{ id: p.alvo, raiox: [[c.rel(0.1), 0], [c.rel(0.4), 1]], contorno: '#4fc3f7' }] }; },
};
R.queda = {
  tema: 'geral', descricao: 'Um objeto cai do alto e quica no chão (com impacto e poeira).',
  params: { asset: ['caixa_madeira', 'objeto'], pos: [[0, 0], 'onde cai'], params: [{}, 'params'], permanece: [false, 'continua nas cenas seguintes'] },
  gerar(p, c) {
    return { camera: { tipo: 'fixa', pos: D3(p, 0, 2.5, 7), olha: D3(p, 0, 0.8, 0), fov: 40 },
      foco: `${p.id}_o`,
      objetos: [{ id: `${p.id}_o`, asset: p.asset, params: p.params, pos: D(p), aparece: c.rel(0.1), entrada: 'cai_do_ceu', ...(p.permanece ? { permanece: true } : {}) }],
      fluxos: [{ material: 'poeira', origem: D3(p, 0, 0.2, 0), taxa: 25, de: c.rel(0.1) + 0.55, ate: c.rel(0.1) + 0.9, dispersao: 1 }],
      efeitos: [{ tipo: 'tremor', de: c.rel(0.1) + 0.55, ate: c.rel(0.1) + 0.8, intensidade: 0.4 }],
    };
  },
};
R.desmoronar = {
  tema: 'geral', descricao: 'V6: o objeto quebra em blocos com física (cor do material) que caem e se espalham, com poeira e tremor (desabamento, demolição, terra caindo).',
  params: { asset: ['muro', 'objeto que quebra'], pos: [[0, 0], 'posição [x,z]'], giro: [0, 'direção'], escala: [1, 'tamanho'], params: [{}, 'params do asset'], em: [0.35, 'fração da cena em que quebra'], pedacos: [16, 'quantos blocos (até 64 corpos na cena)'], forca: [1.5, 'força com que os blocos se soltam (m/s); 0 = só desaba'] },
  gerar(p, c) {
    const t = c.rel(p.em);
    return {
      foco: p.id,
      objetos: [{ id: p.id, asset: p.asset, params: p.params, pos: D(p), giro: p.giro, escala: p.escala, quebrar: { em: t, pedacos: p.pedacos, forca: p.forca } }],
      fluxos: [{ material: 'poeira', origem: D3(p, 0, 0.4, 0), taxa: 40, de: t, ate: t + 0.9, dispersao: 1.5 }],
      efeitos: [{ tipo: 'tremor', de: t, ate: t + 0.45, intensidade: 0.5 }],
    };
  },
};
R.pensando = {
  tema: 'geral', descricao: 'Personagem pensando com balão de pensamento e lâmpada acendendo (ideia!).',
  params: { quem: ['guia', 'id do personagem'], texto: ['E se...?', 'pensamento'] },
  gerar(p, c) {
    return {
      foco: p.quem,
      personagens: [{ id: p.quem, acoes: [{ clip: 'think', de: c.inicio, ate: c.rel(0.6), expressao: 'thinking' }, { clip: 'surprised', de: c.rel(0.6), expressao: 'excited' }] }],
      elementos: [{ tipo: 'balao', estilo: 'pensamento', texto: p.texto, ancora: p.quem, alturaRel: 1.05, de: c.rel(0.1), ate: c.rel(0.6) }, { tipo: 'icone', icone: 'lampada', ancora: p.quem, alturaRel: 1.35, de: c.rel(0.6), tamanho: 0.16, pulsa: true }],
    };
  },
};

// ---------- V5: por dentro ----------
R.por_dentro = {
  tema: 'por dentro', descricao: 'Mostra um objeto POR DENTRO: câmera mergulha, casca vira fantasma, rótulos entram na palavra, as partes acendem na ordem do roteiro e o ciclo funciona com o fluxo interno.',
  params: { asset: ['descarga', 'objeto com partes (npm run catalogo -- lista pordentro)'], pos: [[0, 0], 'posição [x,z]'], giro: [0, 'direção'], escala: [1, 'tamanho'], rotulos: [true, 'true, lista de partes ou false'], destacar: [true, 'acende as partes na ordem (true) ou false'], fluxo: [true, 'fluxo interno'] },
  gerar(p, c) {
    return {
      foco: p.id,
      objetos: [{ id: p.id, asset: p.asset, pos: D(p), giro: p.giro, escala: p.escala, dentro: { de: c.rel(0.05) }, rotulos: p.rotulos, destacar: p.destacar, funcionar: { de: c.rel(0.25) }, fluxo_interno: p.fluxo }],
    };
  },
};
R.escala = {
  tema: 'por dentro', descricao: 'Mergulho contínuo de escala: cada nível cresce até sumir e o próximo aparece dentro dele (cidade → casa → parede → tijolo → grão → molécula).',
  params: { niveis: [[['casa_simples', 'CASA'], ['parede_por_dentro', 'PAREDE'], ['tijolo_por_dentro', 'TIJOLO'], ['grao_areia', 'GRÃO DE AREIA'], ['molecula_agua', 'MOLÉCULA']], '[[asset, rótulo], ...] do maior para o menor'], zoom: [2.2, 'quanto cada nível cresce'] },
  gerar(p, c) { return { mergulho: { id: p.id, niveis: p.niveis, zoom: p.zoom, de: c.rel(0.03) } }; },
};
R.comparar = {
  tema: 'por dentro', descricao: 'Tela dividida no mesmo mundo: lado A × lado B com divisória (errado × certo ou antes × depois), cada lado com rótulo e ✗/✓.',
  params: { a: ['casa_simples', 'objeto do lado A'], b: ['casa_simples', 'objeto do lado B'], paramsA: [{}, 'params de A'], paramsB: [{}, 'params de B'], rotuloA: ['ERRADO', 'rótulo A'], rotuloB: ['CERTO', 'rótulo B'], modo: ['certo_errado', 'certo_errado | antes_depois'], distancia: [0, 'metros entre o centro e cada lado (0 = pelo tamanho dos objetos)'], pos: [[0, 0], 'centro [x,z]'] },
  gerar(p, c) {
    const a = `${p.id}_a`; const b = `${p.id}_b`;
    const ce = p.modo !== 'antes_depois';
    return {
      foco: a,
      comparar: { a, b, distancia: p.distancia }, // posição e câmera: engine/por_dentro_sb.js (precisa do tamanho dos objetos)
      objetos: [{ id: a, asset: p.a, params: p.paramsA, pos: D(p, -(p.distancia || 1)), aparece: c.inicio + 0.05 }, { id: b, asset: p.b, params: p.paramsB, pos: D(p, p.distancia || 1), aparece: c.rel(0.12) }],
      elementos: [
        { tipo: 'divisoria', de: c.inicio + 0.05 },
        { tipo: 'etiqueta', texto: p.rotuloA, pos: [0.25, 0.13], ponto: ce ? '#e53935' : '#90a4ae', de: c.rel(0.05) },
        { tipo: 'etiqueta', texto: p.rotuloB, pos: [0.75, 0.13], ponto: ce ? '#2fb344' : '#42a5f5', de: c.rel(0.15) },
        ...(ce ? [{ tipo: 'icone', icone: 'x', pos: [0.25, 0.22], tamanho: 0.12, de: c.rel(0.3) }, { tipo: 'icone', icone: 'v', pos: [0.75, 0.22], tamanho: 0.12, de: c.rel(0.45) }] : []),
      ],
    };
  },
};
R.passos = {
  tema: 'por dentro', descricao: 'Etapas numeradas (1, 2, 3) que entram quando a fala diz cada uma.',
  params: { itens: [['Aperta o botão', 'A água desce', 'A caixa enche'], 'textos das etapas'], titulo: ['', 'título (opcional)'], pos: [[0.5, 0.14], 'posição na tela (centro)'] },
  gerar(p) { return { elementos: [{ tipo: 'lista', itens: p.itens, ...(p.titulo ? { titulo: p.titulo } : {}), pos: p.pos, sincronizar: true }] }; },
};
