// Painel da tarefa em andamento: etapa real, quadros feitos (quando o render informa), tempo e registro.
import { el, fmtTempo } from './ui.js';

const ROTEIROS = {
  voz: ['voz'],
  instalar: ['instalando'],
  preparar: ['preparando', 'storyboard', 'validando'],
  validar: ['validando'],
  previa: ['preparando', 'validando', 'renderizando', 'audio', 'finalizando'],
  final: ['preparando', 'validando', 'renderizando', 'audio', 'finalizando'],
  treino: ['voz'],
};

export function criarPainelTarefa(caixa, mini, { nomes, aoCancelar }) {
  let tarefa = null;
  let deslocamento = 0; // diferença entre o relógio do servidor e o deste aparelho
  let logAberto = false;

  const decorrido = () => {
    if (!tarefa) return 0;
    const fim = tarefa.fim ?? (Date.now() - deslocamento);
    return (fim - tarefa.inicio) / 1000;
  };

  function desenhar() {
    caixa.replaceChildren();
    if (!tarefa) { caixa.append(el('div', { class: 'tarefa-vazia', texto: 'Nenhuma tarefa em andamento.' })); mini.hidden = true; return; }
    const rodando = tarefa.estado === 'rodando';
    const ordem = ROTEIROS[tarefa.tipo] || [tarefa.etapa];
    const idx = ordem.indexOf(tarefa.etapa);
    const etapas = el('ol', { class: 'etapas', 'aria-label': 'Etapas' }, ordem.map((k, i) => {
      let c = '';
      if (tarefa.estado === 'concluido' || (rodando && idx > i)) c = 'feita';
      else if (rodando && idx === i) c = 'atual';
      return el('li', { class: c, texto: nomes[k] || k });
    }), tarefa.estado !== 'rodando' ? el('li', { class: tarefa.estado === 'concluido' ? 'feita' : 'falhou', texto: nomes[tarefa.etapa] || tarefa.etapa }) : null);

    const titulo = el('div', { class: 'tarefa-cab' },
      el('div', {}, el('h3', { texto: tarefa.rotulo }), tarefa.projeto ? el('small', { class: 'dica', texto: `projects/${tarefa.projeto}` }) : null),
      el('span', { class: 'tempo', id: 'tarefa-tempo', texto: `${rodando ? 'decorrido' : 'duração'} ${fmtTempo(decorrido())}` }));

    const atual = el('div', { class: 'etapa-atual' }, rodando ? el('span', { class: 'giro', 'aria-hidden': 'true' }) : null, el('span', { texto: nomes[tarefa.etapa] || tarefa.etapa }));
    const partes = [titulo, etapas, atual];
    if (tarefa.detalhe) partes.push(el('p', { class: 'etapa-detalhe', texto: tarefa.detalhe }));

    const pr = tarefa.progresso;
    if (rodando && pr && pr.total > 0) {
      const barra = el('div', { class: 'barra', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': pr.total, 'aria-valuenow': pr.feitos }, el('div'));
      barra.firstChild.style.width = `${(pr.feitos / pr.total) * 100}%`;
      partes.push(barra, el('div', { class: 'barra-num' },
        el('span', { texto: `Quadros ${pr.feitos} de ${pr.total} (${Math.floor((pr.feitos / pr.total) * 100)}%)` }),
        el('span', { texto: pr.restanteSeg !== null && pr.feitos > 0 ? `faltam ~${fmtTempo(pr.restanteSeg)}` : 'calculando o tempo…' })));
    } else if (rodando && pr && pr.total === 0) partes.push(el('p', { class: 'dica', texto: 'Todas as cenas vieram do cache (nada mudou).' }));

    if (tarefa.estado === 'erro') partes.push(el('p', { class: 'msg msg-erro', role: 'alert', texto: tarefa.erro || 'A tarefa falhou.' }));
    if (tarefa.estado === 'cancelado') partes.push(el('p', { class: 'msg msg-aviso', texto: tarefa.detalhe || 'Tarefa cancelada.' }));
    if (tarefa.estado === 'concluido') partes.push(el('p', { class: `msg ${tarefa.resultado?.pendente || tarefa.resultado?.rascunho ? 'msg-aviso' : 'msg-ok'}`, texto: mensagemFim(tarefa) }));

    if (rodando) partes.push(el('div', { class: 'linha' }, el('button', { class: 'btn btn-perigo', type: 'button', disabled: tarefa.cancelando, onclick: aoCancelar, texto: tarefa.cancelando ? 'Cancelando…' : 'Cancelar tarefa' })));

    if (tarefa.log?.length) {
      const det = el('details', { class: 'log-bloco' }, el('summary', { texto: `Registro do processo (${tarefa.log.length} linhas)` }), el('pre', { class: 'log', texto: tarefa.log.join('\n') }));
      det.open = logAberto || tarefa.estado === 'erro';
      det.addEventListener('toggle', () => { logAberto = det.open; });
      partes.push(det);
      queueMicrotask(() => { const pre = det.querySelector('pre'); if (pre) pre.scrollTop = pre.scrollHeight; });
    }
    caixa.append(...partes);

    // barra fixa no celular, para acompanhar sem rolar a página
    mini.hidden = !rodando;
    if (rodando) {
      const b = el('div', { class: 'barra' }, el('div'));
      b.firstChild.style.width = pr && pr.total > 0 ? `${(pr.feitos / pr.total) * 100}%` : '0%';
      mini.replaceChildren(el('span', { class: 'giro', 'aria-hidden': 'true' }), el('span', { texto: nomes[tarefa.etapa] || tarefa.etapa }), pr && pr.total > 0 ? b : el('span', { class: 'dica', texto: fmtTempo(decorrido()) }), el('a', { href: '#sec-render', texto: 'ver' }));
    }
  }

  setInterval(() => {
    if (tarefa?.estado === 'rodando') { const t = document.getElementById('tarefa-tempo'); if (t) t.textContent = `decorrido ${fmtTempo(decorrido())}`; }
  }, 1000);

  return {
    atualizar(t) { if (t) deslocamento = Date.now() - t.agora; tarefa = t; desenhar(); },
    get atual() { return tarefa; },
  };
}

function mensagemFim(t) {
  if (t.tipo === 'final') return 'Vídeo final pronto: MP4, capa e legendas estão em Resultados.';
  if (t.tipo === 'previa') return t.resultado?.rascunho ? 'Prévia de RASCUNHO pronta (storyboard ainda sem aprovação de qualidade): assista em Resultados.' : 'Prévia pronta: assista em Resultados.';
  if (t.resultado?.pendente) return `Preparação concluída com pendências: sem erros técnicos, mas ${t.resultado.pendencias.length} regra(s) de qualidade do kit ainda não são atendidas (veja Preparação). A prévia de rascunho é possível; o vídeo final, não.`;
  if (t.tipo === 'voz') return `Narração pronta${t.resultado?.voz?.duracao ? ` (${String(t.resultado.voz.duracao).replace('.', ',')} s)` : ''}.`;
  if (t.tipo === 'preparar') return `Preparação concluída: storyboard válido${t.resultado?.validacao?.avisos?.length ? ` (${t.resultado.validacao.avisos.length} sugestão(ões))` : ''}.`;
  if (t.tipo === 'validar') return 'Storyboard válido.';
  if (t.tipo === 'instalar') return 'Voz grátis instalada.';
  return 'Concluído.';
}
