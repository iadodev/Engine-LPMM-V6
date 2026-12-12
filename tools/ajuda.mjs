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
// V7: o texto mora aqui até entrar em docs/referencia.md
secoes.v7 ||= `V7 — use "versao": 7 (padrão do esboço; V1–V6 continuam iguais; tudo da V6 vale na V7).
- Objetos novos (servem em qualquer versão; anime com "etapa": [["+0", 0], ["+3", 1]]):
  agua_subindo (enchente, cômodo alagando, tanque enchendo; etapa = nível): {"asset": "agua_subindo", "params": {"largura": 6, "comprimento": 4, "altura": 1.2}}
    variantes enchente (marrom), aquario (vidro em volta), tanque, comodo; "bolhas": false tira as bolhas.
    Na V7, água sem tamanho (ou variante comodo) dentro de um cômodo enche o cômodo inteiro até o teto;
    câmera abaixo do nível fica submersa (tudo azul, ou marrom na enchente). Mascote nadando: reação "nadar" +
    "movimentos": [{"de": "+2", "ate": "fim", "para": [x, y, z], "clip": "swim", "vira": false}] (y sobe com a água).
  vidro_trincado (etapa = quanto trincou; "impacto": [x, y] a partir do centro do vidro); variantes janela, vitrine.
  choque_eletrico (raio azul piscando entre a origem e "comprimento" m no eixo X; etapa = força, 0 desliga); variantes amarelo, fraco.
  titulo_arco (título 3D amarelo em arco que entra letra por letra; etapa = letras): {"asset": "titulo_arco", "params": {"texto": "ENCANAMENTO"}}
    variantes verde (acerto), vermelho (erro), reto. Prefira poucas letras (até ~14).
- Água/gás num cano (V7): {"material": "agua", "dentro": "sifao"} corre pelos pontos do tubo "sifao", com gotas que cabem no
  cano, e o tubo vira corte transparente. Um fluxo com "caminho" igual aos pontos de um tubo/veia faz o mesmo sozinho
  ("noCano": false desliga); faísca num fio corre colada no fio.
- Cano de verdade (V7, sozinho): todo "tubo" vira um cano contínuo com curvas nos cantos, luvas e porcas (não mais
  trechos + esferas); água dentro ganha uma coluna de água e segue as curvas. "conexoes": false = fio/mangueira lisa;
  "modelo": "" volta ao tubo antigo. A casa_corte também ganha canos e fios contínuos.
- Deformar a própria malha de QUALQUER objeto (V7), na lista "deformar" do objeto:
  {"tipo": "torcer", "de": "+0.5", "ate": "+2.5", "graus": 180, "eixo": "y"} (espiral; quadrado/achatado torce mais visível)
  {"tipo": "esticar", "de": "+0.5", "ate": "+2", "fator": 2, "ancora": "base"|"centro"|"topo"} (afina ao crescer; "volume": false não afina)
  {"tipo": "quebrar", "em": "+1.2", "pedacos": 6, "forca": 1} (o objeto se parte, os pedaços voam e param no chão)
  {"tipo": "derreter", "de": "+0.5", "ate": "+3", "quanto": 0.7, "espalhar": 0.8} (topo desce, base escorre e espalha; quanto 0–0.95)
  {"tipo": "inflar", "de": "+0.5", "ate": "+2", "fator": 1.5, "arredondar": 0.35} (incha arredondado como balão, base no chão)
  {"tipo": "amassar", "de": "+1", "ate": "+1.3", "forca": 0.6} (achata de cima e fica com amassados; forca 0–0.9)
  {"tipo": "entortar", "de": "+0.5", "ate": "+2", "graus": 90, "lado": "x"} (dobra em arco a partir da base; graus negativos = outro lado)
- Rachadura em PNG colada na face (não atravessa a peça): "rachadura": {"lado": "frente", "ponto": [u, v], "tamanho": 1.5,
  "de": "+0.5", "ate": "+2"} cresce em 4 estágios; "imagem": "rachadura_teia" (impacto, vidro) ou um PNG seu da pasta do
  projeto ("imagem": "minha_trinca.png", branco/preto com fundo transparente); "cor" pinta a trinca. O vidro_trincado usa esses PNGs.
- Objeto que falta: crie em "objetosNovos" (peças) e use pelo id; o vídeo guarda na biblioteca (npm run ajuda -- biblioteca).
- Cenário sempre detalhado: "detalhe" padrão 1, mínimo 0.8; cada cômodo ganha os objetos dele (V7: abertos também, como praia, campo, cidade e obra).
- Cômodos novos (só "versao": 7): sala_de_jantar, home_office, consultorio_dentista, sala_de_jogos, quarto_casal, mercadinho
  ("ambiente": {"fundo": "sala_de_jogos"}). Móveis do cômodo ficam livres em cima; objetos altos encostam na parede, virados para dentro.
- Animações "situacoes" do mascote (V7): desentupir, tampar_nariz, espiar_dentro, carregar_balde, segurar_vazamento, tropecar,
  pular_susto, escovar_dentes, tacada_sinuca, jogar_fliperama ({"clip": "desentupir"}; segure "desentupidor", "escova" ou "taco").
- Biblioteca: 54 objetos prontos (cozinha, banheiro, sala, escritório, oficina, jardim, praia e 4 casas: casa_sobrado, casa_vila,
  kitnet, casas_geminadas), muitos com "variante" de cor e partes nomeadas: node tools/biblioteca.mjs lista.
- Raios de sol mais fortes à tarde (antes quase sumiam no brilho do céu).
- Perfil econômico: a arquibancada usa metade dos torcedores e atualiza a torcida menos vezes (render mais leve).
- Motor Rust também no Linux e no Mac (Vulkan/Metal; sem placa, usa o modo por software). COMPILAR-RUST.sh compila.
Ex.: {"id": "agua", "asset": "agua_subindo", "params": {"largura": 4, "comprimento": 3, "altura": 1}, "pos": [0, -1], "etapa": [["+0.5", 0], ["+4", 0.9]]}
- Câmera V7 (sozinha): no 9:16 o narrador fica grande (plano médio) ao lado do objeto principal, no ângulo que mostra os dois melhor
  ("anguloAuto": true numa câmera "enquadrar" faz o mesmo à mão). Câmera escrita por você continua valendo.
- Lugar real (sozinho): agua_subindo pequena vai para o banheiro; choque_eletrico e vidro_trincado para a sala de estar.
  Só troca cenário aberto (campo, cidade...); um "fundo" escolhido na cena fica; "lugar": false na cena desliga.
  Tomada, interruptor, quadro de luz, quadro e relógio de parede soltos no cômodo vão sozinhos para a parede do fundo.
- Reações do mascote à consequência (uma linha; vira clip + partículas + tremor + som + "tonto" depois):
  "personagens": [{"id": "guia", "acoes": [{"reacao": "choque", "em": "+1.2"}]}]
  reações: choque, afundar, cair, lancado, soterrado, escorregar, nadar ("dur", "depois": "scared" ou false, "tremor": false).
- Setas de força e pílulas (elementos): {"tipo": "forca", "forca": "peso|pressao|carga|empuxo|atrito|calor", "ancora": "id", "texto": "3 TONELADAS"}
  (peso verde ↓, pressão azul →, carga vermelha ↓, empuxo azul ↑, atrito laranja ←, calor vermelho ↑) · {"tipo": "rotulo", "texto": "220 VOLTS", "ancora": "id"}.
- "comente": "SIFÃO" na cena → painel amarelo COMENTE "SIFÃO" no topo ({"palavra": "SIFÃO", "sabia": true} → SABIA? COMENTE...).
- Legenda: o termo depois de "Esse é o / isso se chama / chamado / comente" fica amarelo sozinho ("legendas": {"chavesAuto": false} desliga).
- Roteiro rápido "corrente de erros": npm run esboco -- projects/<nome> --estrutura corrente_de_erros --comente PALAVRA
  (cada frase com "Mas…/lá se vai…" ganha uma reação do mascote; a última cena ganha o COMENTE). Voz: npm run voz -- gerar projects/<nome> --velocidade 1.2
  Bordão e tempos: docs/roteiro-viral.md, seção "Corrente de erros".`.split('\n');
// V7: objetos criados para um vídeo e guardados na biblioteca
secoes.biblioteca ||= `Objeto que a engine não tem (V7): crie no próprio storyboard, em peças (sem código), e use pelo id como asset.
Ao fazer o vídeo (npm run video), o objeto é guardado em assets/biblioteca/<id>.json e vira asset comum para os próximos vídeos
(node tools/biblioteca.mjs lista | guardar projects/<nome>). Antes, confira: npm run catalogo -- buscar <palavra>.
"objetosNovos": [{"id": "regador", "nome": "Regador", "categoria": "interior", "descricao": "Regador de plantas",
  "cores": {"principal": "#43a047"}, "variantes": {"azul": {"principal": "#1e88e5"}},
  "pecas": [
    {"forma": "cilindro", "raio": 0.12, "raioTopo": 0.1, "altura": 0.22, "cor": "$principal"},
    {"forma": "tubo", "pontos": [[0.1, 0.05, 0], [0.3, 0.25, 0]], "raio": 0.015, "cor": "$principal"},
    {"forma": "toro", "raio": 0.08, "espessura": 0.012, "arco": 180, "pos": [0, 0.22, 0], "cor": "#2e7d32", "nome": "alca"}]}]
Depois: {"id": "r1", "asset": "regador", "pos": [1, 0], "variante": "azul"} (anima, deforma e quebra como qualquer objeto).
Metros; y = 0 é o chão; a frente do objeto aponta para +Z. Formas (cada peça cresce a partir da base, em "pos"):
  caixa "tam": [l, a, p] ("arredondar") · cilindro "raio", "raioTopo", "altura", "lados" · cone "raio", "altura"
  esfera "raio" ("achatar": [sx, sy, sz]; centro em pos) · toro "raio", "espessura", "arco" (graus; de pé no plano XY; "giro": [90,0,0] deita)
  tubo "pontos": [[x,y,z]...], "raio" (cano/cabo contínuo) · placa "tam": [l, a] (espelho, tela, quadro)
Toda peça: "pos", "giro" [gx, gy, gz] em graus, "cor" ("#hex" ou "$principal"), "brilho" 0–2, "opacidade", "metal" 0–1,
"nome" (parte nomeada), "repetir": {"n": 4, "passo": [dx, dy, dz], "giro": graus em Y} (pés de mesa, raios de roda).
Capriche: 5 a 20 peças, cores reais, detalhes que dizem o que é (alça, tampa, rótulo). Até 80 peças.
Cenário sempre detalhado (V7): "detalhe" padrão 1 (mínimo 0.8); cada cômodo ganha os objetos dele (banheiro: cesto de roupa,
desentupidor, toalhas, papel; cozinha: vassoura, rodo, balde...), inclusive os da biblioteca.`.split('\n');
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const ALIAS = { câmera: 'camera', cameras: 'camera', transição: 'transicoes', transicao: 'transicoes', particulas: 'fluxos', fluxo: 'fluxos', texto: 'textos', elemento: 'elementos', icone: 'icones', efeito: 'efeitos', fundo: 'ambiente', fundos: 'ambiente', clima: 'ambiente', musica: 'som', sons: 'som', receita: 'receitas', personagem: 'personagens', objeto: 'objetos', movimento: 'movimentos', escrita: 'escritas', paredes: 'escritas', parede: 'escritas', luz: 'luzes', legenda: 'legendas', credito: 'creditos', canal: 'creditos', comando: 'comandos', erro: 'tentativa_e_erro', estrutura: 'tentativa_e_erro', processo: 'processos', didatico: 'didaticos', corte: 'didaticos', montagem: 'didaticos', explodir: 'didaticos', rosto: 'didaticos', multidao: 'multidao', tempos: 'cena', tempo: 'cena',
  versao: 'v7', v7: 'v7', agua: 'v7', enchente: 'v7', inundacao: 'v7', alagar: 'v7', trinca: 'v7', trincado: 'v7', choque: 'v7', faisca: 'v7', eletrico: 'v7', titulo3d: 'v7', arco: 'v7', torcer: 'v7', cano: 'v7', canos: 'v7', sifao: 'v7', tubo: 'v7', torcao: 'v7', esticar: 'v7', deformar: 'v7', rachadura: 'v7', rachaduras: 'v7', decalque: 'v7', png: 'v7', derreter: 'v7', derretendo: 'v7', inflar: 'v7', inchar: 'v7', amassar: 'v7', amassado: 'v7', entortar: 'v7', dobrar: 'v7', sinuca: 'v7', dentista: 'v7', mercadinho: 'v7', mercado: 'v7', comodos: 'v7', comodo: 'v7', situacoes: 'v7', desentupir: 'v7', casas: 'v7', sobrado: 'v7', kitnet: 'v7', detalhado: 'biblioteca', v6: 'v6', corte: 'v6', buraco: 'v6', cratera: 'v6', escavacao: 'v6', escavação: 'v6', cova: 'v6', solo: 'v6', subsolo: 'v6', povoado: 'v6', raios: 'v6', quebrar: 'fisica', desmoronar: 'fisica', pilha: 'fisica', empurrar: 'fisica', rebobinar: 'v6', rebobina: 'v6', voltar: 'v6', vidro: 'v6', reflexo: 'v6', cone: 'v6', rajada: 'v6', bosques: 'v6', v4: 'v4', v5: 'v5', novidades: 'v5', gerar: 'geradores', gerador: 'geradores', grade: 'geradores', membros: 'geradores', rotulo: 'rotulos', etiquetas: 'rotulos', etiqueta: 'rotulos', grupo: 'grupos', compactar: 'v5', diretor: 'diretor', direcao: 'diretor', detalhes: 'detalhe', detalhamento: 'detalhe', pessoa: 'pessoas', gente: 'pessoas', profissao: 'pessoas', profissoes: 'pessoas', roupas: 'pessoas', roupa: 'pessoas', acessorios: 'pessoas', pecas: 'pessoas',
  emocoes: 'emocao', expressao: 'emocao', expressoes: 'emocao', combinacao: 'combinacoes', animacoes: 'combinacoes', animacao: 'combinacoes', cenarios: 'cenarios_v5', cenario: 'cenarios_v5', variacao: 'cenarios_v4', perfil: 'desempenho', perfis: 'desempenho', celular: 'desempenho', memoria: 'desempenho', fps: 'desempenho', otimizacao: 'desempenho',
  dentro: 'por_dentro', pordentro: 'por_dentro', partes: 'por_dentro', funcionar: 'por_dentro', destacar: 'por_dentro', camadas: 'por_dentro', escala: 'por_dentro', comparar: 'por_dentro', passos: 'por_dentro', mergulho: 'por_dentro',
  inspecao: 'inspetor', conferir: 'inspetor', problemas: 'inspetor', defeitos: 'inspetor', suspeitos: 'inspetor',
  familia: 'familias', familias: 'familias', variantes: 'familias', elenco: 'elenco', personagens_fixos: 'elenco',
  animais: 'animais_grupo', bando: 'animais_grupo', rebanho: 'animais_grupo', grupo_animais: 'animais_grupo', animais_grupo: 'animais_grupo',
  cenarios_v5: 'cenarios_v5', interiores: 'cenarios_v5', interior_v5: 'cenarios_v5', profissoes_novas: 'pessoas', apontar: 'combinacoes', mexer: 'combinacoes', apresentador: 'combinacoes',
  objetosnovos: 'biblioteca', objetonovo: 'biblioteca', novos: 'biblioteca', criar: 'biblioteca', criar_objeto: 'biblioteca',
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
