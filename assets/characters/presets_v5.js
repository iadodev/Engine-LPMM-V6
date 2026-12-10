// V5 — profissões brasileiras por TABELA. Cada linha vira:
//   - uma profissão para o gerador: {"preset":"pessoa","profissao":"carteiro"}
//   - dois personagens prontos: carteiro_homem e carteiro_mulher (mesmo esqueleto, roupa da profissão)
// Só usa peças que já existem (roupas, chapéus, acessórios e itens de mão da V4).

import { PROFISSOES, PROFISSOES_NOMES, gerarPessoa } from './presets_v4.js';

const V5 = {
  carteiro: ['Carteiro dos Correios com pacote (entregas, cartas).', 'servicos', { top: { color: '#ffd200', type: 'camisa', detail: '#1e5aa8' }, bottom: ['#1e5aa8'], calcado: 'tenis', hat: { type: 'cap', color: '#1e5aa8' }, acessorios: ['bolsa_entrega'], held: ['pacote'] }],
  motorista_onibus: ['Motorista de ônibus de camisa e crachá (transporte público).', 'transporte', { top: { color: ['#90caf9', '#ffffff'], type: 'camisa' }, bottom: ['#263238'], calcado: 'social', acessorios: ['cracha'], held: ['none'] }],
  frentista: ['Frentista de posto com mangueira (combustível, posto).', 'servicos', { top: { color: ['#e53935', '#1e88e5', '#43a047'], type: 'uniforme' }, bottom: ['#263238'], calcado: 'bota', hat: { type: 'cap', color: '#e53935' }, held: ['mangueira'] }],
  feirante: ['Feirante de avental com cesta (feira livre, frutas).', 'comercio', { top: { color: ['#ffb300', '#43a047', '#e53935'], type: 'camiseta' }, bottom: ['#5d7aa6', '#37474f'], calcado: 'tenis', hat: { type: 'cap', color: '#ffffff' }, acessorios: ['avental'], held: ['cesta', 'sacola'] }],
  vigilante: ['Vigilante de uniforme preto com lanterna (segurança).', 'seguranca', { top: { color: '#212121', type: 'uniforme', detail: '#ffd54f' }, bottom: ['#212121'], calcado: 'bota', hat: { type: 'cap', color: '#212121' }, acessorios: ['cinto', 'cracha'], held: ['lanterna', 'apito'] }],
  agente_transito: ['Agente de trânsito de colete com apito (trânsito, multa).', 'seguranca', { top: { color: '#1565c0', type: 'uniforme' }, bottom: ['#1b2a4a'], calcado: 'bota', hat: { type: 'cap', color: '#1565c0' }, acessorios: ['colete_refletivo'], held: ['apito', 'placa'] }],
  salva_vidas: ['Salva-vidas de praia com apito (afogamento, mar).', 'seguranca', { top: { color: '#e53935', type: 'regata' }, bottom: ['#ffd600'], bottomTipo: 'shorts', calcado: 'chinelo', hat: { type: 'chapeu_sol', color: '#ffd600' }, acessorios: ['oculos_sol'], held: ['apito'] }],
  garcom: ['Garçom com bandeja (restaurante, atendimento).', 'comercio', { top: { color: '#ffffff', type: 'camisa' }, bottom: ['#212121'], calcado: 'social', acessorios: ['gravata', 'avental'], held: ['bandeja', 'prato'] }],
  cabeleireiro: ['Cabeleireiro com tesoura (salão, cabelo).', 'servicos', { top: { color: ['#212121', '#ad1457'], type: 'camiseta' }, bottom: ['#263238'], calcado: 'tenis', acessorios: ['avental'], held: ['tesoura'] }],
  padeiro: ['Padeiro de touca com pão (padaria, fermento).', 'comercio', { top: { color: '#ffffff', type: 'uniforme' }, bottom: ['#eceff1'], calcado: 'tenis', hat: { type: 'chef', color: '#ffffff' }, acessorios: ['avental'], held: ['pao', 'bandeja'] }],
  caixa: ['Operador de caixa com leitor (mercado, troco).', 'comercio', { top: { color: ['#e53935', '#1e88e5'], type: 'polo' }, bottom: ['#263238'], calcado: 'tenis', acessorios: ['cracha'], held: ['leitor'] }],
  diarista: ['Diarista com vassoura e luvas (limpeza da casa).', 'servicos', { top: { color: ['#ce93d8', '#80cbc4', '#ffcc80'], type: 'camiseta' }, bottom: ['#5d7aa6'], calcado: 'tenis', acessorios: ['luvas'], held: ['vassoura', 'esfregao', 'balde'] }],
  eletricista: ['Eletricista de capacete com ferramentas (fiação, choque).', 'obras', { top: { color: '#1565c0', type: 'camisa' }, bottom: ['#263238'], calcado: 'bota', hat: { type: 'hardhat', color: '#ffffff' }, acessorios: ['cinto_ferramentas', 'luvas'], held: ['chave', 'furadeira'] }],
  encanador: ['Encanador de macacão com chave inglesa (cano, vazamento).', 'obras', { top: { color: '#1e88e5', type: 'macacao' }, bottom: ['#1e88e5'], calcado: 'bota', hat: { type: 'cap', color: '#e53935' }, acessorios: ['cinto_ferramentas'], held: ['chave_inglesa'] }],
  pintor: ['Pintor de parede com rolo (tinta, reforma).', 'obras', { top: { color: '#ffffff', type: 'macacao' }, bottom: ['#ffffff'], calcado: 'bota', hat: { type: 'cap', color: '#ffffff' }, held: ['rolo', 'pincel'] }],
  jardineiro: ['Jardineiro com regador (plantas, jardim).', 'campo', { top: { color: ['#7cb342', '#558b2f'], type: 'camiseta' }, bottom: ['#5d4037'], calcado: 'bota', hat: { type: 'chapeu_sol', color: '#e6c46a' }, acessorios: ['luvas'], held: ['regador', 'muda', 'enxada'] }],
  veterinario: ['Veterinário de jaleco verde (animais, vacina).', 'saude', { top: { color: '#80cbc4', type: 'jaleco' }, bottom: ['#455a64'], calcado: 'tenis', acessorios: ['estetoscopio', 'cracha'], held: ['clipboard', 'none'] }],
  dentista: ['Dentista de máscara (dentes, cárie, consultório).', 'saude', { top: { color: '#ffffff', type: 'jaleco' }, bottom: ['#90caf9'], calcado: 'tenis', acessorios: ['mascara', 'oculos_protecao'], held: ['none'] }],
  farmaceutico: ['Farmacêutico de jaleco com caixa de remédio (farmácia).', 'saude', { top: { color: '#ffffff', type: 'jaleco' }, bottom: ['#37474f'], calcado: 'social', acessorios: ['cracha'], held: ['caixa', 'clipboard'] }],
  piloto: ['Piloto de avião de quepe e gravata (voo, aeroporto).', 'transporte', { top: { color: '#1a237e', type: 'terno' }, bottom: ['#1a237e'], calcado: 'social', hat: { type: 'policia', color: '#1a237e' }, acessorios: ['gravata', 'cracha'], held: ['mala', 'none'] }],
  comissario: ['Comissário de bordo com lenço (avião, segurança no voo).', 'transporte', { top: { color: ['#c62828', '#1565c0'], type: 'terno' }, bottom: ['#263238'], calcado: 'social', acessorios: ['cachecol', 'cracha'], held: ['bandeja', 'none'] }],
  motoboy: ['Motoboy de capacete com pacote (entrega rápida).', 'transporte', { top: { color: ['#212121', '#e53935'], type: 'casaco' }, bottom: ['#263238'], calcado: 'bota', hat: { type: 'capacete_moto', color: ['#e53935', '#212121', '#ffd600'] }, acessorios: ['bolsa_entrega'], held: ['pacote', 'celular'] }],
  pescador: ['Pescador com vara (rio, mar, peixe).', 'campo', { top: { color: ['#90a4ae', '#8d6e63'], type: 'camisa' }, bottom: ['#5d4037'], calcado: 'bota', hat: { type: 'chapeu_sol', color: '#e6c46a' }, held: ['vara_pesca', 'balde'] }],
  socorrista: ['Socorrista de emergência com colete (primeiros socorros).', 'saude', { top: { color: '#e65100', type: 'uniforme' }, bottom: ['#1b2a4a'], calcado: 'bota', acessorios: ['colete_refletivo', 'luvas'], held: ['termometro', 'clipboard'] }],
  juiz: ['Juiz de terno escuro (lei, julgamento).', 'escritorio', { top: { color: '#212121', type: 'terno' }, bottom: ['#212121'], calcado: 'social', acessorios: ['gravata'], held: ['caneta', 'livro'] }],
  advogado: ['Advogado de terno com pasta (direitos, contrato).', 'escritorio', { top: { color: ['#263238', '#37474f', '#3949ab'], type: 'terno' }, bottom: ['#263238'], calcado: 'social', acessorios: ['gravata'], held: ['pasta'] }],
  jornalista: ['Jornalista com microfone (notícia, entrevista).', 'midia', { top: { color: ['#3949ab', '#ad1457', '#eceff1'], type: 'camisa' }, bottom: ['#263238'], calcado: 'social', acessorios: ['cracha'], held: ['microfone'] }],
  fotografo: ['Fotógrafo com câmera (foto, luz, lente).', 'midia', { top: { color: '#424242', type: 'camiseta' }, bottom: ['#5d7aa6'], calcado: 'tenis', acessorios: ['mochila'], held: ['camera_foto'] }],
  streamer: ['Streamer de fone com controle (jogos, internet).', 'midia', { top: { color: ['#7e57c2', '#00bcd4', '#212121'], type: 'moletom' }, bottom: ['#263238'], calcado: 'tenis', hat: { type: 'fone', color: '#212121' }, held: ['controle', 'celular'] }],
  programador: ['Programador de moletom com notebook (código, aplicativo).', 'escritorio', { top: { color: ['#37474f', '#1565c0'], type: 'moletom' }, bottom: ['#5d7aa6'], calcado: 'tenis', acessorios: ['cracha'], held: ['notebook', 'cafe'] }],
  artista: ['Artista de boina com pincel (pintura, arte).', 'midia', { top: { color: ['#ffb300', '#26a69a', '#ec407a'], type: 'camiseta' }, bottom: ['#37474f'], calcado: 'tenis', hat: { type: 'boina', color: '#c62828' }, acessorios: ['avental'], held: ['pincel'] }],
  musico: ['Músico com violão (música, show).', 'midia', { top: { color: ['#212121', '#6d4c41'], type: 'camiseta' }, bottom: ['#263238'], calcado: 'tenis', acessorios: ['pulseira'], held: ['violao', 'microfone'] }],
  bibliotecario: ['Bibliotecário com livro (leitura, biblioteca).', 'escola', { top: { color: ['#8d6e63', '#5b7fa6'], type: 'camisa' }, bottom: ['#4a4f57'], calcado: 'social', acessorios: ['cracha'], held: ['livro'] }],
  porteiro: ['Porteiro de prédio de uniforme (portaria, encomenda).', 'servicos', { top: { color: '#455a64', type: 'uniforme' }, bottom: ['#263238'], calcado: 'social', acessorios: ['cracha'], held: ['jornal', 'chave'] }],
  sorveteiro: ['Sorveteiro com sorvete (verão, praia, doce).', 'comercio', { top: { color: '#ffffff', type: 'uniforme', detail: '#ec407a' }, bottom: ['#ffffff'], calcado: 'tenis', hat: { type: 'cap', color: '#ec407a' }, held: ['sorvete'] }],
  taxista: ['Taxista com chave do carro (táxi, corrida).', 'transporte', { top: { color: ['#ffffff', '#ffd600'], type: 'polo' }, bottom: ['#37474f'], calcado: 'social', held: ['chave', 'celular'] }],
  recepcionista: ['Recepcionista com tablet (atendimento, agenda).', 'escritorio', { top: { color: ['#ad1457', '#3949ab', '#ffffff'], type: 'camisa' }, bottom: ['#263238'], calcado: 'social', acessorios: ['cracha'], held: ['tablet'] }],
};

export const PRESETS_V5 = {};
let semente = 5000;
for (const [prof, [role, cat, def]] of Object.entries(V5)) {
  PROFISSOES[prof] = def;
  PROFISSOES_NOMES.push(prof);
  for (const [sufixo, genero] of [['homem', 'm'], ['mulher', 'f']]) {
    PRESETS_V5[`${prof}_${sufixo}`] = { cat, role: `${role.replace(/\.$/, '')} — ${sufixo}.`, config: gerarPessoa(semente++, { profissao: prof, genero, idade: 'adulto' }) };
  }
}
