// Central da voz do pack. Uso: node tools/voz.mjs <comando>
//
//   diagnostico [--json]          vê se o computador roda a voz grátis e o que falta
//   instalar [--forcar]           instala a voz GRÁTIS (Kokoro + Whisper) em .voz/ — pede ~0,5 GB de download
//   configurar-paga [--voz ID]    usa o ElevenLabs (a chave fica no .env como ELEVENLABS_API_KEY)
//   vozes                         lista as vozes da sua conta ElevenLabs
//   gerar projects/<nome>         gera a narração + tempos por palavra do projeto
//                                 [--provedor kokoro|elevenlabs|rvc] [--voz ID] [--velocidade 1.0] [--modelo <voz personalizada>]
//   importar projects/<nome> <audio>   usa um áudio já gravado como narração (converte para narracao.wav e marca
//                                 o tempo das palavras: Whisper, se a voz grátis estiver instalada; senão, estimado)
//   testar                        gera uma frase curta com a voz configurada
//   status                        mostra a configuração atual
//
// Voz personalizada (RVC/Applio, local, CPU) — só com voz própria ou autorizada:
//   rvc instalar                  instala o Applio + PyTorch CPU + modelos base em .voz/ (~2 GB)
//   rvc importar <audio> --nome <voz> --autorizo   guarda o áudio de demonstração (2–10 min de fala limpa);
//                                 importar de novo na mesma voz ACRESCENTA o áudio (--substituir recomeça)
//   rvc treinar <voz> [--epocas 60] [--do-zero]   treina na CPU (horas; salva a cada 10 épocas; continua de onde parou)
//   rvc extrair <voz>             aproveita o treino interrompido (gera o modelo do último ponto salvo)
//   rvc converter <entrada.wav> <saida.wav> --nome <voz> [--tom auto|N] [--animacao 1]
//   rvc perfil <voz>              mede o tom médio e a entonação da voz original (feito sozinho no treino)
//   rvc lista · rvc apagar <voz>  (apaga o modelo E o áudio importado)
//   configurar-rvc --modelo <voz> [--voz-base pm_alex] [--tom auto|N] [--animacao 1]   narrações passam a sair na voz personalizada
//                                 tom auto = altura da voz original · animacao 0 = voz base, 1 = entonação da voz original (até 1.5)
//   servidor [--porta 8787]       liga o app do celular (mesma rede Wi-Fi) — veja docs/voz-personalizada.md
//   celular                       baixa a voz que roda DENTRO do celular (Piper pt-BR, ~63 MB) para o notebook repassar

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { diagnosticar, relatorio } from './voz/diagnostico.mjs';
import { instalarVozGratis } from './voz/instalar.mjs';
import { listarVozes } from './voz/elevenlabs.mjs';
import { gerarNarracao, lerEnv, lerConfigVoz } from './voz/gerar.mjs';
import { instalarApplio, importarAudio, treinarVoz, extrairVoz, converterVoz, perfilVoz, listarVozes as listarVozesRvc, apagarVoz } from './voz/rvc.mjs';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [cmd, ...resto] = process.argv.slice(2);
const flag = (n) => resto.includes(`--${n}`);
const valor = (n) => { const i = resto.indexOf(`--${n}`); return i >= 0 ? resto[i + 1] : undefined; };
lerEnv(raiz);

function salvarConfig(mudar) {
  const arq = path.join(raiz, 'config', 'voz.json');
  fs.mkdirSync(path.dirname(arq), { recursive: true });
  const cfg = mudar(lerConfigVoz(raiz));
  fs.writeFileSync(arq, JSON.stringify(cfg, null, 2) + '\n');
  return cfg;
}

try {
  switch (cmd) {
    case 'diagnostico': {
      const d = diagnosticar(raiz);
      console.log(flag('json') ? JSON.stringify(d, null, 2) : relatorio(d));
      break;
    }
    case 'instalar':
      await instalarVozGratis(raiz, { forcar: flag('forcar') });
      break;
    case 'configurar-paga': {
      if (!process.env.ELEVENLABS_API_KEY) {
        console.error('Não achei ELEVENLABS_API_KEY. Copie .env.example para .env, cole a chave depois do "=" e rode de novo.');
        process.exit(1);
      }
      const voz = valor('voz');
      const cfg = salvarConfig((c) => ({ ...c, provedor: 'elevenlabs', elevenlabs: { ...c.elevenlabs, ...(voz ? { voiceId: voz } : {}) } }));
      console.log(`Voz paga (ElevenLabs) ativada.${cfg.elevenlabs?.voiceId ? ` Voz: ${cfg.elevenlabs.voiceId}.` : ' Falta escolher a voz: rode `node tools/voz.mjs vozes`.'}`);
      break;
    }
    case 'vozes': {
      const lista = await listarVozes(process.env.ELEVENLABS_API_KEY);
      for (const v of lista) console.log(`${v.id}  ${v.nome}  [${v.categoria}] ${v.idioma} ${v.descricao}`.trim());
      console.log(`\n${lista.length} voz(es). Para usar: node tools/voz.mjs configurar-paga --voz <id>`);
      break;
    }
    case 'gerar': {
      const comValor = ['voz', 'velocidade', 'provedor', 'modelo'];
      const projeto = resto.find((a, i) => !a.startsWith('--') && !comValor.includes(resto[i - 1]?.replace(/^--/, '')));
      if (!projeto) { console.error('Uso: node tools/voz.mjs gerar projects/<nome> [--provedor kokoro|elevenlabs] [--voz ID] [--velocidade 1.0]'); process.exit(1); }
      const r = await gerarNarracao(raiz, projeto.replace(/\\/g, '/'), {
        provedor: valor('provedor'), voz: valor('voz'), velocidade: valor('velocidade') ? Number(valor('velocidade')) : undefined,
        ...(valor('modelo') ? { modeloRvc: valor('modelo') } : {}),
      });
      console.log(JSON.stringify(r, null, 2));
      console.log(`\nPróximo passo: ajuste duracao e audio ("${r.audio}") no storyboard e alinhe as cenas com ${projeto}/frases.json.`);
      break;
    }
    case 'importar': {
      const [projeto, arquivo] = resto.filter((a) => !a.startsWith('--'));
      if (!projeto || !arquivo) { console.error('Uso: node tools/voz.mjs importar projects/<nome> <arquivo de áudio>'); process.exit(1); }
      const { importarNarracao } = await import('./voz/importar.mjs');
      const r = await importarNarracao(raiz, projeto.replace(/\\/g, '/'), path.resolve(arquivo));
      console.log(JSON.stringify(r, null, 2));
      if (r.tempos === 'estimados') console.log('\nAtenção: os tempos das palavras foram ESTIMADOS (pausas do áudio + tamanho das palavras). Para legendas exatas, instale a voz grátis (traz o Whisper) e importe de novo.');
      break;
    }
    case 'testar': {
      const pasta = path.join(raiz, 'projects', '_teste-voz');
      fs.mkdirSync(pasta, { recursive: true });
      fs.writeFileSync(path.join(pasta, 'narracao.txt'), 'Olá! Este é um teste de voz. Se você está me ouvindo, está tudo certo.\n');
      const r = await gerarNarracao(raiz, 'projects/_teste-voz', {});
      console.log(JSON.stringify(r, null, 2));
      console.log(`Ouça: projects/_teste-voz/${r.audio}`);
      break;
    }
    case 'rvc': {
      const [sub, ...args] = resto;
      const pos = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--') && !['--autorizo'].includes(args[i - 1])));
      if (sub === 'instalar') await instalarApplio(raiz, { forcar: flag('forcar') });
      else if (sub === 'importar') { const r = importarAudio(raiz, pos[0], valor('nome'), { autorizo: flag('autorizo'), quem: valor('quem') || '', substituir: flag('substituir') }); console.log(`Voz "${r.voz}" importada (${r.duracao} s; ${r.audios} áudio(s), ${r.total} s no total).${r.avisos.map((a) => `\n  aviso: ${a}`).join('')}\nPróximo: node tools/voz.mjs rvc treinar ${r.voz}`); }
      else if (sub === 'treinar') { const r = await treinarVoz(raiz, pos[0], { epocas: Number(valor('epocas')) || 60, doZero: flag('do-zero') }); console.log(`Voz pronta: ${r.modelo} (época ${r.epoca}). Use: node tools/voz.mjs configurar-rvc --modelo ${r.voz}`); }
      else if (sub === 'extrair') { const r = extrairVoz(raiz, pos[0]); console.log(`Modelo gerado: ${r.modelo} (época ${r.epoca}).`); }
      else if (sub === 'converter') { const r = converterVoz(raiz, pos[0], pos[1], { nome: valor('nome'), tom: valor('tom') ?? 'auto', animacao: valor('animacao') !== undefined ? Number(valor('animacao')) : 1 }); console.log(`Convertido em ${r.segundos} s → ${pos[1]} (processado neste computador; tom ${r.tom >= 0 ? '+' : ''}${r.tom} semitons, animação ${r.animacao}).`); }
      else if (sub === 'perfil') { const r = perfilVoz(raiz, pos[0], { refazer: true }); console.log(`Voz "${pos[0]}": tom médio ${r.f0Mediana} Hz; a entonação varia ${r.faixa} semitons (${r.segundosComTom} s de fala medidos).`); }
      else if (sub === 'lista') { const l = listarVozesRvc(raiz); console.log(l.length ? l.map((v) => `${v.voz}  ${v.pronta ? 'PRONTA' : v.etapa}  áudio ${v.duracaoAudio ?? '?'} s  época ${v.epoca}${v.autorizada ? '' : '  (sem autorização registrada!)'}`).join('\n') : 'Nenhuma voz personalizada ainda.'); }
      else if (sub === 'apagar') { apagarVoz(raiz, pos[0]); console.log(`Voz "${pos[0]}" apagada (modelo, treino e áudio importado).`); }
      else { console.error('Uso: node tools/voz.mjs rvc instalar|importar|treinar|extrair|converter|perfil|lista|apagar'); process.exit(1); }
      break;
    }
    case 'configurar-rvc': {
      const modelo = valor('modelo');
      if (!modelo) { console.error('Uso: node tools/voz.mjs configurar-rvc --modelo <voz> [--voz-base pm_alex] [--tom auto|N] [--animacao 1]'); process.exit(1); }
      const tomV = valor('tom'); const animV = valor('animacao');
      const cfg = salvarConfig((c) => ({ ...c, provedor: 'rvc', rvc: { ...(c.rvc || {}), modelo, base: valor('base') || c.rvc?.base || 'kokoro', vozBase: valor('voz-base') || c.rvc?.vozBase || 'pm_alex', tom: tomV !== undefined ? (tomV === 'auto' ? 'auto' : Number(tomV) || 0) : (c.rvc?.tom === undefined || c.rvc?.tom === 0 ? 'auto' : c.rvc.tom), tomManual: tomV !== undefined ? tomV !== 'auto' : !!c.rvc?.tomManual, animacao: animV !== undefined ? Math.max(0, Math.min(1.5, Number(animV))) : (c.rvc?.animacao ?? 1) } }));
      console.log(`Voz personalizada "${cfg.rvc.modelo}" ativada (base: ${cfg.rvc.base}/${cfg.rvc.vozBase}, tom ${cfg.rvc.tom}, animação ${cfg.rvc.animacao}). Tudo processado neste computador.`);
      break;
    }
    case 'celular': {
      const { prepararPiper } = await import('./voz/servidor.mjs');
      const d = await prepararPiper(raiz);
      console.log(`Voz do celular (Piper pt-BR) pronta em ${path.relative(raiz, d)}. O app copia do notebook na primeira vez que for usada no celular.`);
      break;
    }
    case 'servidor': {
      const { iniciarServidorVoz } = await import('./voz/servidor.mjs');
      await iniciarServidorVoz(raiz, { porta: Number(valor('porta')) || 8787 });
      break;
    }
    case 'status': {
      const c = lerConfigVoz(raiz);
      console.log(Object.keys(c).length ? JSON.stringify(c, null, 2) : 'Nenhuma voz configurada ainda.');
      console.log(`Chave ElevenLabs: ${process.env.ELEVENLABS_API_KEY ? 'definida no .env' : 'não definida'}`);
      console.log(`Voz grátis instalada: ${fs.existsSync(path.join(raiz, '.voz', 'venv')) ? 'sim' : 'não'}`);
      break;
    }
    default:
      { const linhas = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n'); console.log(linhas.slice(0, linhas.indexOf('//', 2)).join('\n')); }
      process.exit(cmd ? 1 : 0);
  }
} catch (e) {
  console.error(`\nErro: ${e.message}`);
  process.exit(e.codigo || 1);
}
