// Tarefas longas do Render Studio (voz, preparação, render). Uma por vez.
// Cada passo roda um comando REAL do kit (tools/*.mjs) num processo separado; o progresso vem da saída dele:
//   "@@etapa <chave> <texto>"  (tools/etapas.mjs, ligado por MM_ETAPAS=1)
//   "Quadros 120/770 (15%)"    (tools/render.mjs)
// Nada de porcentagem inventada: sem número real, a etapa aparece sem barra.

import { spawn } from 'node:child_process';
import { EventEmitter } from 'node:events';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';

export const ETAPAS = {
  preparando: 'Preparando projeto',
  voz: 'Gerando voz',
  instalando: 'Instalando voz grátis',
  storyboard: 'Preparando storyboard',
  validando: 'Validando',
  renderizando: 'Renderizando cenas',
  audio: 'Montando áudio',
  finalizando: 'Finalizando vídeo',
  concluido: 'Concluído',
  erro: 'Erro',
  cancelado: 'Cancelado',
};

const semAnsi = (s) => s.replace(/\x1b\[[0-9;]*[A-Za-z]/g, '');
class Cancelada extends Error { constructor() { super('Cancelada pelo usuário.'); this.cancelada = true; } }

export class Tarefas extends EventEmitter {
  constructor(raiz) {
    super();
    this.raiz = raiz;
    this.atual = null; // tarefa rodando (ou a última, para quem recarregar a página ver o resultado)
    this.proc = null;
    this._timer = null;
  }

  ocupado() { return this.atual?.estado === 'rodando'; }

  // trava em arquivo: impede que DUAS instâncias do Studio (ex.: uma local e outra --rede) rodem tarefas pesadas juntas
  _travar(rotulo) {
    const dir = path.join(this.raiz, '.studio');
    const arq = path.join(dir, 'ocupado.json');
    fs.mkdirSync(dir, { recursive: true });
    for (let tentativa = 0; tentativa < 2; tentativa++) {
      try {
        const fd = fs.openSync(arq, 'wx');
        fs.writeSync(fd, JSON.stringify({ pid: process.pid, rotulo, desde: new Date().toISOString() }));
        fs.closeSync(fd);
        return arq;
      } catch (e) {
        if (e.code !== 'EEXIST') throw e;
        let dono = null;
        try { dono = JSON.parse(fs.readFileSync(arq, 'utf8')); } catch { /* arquivo incompleto */ }
        let vivo = false;
        if (dono?.pid && dono.pid !== process.pid) { try { process.kill(dono.pid, 0); vivo = true; } catch (err) { vivo = err.code === 'EPERM'; } }
        if (vivo) { const x = new Error(`Outra janela do Render Studio está ocupada: ${dono.rotulo}.`); x.status = 409; throw x; }
        fs.rmSync(arq, { force: true }); // trava velha (processo que já morreu)
      }
    }
    const x = new Error('Não consegui reservar a fila de tarefas.'); x.status = 409; throw x;
  }

  publica(t = this.atual) {
    if (!t) return null;
    const { _log, ...resto } = t;
    return { ...resto, etapaNome: ETAPAS[t.etapa] || t.etapa, log: _log.slice(-80), agora: Date.now() };
  }

  // avisa quem está ouvindo (SSE), no máximo ~5 vezes por segundo
  _mudou(imediato = false) {
    if (imediato) { clearTimeout(this._timer); this._timer = null; this.emit('mudou', this.publica()); return; }
    if (this._timer) return;
    this._timer = setTimeout(() => { this._timer = null; this.emit('mudou', this.publica()); }, 200);
  }

  _linha(t, linha) {
    const l = semAnsi(linha).trim();
    if (!l) return;
    const m = l.match(/^@@etapa (\S+)(?: (.*))?$/);
    if (m) {
      t.etapa = m[1];
      t.detalhe = m[2] || '';
      if (m[1] !== 'renderizando') t.progresso = null;
      this._mudou();
      return;
    }
    const q = l.match(/Quadros (\d+)\/(\d+) \((\d+)%\)(?:.*faltam ~(\d+)s)?/);
    if (q) {
      t.progresso = { feitos: Number(q[1]), total: Number(q[2]), restanteSeg: q[4] !== undefined ? Number(q[4]) : null };
      this._mudou();
      return; // a linha de quadros se repete muito: não vai para o log
    }
    t._log.push(l.length > 400 ? `${l.slice(0, 400)}…` : l);
    if (t._log.length > 400) t._log.splice(0, t._log.length - 400);
    this._mudou();
  }

  // inicia uma tarefa; "passos" é uma função assíncrona que recebe o contexto (rodar, etapa, log)
  iniciar({ tipo, projeto = null, rotulo, etapa = 'preparando' }, passos) {
    if (this.ocupado()) {
      const e = new Error(`Já existe uma tarefa em andamento: ${this.atual.rotulo}. Espere terminar ou cancele.`);
      e.status = 409;
      throw e;
    }
    const trava = this._travar(rotulo);
    const t = {
      id: crypto.randomBytes(6).toString('hex'), tipo, projeto, rotulo, estado: 'rodando', etapa, detalhe: '',
      progresso: null, inicio: Date.now(), fim: null, erro: null, resultado: null, cancelando: false, _log: [],
    };
    this.atual = t;
    this._mudou(true);
    const ctx = {
      tarefa: t,
      etapa: (k, d = '') => { t.etapa = k; t.detalhe = d; t.progresso = null; this._mudou(true); },
      log: (l) => this._linha(t, l),
      rodar: (script, args = [], opcoes = {}) => this._rodar(t, script, args, opcoes),
      checar: () => { if (t.cancelando) throw new Cancelada(); },
    };
    (async () => {
      try {
        t.resultado = (await passos(ctx)) ?? null;
        if (t.cancelando) throw new Cancelada();
        Object.assign(t, { estado: 'concluido', etapa: 'concluido', detalhe: '', progresso: null });
      } catch (e) {
        if (e.cancelada || t.cancelando) Object.assign(t, { estado: 'cancelado', etapa: 'cancelado', detalhe: 'Interrompida a pedido. Os arquivos de origem não foram alterados pela interrupção.' });
        else Object.assign(t, { estado: 'erro', etapa: 'erro', erro: e.message || String(e), detalhe: '' });
      } finally {
        t.fim = Date.now();
        this.proc = null;
        fs.rmSync(trava, { force: true });
        this._mudou(true);
        this.emit('fim', this.publica());
      }
    })();
    return this.publica();
  }

  // roda "node tools/<script>" com os marcadores de etapa ligados; rejeita se o comando falhar
  _rodar(t, script, args, { aceitarCodigos = [0] } = {}) {
    if (t.cancelando) return Promise.reject(new Cancelada());
    return new Promise((ok, falha) => {
      const p = spawn(process.execPath, [path.join(this.raiz, 'tools', script), ...args], {
        cwd: this.raiz,
        env: { ...process.env, MM_ETAPAS: '1', FORCE_COLOR: '0' },
        stdio: ['ignore', 'pipe', 'pipe'],
        // grupo de processos próprio: cancelar derruba também o navegador, o ffmpeg e o Python filhos
        detached: process.platform !== 'win32',
        windowsHide: true,
      });
      this.proc = p;
      let saida = '';
      let resto = '';
      const ler = (d) => {
        const s = d.toString();
        saida += s;
        if (saida.length > 2e6) saida = saida.slice(-1e6);
        const partes = (resto + s).split(/[\r\n]+/);
        resto = partes.pop();
        for (const l of partes) this._linha(t, l);
      };
      p.stdout.on('data', ler);
      p.stderr.on('data', ler);
      p.on('error', (e) => falha(e));
      p.on('close', (code, sinal) => {
        if (resto) this._linha(t, resto);
        if (this.proc === p) this.proc = null;
        if (t.cancelando) return falha(new Cancelada());
        if (aceitarCodigos.includes(code)) return ok({ code, saida });
        const e = new Error(ultimasLinhas(saida) || `O comando ${script} terminou com código ${code}${sinal ? ` (${sinal})` : ''}.`);
        e.codigo = code;
        e.saida = saida;
        falha(e);
      });
    });
  }

  cancelar() {
    const t = this.atual;
    if (!t || t.estado !== 'rodando') return false;
    t.cancelando = true;
    t.detalhe = 'cancelando…';
    this._mudou(true);
    const p = this.proc;
    if (p && p.exitCode === null) matarArvore(p);
    return true;
  }
}

// mensagens úteis do fim da saída (sem os marcadores internos)
export function ultimasLinhas(saida, n = 6) {
  return semAnsi(saida).split(/[\r\n]+/).map((l) => l.trim()).filter((l) => l && !l.startsWith('@@etapa') && !/^Quadros \d+\//.test(l)).slice(-n).join('\n');
}

export function matarArvore(p) {
  if (process.platform === 'win32') {
    spawn('taskkill', ['/pid', String(p.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
    return;
  }
  // SIGTERM primeiro: o puppeteer fecha o navegador e o ffmpeg encerra; se algo travar, SIGKILL depois
  try { process.kill(-p.pid, 'SIGTERM'); } catch { try { p.kill('SIGTERM'); } catch { /* já saiu */ } }
  setTimeout(() => { try { process.kill(-p.pid, 'SIGKILL'); } catch { /* já saiu */ } }, 6000).unref();
}
