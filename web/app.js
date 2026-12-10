// MundoModelado Render Studio — interface. Toda a lógica pesada fica no servidor (tools/studio/), que chama os
// comandos reais do kit. Aqui só mostramos o estado e mandamos os pedidos.
import { api, enviarArquivo, ouvirEventos, ErroApi } from './components/api.js';
import { $, el, avisar, confirmar, fmtDur, fmtBytes, memoria } from './components/ui.js';
import { criarPainelTarefa } from './components/tarefa.js';
import { desenharResultados } from './components/resultados.js';

const estado = {
  sistema: null, vozes: null, opcoes: null, projetos: [], projeto: null,
  provedor: null, roteiroSujo: false, aba: 'final', ultimaTarefaId: null, ultimoEstado: null,
};
const ocupado = () => estado.tarefa?.estado === 'rodando';

// ---------- inicialização ----------
async function iniciar() {
  let sessao;
  try { sessao = await api('/api/sessao'); } catch (e) { $('#chip-conexao').textContent = 'sem servidor'; $('#chip-conexao').className = 'chip chip-erro'; avisar(e.message, 'erro'); return; }
  if (!sessao.autorizado) { $('#pareamento').hidden = false; $('#codigo-pareamento').focus(); return; }
  $('#app').hidden = false;
  await carregarBase();
  ouvirEventos({ aoTarefa: aoMudarTarefa, aoConexao: (s) => { const c = $('#chip-conexao'); c.textContent = s === 'ok' ? 'conectado' : 'reconectando…'; c.className = `chip ${s === 'ok' ? 'chip-ok' : 'chip-aviso'}`; if (s === 'ok' && estado.projeto) recarregarProjeto(); } });
}

async function carregarBase() {
  const [sistema, vozes, opcoes, lista] = await Promise.all([api('/api/sistema'), api('/api/vozes'), api('/api/opcoes'), api('/api/projetos')]);
  Object.assign(estado, { sistema, vozes, opcoes, projetos: lista.projetos });
  estado.painel = criarPainelTarefa($('#tarefa'), $('#mini-tarefa'), { nomes: sistema.etapas, aoCancelar: cancelarTarefa });
  desenharSistema();
  preencherOpcoes();
  desenharProvedores();
  preencherProjetos();
  const guardado = memoria.ler('projeto');
  const nome = estado.projetos.some((p) => p.nome === guardado) ? guardado : estado.projetos[0]?.nome;
  if (nome) await selecionarProjeto(nome);
  else desenharProjeto();
}

function desenharSistema() {
  const s = estado.sistema;
  const chip = $('#chip-sistema');
  const faltando = s.itens.filter((i) => !i.ok);
  chip.className = `chip ${faltando.length ? 'chip-erro' : 'chip-ok'}`;
  chip.textContent = faltando.length ? `falta: ${faltando.map((i) => i.nome).join(', ')}` : `pronto para renderizar · ${s.maquina}`;
  chip.title = s.itens.map((i) => `${i.ok ? '✓' : '✗'} ${i.nome}: ${i.detalhe}`).join('\n');
}

function preencherOpcoes() {
  const o = estado.opcoes;
  const enche = (sel, itens, padrao) => { sel.replaceChildren(...itens.map(([v, t]) => el('option', { value: v, texto: t }))); sel.value = padrao; };
  enche($('#op-fundo'), [['auto', 'Automático (V3 lê a fala)'], ...o.fundos.map((f) => [f, f.replace(/_/g, ' ')])], 'auto');
  enche($('#op-narrador'), o.personagens.map((p) => [p, p.replace(/_/g, ' ')]), o.canal.narrador);
  enche($('#op-musica'), o.musicas.map((m) => [m, m]), o.canal.musica);
  $('#op-estrutura').value = o.canal.estrutura === 'tentativa_e_erro' ? 'tentativa_e_erro' : '';
}

function preencherProjetos() {
  const sel = $('#sel-projeto');
  const opcoes = estado.projetos.map((p) => el('option', { value: p.nome, texto: `${p.titulo}${p.titulo !== p.nome ? ` (${p.nome})` : ''}${p.video ? ' · vídeo pronto' : p.previa ? ' · prévia' : ''}` }));
  sel.replaceChildren(...(opcoes.length ? opcoes : [el('option', { value: '', texto: 'Nenhum projeto ainda: crie um abaixo' })]));
  if (estado.projeto) sel.value = estado.projeto.nome;
  const outro = $('#sel-roteiro-outro');
  outro.replaceChildren(el('option', { value: '', texto: 'Usar roteiro de outro projeto…' }), ...estado.projetos.filter((p) => p.nome !== estado.projeto?.nome).map((p) => el('option', { value: p.nome, texto: p.titulo })));
}

// ---------- projeto ----------
async function selecionarProjeto(nome) {
  if (estado.roteiroSujo && estado.projeto && estado.projeto.nome !== nome) {
    const ok = await confirmar('Roteiro não salvo', 'O texto do roteiro foi alterado e não foi salvo. Trocar de projeto mesmo assim?', 'Trocar sem salvar');
    if (!ok) { $('#sel-projeto').value = estado.projeto.nome; return; }
  }
  try {
    estado.projeto = await api(`/api/projetos/${encodeURIComponent(nome)}`);
    estado.roteiroSujo = false;
    memoria.gravar('projeto', nome);
    $('#roteiro').value = estado.projeto.narracao.trim();
    preencherProjetos();
    desenharProjeto();
  } catch (e) { avisar(e.message, 'erro'); }
}

async function recarregarProjeto() {
  if (!estado.projeto) return;
  try {
    const p = await api(`/api/projetos/${encodeURIComponent(estado.projeto.nome)}`);
    estado.projeto = p;
    if (!estado.roteiroSujo) $('#roteiro').value = p.narracao.trim();
    desenharProjeto();
  } catch (e) { if (e.status === 404) { estado.projeto = null; desenharProjeto(); } }
}

function desenharProjeto() {
  const p = estado.projeto;
  $('#dir-trabalho').textContent = p ? p.pasta : estado.sistema?.projetos || '—';
  for (const id of ['#sec-narracao', '#sec-preparacao', '#sec-render', '#sec-resultados']) $(id).style.opacity = p ? '' : '.5';
  contarRoteiro();
  desenharAudio();
  desenharPreparacao();
  desenharResultados($('#resultados'), p, { aba: estado.aba, aoTrocarAba: (a) => { estado.aba = a; desenharProjeto(); }, aoAbrirPasta: abrirPasta });
  atualizarBotoes();
}

function contarRoteiro() {
  const t = $('#roteiro').value.trim();
  const n = t ? t.split(/\s+/).length : 0;
  $('#roteiro-contagem').textContent = n ? `${n} palavras · ~${Math.round(n / 2.6)} s de fala (≈ 2,6 palavras/s)` : '';
  $('#roteiro-estado').textContent = estado.roteiroSujo ? 'alterações não salvas' : '';
}

function desenharAudio() {
  const p = estado.projeto;
  const a = p?.audio;
  $('#audio-bloco').hidden = !(a && a.existe);
  if (a && a.existe) {
    const player = $('#player-audio');
    const src = `/api/projetos/${encodeURIComponent(p.nome)}/arquivo/${encodeURIComponent(a.arquivo)}?v=${a.tamanho}-${encodeURIComponent(p.voz?.geradoEm || '')}`;
    if (player.getAttribute('src') !== src) player.src = src;
    const v = p.voz || {};
    const nomeProv = { kokoro: 'Kokoro (grátis)', elevenlabs: 'ElevenLabs', rvc: 'Voz personalizada', importado: 'Áudio importado' }[v.provedor] || v.provedor || '—';
    const itens = [['Duração real', fmtDur(a.duracao)], ['Arquivo', `${a.arquivo} · ${fmtBytes(a.tamanho)}`], ['Provedor', nomeProv], ['Voz', v.vozPersonalizada || v.voz || (v.origem ? v.origem : '—')],
      ['Palavras', p.palavras ?? '—'], ['Frases', p.frases ?? '—'], ['Tempos', v.tempos === 'estimados' ? 'estimados' : p.palavras ? 'por palavra' : '—']];
    $('#audio-dados').replaceChildren(...itens.map(([k, x]) => el('div', {}, el('dt', { texto: k }), el('dd', { texto: String(x) }))));
  }
  const temFalado = p?.saidas.some((s) => s.arquivo === 'narracao.falado.txt');
  $('#falado-bloco').hidden = !temFalado;
  if (temFalado) fetch(`/api/projetos/${encodeURIComponent(p.nome)}/arquivo/narracao.falado.txt?v=${Date.now()}`).then((r) => (r.ok ? r.text() : '')).then((t) => { $('#falado-texto').textContent = t.trim(); }).catch(() => {});
}

function desenharPreparacao() {
  const p = estado.projeto;
  const lista = $('#lista-arquivos');
  lista.replaceChildren();
  $('#checagens').replaceChildren();
  $('#validacao').hidden = true;
  if (!p) return;
  const marca = (nivel, simbolo) => el('span', { class: `marcador ${nivel}`, 'aria-hidden': 'true', texto: simbolo });
  const item = (nivel, rotulo, detalhe) => el('li', {}, marca(nivel, nivel === 'ok' ? '✓' : nivel === 'erro' ? '!' : nivel === 'aviso' ? '!' : '–'), el('span', {}, el('strong', { texto: rotulo }), detalhe ? ` · ${detalhe}` : ''));
  const val = p.validacao;
  lista.append(
    item(p.narracao.trim() ? 'ok' : 'nao', 'narracao.txt', p.narracao.trim() ? `${p.narracao.trim().split(/\s+/).length} palavras` : 'vazio'),
    item(p.audio?.existe ? 'ok' : p.audio ? 'erro' : 'nao', p.audio?.arquivo || 'áudio', p.audio?.existe ? fmtDur(p.audio.duracao) : 'ainda não gerado'),
    item(p.palavras ? (p.voz?.tempos === 'estimados' ? 'aviso' : 'ok') : 'nao', 'palavras.json', p.palavras ? `${p.palavras} palavras${p.voz?.tempos === 'estimados' ? ' (estimado)' : ''}` : 'gerado pela voz'),
    item(p.frases ? 'ok' : 'nao', 'frases.json', p.frases ? `${p.frases} frases` : 'gerado pela voz'),
    item(p.storyboard ? 'ok' : 'nao', 'storyboard.json', p.storyboard ? `${p.storyboard.cenas} cenas · v${p.storyboard.versao}` : 'gerado na preparação'),
    item(val ? (val.ok ? 'ok' : 'aviso') : 'nao', 'validação', val ? (val.ok ? `ok${val.avisos.length ? ` · ${val.avisos.length} sugestão(ões)` : ''}` : `${val.erros.length} pendência(s)`) : 'ainda não feita nesta sessão'),
  );
  // storyboard existente: opções do esboço só valem se for recriar
  const existe = !!p.storyboard;
  $('#sb-existente').hidden = !existe;
  $('#recriar-bloco').hidden = !existe;
  if (existe) $('#sb-existente').textContent = `Este projeto já tem storyboard.json (${p.storyboard.cenas} cenas${p.storyboard.esboco ? ', feito pelo esboço' : ', com cenas detalhadas'}). A preparação mantém as cenas e só confere os arquivos e valida. Marque “Recriar o esboço” para gerar de novo a partir da narração.`;
  $('#opcoes-esboco').disabled = existe && !$('#op-recriar').checked;
  $('#checagens').append(...p.checagens.map((c) => el('li', {}, marca(c.nivel, '!'), el('span', { texto: c.texto }))));
  if (!p.checagens.length) $('#checagens').append(el('li', {}, marca('ok', '✓'), el('span', { texto: 'Arquivos do projeto coerentes entre si.' })));
  if (val) {
    const v = $('#validacao');
    v.hidden = false;
    const soQualidade = !val.ok && val.erros.every((x) => /^(Densidade de animação baixa|Cena \d+: pouca animação|Estrutura tentativa_e_erro)/.test(x));
    v.replaceChildren(el('p', { class: `msg ${val.ok ? 'msg-ok' : soQualidade ? 'msg-aviso' : 'msg-erro'}`, texto: val.ok ? 'Storyboard válido (tools/validar.mjs): pronto para a prévia e o vídeo final.'
      : soQualidade ? `Sem erros técnicos, mas o storyboard ainda não passa nas regras de qualidade do kit (cenas animadas). A prévia pode ser gerada como rascunho; o vídeo final exige preencher as cenas em storyboard.json (receitas, objetos, ações) — ou pedir ao agente — e validar de novo.`
        : `O storyboard tem ${val.erros.length} erro(s) — corrija antes de renderizar.` }),
      val.erros.length ? el('div', {}, el('strong', { texto: 'Erros' }), el('ul', {}, val.erros.map((x) => el('li', { texto: x })))) : null,
      val.correcoes?.length ? el('div', {}, el('strong', { texto: 'Correções automáticas aplicadas' }), el('ul', {}, val.correcoes.map((x) => el('li', { texto: x })))) : null,
      val.avisos.length ? el('details', {}, el('summary', { class: 'dica', texto: `Sugestões de qualidade (${val.avisos.length})` }), el('ul', {}, val.avisos.map((x) => el('li', { texto: x })))) : null);
  }
}

// ---------- vozes ----------
function desenharProvedores() {
  const v = estado.vozes;
  const lembrado = memoria.ler('provedor');
  if (!estado.provedor) estado.provedor = [lembrado, v.padrao].find((id) => v.provedores.some((p) => p.id === id && p.disponivel)) || v.provedores.find((p) => p.disponivel)?.id || v.provedores[0].id;
  $('#provedores').replaceChildren(...v.provedores.map((p) => el('button', {
    class: 'provedor', type: 'button', role: 'radio', 'aria-checked': String(p.id === estado.provedor),
    onclick: () => { estado.provedor = p.id; memoria.gravar('provedor', p.id); desenharProvedores(); },
  }, el('span', { class: 'nome', texto: p.nome }), el('span', { class: 'onde', texto: `processado: ${p.onde}` }), el('span', { class: `estado ${p.disponivel ? 'ok' : 'nao'}`, texto: p.disponivel ? 'disponível' : 'indisponível' }))));
  const p = v.provedores.find((x) => x.id === estado.provedor);
  const sel = $('#sel-voz');
  const lembradaVoz = memoria.ler(`voz:${p.id}`);
  sel.replaceChildren(...(p.vozes.length ? p.vozes.map((x) => el('option', { value: x.id, texto: x.nome })) : [el('option', { value: '', texto: '— nenhuma voz disponível —' })]));
  sel.value = p.vozes.some((x) => x.id === lembradaVoz) ? lembradaVoz : (p.vozPadrao && p.vozes.some((x) => x.id === p.vozPadrao) ? p.vozPadrao : p.vozes[0]?.id || '');
  $('#eleven-extra').hidden = p.id !== 'elevenlabs' || !p.chave;
  const motivo = $('#provedor-motivo');
  motivo.hidden = p.disponivel || !p.motivo;
  motivo.textContent = p.motivo;
  $('#btn-instalar-voz').hidden = !(p.id === 'kokoro' && p.podeInstalar);
  atualizarBotoes();
}

// ---------- ações ----------
async function salvarRoteiro({ silencioso = false } = {}) {
  if (!estado.projeto) return false;
  try {
    estado.projeto = { ...(await api(`/api/projetos/${encodeURIComponent(estado.projeto.nome)}/narracao`, { metodo: 'PUT', corpo: { texto: $('#roteiro').value } })), validacao: estado.projeto.validacao };
    estado.roteiroSujo = false;
    desenharProjeto();
    if (!silencioso) avisar('Roteiro salvo em narracao.txt.', 'ok');
    return true;
  } catch (e) { avisar(e.message, 'erro'); return false; }
}

async function iniciarTarefa(caminho, corpo, { aoRecusar, aoRascunho } = {}) {
  try {
    const r = await api(caminho, { metodo: 'POST', corpo });
    if (r.precisaRascunho && aoRascunho) return aoRascunho(r);
    aoMudarTarefa(r.tarefa);
    if (matchMedia('(max-width: 980px)').matches) $('#sec-render').scrollIntoView({ behavior: 'smooth', block: 'start' });
    return true;
  } catch (e) {
    if (aoRecusar && (await aoRecusar(e))) return false;
    if (e instanceof ErroApi && e.status === 409 && /externo/i.test(e.message)) avisar('Marque a concordância para enviar o texto ao ElevenLabs.', 'erro');
    else avisar(e.message, 'erro');
    return false;
  }
}

async function gerarVoz() {
  const p = estado.vozes.provedores.find((x) => x.id === estado.provedor);
  if (!$('#roteiro').value.trim()) { avisar('Escreva o roteiro antes de gerar a voz.', 'erro'); return; }
  if (estado.roteiroSujo && !(await salvarRoteiro({ silencioso: true }))) return;
  if (p.externo && !$('#eleven-ok').checked) { avisar('Marque a concordância para enviar o texto ao ElevenLabs (serviço externo).', 'erro'); return; }
  if (estado.projeto.audio?.existe) {
    const ok = await confirmar('Substituir a narração?', `O projeto já tem ${estado.projeto.audio.arquivo} (${fmtDur(estado.projeto.audio.duracao)}). Gerar de novo substitui o áudio, palavras.json e frases.json.`, 'Gerar de novo');
    if (!ok) return;
  }
  memoria.gravar(`voz:${p.id}`, $('#sel-voz').value);
  await iniciarTarefa(`/api/projetos/${encodeURIComponent(estado.projeto.nome)}/voz`, { provedor: p.id, voz: $('#sel-voz').value || undefined, velocidade: Number($('#vel').value), permitirExterno: p.externo ? $('#eleven-ok').checked : undefined });
}

async function importarAudio() {
  const arq = $('#arq-audio').files[0];
  if (!arq || !estado.projeto) return;
  if (!$('#roteiro').value.trim()) { avisar('Escreva no roteiro o texto exato do áudio antes de importar.', 'erro'); return; }
  if (estado.roteiroSujo && !(await salvarRoteiro({ silencioso: true }))) return;
  if (estado.projeto.audio?.existe && !(await confirmar('Substituir a narração?', `O áudio importado vai substituir ${estado.projeto.audio.arquivo}.`, 'Importar'))) return;
  const ext = (arq.name.split('.').pop() || '').toLowerCase();
  const barra = $('#envio');
  barra.hidden = false;
  try {
    const r = await enviarArquivo(`/api/projetos/${encodeURIComponent(estado.projeto.nome)}/importar-audio?ext=${encodeURIComponent(ext)}&arquivo=${encodeURIComponent(arq.name)}`, arq, (f) => { barra.firstElementChild.style.width = `${f * 100}%`; });
    aoMudarTarefa(r.tarefa);
    $('#arq-audio').value = '';
    $('#arq-audio-nome').textContent = 'nenhum arquivo';
  } catch (e) { avisar(e.message, 'erro'); } finally { barra.hidden = true; barra.firstElementChild.style.width = '0'; atualizarBotoes(); }
}

async function preparar() {
  if (estado.roteiroSujo && !(await salvarRoteiro({ silencioso: true }))) return;
  const p = estado.projeto;
  const recriar = !!p.storyboard && $('#op-recriar').checked;
  if (recriar && !(await confirmar('Recriar o esboço?', 'O storyboard atual será guardado em storyboard.anterior.json e um novo esboço (uma cena por frase) será criado a partir da narração.', 'Recriar'))) return;
  if (!p.audio?.existe && !p.storyboard && !(await confirmar('Preparar sem narração?', 'Ainda não há áudio. O esboço usará tempos estimados pelo texto e o vídeo sairá sem voz até você gerar a narração.', 'Continuar'))) return;
  await iniciarTarefa(`/api/projetos/${encodeURIComponent(p.nome)}/preparar`, {
    recriar, v3: $('#op-v3').checked, fundo: $('#op-fundo').value, narrador: $('#op-narrador').value, musica: $('#op-musica').value,
    estrutura: $('#op-estrutura').value, tituloTela: $('#op-titulo').value, pergunta: $('#op-pergunta').value,
  });
}

async function renderizar(modo) {
  const p = estado.projeto;
  if (!p) return;
  if (estado.roteiroSujo) avisar('Atenção: o roteiro tem alterações não salvas (o render usa os arquivos salvos).', 'erro');
  if (modo === 'final') {
    const avisos = p.checagens.filter((c) => c.nivel === 'aviso');
    if (avisos.length && !(await confirmar('Renderizar o vídeo final?', `Há ${avisos.length} aviso(s):\n• ${avisos.map((a) => a.texto).join('\n• ')}\n\nA renderização final em 1080 × 1920 pode levar bastante tempo neste computador.`, 'Renderizar'))) return;
  }
  estado.aba = modo === 'final' ? 'final' : 'previa';
  const caminho = `/api/projetos/${encodeURIComponent(p.nome)}/render`;
  const corpo = { modo, qualidade: $('#sel-qualidade').value || undefined };
  await iniciarTarefa(caminho, corpo, {
    aoRecusar: async () => { await recarregarProjeto(); return false; },
    aoRascunho: async (r) => {
      await recarregarProjeto();
      const ok = await confirmar('Gerar prévia de rascunho?', `${r.erro}\n\nA prévia de rascunho usa o render real da engine, só para você ver o esboço. O vídeo final continua exigindo o storyboard aprovado.`, 'Gerar rascunho');
      return ok ? iniciarTarefa(caminho, { ...corpo, rascunho: true }) : false;
    },
  });
}

async function cancelarTarefa() {
  if (!(await confirmar('Cancelar a tarefa?', 'O processo é interrompido. Os arquivos de origem (roteiro, áudio, storyboard) não são apagados; as cenas já renderizadas continuam no cache.', 'Cancelar tarefa'))) return;
  try { await api('/api/tarefa/cancelar', { metodo: 'POST', corpo: {} }); } catch (e) { avisar(e.message, 'erro'); }
}

async function abrirPasta() {
  try {
    const r = await api(`/api/projetos/${encodeURIComponent(estado.projeto.nome)}/abrir-pasta`, { metodo: 'POST', corpo: {} });
    avisar(r.aberto ? 'Pasta aberta no computador.' : `${r.motivo}\n${r.pasta}`, r.aberto ? 'ok' : '');
  } catch (e) { avisar(e.message, e.status === 403 ? '' : 'erro'); }
}

// ---------- tarefa ----------
async function aoMudarTarefa(t) {
  const antes = estado.tarefa;
  estado.tarefa = t;
  estado.painel?.atualizar(t);
  atualizarBotoes();
  // terminou agora (ou a página abriu depois do fim): recarrega o que mudou no disco
  const terminou = t && t.estado !== 'rodando' && (antes?.id !== t.id || antes?.estado === 'rodando');
  if (terminou && antes) {
    if (t.tipo === 'instalar' || t.tipo === 'voz') { try { estado.vozes = await api('/api/vozes'); desenharProvedores(); } catch { /* segue */ } }
    if (t.projeto && t.projeto === estado.projeto?.nome) {
      await recarregarProjeto();
      if (t.resultado?.validacao) { estado.projeto.validacao = t.resultado.validacao; desenharPreparacao(); }
    }
    try { estado.projetos = (await api('/api/projetos')).projetos; preencherProjetos(); } catch { /* segue */ }
    if (t.estado === 'concluido') avisar(t.tipo === 'final' ? 'Vídeo final pronto!' : `${t.rotulo}: concluído.`, 'ok');
    if (t.estado === 'erro') avisar(`${t.rotulo}: falhou.`, 'erro');
  }
}

function atualizarBotoes() {
  const p = estado.projeto;
  const trava = ocupado();
  const prov = estado.vozes?.provedores.find((x) => x.id === estado.provedor);
  const podeVoz = !!p && !!prov && (prov.disponivel || (prov.id === 'elevenlabs' && prov.chave && !!$('#sel-voz').value));
  const podeRender = !!p && !!estado.sistema?.podeRenderizar && !!p.storyboard && !p.bloqueios;
  $('#btn-gerar-voz').disabled = trava || !podeVoz;
  $('#btn-instalar-voz').disabled = trava;
  $('#btn-importar').disabled = trava || !p || !$('#arq-audio').files.length;
  $('#btn-preparar').disabled = trava || !p;
  $('#btn-validar').disabled = trava || !p?.storyboard;
  $('#btn-previa').disabled = trava || !podeRender;
  $('#btn-final').disabled = trava || !podeRender;
  $('#btn-salvar-roteiro').disabled = !p || (trava && estado.tarefa?.projeto === p.nome);
  $('#btn-previa').title = $('#btn-final').title = !estado.sistema?.podeRenderizar ? 'Falta algo no sistema (veja o selo no topo).' : !p?.storyboard ? 'Faça a Preparação primeiro.' : p?.bloqueios ? 'Há problemas nos arquivos (veja Preparação).' : '';
}

// ---------- eventos da página ----------
$('#sel-projeto').addEventListener('change', (e) => e.target.value && selecionarProjeto(e.target.value));
$('#form-novo').addEventListener('submit', async (e) => {
  e.preventDefault();
  const titulo = $('#novo-titulo').value.trim();
  if (!titulo) return;
  try {
    const r = await api('/api/projetos', { metodo: 'POST', corpo: { titulo, narracao: !estado.projeto && $('#roteiro').value.trim() ? $('#roteiro').value : undefined } });
    estado.projetos = (await api('/api/projetos')).projetos;
    estado.roteiroSujo = false;
    $('#novo-titulo').value = '';
    $('#novo-projeto').open = false;
    $('#op-titulo').value = titulo.toUpperCase().slice(0, 80);
    await selecionarProjeto(r.nome);
    avisar(`Projeto criado: projects/${r.nome}`, 'ok');
    $('#roteiro').focus();
  } catch (err) {
    avisar(err.message, 'erro');
    if (err.dados?.nome) selecionarProjeto(err.dados.nome);
  }
});
$('#roteiro').addEventListener('input', () => { estado.roteiroSujo = true; contarRoteiro(); });
$('#btn-salvar-roteiro').addEventListener('click', () => salvarRoteiro());
$('#arq-roteiro').addEventListener('change', async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  if (f.size > 200000) { avisar('Arquivo de texto grande demais.', 'erro'); return; }
  $('#roteiro').value = (await f.text()).trim();
  estado.roteiroSujo = true; contarRoteiro(); e.target.value = '';
  avisar('Roteiro carregado do arquivo. Clique em “Salvar roteiro”.');
});
$('#sel-roteiro-outro').addEventListener('change', async (e) => {
  const nome = e.target.value; e.target.value = '';
  if (!nome) return;
  try {
    const o = await api(`/api/projetos/${encodeURIComponent(nome)}`);
    if (!o.narracao.trim()) { avisar('Esse projeto não tem roteiro.', 'erro'); return; }
    $('#roteiro').value = o.narracao.trim();
    estado.roteiroSujo = true; contarRoteiro();
    avisar(`Roteiro de "${o.titulo}" copiado. Clique em “Salvar roteiro”.`);
  } catch (err) { avisar(err.message, 'erro'); }
});
$('#vel').addEventListener('input', (e) => { $('#vel-valor').textContent = `${Number(e.target.value).toFixed(2).replace('.', ',')}×`; });
$('#sel-voz').addEventListener('change', atualizarBotoes);
$('#btn-gerar-voz').addEventListener('click', gerarVoz);
$('#btn-instalar-voz').addEventListener('click', async () => {
  const ok = await confirmar('Instalar a voz grátis?', 'Vai criar um ambiente Python em .voz/ (dentro do kit) e baixar cerca de 0,5 a 1 GB: bibliotecas, o modelo de voz Kokoro e o Whisper (tempos das palavras). Precisa de Python 3.9–3.12. Para desinstalar, basta apagar a pasta .voz.', 'Baixar e instalar');
  if (ok) await iniciarTarefa('/api/voz-gratis/instalar', { confirmo: true });
});
$('#btn-eleven-listar').addEventListener('click', async () => {
  try {
    const { vozes } = await api('/api/vozes/elevenlabs');
    const prov = estado.vozes.provedores.find((x) => x.id === 'elevenlabs');
    prov.vozes = vozes.map((v) => ({ id: v.id, nome: `${v.nome}${v.idioma ? ` · ${v.idioma}` : ''}` }));
    desenharProvedores();
    avisar(`${vozes.length} voz(es) na conta.`);
  } catch (e) { avisar(e.message, 'erro'); }
});
$('#arq-audio').addEventListener('change', (e) => { const f = e.target.files[0]; $('#arq-audio-nome').textContent = f ? `${f.name} · ${fmtBytes(f.size)}` : 'nenhum arquivo'; atualizarBotoes(); });
$('#btn-importar').addEventListener('click', importarAudio);
$('#op-recriar').addEventListener('change', () => { $('#opcoes-esboco').disabled = !!estado.projeto?.storyboard && !$('#op-recriar').checked; });
$('#btn-preparar').addEventListener('click', preparar);
$('#btn-validar').addEventListener('click', () => iniciarTarefa(`/api/projetos/${encodeURIComponent(estado.projeto.nome)}/validar`, {}));
$('#btn-previa').addEventListener('click', () => renderizar('previa'));
$('#btn-final').addEventListener('click', () => renderizar('final'));
$('#form-parear').addEventListener('submit', async (e) => {
  e.preventDefault();
  try { await api('/api/parear', { metodo: 'POST', corpo: { codigo: $('#codigo-pareamento').value } }); location.reload(); } catch (err) { const m = $('#pareamento-erro'); m.hidden = false; m.textContent = err.message; }
});
window.addEventListener('beforeunload', (e) => { if (estado.roteiroSujo) { e.preventDefault(); e.returnValue = ''; } });

iniciar();
