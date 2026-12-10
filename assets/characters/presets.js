// Personagens prontos. Todos usam o MESMO esqueleto; só mudam cores, roupa, cabelo, chapéu e proporções.
// Cada preset tem "role" (papel narrativo sugerido) para o Claude escolher quem usar em cada cena.

import { makeCharacter } from './makeCharacter.js';
import { PRESETS_V4, CATEGORIA_PRESETS_V3 } from './presets_v4.js';
import { PRESETS_V5 } from './presets_v5.js';
export { gerarPessoa, PROFISSOES, PROFISSOES_NOMES, CONTEXTOS_NOMES } from './presets_v4.js';

const SKIN = {
  clara: '#f3cfae',
  media: '#e0ac69',
  parda: '#c68642',
  escura: '#8d5524',
  muitoEscura: '#5c3a21',
};

export const PRESETS = {
  construtor: {
    role: 'Protagonista / narrador. Mestre de obras: explica o passo a passo da construção.',
    config: {
      skin: SKIN.media, height: 1, build: 1.05,
      top: { color: '#f28c28', stripe: '#f2f2f2', sleeves: 'short' },
      bottom: { color: '#3d5a80', type: 'pants' },
      shoes: '#5a3e2b',
      hair: { style: 'short', color: '#2f2118' },
      hat: { type: 'hardhat', color: '#ffc61a' },
      face: { mustache: true, facialHairColor: '#2f2118' },
    },
  },
  engenheiro: {
    role: 'Especialista técnico. Entra para explicar cálculo, projeto e normas. Já vem com prancheta na mão esquerda.',
    config: {
      skin: SKIN.clara, height: 1.02, build: 0.95,
      top: { color: '#7fb3d5', sleeves: 'long' },
      bottom: { color: '#4a4f57', type: 'pants' },
      shoes: '#2d2d2d',
      hair: { style: 'short', color: '#6b4a2b' },
      hat: { type: 'hardhat', color: '#f5f5f5' },
      face: { glasses: true },
      held: { L: 'clipboard' },
    },
  },
  engenheira: {
    role: 'Especialista técnica / supervisora de obra. Voz de autoridade amigável.',
    config: {
      skin: SKIN.escura, height: 0.96, build: 0.92,
      top: { color: '#ff8a3d', stripe: '#e8e8e8', sleeves: 'long' },
      bottom: { color: '#4a4f57', type: 'pants' },
      shoes: '#3a2a20',
      hair: { style: 'ponytail', color: '#1c1410' },
      hat: { type: 'hardhat', color: '#f5f5f5' },
    },
  },
  servente: {
    role: 'Ajudante de obra. Faz o trabalho braçal (cava, carrega, empurra). Já vem com pá na mão direita.',
    config: {
      skin: SKIN.muitoEscura, height: 1, build: 1.1,
      top: { color: '#9aa0a6', sleeves: 'short' },
      bottom: { color: '#b59a6a', type: 'shorts' },
      shoes: '#3b3b3b',
      hair: { style: 'short', color: '#16110d' },
      hat: { type: 'hardhat', color: '#2f6fd6' },
      held: { R: 'shovel' },
    },
  },
  homem: {
    role: 'Morador / pessoa comum (dono da casa, passante, curioso fazendo a pergunta do vídeo).',
    config: {
      skin: SKIN.clara, height: 1, build: 1,
      top: { color: '#5fae6b', sleeves: 'short' },
      bottom: { color: '#3d5a80', type: 'pants' },
      shoes: '#f2f2f2',
      hair: { style: 'fringe', color: '#6b4a2b' },
    },
  },
  mulher: {
    role: 'Moradora / pessoa comum (vizinha, mãe, passageira).',
    config: {
      skin: SKIN.media, height: 0.95, build: 0.92,
      top: { color: '#d96c8c', sleeves: 'short' },
      bottom: { color: '#7a5aa6', type: 'skirt' },
      shoes: '#5b2a3a',
      hair: { style: 'long', color: '#2a1a12' },
    },
  },
  velhinho: {
    role: 'Idoso curioso ou sábio. Bom para perguntas ("como isso se sustenta?") e humor.',
    config: {
      skin: SKIN.clara, height: 0.94, build: 1.08, stoop: 12,
      top: { color: '#8a6d4b', sleeves: 'long' },
      bottom: { color: '#c9b88f', type: 'pants' },
      shoes: '#4a3728',
      hair: { style: 'sides', color: '#e8e8e8' },
      face: { glasses: true, mustache: true, facialHairColor: '#e8e8e8', brow: '#cfcfcf' },
    },
  },
  velhinha: {
    role: 'Idosa curiosa ou sábia. Boa para reações e comentários simpáticos.',
    config: {
      skin: SKIN.parda, height: 0.9, build: 1, stoop: 10,
      top: { color: '#b08fd0', sleeves: 'long' },
      bottom: { color: '#8e6fb0', type: 'skirt' },
      shoes: '#3a3a3a',
      hair: { style: 'bun', color: '#efefef' },
      face: { glasses: true, brow: '#cfcfcf' },
    },
  },
  crianca: {
    role: 'Criança curiosa (menino). Faz as perguntas ingênuas que puxam a explicação.',
    config: {
      skin: SKIN.parda, height: 0.64, headScale: 1.18, build: 0.95,
      top: { color: '#f2d13a', sleeves: 'short' },
      bottom: { color: '#3d5a80', type: 'shorts' },
      shoes: '#d94f4f',
      hair: { style: 'short', color: '#2a1a12' },
      hat: { type: 'cap', color: '#d94f4f' },
    },
  },
  menina: {
    role: 'Criança curiosa (menina). Faz perguntas e reage com surpresa.',
    config: {
      skin: SKIN.escura, height: 0.62, headScale: 1.18, build: 0.92,
      top: { color: '#e8586a', sleeves: 'short' },
      bottom: { color: '#e8586a', type: 'skirt' },
      shoes: '#f2f2f2',
      hair: { style: 'ponytail', color: '#1c1410' },
    },
  },
  motorista: {
    role: 'Motorista (carro, ônibus, caminhão, metrô). Use com a animação sit (params: { arms: "wheel" }).',
    config: {
      skin: SKIN.media, height: 1, build: 1.15,
      top: { color: '#34495e', sleeves: 'short' },
      bottom: { color: '#2c3e50', type: 'pants' },
      shoes: '#222222',
      hair: { style: 'short', color: '#4a3020' },
      hat: { type: 'cap', color: '#1f2d3d' },
      face: { beard: true, facialHairColor: '#4a3020' },
    },
  },

  // ---------------- novos ----------------
  mundinho: {
    role: 'Mascote do canal MundoModelado: protagonista curioso que testa, erra e acerta junto com o espectador.',
    config: {
      skin: SKIN.media, height: 1, build: 1, headScale: 1.08,
      top: { color: '#14b8a6', stripe: '#ffd60a', sleeves: 'short' },
      bottom: { color: '#3b2f63', type: 'pants' },
      shoes: '#ff7a1a',
      hair: { style: 'curly', color: '#3a2416' },
      hat: { type: 'bone_virado', color: '#7c4dff' },
    },
  },
  professor: {
    role: 'Professor: explica na lousa, aponta, faz perguntas. Já vem com giz na mão direita.',
    config: { skin: SKIN.clara, height: 1.01, build: 1, top: { color: '#5b7fa6', sleeves: 'long' }, bottom: { color: '#4a4f57', type: 'pants' }, shoes: '#3a2a20', hair: { style: 'sides', color: '#8a8a8a' }, face: { glasses: true, beard: true, facialHairColor: '#8a8a8a' }, held: { R: 'giz' } },
  },
  professora: {
    role: 'Professora: explica com o livro na mão e escreve na lousa.',
    config: { skin: SKIN.parda, height: 0.96, build: 0.92, top: { color: '#c0567a', sleeves: 'long' }, bottom: { color: '#3d3d5c', type: 'skirt' }, shoes: '#3b2a3a', hair: { style: 'bun', color: '#2a1a12' }, face: { glasses: true }, held: { L: 'livro' } },
  },
  aluno: {
    role: 'Aluno curioso (adolescente) que faz a pergunta ou erra primeiro.',
    config: { skin: SKIN.media, height: 0.84, headScale: 1.1, build: 0.9, top: { color: '#ffffff', stripe: '#1e88e5', sleeves: 'short' }, bottom: { color: '#1e3a5f', type: 'pants' }, shoes: '#e0e0e0', hair: { style: 'fringe', color: '#2a1a12' } },
  },
  aluna: {
    role: 'Aluna curiosa (adolescente), esperta, que descobre a resposta.',
    config: { skin: SKIN.escura, height: 0.82, headScale: 1.1, build: 0.88, top: { color: '#ffffff', stripe: '#e53935', sleeves: 'short' }, bottom: { color: '#1e3a5f', type: 'skirt' }, shoes: '#e0e0e0', hair: { style: 'ponytail', color: '#1c1410' }, held: { L: 'livro' } },
  },
  cientista: {
    role: 'Cientista de jaleco: experimentos, laboratório, explica o porquê. Segura tubo de ensaio.',
    config: { skin: SKIN.clara, height: 1, build: 0.95, top: { color: '#f5f7fa', sleeves: 'long' }, bottom: { color: '#455a64', type: 'pants' }, shoes: '#263238', hair: { style: 'curly', color: '#d9d9d9' }, face: { glasses: true, mustache: true, facialHairColor: '#d9d9d9' }, held: { R: 'tubo_ensaio' } },
  },
  medico: {
    role: 'Médico: explica o corpo humano, saúde e doenças.',
    config: { skin: SKIN.parda, height: 1.02, build: 1, top: { color: '#f5f7fa', stripe: '#4fc3f7', sleeves: 'long' }, bottom: { color: '#4fc3f7', type: 'pants' }, shoes: '#eceff1', hair: { style: 'short', color: '#1c1410' }, face: { glasses: false }, held: { L: 'tablet' } },
  },
  medica: {
    role: 'Médica: explica o corpo humano com calma e autoridade.',
    config: { skin: SKIN.clara, height: 0.96, build: 0.92, top: { color: '#f5f7fa', stripe: '#81c784', sleeves: 'long' }, bottom: { color: '#81c784', type: 'pants' }, shoes: '#eceff1', hair: { style: 'long', color: '#a0522d' } },
  },
  cozinheiro: {
    role: 'Cozinheiro: receitas, química da comida, cozinha. Já vem com colher.',
    config: { skin: SKIN.media, height: 1, build: 1.15, top: { color: '#ffffff', sleeves: 'long' }, bottom: { color: '#37474f', type: 'pants' }, shoes: '#212121', hair: { style: 'short', color: '#2f2118' }, hat: { type: 'chef', color: '#ffffff' }, face: { mustache: true, facialHairColor: '#2f2118' }, held: { R: 'colher' } },
  },
  cozinheira: {
    role: 'Cozinheira: receitas e cozinha do dia a dia.',
    config: { skin: SKIN.escura, height: 0.95, build: 1, top: { color: '#ffffff', stripe: '#e53935', sleeves: 'short' }, bottom: { color: '#37474f', type: 'pants' }, shoes: '#212121', hair: { style: 'bun', color: '#1c1410' }, hat: { type: 'chef', color: '#ffffff' } },
  },
  bombeiro: {
    role: 'Bombeiro: fogo, emergência, segurança.',
    config: { skin: SKIN.parda, height: 1.02, build: 1.12, top: { color: '#c62828', stripe: '#ffd60a', sleeves: 'long' }, bottom: { color: '#c62828', type: 'pants' }, shoes: '#212121', hair: { style: 'short', color: '#1c1410' }, hat: { type: 'bombeiro', color: '#ffd60a' } },
  },
  policial: {
    role: 'Policial: trânsito, regras, segurança.',
    config: { skin: SKIN.media, height: 1.01, build: 1.08, top: { color: '#1f3b73', sleeves: 'short' }, bottom: { color: '#1b2a4a', type: 'pants' }, shoes: '#111111', hair: { style: 'short', color: '#2f2118' }, hat: { type: 'policia', color: '#1f3b73' } },
  },
  agricultor: {
    role: 'Agricultor: plantação, horta, campo, animais. Já vem com regador.',
    config: { skin: SKIN.media, height: 1, build: 1.08, top: { color: '#7cb342', stripe: null, sleeves: 'long' }, bottom: { color: '#5d7aa6', type: 'pants' }, shoes: '#5a3e2b', hair: { style: 'short', color: '#5a3e2b' }, hat: { type: 'palha', color: '#e6c46a' }, face: { beard: true, facialHairColor: '#5a3e2b' }, held: { R: 'regador' } },
  },
  agricultora: {
    role: 'Agricultora: horta, plantação, colheita.',
    config: { skin: SKIN.parda, height: 0.95, build: 0.95, top: { color: '#e57373', sleeves: 'short' }, bottom: { color: '#5d7aa6', type: 'pants' }, shoes: '#5a3e2b', hair: { style: 'long', color: '#2a1a12' }, hat: { type: 'palha', color: '#e6c46a' } },
  },
  astronauta: {
    role: 'Astronauta: espaço, planetas, gravidade, foguetes.',
    config: { skin: SKIN.clara, height: 1.02, build: 1.2, top: { color: '#eceff1', stripe: '#1e88e5', sleeves: 'long' }, bottom: { color: '#eceff1', type: 'pants' }, shoes: '#90a4ae', hair: { style: 'short', color: '#6b4a2b' }, hat: { type: 'astronauta', color: '#ffffff' } },
  },
  piloto: {
    role: 'Piloto de avião: viagens, aviões, como voa.',
    config: { skin: SKIN.escura, height: 1.02, build: 1, top: { color: '#ffffff', stripe: '#1f2d3d', sleeves: 'short' }, bottom: { color: '#1f2d3d', type: 'pants' }, shoes: '#111111', hair: { style: 'short', color: '#16110d' }, hat: { type: 'policia', color: '#1f2d3d' } },
  },
  eletricista: {
    role: 'Eletricista: fiação, energia, choque, tomadas. Já vem com chave.',
    config: { skin: SKIN.media, height: 1, build: 1.05, top: { color: '#1565c0', stripe: '#ffd60a', sleeves: 'short' }, bottom: { color: '#263238', type: 'pants' }, shoes: '#3b3b3b', hair: { style: 'short', color: '#2f2118' }, hat: { type: 'hardhat', color: '#ffffff' }, held: { R: 'chave' } },
  },
  encanador: {
    role: 'Encanador: canos, vazamentos, água, esgoto. Já vem com chave.',
    config: { skin: SKIN.clara, height: 1, build: 1.15, top: { color: '#e53935', sleeves: 'short' }, bottom: { color: '#1565c0', type: 'pants' }, shoes: '#5a3e2b', hair: { style: 'short', color: '#2f2118' }, hat: { type: 'cap', color: '#e53935' }, face: { mustache: true, facialHairColor: '#2f2118' }, held: { R: 'chave' } },
  },
  mecanico: {
    role: 'Mecânico: motores, carros, máquinas por dentro.',
    config: { skin: SKIN.parda, height: 1, build: 1.08, top: { color: '#546e7a', sleeves: 'short' }, bottom: { color: '#546e7a', type: 'pants' }, shoes: '#212121', hair: { style: 'short', color: '#16110d' }, hat: { type: 'cap', color: '#ff7043' }, held: { R: 'chave' } },
  },
  empresario: {
    role: 'Empresário: dinheiro, economia, negócios, preços.',
    config: { skin: SKIN.clara, height: 1.01, build: 1.02, top: { color: '#263238', stripe: null, sleeves: 'long' }, bottom: { color: '#263238', type: 'pants' }, shoes: '#111111', hair: { style: 'fringe', color: '#6b4a2b' }, held: { R: 'mala' } },
  },
  empresaria: {
    role: 'Empresária: economia, finanças, investimentos.',
    config: { skin: SKIN.escura, height: 0.97, build: 0.92, top: { color: '#4527a0', sleeves: 'long' }, bottom: { color: '#212121', type: 'skirt' }, shoes: '#111111', hair: { style: 'bun', color: '#16110d' }, held: { L: 'tablet' } },
  },
  atleta: {
    role: 'Atleta: esporte, corpo em movimento, músculos, saúde.',
    config: { skin: SKIN.muitoEscura, height: 1.03, build: 1.05, top: { color: '#ffd60a', stripe: '#2fb344', sleeves: 'short' }, bottom: { color: '#1e88e5', type: 'shorts' }, shoes: '#ffffff', hair: { style: 'short', color: '#16110d' }, held: { R: 'bola' } },
  },
  idosa_jardineira: {
    role: 'Vovó jardineira: plantas, flores, sabedoria popular (checa se é mito!).',
    config: { skin: SKIN.clara, height: 0.9, build: 1, stoop: 8, top: { color: '#ba68c8', sleeves: 'long' }, bottom: { color: '#5c6bc0', type: 'skirt' }, shoes: '#5d4037', hair: { style: 'bun', color: '#e0e0e0' }, hat: { type: 'palha', color: '#f0d27a' }, face: { glasses: true }, held: { R: 'flor' } },
  },
  // ---------- V3: mais idades, profissões e pessoas do dia a dia ----------
  adolescente: { role: 'Adolescente (menino): estuda, joga, pergunta "pra que serve isso?".', config: { skin: SKIN.media, height: 0.86, headScale: 1.06, build: 0.9, top: { color: '#26a69a', sleeves: 'short' }, bottom: { color: '#37474f', type: 'pants' }, shoes: '#eceff1', hair: { style: 'fringe', color: '#2a1a12' }, hat: { type: 'none' } } },
  adolescente_menina: { role: 'Adolescente (menina): curiosa, prática, usa celular.', config: { skin: SKIN.parda, height: 0.84, headScale: 1.06, build: 0.86, top: { color: '#ab47bc', sleeves: 'short' }, bottom: { color: '#5c6bc0', type: 'pants' }, shoes: '#ffffff', hair: { style: 'ponytail', color: '#3b2a1e' }, held: { R: 'celular' } } },
  estudante: { role: 'Estudante universitário com mochila e livro.', config: { skin: SKIN.escura, height: 0.98, build: 0.95, top: { color: '#ef6c00', sleeves: 'long' }, bottom: { color: '#455a64', type: 'pants' }, shoes: '#795548', hair: { style: 'curly', color: '#1b1b1b' }, face: { glasses: true }, held: { L: 'livro' } } },
  enfermeira: { role: 'Enfermeira: cuidados, vacinas, hospital.', config: { skin: SKIN.media, height: 0.95, build: 0.92, top: { color: '#4fc3f7', sleeves: 'short' }, bottom: { color: '#4fc3f7', type: 'pants' }, shoes: '#ffffff', hair: { style: 'bun', color: '#4e342e' }, held: { L: 'clipboard' } } },
  enfermeiro: { role: 'Enfermeiro: hospital, primeiros socorros.', config: { skin: SKIN.escura, height: 1.01, build: 1.02, top: { color: '#66bb6a', sleeves: 'short' }, bottom: { color: '#66bb6a', type: 'pants' }, shoes: '#ffffff', hair: { style: 'short', color: '#1b1b1b' } } },
  atendente: { role: 'Atendente de loja/lanchonete com avental e boné.', config: { skin: SKIN.clara, height: 0.96, build: 0.95, top: { color: '#e53935', stripe: '#ffffff', sleeves: 'short' }, bottom: { color: '#263238', type: 'pants' }, shoes: '#212121', hair: { style: 'ponytail', color: '#c62828' }, hat: { type: 'cap', color: '#e53935' } } },
  garcom: { role: 'Garçom de restaurante (camisa branca, colete).', config: { skin: SKIN.parda, height: 1, build: 0.98, top: { color: '#fafafa', stripe: '#212121', sleeves: 'long' }, bottom: { color: '#212121', type: 'pants' }, shoes: '#212121', hair: { style: 'short', color: '#1b1b1b' }, face: { mustache: true, facialHairColor: '#1b1b1b' } } },
  carteiro: { role: 'Carteiro com boné e bolsa (entregas, correio).', config: { skin: SKIN.media, height: 1, build: 1, top: { color: '#fdd835', stripe: '#1565c0', sleeves: 'short' }, bottom: { color: '#1565c0', type: 'shorts' }, shoes: '#3e2723', hair: { style: 'short', color: '#3e2723' }, hat: { type: 'cap', color: '#1565c0' }, held: { R: 'mala' } } },
  recepcionista: { role: 'Recepcionista de prédio/escritório (atendimento, informação).', config: { skin: SKIN.escura, height: 0.95, build: 0.9, top: { color: '#5c6bc0', sleeves: 'long' }, bottom: { color: '#263238', type: 'skirt' }, shoes: '#212121', hair: { style: 'long', color: '#1b1b1b' } } },
  programadora: { role: 'Programadora/analista: tecnologia, computador, internet.', config: { skin: SKIN.clara, height: 0.96, build: 0.92, top: { color: '#37474f', sleeves: 'long' }, bottom: { color: '#3949ab', type: 'pants' }, shoes: '#eceff1', hair: { style: 'short', color: '#ff8a65' }, face: { glasses: true }, held: { L: 'tablet' } } },
  veterinaria: { role: 'Veterinária: animais, saúde dos bichos.', config: { skin: SKIN.parda, height: 0.95, build: 0.93, top: { color: '#26a69a', sleeves: 'short' }, bottom: { color: '#26a69a', type: 'pants' }, shoes: '#ffffff', hair: { style: 'ponytail', color: '#2a1a12' } } },
  faxineiro: { role: 'Auxiliar de limpeza (higiene, lixo, reciclagem).', config: { skin: SKIN.muitoEscura, height: 1, build: 1.02, top: { color: '#78909c', sleeves: 'short' }, bottom: { color: '#546e7a', type: 'pants' }, shoes: '#212121', hair: { style: 'bald', color: '#1b1b1b' }, face: { beard: true, facialHairColor: '#1b1b1b' } } },
  vendedor: { role: 'Vendedor de feira/mercado (alimentos, dinheiro, troco).', config: { skin: SKIN.media, height: 1, build: 1.15, top: { color: '#8d6e63', stripe: '#ffffff', sleeves: 'short' }, bottom: { color: '#3e2723', type: 'pants' }, shoes: '#3e2723', hair: { style: 'sides', color: '#5d4037' }, hat: { type: 'palha', color: '#e8c872' } } },
  idoso_bengala: { role: 'Vovô de bengala: memórias, "no meu tempo...", saúde do idoso.', config: { skin: SKIN.escura, height: 0.92, build: 1, stoop: 12, top: { color: '#8d6e63', sleeves: 'long' }, bottom: { color: '#5d4037', type: 'pants' }, shoes: '#3e2723', hair: { style: 'sides', color: '#eeeeee' }, hat: { type: 'none' }, face: { glasses: true, mustache: true, facialHairColor: '#eeeeee' } } },
  bebe: { role: 'Bebê/criança pequena (desenvolvimento, cuidados).', config: { skin: SKIN.clara, height: 0.42, headScale: 1.35, build: 1.05, top: { color: '#f8bbd0', sleeves: 'short' }, bottom: { color: '#f8bbd0', type: 'shorts' }, shoes: '#ffffff', hair: { style: 'short', color: '#d7a35d' } } },
  ciclista: { role: 'Ciclista com capacete (mobilidade, exercício).', config: { skin: SKIN.parda, height: 1, build: 0.92, top: { color: '#00e676', stripe: '#212121', sleeves: 'short' }, bottom: { color: '#212121', type: 'shorts' }, shoes: '#ff3d00', hair: { style: 'short', color: '#1b1b1b' }, hat: { type: 'hardhat', color: '#00b0ff' } } },
};

// V4: personagens novos (mesmo esqueleto) e categoria de cada um (filtros do catálogo)
for (const [id, p] of Object.entries(PRESETS_V4)) PRESETS[id] = { role: p.role, config: p.config, categoria: p.cat };
for (const [id, p] of Object.entries(PRESETS_V5)) if (!PRESETS[id]) PRESETS[id] = { role: p.role, config: p.config, categoria: p.cat }; // V5: profissões por tabela
for (const [id, cat] of Object.entries(CATEGORIA_PRESETS_V3)) if (PRESETS[id]) PRESETS[id].categoria = cat;
export const PRESET_CATEGORIAS = [...new Set(Object.values(PRESETS).map((p) => p.categoria || 'outros'))];
export const PRESETS_V4_NOMES = Object.keys(PRESETS_V4);

export const PRESET_NAMES = Object.keys(PRESETS);

// ---------- pessoas variadas (figurantes e população) ----------
// pessoaAleatoria(semente, { idade: 'crianca'|'adolescente'|'adulto'|'idoso', genero: 'f'|'m', profissao }) → config do makeCharacter
const PELES = Object.values(SKIN);
const ROUPAS = ['#e57373', '#64b5f6', '#81c784', '#ffd54f', '#ba68c8', '#4db6ac', '#ff8a65', '#90a4ae', '#f06292', '#aed581', '#7986cb', '#fff176', '#ffffff', '#455a64', '#8d6e63'];
const CALCAS = ['#3b4a6b', '#37474f', '#5d4037', '#1a237e', '#455a64', '#6d4c41', '#263238', '#795548', '#9e9e9e'];
const CABELOS = ['#1b1b1b', '#3b2a1e', '#5d4037', '#8d6e63', '#d7a35d', '#c62828', '#eeeeee', '#2a1a12'];
export function pessoaAleatoria(seed = 1, { idade, genero, profissao } = {}) {
  let x = (Math.abs(seed) * 9301 + 49297) % 233280;
  const r = () => { x = (x * 9301 + 49297) % 233280; return x / 233280; };
  const pega = (a) => a[Math.floor(r() * a.length)];
  if (profissao && PRESETS[profissao]) return { ...PRESETS[profissao].config, top: { ...PRESETS[profissao].config.top, color: PRESETS[profissao].config.top?.color } };
  idade ||= pega(['adulto', 'adulto', 'adulto', 'adulto', 'idoso', 'crianca', 'adolescente']);
  genero ||= r() < 0.5 ? 'f' : 'm';
  const f = genero === 'f';
  const cfg = {
    skin: pega(PELES), height: { crianca: 0.6 + r() * 0.08, adolescente: 0.84 + r() * 0.06, adulto: 0.93 + r() * 0.1, idoso: 0.88 + r() * 0.06 }[idade],
    headScale: idade === 'crianca' ? 1.18 : idade === 'adolescente' ? 1.06 : 1, build: 0.88 + r() * 0.3,
    top: { color: pega(ROUPAS), sleeves: r() < 0.5 ? 'short' : 'long', stripe: r() < 0.2 ? '#ffffff' : null },
    bottom: { color: pega(CALCAS), type: f && r() < 0.35 ? 'skirt' : idade === 'crianca' && r() < 0.6 ? 'shorts' : r() < 0.15 ? 'shorts' : 'pants' },
    shoes: pega(['#4a3728', '#212121', '#eceff1', '#d94f4f', '#1565c0']),
    hair: { style: idade === 'idoso' && !f && r() < 0.5 ? 'sides' : f ? pega(['long', 'ponytail', 'bun', 'curly', 'short']) : pega(['short', 'fringe', 'curly', 'bald', 'short']), color: idade === 'idoso' ? pega(['#eeeeee', '#bdbdbd', '#e0e0e0']) : pega(CABELOS) },
    hat: { type: r() < 0.12 ? pega(['cap', 'palha', 'gorro']) : 'none', color: pega(ROUPAS) },
    face: { glasses: r() < (idade === 'idoso' ? 0.6 : 0.18), mustache: !f && idade !== 'crianca' && r() < 0.18, beard: !f && idade === 'adulto' && r() < 0.15, facialHairColor: '#2b1d14' },
    stoop: idade === 'idoso' ? 6 + r() * 6 : 0,
  };
  return cfg;
}
export function makeRandomPerson(seed, opts = {}) { return makeCharacter({ ...pessoaAleatoria(seed, opts), name: `pessoa_${seed}` }); }

// makePreset('construtor', { top: { color: '#ff0000' } }) → personagem com ajustes por cima do preset.
export function makePreset(name, overrides = {}) {
  const p = PRESETS[name];
  if (!p) throw new Error(`Preset de personagem desconhecido: "${name}". Opções: ${PRESET_NAMES.join(', ')}`);
  return makeCharacter({ ...p.config, ...overrides, name: overrides.name || name,
    top: { ...(p.config.top || {}), ...(overrides.top || {}) },
    bottom: { ...(p.config.bottom || {}), ...(overrides.bottom || {}) },
    hair: { ...(p.config.hair || {}), ...(overrides.hair || {}) },
    hat: { ...(p.config.hat || {}), ...(overrides.hat || {}) },
    face: { ...(p.config.face || {}), ...(overrides.face || {}) },
    held: { ...(p.config.held || {}), ...(overrides.held || {}) },
    ...(overrides.acessorios || p.config.acessorios ? { acessorios: overrides.acessorios || p.config.acessorios } : {}),
    role: p.role,
  });
}
