// Validação automática do kit (sem navegador). Uso: npm run check
// Confere: todos os presets montam, todos os clips geram poses válidas, pés tocam o chão e os pés de
// apoio não "patinam" ao andar na velocidade calibrada. Sai com código 1 se algo falhar.

import * as THREE from 'three';
import {
  PRESET_NAMES, makePreset, CLIPS, CLIP_NAMES, JOINTS, sampleClip, playClip, animate, moveSpeed,
  SCENERY, SCENERY_IDS, makeScenery, setProgress, updateScenery, rollWheels, sceneryBox,
} from '../assets/index.js';

let failures = 0;
const fail = (msg) => { failures++; console.log('  ✗', msg); };
const ok = (msg) => console.log('  ✓', msg);

// 1) presets
console.log('Personagens');
const chars = {};
for (const name of PRESET_NAMES) {
  try {
    const c = makePreset(name);
    chars[name] = c;
    const missing = JOINTS.filter((j) => !c.joints[j]);
    if (missing.length) fail(`${name}: juntas faltando ${missing.join(', ')}`);
  } catch (e) { fail(`${name}: ${e.message}`); }
}
ok(`${Object.keys(chars).length}/${PRESET_NAMES.length} presets montados com o mesmo esqueleto (${JOINTS.length} juntas)`);

// 2) poses válidas
console.log('Animações');
const valid = new Set([...JOINTS, 'hipsPos', 'face']);
for (const name of CLIP_NAMES) {
  for (let i = 0; i <= 20; i++) {
    const t = (i / 20) * CLIPS[name].duration * 1.5;
    const pose = sampleClip(name, t);
    for (const [k, v] of Object.entries(pose)) {
      if (!valid.has(k)) { fail(`${name}: chave inválida "${k}"`); break; }
      if (k === 'face') { if (Object.values(v).flat().some((n) => n !== undefined && !Number.isFinite(n))) fail(`${name}: face com NaN`); }
      else if (!Array.isArray(v) || v.length !== 3 || v.some((n) => !Number.isFinite(n))) fail(`${name}: valor inválido em ${k}`);
    }
  }
}
ok(`${CLIP_NAMES.length} clips geram poses válidas`);

// 3) pés no chão e patinação
const c = chars.construtor;
const box = new THREE.Box3();
const footInfo = (side) => {
  c.root.updateMatrixWorld(true);
  box.setFromObject(c.joints['foot' + side]);
  return { minY: box.min.y, z: (box.min.z + box.max.z) / 2 };
};

console.log('Apoio dos pés');
const LOCO = CLIP_NAMES.filter((n) => CLIPS[n].locomocao);
for (const name of ['idle', 'walk', 'run', 'push', 'carry', 'dig', 'hammer', 'crouch', ...LOCO]) {
  const clip = CLIPS[name];
  const dur = clip.loop ? clip.duration : clip.duration + 0.5;
  let worstLow = 0;
  let worstAir = 0;
  const N = 120;
  for (let i = 0; i < N; i++) {
    playClip(c, name, (i / N) * dur * (clip.loop ? 1 : 1) + (clip.loop ? 0 : 0), { blink: false });
    const low = Math.min(footInfo('L').minY, footInfo('R').minY);
    worstLow = Math.min(worstLow, low);
    worstAir = Math.max(worstAir, low);
  }
  const flight = ['run', 'sprint', 'correr_comemorando'].includes(name);
  if (worstLow < -0.03) fail(`${name}: pé afunda ${worstLow.toFixed(3)} m no chão`);
  else if (!flight && worstAir > 0.03) fail(`${name}: pé flutua ${worstAir.toFixed(3)} m acima do chão`);
  else ok(`${name}: pés ok (afunda ${(-worstLow * 100).toFixed(1)} cm, flutua até ${(worstAir * 100).toFixed(1)} cm)`);
}

console.log('Patinação ao andar');
for (const name of ['walk', 'push', 'carry', ...LOCO.filter((n) => !['sprint', 'correr_comemorando'].includes(n))]) {
  const v = moveSpeed(c, name) * (name === 'walk_back' ? -1 : 1);
  const clip = CLIPS[name];
  const dt = clip.duration / 240;
  // Durante a fase de apoio de cada pé (meio do apoio, sem as trocas de passo), ele deve ficar parado no mundo.
  let prev = { L: null, R: null };
  let slide = 0;
  let n = 0;
  for (let i = 0; i < 480; i++) {
    const t = i * dt;
    playClip(c, name, t, { blink: false });
    c.root.position.z = v * t;
    const ph = (((t / clip.duration) % 1) + 1) % 1;
    const wL = clip.stanceWeight(ph);
    for (const side of ['L', 'R']) {
      const f = footInfo(side);
      const planted = (side === 'L' ? wL : 1 - wL) >= 0.999;
      if (planted && prev[side] !== null) { slide += Math.abs(f.z - prev[side]) / dt; n++; }
      prev[side] = planted ? f.z : null;
    }
  }
  c.root.position.z = 0;
  const avg = slide / Math.max(1, n);
  (avg > 0.2 ? fail : ok)(`${name}: velocidade ${Math.abs(v).toFixed(2)} m/s, deslizamento médio dos pés em contato ${avg.toFixed(2)} m/s`);
}

// 4) linha do tempo
console.log('Linha do tempo');
try {
  const layers = [
    [{ clip: 'walk', start: 0, end: 3 }, { clip: 'point', start: 3, end: 5, params: { dir: 'up' } }],
    [{ clip: 'talk', start: 1, end: 5, mask: ['head', 'face'] }],
  ];
  for (let t = 0; t <= 6; t += 0.1) animate(c, layers, t);
  ok('camadas, transições e máscaras avaliam sem erro');
} catch (e) { fail(`linha do tempo: ${e.message}`); }

// 5) cenário
console.log('Cenário');
let sceneryCount = 0;
let variantCount = 0;
for (const id of SCENERY_IDS) {
  const def = SCENERY[id];
  for (const v of [undefined, ...Object.keys(def.variants || {})]) {
    try {
      const obj = makeScenery(id, v ? { variant: v } : {});
      const b = sceneryBox(obj);
      const s = b.getSize(new THREE.Vector3());
      if (![s.x, s.y, s.z, b.min.y].every(Number.isFinite) || s.length() === 0) fail(`${id}${v ? `/${v}` : ''}: tamanho inválido`);
      else if (b.min.y < -0.35 && !def.enterrado) fail(`${id}${v ? `/${v}` : ''}: afunda ${b.min.y.toFixed(2)} m abaixo do chão`);
      if (obj.userData.setProgress) for (const t of [0, 0.5, 1]) setProgress(obj, t);
      updateScenery(obj, 1.5);
      rollWheels(obj, 2);
      v ? variantCount++ : sceneryCount++;
    } catch (e) { fail(`${id}${v ? `/${v}` : ''}: ${e.message}`); }
  }
}
ok(`${sceneryCount} assets de cenário + ${variantCount} variantes montam (tamanho válido, sem afundar no chão, etapas e rodas funcionam)`);

// 5b) V5 "por dentro": partes, ciclo, fluxos e receita de cada objeto
console.log('Por dentro (V5)');
{
  const { prepararStoryboard } = await import('../engine/padroes.js');
  const ids = SCENERY_IDS.filter((id) => SCENERY[id].category === 'pordentro');
  const tamDe = (o) => sceneryBox(o).getSize(new THREE.Vector3());
  let bons = 0;
  for (const id of ids) {
    const def = SCENERY[id]; const erros = [];
    try {
      const g = makeScenery(id, {});
      const partes = g.userData.partes || {};
      for (const p of def.partes || []) {
        let n = 0; partes[p.nome]?.obj.traverse((m) => { if (m.isMesh) n++; });
        if (!n) erros.push(`parte ${p.nome} vazia`);
        if (!['casca', 'estrutura', 'miolo'].includes(p.camada)) erros.push(`camada "${p.camada}" inválida`);
      }
      if ((def.partes || []).length < 3) erros.push('menos de 3 partes');
      for (const n of def.roteiro || []) if (!partes[n]) erros.push(`roteiro cita "${n}", que não é parte`);
      const t0 = tamDe(g); const lim = Math.max(t0.x, t0.y, t0.z);
      const ciclo = g.userData.ciclo;
      if (!ciclo) erros.push('sem ciclo');
      else for (let t = 0; t <= (def.periodo || 4) * 2; t += 0.13) {
        ciclo(t);
        let nan = false;
        g.traverse((o) => { if (![o.position.x, o.position.y, o.position.z, o.scale.x, o.scale.y, o.scale.z, o.rotation.x, o.rotation.y, o.rotation.z].every(Number.isFinite)) nan = true; });
        if (nan) { erros.push(`ciclo com NaN em t=${t.toFixed(2)}`); break; }
        const tc = tamDe(g); // o ciclo mexe nas partes, não pode "explodir" o objeto (escala esquecida etc.)
        if (Math.max(tc.x, tc.y, tc.z) > lim * 1.5) { erros.push(`ciclo cresce o objeto para ${Math.max(tc.x, tc.y, tc.z).toFixed(2)} m em t=${t.toFixed(2)}`); break; }
      }
      ciclo?.(0);
      const caixa = sceneryBox(g).expandByScalar(lim * 0.2);
      for (const [nome, [, pts]] of Object.entries(def.fluxos || {})) {
        const fora = pts.find((q) => !caixa.containsPoint(new THREE.Vector3(...q)));
        if (fora) erros.push(`fluxo ${nome} sai do objeto em [${fora.map((v) => v.toFixed(2))}]`);
      }
      const { avisos } = prepararStoryboard({ versao: 5, cenas: [{ dur: 6, receitas: [{ receita: 'por_dentro', asset: id }] }] });
      if (avisos.length) erros.push(`receita por_dentro: ${avisos[0]}`);
    } catch (e) { erros.push(e.message); }
    if (erros.length) fail(`${id}: ${erros.join('; ')}`); else bons++;
  }
  (ids.length >= 40 ? ok : fail)(`${bons}/${ids.length} objetos "por dentro" com partes, roteiro, ciclo sem NaN e sem explodir, fluxos dentro e receita (meta ≥ 40)`);
}

// 5c) V5: o diretor não duplica um objeto citado que já está no "mundo" (usa o dele e abre por dentro se a fala pedir)
{
  const { aplicarDiretor } = await import('../engine/diretor.js');
  const sb = { versao: 5, cenas: [{ inicio: 0, fim: 4, nota: 'Veja a descarga por dentro.' }, { inicio: 4, fim: 8, nota: 'A descarga faz barulho.' }] };
  aplicarDiretor(sb, { textoDaCena: (c) => c.nota, mundo: { objetos: [{ id: 'd', asset: 'descarga', pos: [0, 0] }] } });
  const [a, b] = sb.cenas.map((c) => c.objetos || []);
  const bom = !a.concat(b).some((o) => o.asset === 'descarga') && a.some((o) => o.id === 'd' && o.dentro) && !b.some((o) => o.id === 'd');
  (bom ? ok : fail)('V5 diretor: objeto citado que já está no mundo não vira cópia (abre o do mundo na fala "por dentro")');
}

// 6) pack: arquivos essenciais, catálogo atualizado e projeto de exemplo válido
console.log('Pack');
{
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { spawnSync } = await import('node:child_process');
  const { fileURLToPath } = await import('node:url');
  const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const essenciais = [
    'AGENTE.md', 'PROMPT.md', 'CLAUDE.md', 'AGENTS.md', 'README.md', '.env.example', 'catalog/RESUMO.md', 'catalog/CATALOG.md',
    'docs/storyboard.md', 'docs/processos.md', 'docs/referencia.md', 'docs/estrategias.md', 'engine/fluxos.js', 'docs/roteiro-viral.md', 'docs/voz.md', 'docs/postagem.md', 'engine/player.js', 'engine/player.html',
    'engine/padroes.js', 'engine/receitas.js', 'engine/cena.js', 'engine/camera.js', 'engine/efeitos.js', 'engine/sobreposicao.js', 'engine/fundos.js', 'engine/palco.js', 'engine/escritas.js', 'engine/didaticos.js', 'engine/fisica.js',
    'tools/render.mjs', 'tools/validar.mjs', 'tools/voz.mjs', 'tools/voz/py/kokoro_tts.py', 'tools/voz/py/alinhar.py', 'tools/som/audio.mjs', 'tools/ajuda.mjs', 'tools/catalogo.mjs', 'tools/esboco.mjs', 'tools/video.mjs',
    'docs/alvo-computador.md', 'docs/alvo-celular.md', 'docs/render-studio.md',
    'web/index.html', 'web/app.js', 'web/styles.css', 'web/components/api.js', 'web/components/tarefa.js', 'web/components/resultados.js', 'web/components/ui.js',
    'tools/render-studio.mjs', 'tools/studio/servidor.mjs', 'tools/studio/tarefas.mjs', 'tools/studio/projetos.mjs', 'tools/voz/importar.mjs', 'tools/etapas.mjs',
    'templates/canal.exemplo.json', 'templates/storyboard.minimo.json', 'projects/exemplo-casa/storyboard.json',
  ];
  const faltam = essenciais.filter((f) => !fs.existsSync(path.join(raiz, f)));
  if (faltam.length) fail(`arquivos faltando: ${faltam.join(', ')}`); else ok(`${essenciais.length} arquivos essenciais presentes`);

  // V4: o RESUMO é compacto (leitura obrigatória ≈ 13–15 KB). Ele traz os nomes do núcleo e todas as categorias;
  // o resto é consultado sob demanda (npm run catalogo -- lista …). Confere que está atualizado e dentro do orçamento.
  const resumo = fs.readFileSync(path.join(raiz, 'catalog/RESUMO.md'), 'utf8');
  const cat = JSON.parse(fs.readFileSync(path.join(raiz, 'catalog/catalog.json'), 'utf8'));
  const { CATEGORIES } = await import('../assets/index.js');
  const faltaCat = Object.values(CATEGORIES).filter((t) => SCENERY_IDS.some((id) => CATEGORIES[SCENERY[id].category] === t) && !resumo.includes(`**${t} (`));
  const nucleo = cat.characters.filter((c) => !c.v4 && !c.v5).map((c) => c.id).filter((id) => !new RegExp(`(^|[\\s,])${id}([,\\s]|$)`).test(resumo));
  const familiasFaltando = [...new Set(Object.values(SCENERY).map((d) => d.familia).filter(Boolean))].filter((f) => !resumo.includes(`família **${f} (`));
  const leitura = fs.statSync(path.join(raiz, 'AGENTE.md')).size + Buffer.byteLength(resumo);
  if (cat.scenery.length !== SCENERY_IDS.length || cat.characters.length !== PRESET_NAMES.length) fail(`catálogo desatualizado (rode npm run catalog): ${cat.scenery.length}/${SCENERY_IDS.length} objetos, ${cat.characters.length}/${PRESET_NAMES.length} personagens`);
  else if (faltaCat.length || nucleo.length || familiasFaltando.length) fail(`catalog/RESUMO.md incompleto: ${[...faltaCat, ...nucleo, ...familiasFaltando].join(', ')}`);
  else if (leitura > 14000) fail(`leitura obrigatória grande demais: ${leitura} bytes (AGENTE.md + RESUMO.md; meta V5 ≤ 14.000)`);
  else ok(`catálogo atualizado; RESUMO.md com categorias e famílias V5; leitura obrigatória ${leitura} bytes`);

  const exemplos = fs.readdirSync(path.join(raiz, 'projects'), { withFileTypes: true }).filter((d) => d.isDirectory() && /^(exemplo-|vitrine)/.test(d.name) && fs.existsSync(path.join(raiz, 'projects', d.name, 'storyboard.json')));
  for (const d of exemplos) {
    const r = spawnSync(process.execPath, [path.join(raiz, 'tools/validar.mjs'), `projects/${d.name}`, '--sem-audio', '--json'], { encoding: 'utf8', cwd: raiz });
    let res; try { res = JSON.parse(r.stdout); } catch { res = { ok: false, erros: [r.stderr || r.stdout] }; }
    if (!res.ok) fail(`projects/${d.name}: ${res.erros.join(' | ')}`); else ok(`projects/${d.name}: storyboard válido`);
  }
}

// 7) padrões, receitas e som
console.log('Padrões, receitas e som');
{
  const { prepararStoryboard } = await import('../engine/padroes.js');
  const { RECEITAS } = await import('../engine/receitas.js');
  let nRec = 0;
  for (const nome of Object.keys(RECEITAS)) {
    try {
      const { sb, avisos } = prepararStoryboard({ mundo: { personagens: [{ id: 'guia', preset: 'mundinho' }], objetos: [{ id: 'x', asset: 'arbusto' }] }, cenas: [{ dur: 4, receitas: [{ receita: nome, alvo: 'x', quem: 'guia' }] }] });
      if (avisos.length) fail(`receita ${nome}: ${avisos.join(' ')}`);
      for (const o of sb.cenas[0].objetos || []) if (o.asset && !SCENERY[o.asset]) fail(`receita ${nome}: asset "${o.asset}" não existe`);
      for (const p of sb.cenas[0].personagens || []) if (p.preset && !PRESET_NAMES.includes(p.preset)) fail(`receita ${nome}: personagem "${p.preset}" não existe`);
      const ids = new Set([...(sb.cenas[0].objetos || []), ...(sb.cenas[0].personagens || [])].map((x) => x.id));
      if (sb.cenas[0].camera?.alvo && !ids.has(sb.cenas[0].camera.alvo)) fail(`receita ${nome}: câmera mira "${sb.cenas[0].camera.alvo}", que não existe`);
      nRec++;
    } catch (e) { fail(`receita ${nome}: ${e.message}`); }
  }
  ok(`${nRec} receitas expandem em cenas válidas`);
  const { EFEITOS } = await import('./som/efeitos.mjs');
  const { gerarMusica, ESTILOS } = await import('./som/musica.mjs');
  let ruins = 0;
  for (const [n, f] of Object.entries(EFEITOS)) { const b = f(); let m = 0; for (const v of b) { if (!Number.isFinite(v)) { m = NaN; break; } m = Math.max(m, Math.abs(v)); } if (!(m > 0.05 && m <= 1)) { ruins++; fail(`som ${n}: pico ${m}`); } }
  for (const e of Object.keys(ESTILOS)) { const m = gerarMusica(3, { estilo: e }); let pk = 0; for (const v of m.L) pk = Math.max(pk, Math.abs(v)); if (!(pk > 0.05 && pk < 1)) fail(`música ${e}: pico ${pk}`); }
  if (!ruins) ok(`${Object.keys(EFEITOS).length} efeitos sonoros e ${Object.keys(ESTILOS).length} estilos de música geram áudio válido`);
}

// 7b) V4: gerador de pessoas, peças, expressões, espécies, diretor, contexto, compatibilidade da expansão
console.log('V4');
{
  const fs = await import('node:fs'); const path = await import('node:path'); const crypto = await import('node:crypto'); const { fileURLToPath } = await import('node:url');
  const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const A = await import('../assets/index.js');
  // gente comum por combinação: monta e é variada
  const assinaturas = new Set(); let nP = 0;
  for (let s = 0; s < 400; s++) {
    const cfg = A.gerarPessoa(s, { profissao: [undefined, ...A.PROFISSOES_NOMES][s % (A.PROFISSOES_NOMES.length + 1)], contexto: A.CONTEXTOS_NOMES[s % A.CONTEXTOS_NOMES.length] });
    try { A.makeCharacter({ ...cfg, name: `g${s}` }); nP++; } catch (e) { fail(`gerarPessoa(${s}): ${e.message}`); }
    assinaturas.add(JSON.stringify([cfg.skin, cfg.top.color, cfg.top.type, cfg.hair.style, cfg.hat.type, cfg.calcado, cfg.acessorios]));
  }
  (assinaturas.size >= 380 ? ok : fail)(`gerarPessoa: ${nP} pessoas montadas, ${assinaturas.size} combinações diferentes de 400`);
  // todas as peças da V4 montam num personagem
  let nPecas = 0;
  for (const h of A.HAIR_STYLES) for (const chapeu of ['none', 'cap']) { A.makeCharacter({ hair: { style: h, color: '#333' }, hat: { type: chapeu } }); nPecas++; }
  for (const t of A.HAT_TYPES) { A.makeCharacter({ hat: { type: t, color: '#e53935' } }); nPecas++; }
  for (const t of A.TOP_TYPES) { A.makeCharacter({ top: { type: t, color: '#1e88e5' } }); nPecas++; }
  for (const t of A.SHOE_TYPES) { A.makeCharacter({ calcado: t }); nPecas++; }
  for (const a of A.ACCESSORIES) { A.makeCharacter({ acessorios: [a] }); nPecas++; }
  for (const h of A.HELD_ITEMS) { A.makeCharacter({ held: { R: h, L: h } }); nPecas++; }
  ok(`${nPecas} combinações de peças (cabelos×chapéus, roupas, calçados, ${A.ACCESSORIES.length} acessórios, ${A.HELD_ITEMS.length} itens) montam`);
  // expressões: todas geram rosto válido (inclui campos novos)
  const ch = A.makePreset('mundinho'); let ruins = 0;
  for (const [n, e] of Object.entries(A.EXPRESSIONS)) { A.applyFaceState(ch, e); for (const v of Object.values({ ...e })) if (typeof v === 'number' && !Number.isFinite(v)) { ruins++; fail(`expressão ${n} inválida`); } }
  if (!ruins) ok(`${Object.keys(A.EXPRESSIONS).length} nomes de expressão aplicam no rosto (sobrancelha/olho de um lado, bochecha, suor, lágrima)`);
  // espécies de plantas: todas as formas e estágios
  const V = await import('../engine/vegetacao.js'); let nE = 0;
  for (const e of V.ESPECIES_NOMES) for (let k = 0; k < 3; k++) { const g = V.geometriasEspecie(e, k); if (!g.tronco && !g.copa) fail(`espécie ${e} sem geometria`); nE++; }
  ok(`${V.ESPECIES_NOMES.length} espécies de plantas × 3 formas (${V.ESPECIES_V4.length} novas)`);
  // diretor e contexto (regras locais)
  const D = await import('../engine/diretor.js'); const C = await import('../engine/contexto.js');
  const casos = [
    [C.inferirCenario('o avião decolou do aeroporto', { v4: true }).fundo, 'aeroporto'], [C.inferirCenario('a zebra e a girafa na savana', { v4: true }).fundo, 'savana'],
    [C.inferirCenario('o avião decolou do aeroporto').fundo, null], [D.objetosDoTexto('O coração bombeia o sangue pelas veias').map((x) => x.asset).join(','), 'coracao,vaso_sanguineo'],
    [D.emocaoDoTexto('Cuidado, isso é perigoso!')?.expressao, 'worried'], [D.emocaoDoTexto('Parabéns, deu certo!')?.expressao, 'excited'],
  ];
  const errados = casos.filter(([a, b]) => a !== b);
  (errados.length ? fail : ok)(errados.length ? `diretor/contexto: ${JSON.stringify(errados)}` : `diretor e contexto: ${casos.length} casos de regra conferidos`);
  // compatibilidade: a expansão dos projetos V1–V4 é IDÊNTICA à da versão original deles (cópias congeladas em tests/compat/projetos,
  // impressões digitais geradas pelo motor V3 — projetos V1–V3 — e pelo V4, commit "V4 original"). Não depende de projects/ (o criador mexe lá).
  const { prepararStoryboard } = await import('../engine/padroes.js');
  const ref = JSON.parse(fs.readFileSync(path.join(raiz, 'tests/compat/expansao.json'), 'utf8'));
  const ler = (a, p) => { try { return JSON.parse(fs.readFileSync(a, 'utf8')); } catch { return p; } };
  const canal = ler(path.join(raiz, 'tests/compat/canal.json'), null); const dif = []; const semCopia = [];
  for (const [proj, h] of Object.entries(ref)) {
    const pp = path.join(raiz, 'tests/compat/projetos', proj); const sb = ler(path.join(pp, 'storyboard.json'));
    // V7: projetos pessoais do criador não vão para o repositório público; sem a cópia, só pula (não é regressão)
    if (!sb) { semCopia.push(proj); continue; }
    const r = prepararStoryboard(sb, { palavras: ler(path.join(pp, sb.palavras || 'palavras.json'), []), frases: ler(path.join(pp, 'frases.json'), []), canal: sb.creditos === false ? null : canal });
    if (crypto.createHash('sha1').update(JSON.stringify(r.sb)).digest('hex') !== h) dif.push(proj);
  }
  const conferidos = Object.keys(ref).length - semCopia.length;
  (dif.length ? fail : ok)(dif.length ? `compatibilidade: expansão mudou em ${dif.join(', ')}` : `compatibilidade: ${conferidos} projetos V1–V4 expandem idênticos à versão original${semCopia.length ? ` (${semCopia.length} sem cópia neste repositório, pulados: ${semCopia.join(', ')})` : ''}`);
  // V5 (tokens): geradores/rótulos/grupos/câmera curta + o país dos 158 lotes escrito em V5 expande igual ao V4 congelado
  const { testarGeradores } = await import('../tests/v5/geradores.mjs');
  const falhasG = testarGeradores(prepararStoryboard);
  (falhasG.length ? fail : ok)(falhasG.length ? `V5 geradores: falhou ${falhasG.join('; ')}` : 'V5 geradores (7 formas), membros, rótulos em lote, grupos e câmera curta');
  const { testarVida } = await import('../tests/v5/vida.mjs');
  const falhasVida = testarVida();
  (falhasVida.length ? fail : ok)(falhasVida.length ? `V5 mundo vivo: falhou ${falhasVida.join('; ')}` : 'V5 mundo vivo: LOD 3 níveis, rotinas/filas/reação determinísticas, sem invadir sujeito/corredor');
  const { testarFundos } = await import('../tests/v5/fundos.mjs');
  const falhasFundos = testarFundos();
  (falhasFundos.length ? fail : ok)(falhasFundos.length ? `V5 céu/horizonte/nuvens: falhou ${falhasFundos.join('; ')}` : 'V5 céu/horizonte/nuvens: nuvens sem salto (0–600 s, troca de clima), horizonte só em exterior V5, céu V1–V4 inalterado');
  const { testarFisica } = await import('../tests/v5/fisica.mjs');
  const falhasFisica = testarFisica();
  (falhasFisica.length ? fail : ok)(falhasFisica.length ? `V5 física: falhou ${falhasFisica.join('; ')}` : 'V5 física: queda sem atravessar o chão, rolamento, colisão, mesa "fixo", determinística (2 montagens, fora de ordem)');
  // V6: cada tests/v6/<area>.mjs exporta testar<Area>V6() → lista de falhas
  const dirV6 = path.join(raiz, 'tests/v6');
  for (const arq of (fs.existsSync(dirV6) ? fs.readdirSync(dirV6) : []).filter((a) => a.endsWith('.mjs')).sort()) {
    const mod = await import(`../tests/v6/${arq}`);
    const fn = Object.entries(mod).find(([n, f]) => /^testar\w*V6$/.test(n) && typeof f === 'function');
    if (!fn) { fail(`V6 ${arq}: não exporta testar…V6()`); continue; }
    const falhas = await fn[1]();
    (falhas.length ? fail : ok)(falhas.length ? `V6 ${arq}: falhou ${falhas.join('; ')}` : `V6 ${arq.replace('.mjs', '')}: tudo certo`);
  }
  // V7: cada tests/v7/<area>.mjs exporta testar<Area>V7() → lista de falhas
  const dirV7 = path.join(raiz, 'tests/v7');
  for (const arq of (fs.existsSync(dirV7) ? fs.readdirSync(dirV7) : []).filter((a) => a.endsWith('.mjs')).sort()) {
    const mod = await import(`../tests/v7/${arq}`);
    const fn = Object.entries(mod).find(([n, f]) => /^testar\w*V7$/.test(n) && typeof f === 'function');
    if (!fn) { fail(`V7 ${arq}: não exporta testar…V7()`); continue; }
    const falhas = await fn[1]();
    (falhas.length ? fail : ok)(falhas.length ? `V7 ${arq}: falhou ${falhas.join('; ')}` : `V7 ${arq.replace('.mjs', '')}: tudo certo`);
  }
  {
    const canon = (v) => (Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((c) => [c, canon(v[c])])) : typeof v === 'number' ? +v.toFixed(6) : v);
    const pv4 = path.join(raiz, 'tests/compat/projetos/simulacao-pais-atualizacao-1'); const pv5 = path.join(raiz, 'tests/compat/v5/pais');
    const temCopias = fs.existsSync(path.join(pv4, 'storyboard.json')) && fs.existsSync(path.join(pv5, 'storyboard.json'));
    if (!temCopias) ok('V5 tokens: país dos 158 lotes sem cópia neste repositório (pulado)');
    else {
    const op = { palavras: ler(path.join(pv4, 'palavras.json'), []), frases: ler(path.join(pv4, 'frases.json'), []), canal };
    const exp = (d) => { const r = prepararStoryboard(ler(path.join(d, 'storyboard.json')), { ...op, lerArquivo: (n) => fs.readFileSync(path.join(d, n), 'utf8') }); delete r.sb.versao; r.sb.cenas.forEach((c) => delete c.nota); return { s: JSON.stringify(canon(r.sb)), avisos: r.avisos }; };
    const a4 = exp(pv4); const a5 = exp(pv5); const tam = fs.statSync(path.join(pv5, 'storyboard.json')).size;
    (a4.s === a5.s && !a5.avisos.length && tam <= 10240 ? ok : fail)(`V5 tokens: país dos 158 lotes em ${tam} bytes (V4: ${fs.statSync(path.join(pv4, 'storyboard.json')).size}) expande igual ao V4`);
    }
  }
  // perfis
  const P = await import('../engine/desempenho.js');
  (P.PERFIS_NOMES.join() === 'economico,equilibrado,alto,ultra' && P.normalizarPerfil('maxima') === 'ultra' ? ok : fail)('perfis de desempenho: economico, equilibrado, alto, ultra (+ nomes antigos)');
}

// 8) Render Studio: sobe numa porta livre, responde e recusa o que deve recusar (sem renderizar nada)
console.log('Render Studio');
try {
  const path = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const { iniciarRenderStudio } = await import('./studio/servidor.mjs');
  const s = await iniciarRenderStudio(raiz, { porta: 0, silencioso: true });
  const base = `http://127.0.0.1:${s.porta}`;
  const sis = await (await fetch(`${base}/api/sistema`)).json();
  const proj = await (await fetch(`${base}/api/projetos`)).json();
  const pagina = await fetch(`${base}/`);
  const semCab = await fetch(`${base}/api/tarefa/cancelar`, { method: 'POST' });
  const fora = await fetch(`${base}/..%2fpackage.json`);
  const env = await fetch(`${base}/api/projetos/exemplo-casa/arquivo/..%2f..%2f.env.example`);
  s.encerrar();
  if (pagina.status !== 200) fail(`Render Studio: a página respondeu ${pagina.status}`);
  else if (!Array.isArray(sis.itens) || !Array.isArray(proj.projetos) || !proj.projetos.some((x) => x.nome === 'exemplo-casa')) fail('Render Studio: API sem os dados esperados');
  else if (semCab.status !== 403 || fora.status !== 403 || env.status < 400) fail(`Render Studio: proteção falhou (sem cabeçalho ${semCab.status}, fora da pasta ${fora.status}, .env ${env.status})`);
  else ok(`Render Studio responde (página, sistema, ${proj.projetos.length} projetos) e recusa pedidos sem cabeçalho e caminhos fora da pasta`);
} catch (e) { fail(`Render Studio: ${e.message}`); }

// 9) Exportador Rust: lote_instanciado (casas iguais) sai com as matrizes
// sincronizadas, não com a identidade da criação (prova cidade t=7,5s:
// placas flutuando e nenhuma casa no Rust porque o exportador não chamava
// sincronizarInstancias). Fixture com 4 casas iguais → lote instanciado.
console.log('Exportador Rust (lote instanciado)');
try {
  const fs = await import('node:fs'); const path = await import('node:path');
  const os = await import('node:os'); const crypto = await import('node:crypto');
  const { spawnSync } = await import('node:child_process');
  const { fileURLToPath } = await import('node:url');
  const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const saida = path.join(os.tmpdir(), `mm-lote-instanciado-${process.pid}.mmcena`);
  const r = spawnSync(process.execPath,
    [path.join(raiz, 'tools/exportar-cena.mjs'), 'tests/fixtures-rust/lote-instanciado', '--binario', '--saida', saida],
    { encoding: 'utf8', cwd: raiz });
  if (r.status !== 0) throw new Error(`exportar-cena saiu ${r.status}: ${(r.stderr || r.stdout || '').slice(-300)}`);
  const manifesto = JSON.parse(fs.readFileSync(`${saida}.manifesto.json`, 'utf8'));
  fs.rmSync(saida, { force: true }); fs.rmSync(`${saida}.manifesto.json`, { force: true });
  const lotes = manifesto.cenas.flatMap((c) => c.nos).filter((n) => n.nome === 'lote_instanciado');
  const identidade = (n) => {
    const m = new Float32Array(n * 16);
    for (let i = 0; i < n; i++) for (const k of [0, 5, 10, 15]) m[i * 16 + k] = 1;
    return crypto.createHash('sha256').update(Buffer.from(m.buffer)).digest('hex');
  };
  const ruins = lotes.filter((n) => !n.instancias || n.instancias.count < 3
    || n.instancias.matrizesTamanho !== n.instancias.count * 64
    || n.instancias.matrizesHash === identidade(n.instancias.count));
  (!lotes.length || ruins.length ? fail : ok)(!lotes.length
    ? 'fixture sem lote_instanciado (4 casas iguais deviam instanciar)'
    : ruins.length
      ? `lote_instanciado com matriz identidade/tamanho errado: ${JSON.stringify(ruins.map((n) => n.instancias))}`
      : `${lotes.length} lote(s) instanciado(s) com matrizes sincronizadas (counts ${lotes.map((n) => n.instancias.count).join('/')}, sem identidade)`);
} catch (e) { fail(`exportador lote instanciado: ${e.message}`); }

console.log(failures ? `\n${failures} problema(s) encontrado(s).` : '\nTudo certo.');
process.exit(failures ? 1 : 0);
