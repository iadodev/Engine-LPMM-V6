// Ajuda sob demanda: mostra só o tópico pedido de docs/referencia.md (economiza tokens).
//   npm run ajuda                → lista de tópicos (1 linha)
//   npm run ajuda -- camera      → só a parte da câmera
//   npm run ajuda -- tudo        → o arquivo inteiro (evite)

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const texto = fs.readFileSync(path.join(raiz, 'docs', 'referencia.md'), 'utf8');
const secoes = {};
let atual = null;
for (const linha of texto.split('\n')) {
  const m = linha.match(/^## (.+)$/);
  if (m) { atual = m[1].trim(); secoes[atual] = []; continue; }
  if (atual) secoes[atual].push(linha);
}
// física (V5): o texto mora aqui até entrar em docs/referencia.md
secoes.fisica ||= `Objetos que caem, quicam, rolam, deslizam, tombam, são empurrados e batem (V5). Simulada ao montar a cena: sempre igual.
- No objeto: "fisica": true (só cai do lugar), "fixo" (obstáculo parado: mesa, muro, caixote) ou
  { "de": "+0.5", "vel": [vx,vy,vz] (m/s), "giro": [gx,gy,gz] (graus/s), "quique": 0.35 (0–1), "atrito": 0.6 (0–2),
    "massa": 1, "forma": "auto|esfera|caixa", "empurrao": [["+2", [3,0,0]]] (soma à velocidade, m/s) }
- Antes do "de" o objeto segue o storyboard (pos, movimentos, anim); no "de" a física assume dessa pose. Fixo que anda empurra.
- "auto": bola, fruta, laranja, maca, coco, pneu… e forma "esfera" rolam; o resto é caixa (tomba pelos cantos).
- Rampa: forma "caixa" fina como "fixo", inclinada com "anim": {"giro": [[0, 20]], "eixo": "z"}.
- Na cena: "gravidade": -9.8 (0 = sem peso). Até 64 objetos com física por cena.
- V6 ("versao": 6): caixa com caixa de verdade (pilha fica de pé); personagem andando ou empurrando ("push") empurra o que tem física
  ("fisica": false no personagem desliga); objeto com o mesmo id/asset/pos na cena seguinte continua de onde parou ("fisica": {"continua": false} desliga);
  "quebrar": true | {"em": "+1", "pedacos": 12, "forca": 1} no objeto (vira pedaços que caem); receita "desmoronar" (muro/casa caindo com poeira).
- Limites: "fixo" é a caixa inteira do objeto (mesa = bloco até o tampo); pedaços não passam para a cena seguinte;
  a câmera enquadra o objeto onde o storyboard o pôs (enquadre a mesa ou quem fala). Na V5, caixa com caixa conta como bola.
Ex.: {"id":"bola","asset":"forma","params":{"tipo":"esfera","tamanho":[0.3,0.3,0.3]},"pos":[-2,0],"fisica":{"vel":[4,0,0]}}`.split('\n');
// V6: o texto mora aqui até entrar em docs/referencia.md (cresce a cada recurso integrado)
secoes.v6 ||= `V6 — use "versao": 6 (V1–V5 continuam iguais; tudo da V5 vale na V6).
- Automático: vento com rajadas pelo clima (calmo → tempestade), plantas em bosques e clareiras, grama mais densa perto da câmera.
- Automático: vidro de prédios e janelas reflete o céu; à noite postes, faróis e holofotes ganham cone de luz e mancha clara no chão.
- Rebobinar (virada erro → nova tentativa): "efeitos": [{"tipo": "rebobinar", "de": "-2", "velocidade": 3}] na cena do erro:
  tudo volta no tempo (gente, objetos, física, câmera) em preto e branco, com listras de fita, ◀◀ e som de fita.
- Chão em corte (mostra o que está embaixo da terra: canos, estacas, porão, raízes):
  "ambiente": {"corte": true} ou {"corte": {"eixo": "z", "em": 2, "camadas": ["grama","terra","argila","areia","rocha"], "profundidade": 6}}
  eixo = lado da câmera que some (z, -z, x, -x); objetos enterrados ficam entre "em" e "em"+1 (na frente da face).
  Solos: grama, terra, argila, areia, rocha, brita, lama, concreto, asfalto, neve ou cor "#rrggbb" (1 a 8 camadas, 1 a 60 m).
- Buraco fundo (V6.1; cidade, bairro, obra...): "ambiente": {"buraco": {"x": 0, "z": -3, "largura": 8, "comprimento": 6, "profundidade": 15}}
  (ou true: 6×6 m, 8 m de fundo). Chão furado, paredes com as camadas de solo ("camadas" igual ao corte), fundo na rocha;
  rua, calçada e prédios que encostam no buraco somem ou são recortados; a vida não anda perto. Física cai até o fundo.
  1 a 200 m de lado, 1 a 60 m de fundo; com "corte" junto, vale o buraco.
- Fundo povoado: morros com casas, prédios ou pinheiros pelo cenário (padrão ligado); "ambiente": {"povoado": 0.5} ou false.
- Raios de sol em volta do sol (dia/tarde com sol visível; de dia use "sol": true); "ambiente": {"raios": false} desliga.
- Gente (automático): pé de apoio cravado no chão ao andar (sem patinar); pedestres da vida desviam uns dos outros.
- Física V6: pilha de caixas estável, "quebrar" em pedaços, personagem empurra, "continua" entre cenas (npm run ajuda -- fisica).
- Torcida: {"asset": "arquibancada", "params": {"torcedores": 600, "corA": "#d22", "corB": "#24c", "animacao": "pula|balanca|ola|parada", "comemora": "A|B|ambos"}}
  (até 2000 torcedores em 3 desenhos; "hz" menor ou "parada" deixa o render leve).
Ex.: "ambiente": {"fundo": "bairro", "corte": {"em": 2, "profundidade": 5}}`.split('\n');
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const ALIAS = { câmera: 'camera', cameras: 'camera', transição: 'transicoes', transicao: 'transicoes', particulas: 'fluxos', fluxo: 'fluxos', texto: 'textos', elemento: 'elementos', icone: 'icones', efeito: 'efeitos', fundo: 'ambiente', fundos: 'ambiente', clima: 'ambiente', musica: 'som', sons: 'som', receita: 'receitas', personagem: 'personagens', objeto: 'objetos', movimento: 'movimentos', escrita: 'escritas', paredes: 'escritas', parede: 'escritas', luz: 'luzes', legenda: 'legendas', credito: 'creditos', canal: 'creditos', comando: 'comandos', erro: 'tentativa_e_erro', estrutura: 'tentativa_e_erro', processo: 'processos', didatico: 'didaticos', corte: 'didaticos', montagem: 'didaticos', explodir: 'didaticos', rosto: 'didaticos', multidao: 'multidao', tempos: 'cena', tempo: 'cena',
  versao: 'v6', v6: 'v6', corte: 'v6', buraco: 'v6', cratera: 'v6', escavacao: 'v6', escavação: 'v6', cova: 'v6', solo: 'v6', subsolo: 'v6', povoado: 'v6', raios: 'v6', quebrar: 'fisica', desmoronar: 'fisica', pilha: 'fisica', empurrar: 'fisica', rebobinar: 'v6', rebobina: 'v6', voltar: 'v6', vidro: 'v6', reflexo: 'v6', cone: 'v6', rajada: 'v6', bosques: 'v6', v4: 'v4', v5: 'v5', novidades: 'v5', gerar: 'geradores', gerador: 'geradores', grade: 'geradores', membros: 'geradores', rotulo: 'rotulos', etiquetas: 'rotulos', etiqueta: 'rotulos', grupo: 'grupos', compactar: 'v5', diretor: 'diretor', direcao: 'diretor', detalhes: 'detalhe', detalhamento: 'detalhe', pessoa: 'pessoas', gente: 'pessoas', profissao: 'pessoas', profissoes: 'pessoas', roupas: 'pessoas', roupa: 'pessoas', acessorios: 'pessoas', pecas: 'pessoas',
  emocoes: 'emocao', expressao: 'emocao', expressoes: 'emocao', combinacao: 'combinacoes', animacoes: 'combinacoes', animacao: 'combinacoes', cenarios: 'cenarios_v5', cenario: 'cenarios_v5', variacao: 'cenarios_v4', perfil: 'desempenho', perfis: 'desempenho', celular: 'desempenho', memoria: 'desempenho', fps: 'desempenho', otimizacao: 'desempenho',
  dentro: 'por_dentro', pordentro: 'por_dentro', partes: 'por_dentro', funcionar: 'por_dentro', destacar: 'por_dentro', camadas: 'por_dentro', escala: 'por_dentro', comparar: 'por_dentro', passos: 'por_dentro', mergulho: 'por_dentro',
  inspecao: 'inspetor', conferir: 'inspetor', problemas: 'inspetor', defeitos: 'inspetor', suspeitos: 'inspetor',
  familia: 'familias', familias: 'familias', variantes: 'familias', elenco: 'elenco', personagens_fixos: 'elenco',
  animais: 'animais_grupo', bando: 'animais_grupo', rebanho: 'animais_grupo', grupo_animais: 'animais_grupo', animais_grupo: 'animais_grupo',
  cenarios_v5: 'cenarios_v5', interiores: 'cenarios_v5', interior_v5: 'cenarios_v5', profissoes_novas: 'pessoas', apontar: 'combinacoes', mexer: 'combinacoes', apresentador: 'combinacoes',
  queda: 'fisica', cair: 'fisica', quicar: 'fisica', rolar: 'fisica', colisao: 'fisica', empurrao: 'fisica', gravidade: 'fisica', fixo: 'fisica' };
const pedidos = process.argv.slice(2).map((a) => norm(a));
if (!pedidos.length) {
  console.log(`Tópicos: ${Object.keys(secoes).join(', ')}`);
  console.log('Uso: npm run ajuda -- <tópico> [outro]   (ex.: npm run ajuda -- camera efeitos)');
} else if (pedidos[0] === 'tudo') console.log(texto);
else {
  for (const p of pedidos) {
    const nome = Object.keys(secoes).find((s) => norm(s) === p) || ALIAS[p] || Object.keys(secoes).find((s) => norm(s).startsWith(p));
    if (!nome || !secoes[nome]) { console.log(`"${p}" não é um tópico. Tópicos: ${Object.keys(secoes).join(', ')}`); continue; }
    console.log(`## ${nome}\n${secoes[nome].join('\n').trim()}\n`);
  }
}
