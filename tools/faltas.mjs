// catalog/faltas.json: substantivos citados nas narrações reais sem asset nem receita (V5, etapa 6).
//   node tools/faltas.mjs [--min 2]   → lê projects/*/narracao.txt (ignora projects/_*) e grava catalog/faltas.json
// Heurística local (sem IA): palavras de conteúdo fora do vocabulário conhecido (ids/rótulos de assets,
// personagens, cenários, receitas e sinônimos do diretor), sem palavras funcionais nem verbos/adjetivos comuns.
// É uma lista de candidatos para priorizar assets novos — confira antes de criar.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SCENERY, PRESETS, CLIPS } from '../assets/index.js';
import { RECEITAS } from '../engine/receitas.js';
import { FUNDOS_NOMES } from '../engine/fundos.js';
import { SINONIMOS } from '../engine/diretor.js';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const iMin = process.argv.indexOf('--min');
const min = iMin >= 0 ? Math.max(1, Number(process.argv[iMin + 1]) || 1) : 1;
const sem = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const singular = (w) => (w.endsWith('oes') ? `${w.slice(0, -3)}ao` : w.endsWith('aes') ? `${w.slice(0, -3)}ao` : w.endsWith('s') && w.length > 3 ? w.slice(0, -1) : w);
const tokens = (s) => sem(s).split(/[^a-z]+/).filter((w) => w.length >= 3);

const conhecidos = new Set();
const conhecer = (s) => { for (const w of tokens(String(s).replace(/_/g, ' '))) { conhecidos.add(w); conhecidos.add(singular(w)); } };
for (const [id, d] of Object.entries(SCENERY)) { conhecer(id); conhecer(d.label || ''); }
for (const id of [...Object.keys(PRESETS), ...Object.keys(CLIPS), ...Object.keys(RECEITAS), ...FUNDOS_NOMES, ...Object.keys(SINONIMOS)]) conhecer(id);

// palavras funcionais, verbos e adjetivos frequentes em narração (não são candidatos a asset)
const IGNORAR = new Set(('mostram usam fazem dizem falam contam apresentam comecam terminam acabam continuam mudam viram voltam chegam saem entram sobem descem caem abrem fecham ligam pegam colocam tiram deixam ajudam precisam querem podem devem sabem conhecem entendem aprendem ensinam servem criam produzem geram transformam aumentam diminuem crescem enchem passam atravessam andam correm param esperam olham veem ouvem sentem tocam seguram empurram puxam giram rodam quebram consertam limpam lavam secam molham esquentam esfriam fervem congelam derretem queimam acendem apagam brilham piscam cantam dancam pulam nadam voam flutuam afundam misturam separam juntam dividem somam medem pesam calculam comparam escolhem decidem tentam conseguem perdem ganham acham encontram procuram buscam guardam escondem a o e de do da dos das em no na nos nas por pelo pela pelos pelas para com sem que se como mais mas ao aos um uma uns umas esse essa isso este esta isto aquele aquela aquilo ele ela eles elas voce voces eu nos meu minha seu sua nosso nossa ja nao sim tambem muito muita muitos muitas pouco pouca todo toda todos todas outro outra outros outras mesmo mesma quando onde quem qual quais porque porem entao assim aqui ali la agora depois antes hoje sempre nunca ainda so apenas ate desde entre sobre sob apos durante cada qualquer algum alguma nenhum nenhuma dois duas tres primeiro primeira segundo vez vezes dia dias ano anos coisa coisas jeito forma parte lado dentro fora cima baixo frente tras perto longe esquerda direita meio inicio fim comeco final verdade mentira exemplo pergunta resposta historia video canal mundo gente pessoa pessoas homem mulher crianca tempo hora minuto segundo momento lugar casa casas rua ruas cidade brasil portugues palavra palavras numero numeros quantidade tamanho altura largura comprimento peso cor cores nome nomes tipo tipos grupo grupos lista ponto pontos linha linhas area areas nivel niveis caso casos problema problemas solucao ideia ideias erro erros acerto acertos certo certa errado errada bom boa ruim melhor pior maior menor grande pequeno pequeno nova novo velha velho alta alto baixa baixo longa longo curta curto cheia cheio vazia vazio aberta aberto fechada fechado quente frio fria molhado seco seca limpo limpa sujo suja forte fraca fraco leve pesado rapido rapida devagar facil dificil simples complicado importante possivel impossivel necessario diferente igual parecido comum especial normal geral total metade dobro triplo quase cerca aproximadamente exatamente realmente basicamente simplesmente geralmente normalmente finalmente primeiramente olha olhe veja repare observe imagine imagina pensa pense explica explicar funciona funcionar acontece acontecer parece parecer fica ficar vai vao vem faz fazer feito diz dizer fala falar conta contar mostra mostrar apresenta apresentar comeca comecar termina terminar acaba acabar continua continuar muda mudar vira virar volta voltar chega chegar sai sair entra entrar sobe subir desce descer cai cair levanta levantar abaixa abaixar abre abrir fecha fechar liga ligar desliga desligar pega pegar solta soltar coloca colocar tira tirar poe por deixa deixar ajuda ajudar precisa precisar quer querer pode podem deve devem sabe saber conhece conhecer entende entender aprende aprender ensina ensinar usa usar serve servir cria criar produz produzir gera gerar transforma transformar aumenta aumentar diminui diminuir cresce crescer enche encher esvazia esvaziar passa passar atravessa atravessar anda andar corre correr para parar espera esperar olha olhar ve ver ouve ouvir escuta escutar sente sentir cheira cheirar toca tocar segura segurar empurra empurrar puxa puxar gira girar roda rodar balanca balancar treme tremer quebra quebrar conserta consertar arruma arrumar limpa limpar lava lavar seca secar molha molhar esquenta esquentar esfria esfriar ferve ferver congela congelar derrete derreter queima queimar acende acender apaga apagar brilha brilhar pisca piscar soa soar toca tocar canta cantar danca dancar pula pular nada nadar voa voar flutua flutuar afunda afundar boia boiar mistura misturar separa separar junta juntar divide dividir soma somar multiplica multiplicar mede medir pesa pesar conta contar calcula calcular compara comparar escolhe escolher decide decidir tenta tentar consegue conseguir perde perder ganha ganhar acha achar encontra encontrar procura procurar busca buscar guarda guardar esconde esconder mostra mostrar').split(/\s+/).map(sem));

const pastaProjetos = path.join(raiz, 'projects');
const fontes = [];
if (fs.existsSync(pastaProjetos)) {
  for (const d of fs.readdirSync(pastaProjetos, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (!d.isDirectory() || d.name.startsWith('_')) continue;
    const arq = path.join(pastaProjetos, d.name, 'narracao.txt');
    if (fs.existsSync(arq)) fontes.push({ projeto: d.name, arquivo: `projects/${d.name}/narracao.txt`, texto: fs.readFileSync(arq, 'utf8') });
  }
}

const contagem = new Map();
for (const f of fontes) {
  for (const bruto of tokens(f.texto)) {
    const termo = singular(bruto);
    if (termo.length < 3 || IGNORAR.has(bruto) || IGNORAR.has(termo) || conhecidos.has(bruto) || conhecidos.has(termo)) continue;
    if (/(ando|endo|indo|ado|ada|ados|adas|ido|ida|idos|idas|ava|avam|aria|ariam|asse|assem|aste|astes|amos|aram|eram|iram|ou|eu|iu|ei|ai|ais|eis|mente)$/.test(bruto) && !/(cidade|idade|dade|mente)$/.test(termo)) continue;
    const e = contagem.get(termo) || { termo, contagem: 0, projetos: new Set() };
    e.contagem++; e.projetos.add(f.projeto);
    contagem.set(termo, e);
  }
}
const faltas = [...contagem.values()]
  .filter((e) => e.contagem >= min)
  .sort((a, b) => b.contagem - a.contagem || a.termo.localeCompare(b.termo))
  .map((e) => ({ termo: e.termo, contagem: e.contagem, projetos: [...e.projetos].sort() }));
const saida = {
  geradoDe: 'projects/*/narracao.txt',
  fontes: fontes.map((f) => f.arquivo),
  aviso: fontes.length ? 'Candidatos por heurística local; confira se cada termo é mesmo um substantivo sem asset/receita.' : 'Nenhuma narração real encontrada (projects/ ausente ou sem narracao.txt); rode de novo na pasta original do kit.',
  faltas,
};
fs.writeFileSync(path.join(raiz, 'catalog', 'faltas.json'), `${JSON.stringify(saida, null, 1)}\n`);
console.log(`faltas: ${fontes.length} narração(ões), ${faltas.length} candidato(s) → catalog/faltas.json`);
for (const f of faltas.slice(0, 20)) console.log(`  ${f.termo}: ${f.contagem}× (${f.projetos.join(', ')})`);
