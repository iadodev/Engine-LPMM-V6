// Inteligência visual (V3): lê o texto da cena (fala, nota, textos) e escolhe o cenário, o horário e,
// se a cena estiver vazia, um protagonista coerente. Ex.: "um agricultor trabalhando na fazenda" →
// fundo fazenda (com plantações, animais e construções rurais) + agricultor cavando.
// Só preenche o que o storyboard NÃO definiu: o que foi escrito à mão sempre vence.

const sem = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export const REGRAS_CENARIO = [
  ['cidade', ['cidade', 'rua', 'ruas', 'avenida', 'bairro', 'transito', 'calcada', 'semaforo', 'predios', 'urbano', 'urbana', 'metropole', 'esquina', 'onibus', 'pedestre', 'pedestres', 'faixa de pedestre', 'centro da cidade']],
  ['fazenda', ['fazenda', 'agricultor', 'agricultora', 'plantacao', 'roca', 'sitio', 'pasto', 'gado', 'colheita', 'lavoura', 'celeiro', 'rural', 'campo', 'vaca', 'vacas', 'galinha', 'trator', 'agricultura', 'fazendeiro']],
  ['apartamento', ['apartamento', 'sala de estar', 'casa por dentro', 'dentro de casa', 'em casa', 'familia', 'moradia', 'sofa']],
  ['espaco', ['espaco', 'planeta', 'planetas', 'galaxia', 'galaxias', 'estrelas', 'orbita', 'astronauta', 'universo', 'sistema solar', 'cometa', 'asteroide', 'via lactea', 'satelite', 'nebulosa']],
  ['laboratorio', ['laboratorio', 'cientista', 'cientistas', 'experimento', 'microscopio', 'pesquisa', 'quimica', 'reagente', 'tubo de ensaio']],
  ['sala_de_aula', ['escola', 'sala de aula', 'aula', 'professor', 'professora', 'aluno', 'alunos', 'estudante', 'estudantes', 'lousa', 'recreio', 'prova', 'colegio']],
  ['floresta', ['floresta', 'mata', 'bosque', 'trilha', 'arvores', 'animais selvagens', 'veado', 'coelho', 'raposa']],
  ['selva', ['selva', 'amazonia', 'tropical', 'macaco', 'macacos']],
  ['praia', ['praia', 'litoral', 'areia', 'ondas', 'beira-mar', 'beira mar', 'gaivota', 'coqueiro']],
  ['parque', ['parque', 'praca', 'passear com o cachorro', 'passeio', 'cachorro', 'playground', 'correr', 'caminhada']],
  ['obra', ['obra', 'construcao', 'construir', 'pedreiro', 'tijolo', 'tijolos', 'cimento', 'guindaste', 'escavadeira', 'concreto', 'canteiro de obras']],
  ['hospital', ['hospital', 'medico', 'medica', 'enfermeira', 'enfermeiro', 'paciente', 'pacientes', 'cirurgia', 'pronto-socorro', 'uti', 'internado']],
  ['supermercado', ['supermercado', 'mercado', 'compras', 'prateleira', 'carrinho de compras', 'caixa do mercado', 'produtos']],
  ['escritorio', ['escritorio', 'empresa', 'reuniao', 'funcionarios', 'home office', 'planilha', 'computadores', 'trabalhar no computador']],
  ['restaurante', ['restaurante', 'garcom', 'jantar fora', 'lanchonete', 'cardapio', 'almoco fora']],
  ['fabrica', ['fabrica', 'industria', 'linha de producao', 'robo industrial', 'esteira', 'operario', 'operarios']],
  ['cozinha', ['cozinha', 'cozinhar', 'fogao', 'receita', 'panela', 'geladeira']],
  ['banheiro', ['banheiro', 'banho', 'chuveiro', 'escovar os dentes', 'vaso sanitario', 'descarga']],
  ['quarto', ['quarto', 'dormir', 'cama', 'sono', 'acordar']],
  ['recepcao', ['recepcao', 'predio comercial', 'elevador', 'portaria', 'lobby']],
  ['fundo_do_mar', ['fundo do mar', 'peixes', 'recife', 'coral', 'corais', 'baleia', 'tubarao', 'oceano']],
  ['deserto', ['deserto', 'cacto', 'cactos', 'dunas', 'seca']],
  ['polar', ['polo norte', 'polo sul', 'antartida', 'artico', 'pinguim', 'pinguins', 'iceberg', 'geleira']],
  ['montanhas', ['montanha', 'montanhas', 'serra', 'escalada', 'pico']],
];
// V4: cenários novos (só valem em storyboards "versao": 4; entram antes das regras da V3)
export const REGRAS_CENARIO_V4 = [
  ['aeroporto', ['aeroporto', 'aviao', 'avioes', 'voo', 'voar de aviao', 'decolar', 'decolagem', 'pousar', 'pouso', 'pista de pouso', 'embarque', 'piloto', 'comissaria']],
  ['estacao_trem', ['estacao', 'estacao de trem', 'trem', 'trens', 'ferrovia', 'trilho', 'trilhos', 'plataforma', 'vagao', 'vagoes']],
  ['porto', ['porto', 'navio', 'navios', 'conteiner', 'conteineres', 'cais', 'exportacao', 'importacao', 'navio cargueiro']],
  ['plantacao', ['plantacao', 'lavoura', 'safra', 'milharal', 'canavial', 'cafezal', 'soja', 'trigo', 'agronegocio', 'irrigacao']],
  ['savana', ['savana', 'africa', 'safari', 'zebra', 'zebras', 'girafa', 'girafas', 'leao', 'leoes', 'elefante', 'elefantes', 'rinoceronte']],
  ['floresta_temperada', ['floresta temperada', 'outono', 'folhas caindo', 'bordo', 'canada', 'alce', 'alces', 'pinheiral']],
  ['fundo_rio', ['fundo do rio', 'agua doce', 'piranha', 'lambari', 'peixes de rio', 'leito do rio']],
  ['comunidade', ['favela', 'comunidade', 'morro', 'periferia', 'laje']],
  ['bairro', ['bairro', 'vizinho', 'vizinhos', 'vizinhanca', 'quintal', 'condominio', 'rua de casas', 'rua residencial']],
  ['centro', ['centro da cidade', 'arranha-ceu', 'arranha-ceus', 'arranha ceu', 'metropole', 'predios altos', 'centro financeiro']],
  ['rua_comercial', ['lojas', 'comercio', 'vitrine', 'vitrines', 'centro comercial', 'rua de comercio', 'liquidacao']],
  ['shopping', ['shopping', 'praca de alimentacao', 'escada rolante', 'loja do shopping']],
  ['escola', ['recreio', 'patio da escola', 'quadra da escola', 'educacao fisica', 'intervalo', 'portao da escola']],
  ['universidade', ['universidade', 'faculdade', 'campus', 'vestibular', 'universitario', 'universitaria']],
  ['biblioteca', ['biblioteca', 'livros', 'leitura', 'estante', 'bibliotecaria']],
  ['estacao_espacial', ['estacao espacial', 'gravidade zero', 'microgravidade', 'em orbita', 'iss']],
  ['auditorio', ['palestra', 'auditorio', 'seminario', 'congresso', 'plateia']],
];
// V5: interiores novos (só em "versao": 5; entram antes das regras antigas)
export const REGRAS_CENARIO_V5 = [
  ['sala_de_estar', ['sala de estar', 'sofa da sala', 'televisao da sala', 'sala da casa']],
  ['consultorio', ['consultorio', 'consulta medica', 'exame medico', 'receita medica']],
  ['farmacia', ['farmacia', 'remedio', 'remedios', 'farmaceutico', 'farmaceutica']],
  ['padaria', ['padaria', 'padeiro', 'padeira', 'pao frances', 'forno da padaria']],
  ['academia', ['academia', 'musculacao', 'treino', 'esteira da academia', 'levantar peso']],
  ['salao_beleza', ['salao de beleza', 'cabeleireiro', 'cabeleireira', 'corte de cabelo', 'manicure']],
  ['oficina', ['oficina', 'mecanico', 'mecanica', 'consertar o carro', 'troca de oleo']],
  ['garagem', ['garagem', 'carro na garagem', 'portao da garagem']],
  ['lavanderia', ['lavanderia', 'maquina de lavar', 'lavar roupa', 'roupa suja']],
  ['quarto_crianca', ['quarto da crianca', 'quarto do bebe', 'berco', 'brinquedos no quarto']],
  ['estudio', ['estudio', 'gravar video', 'gravacao', 'camera do estudio', 'podcast']],
  ['museu', ['museu', 'exposicao', 'obra de arte', 'quadros do museu']],
  ['cinema', ['cinema', 'filme no cinema', 'pipoca do cinema', 'tela do cinema']],
  ['loja_roupas', ['loja de roupas', 'provador', 'roupas na loja', 'vitrine de roupas']],
];
export const REGRAS_HORARIO = [
  ['noite', ['noite', 'a noite', 'madrugada', 'escuro', 'lua cheia', 'anoitecer']],
  ['tarde', ['por do sol', 'entardecer', 'fim de tarde']],
  ['amanhecer', ['amanhecer', 'nascer do sol', 'de manha cedo', 'alvorada']],
];
// protagonista automático quando a cena não tem ninguém
const ATORES = [
  [['agricultor', 'agricultora', 'fazendeiro'], { preset: 'agricultor', acoes: [{ clip: 'dig' }], overrides: { held: { R: 'shovel' } } }],
  [['cientista', 'cientistas', 'pesquisador'], { preset: 'cientista', acoes: [{ clip: 'read_clipboard' }] }],
  [['professor', 'professora'], { preset: 'professora', acoes: [{ clip: 'present' }] }],
  [['medico', 'medica'], { preset: 'medica', acoes: [{ clip: 'read_clipboard' }] }],
  [['astronauta'], { preset: 'astronauta', acoes: [{ clip: 'wave' }] }],
  [['pedreiro', 'construtor'], { preset: 'construtor', acoes: [{ clip: 'hammer' }], overrides: { held: { R: 'hammer' } } }],
  [['cozinheiro', 'cozinheira'], { preset: 'cozinheira', acoes: [{ clip: 'stir' }] }],
  [['crianca', 'criancas'], { preset: 'crianca', acoes: [{ clip: 'play' }] }],
  [['pessoa caminhando', 'caminhando', 'andando', 'passeando'], { preset: 'mulher', anda: true }],
];
// V4: mais profissões e pessoas (entram antes da lista da V3)
const ATORES_V4 = [
  [['piloto', 'comissaria', 'aeromoca'], { preset: 'comissaria', acoes: [{ clip: 'wave' }] }],
  [['bombeiro', 'bombeira', 'incendio'], { preset: 'bombeira', acoes: [{ clip: 'spray_water' }], overrides: { held: { R: 'mangueira' } } }],
  [['policial', 'policia'], { preset: 'policial_feminina', acoes: [{ clip: 'hands_hips' }] }],
  [['guarda de transito', 'agente de transito'], { preset: 'guarda_transito', acoes: [{ clip: 'direct_traffic' }] }],
  [['entregador', 'entrega', 'delivery'], { preset: 'entregador_moto', acoes: [{ clip: 'give' }] }],
  [['turista', 'turistas', 'viagem', 'ferias'], { preset: 'turista', acoes: [{ clip: 'photo' }] }],
  [['atleta', 'corredor', 'corrida', 'maratona'], { preset: 'corredora', anda: true, clip: 'jog' }],
  [['jogador', 'futebol'], { preset: 'jogador_futebol', acoes: [{ clip: 'kick_ball' }] }],
  [['mecanico', 'mecanica', 'oficina', 'motor'], { preset: 'mecanica', acoes: [{ clip: 'repair' }] }],
  [['enfermeira', 'enfermeiro', 'vacina'], { preset: 'enfermeira_vacina', acoes: [{ clip: 'examine' }] }],
  [['dentista', 'dente', 'dentes'], { preset: 'dentista', acoes: [{ clip: 'inspect' }] }],
  [['engenheiro', 'engenheira'], { preset: 'engenheiro_obra', acoes: [{ clip: 'measure' }] }],
  [['programador', 'programadora', 'codigo', 'aplicativo'], { preset: 'programador', acoes: [{ clip: 'type_stand' }] }],
  [['padeiro', 'padaria', 'pao'], { preset: 'padeiro', acoes: [{ clip: 'present' }] }],
  [['feirante', 'feira'], { preset: 'feirante', acoes: [{ clip: 'present' }] }],
  [['caixa do mercado', 'operadora de caixa'], { preset: 'caixa_mercado', acoes: [{ clip: 'scan_items' }] }],
  [['jardineiro', 'jardim'], { preset: 'jardineiro', acoes: [{ clip: 'spray_water' }] }],
  [['estudante', 'estudar', 'prova'], { preset: 'adolescente_estudo', acoes: [{ clip: 'read_book' }] }],
  [['vovo', 'vovô', 'avo', 'idoso', 'idosa'], { preset: 'avo_boina', acoes: [{ clip: 'talk' }] }],
  [['bebe', 'recem-nascido'], { preset: 'bebe_menina', acoes: [{ clip: 'idle' }] }],
];
const ATORES_V5 = [
  [['carteiro', 'correios', 'entrega de carta'], { preset: 'carteiro_homem', acoes: [{ clip: 'give' }] }],
  [['frentista', 'posto de gasolina'], { preset: 'frentista_mulher', acoes: [{ clip: 'spray_water' }] }],
  [['vigilante', 'seguranca do predio'], { preset: 'vigilante_homem', acoes: [{ clip: 'hands_hips' }] }],
  [['cabeleireiro', 'cabeleireira', 'salao de beleza'], { preset: 'cabeleireiro_mulher', acoes: [{ clip: 'present' }] }],
  [['farmaceutico', 'farmaceutica', 'farmacia'], { preset: 'farmaceutico_mulher', acoes: [{ clip: 'present' }] }],
  [['motoboy', 'entrega rapida'], { preset: 'motoboy_homem', acoes: [{ clip: 'give' }] }],
  [['jornalista', 'noticia', 'entrevista'], { preset: 'jornalista_mulher', acoes: [{ clip: 'talk' }] }],
  [['streamer', 'jogando online'], { preset: 'streamer_homem', acoes: [{ clip: 'sit_type' }] }],
];
const PLANETAS = ['terra', 'marte', 'jupiter', 'saturno', 'venus', 'mercurio', 'urano', 'netuno', 'lua'];

function pontuar(texto, palavras) {
  let n = 0;
  for (const p of palavras) {
    const re = new RegExp(`(^|[^a-z])${p.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')}([^a-z]|$)`, 'g');
    n += (texto.match(re) || []).length * (p.includes(' ') ? 2 : 1);
  }
  return n;
}
export function inferirCenario(texto, { v4 = false, v5 = false } = {}) {
  const t = sem(texto);
  let melhor = null; let nota = 0;
  for (const [fundo, palavras] of v5 ? [...REGRAS_CENARIO_V5, ...REGRAS_CENARIO_V4, ...REGRAS_CENARIO] : v4 ? [...REGRAS_CENARIO_V4, ...REGRAS_CENARIO] : REGRAS_CENARIO) { const n = pontuar(t, palavras); if (n > nota) { nota = n; melhor = fundo; } }
  let horario = null;
  for (const [h, palavras] of REGRAS_HORARIO) if (pontuar(t, palavras)) { horario = h; break; }
  return { fundo: melhor, nota, horario };
}

// aplica nas cenas (chamado pelo preparador do storyboard, versão 3)
export function aplicarContexto(sb, textoDaCena) {
  const v4 = sb.versao >= 4;
  const v5 = sb.versao >= 5;
  const relatorio = [];
  const fundoFixo = sb.ambiente?.fundo;
  let anterior = null;
  sb.cenas.forEach((c, i) => {
    const texto = textoDaCena(c);
    const r = inferirCenario(texto, { v4, v5 });
    const temFundo = c.ambiente?.fundo || (c.receitas || []).length;
    if (!temFundo && (!fundoFixo || sb.contexto === 'forte')) {
      const fundo = r.fundo || anterior;
      if (fundo) { c.ambiente = { ...(c.ambiente || {}), fundo }; relatorio.push(`cena ${i + 1}: ${fundo}${r.fundo ? '' : ' (continua)'}`); }
    }
    if (r.horario && !c.ambiente?.horario && !sb.ambiente?.horario && !sb.ambiente?.ciclo) c.ambiente = { ...(c.ambiente || {}), horario: r.horario };
    anterior = c.ambiente?.fundo || anterior;
    // cena vazia: põe um protagonista coerente com o texto
    const semMundo = c.mundo === false || !((sb.mundo?.personagens || []).length || (sb.mundo?.objetos || []).length);
    const vazia = !(c.objetos || []).length && !(c.personagens || []).length && !(c.receitas || []).length && semMundo;
    if (vazia || (c.autoAtor && !(c.personagens || []).length)) {
      const t = sem(texto);
      for (const [palavras, ator] of v5 ? [...ATORES_V5, ...ATORES_V4, ...ATORES] : v4 ? [...ATORES_V4, ...ATORES] : ATORES) {
        if (!palavras.some((p) => t.includes(p))) continue;
        const p = { id: 'auto_ator', preset: ator.preset, pos: [0, 0], acoes: ator.acoes || [{ clip: 'walk' }], ...(ator.overrides ? { overrides: ator.overrides } : {}) };
        if (ator.anda) { p.pos = [-3, 0.5]; p.giro = 90; p.movimentos = [{ para: [3, 0.5], ...(ator.clip ? { clip: ator.clip } : {}) }]; p.acoes = [{ clip: ator.clip || 'walk' }]; }
        c.personagens = [p];
        break;
      }
      const planeta = PLANETAS.find((n) => t.includes(n === 'terra' ? 'planeta terra' : n));
      if (planeta && c.ambiente?.fundo === 'espaco' && !(c.objetos || []).length) c.objetos = [{ id: 'auto_planeta', asset: 'planeta', params: { nome: planeta, tamanho: 4, altura: 2.5 } }];
    }
  });
  return relatorio;
}
