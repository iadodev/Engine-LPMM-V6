// Gera o catálogo a partir do próprio código (fonte única da verdade): rode `npm run catalog` sempre
// que mudar personagens, animações ou parâmetros.
//   catalog/catalog.json  → máquina (validações, outras ferramentas)
//   catalog/CATALOG.md    → o Claude lê isto como "diretor" antes de montar uma cena

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { MATERIAIS } from '../engine/fluxos.js';
import {
  PRESETS, PRESET_NAMES, CLIPS, CLIP_NAMES, EXPRESSIONS, HAIR_STYLES, HAT_TYPES, HELD_ITEMS,
  DEFAULT_CONFIG, JOINTS, GROUPS, SCENERY, SCENERY_IDS, CATEGORIES, makeScenery, sceneryBox,
  PRESETS_V4_NOMES, PRESET_CATEGORIAS, PROFISSOES_NOMES, CONTEXTOS_NOMES, TOP_TYPES, SHOE_TYPES, ACCESSORIES,
} from '../assets/index.js';
import { FUNDOS_NOMES, FUNDOS_V4_NOMES, FUNDOS_V5_NOMES, FUNDOS_V7_NOMES, INTERNOS } from '../engine/fundos.js';
import { PRESETS_V5 } from '../assets/characters/presets_v5.js';
import { MUNDOS } from '../engine/mundos.js';
import { EXPRESSOES_V4_NOMES } from '../assets/animations/clips.js';
import { fundirEstatico, assetParado } from '../engine/lotes.js';
import { RECEITAS } from '../engine/receitas.js';

// ids que existiam na V3 (para marcar o que é novo na V4)
const V3 = (() => { try { return JSON.parse(fs.readFileSync(path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), 'catalog', 'v3_ids.json'), 'utf8')); } catch { return null; } })();
// custo computacional: medido montando o objeto (malhas, triângulos e desenhos depois dos lotes)
function custoDe(obj) {
  let malhas = 0; let tris = 0;
  obj.traverse((o) => { if (o.isMesh && o.visible) { malhas++; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); } });
  let desenhos = malhas;
  if (assetParado(obj)) { const c = obj.clone(); fundirEstatico(c); desenhos = 0; c.traverse((o) => { if (o.isMesh && o.visible) desenhos++; }); }
  const nivel = tris > 20000 || desenhos > 60 ? 'alto' : tris > 4000 || desenhos > 15 ? 'medio' : 'baixo';
  return { malhas, triangulos: Math.round(tris), desenhos, nivel, compat: nivel === 'alto' ? 'pc; no celular use poucas cópias' : 'pc e celular' };
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'catalog');
fs.mkdirSync(outDir, { recursive: true });

const heightOf = (c) => +(1.72 * (c.height ?? 1)).toFixed(2);

const characters = PRESET_NAMES.map((name) => {
  const p = PRESETS[name];
  const c = { ...DEFAULT_CONFIG, ...p.config };
  return {
    id: name,
    role: p.role,
    approxHeightM: heightOf(c),
    hat: c.hat?.type && c.hat.type !== 'none' ? c.hat.type : null,
    hair: c.hair?.style,
    top: c.top?.color,
    sleeves: c.top?.sleeves ?? 'short',
    bottom: c.bottom?.type ?? 'pants',
    held: Object.fromEntries(Object.entries(c.held || {}).filter(([, v]) => v && v !== 'none')),
    stoop: c.stoop || 0,
    categoria: p.categoria || 'outros',
    v4: PRESETS_V4_NOMES.includes(name), v5: !!PRESETS_V5[name],
    acessorios: (c.acessorios || []).map((a) => (typeof a === 'string' ? a : a.tipo)),
    custo: { nivel: 'medio', compat: 'pc e celular (no celular, até ~12 em cena; o resto vira figurante leve)' },
  };
});

const clips = CLIP_NAMES.map((name) => {
  const c = CLIPS[name];
  return {
    id: name,
    description: c.description,
    loop: c.loop,
    durationS: c.duration,
    affects: c.affects,
    grounded: c.grounded !== false,
    metersPerSecond: c.metersPerSecond ?? null,
    params: Object.fromEntries(Object.entries(c.params || {}).map(([k, v]) => [k, { default: v.default, description: v.description }])),
    v4: !!c.v4, v5: !!c.v5, v7: !!c.v7, combo: c.combo || null, grupo: c.grupo || (c.v5 ? 'v5' : c.v4 ? 'v4' : 'v3'),
    custo: { nivel: 'baixo', compat: 'pc e celular' },
  };
});

// Cenário: mede cada asset montando-o de verdade (tamanho nunca fica desatualizado).
const scenery = SCENERY_IDS.map((id) => {
  const def = SCENERY[id];
  const obj = makeScenery(id);
  const size = sceneryBox(obj).getSize(new THREE.Vector3());
  let wheels = false;
  obj.traverse((o) => { if (o.userData.wheelRadius) wheels = true; });
  const meshes = (() => { let n = 0; obj.traverse((o) => { if (o.isMesh) n++; }); return n; })();
  return {
    id,
    category: def.category,
    label: def.label,
    description: def.description,
    sizeM: { x: +size.x.toFixed(1), y: +size.y.toFixed(1), z: +size.z.toFixed(1) },
    meshes,
    params: Object.fromEntries(Object.entries(def.params || {}).map(([k, v]) => [k, { default: v[0], description: v[1] }])),
    variants: Object.keys(def.variants || {}),
    setProgress: !!obj.userData.setProgress,
    update: !!obj.userData.update,
    wheels,
    anda: !!obj.userData.andar,
    stages: obj.userData.layers || null,
    v4: V3 ? !V3.scenery.includes(id) && !def.familia : false, v5: !!def.familia, familia: def.familia || null,
    custo: custoDe(obj),
  };
});
const fundos = FUNDOS_NOMES.map((f) => ({ id: f, v5: FUNDOS_V5_NOMES.includes(f), ...(FUNDOS_V7_NOMES.includes(f) ? { v7: true } : {}), v4: FUNDOS_V4_NOMES.includes(f) || ['deserto', 'montanhas', 'polar', 'fundo_do_mar'].includes(f) && false, interno: INTERNOS.has(f), vivo: !!MUNDOS[f] || FUNDOS_V4_NOMES.includes(f) && !INTERNOS.has(f),
  custo: { nivel: (MUNDOS[f] || (FUNDOS_V4_NOMES.includes(f) && !INTERNOS.has(f))) ? 'alto' : INTERNOS.has(f) ? 'medio' : 'baixo', compat: 'pc e celular (estimado pelo tipo de cenário)' } }));

const json = {
  generatedFrom: 'assets/',
  conventions: {
    units: 'metros', facing: '+Z', leftOfCharacter: '+X', adultHeightM: 1.72, childScale: 0.64,
    angles: 'graus nas animações; radianos no Three.js',
  },
  joints: JOINTS,
  maskGroups: GROUPS,
  characters,
  clips,
  scenery,
  expressions: Object.keys(EXPRESSIONS),
  expressoesV4: EXPRESSOES_V4_NOMES,
  fundos,
  options: { profissoesV5: [...new Set(Object.keys(PRESETS_V5).map((id) => id.replace(/_(homem|mulher)$/, '')))], hairStyles: HAIR_STYLES, hatTypes: HAT_TYPES, heldItems: HELD_ITEMS, topTypes: TOP_TYPES, shoeTypes: SHOE_TYPES, acessorios: ACCESSORIES, profissoes: PROFISSOES_NOMES, contextos: CONTEXTOS_NOMES, defaultConfig: DEFAULT_CONFIG },
};
fs.writeFileSync(path.join(outDir, 'catalog.json'), JSON.stringify(json, null, 2) + '\n');

// ---------- Markdown ----------
const paramText = (params) => {
  const entries = Object.entries(params);
  if (!entries.length) return '—';
  return entries.map(([k, v]) => `\`${k}\` (padrão ${JSON.stringify(v.default)}): ${v.description}`).join('<br>');
};

const md = `# Catálogo de assets — Kit de vídeo 3D simples

> Gerado automaticamente por \`npm run catalog\` a partir do código em \`assets/\`. Não edite à mão.
> Você (Claude) é o **diretor**: escolhe personagens e animações deste catálogo e escreve só o roteiro de cenas.
> **Não reescreva os personagens nem as animações.** Se faltar algo, crie um asset novo em \`assets/\` e rode \`npm run catalog\`.

## 1. Como usar

\`\`\`js
import * as THREE from 'three';
import { makePreset, animate, moveSpeed } from './assets/index.js';

const guia = makePreset('construtor');            // personagem pronto
scene.add(guia.root);                             // guia.root é um THREE.Group
guia.root.position.set(0, 0, 0);
guia.root.rotation.y = Math.PI / 2;               // vira para +X (padrão: olha para +Z)

// A CADA FRAME, com t em segundos (nunca use relógio/requestAnimationFrame para animar):
animate(guia, [
  [ { clip: 'walk', start: 0, end: 3 },
    { clip: 'point', start: 3, end: 6, params: { dir: 'up' } } ],           // camada 0: corpo
  [ { clip: 'talk', start: 1, end: 6, mask: ['head', 'face'] } ],           // camada 1: sobrepõe só cabeça/rosto
], t);

// Enquanto ele anda, mova o personagem na velocidade certa (pés não patinam):
guia.root.position.x = moveSpeed(guia, 'walk') * Math.min(t, 3);
\`\`\`

- **Variações**: \`makePreset('construtor', { name: 'construtor2', top: { color: '#c0392b' }, hat: { color: '#ffffff' } })\`. Dê um \`name\` único para cada cópia (muda o ritmo do piscar).
- **Personagem novo do zero**: \`makeCharacter({ ... })\` (ver opções na seção 4).
- **Um clip só**: \`playClip(personagem, 'wave', t)\`.
- **Resultado é função pura de \`t\`**: pode renderizar qualquer frame em qualquer ordem (obrigatório para gerar vídeo frame a frame no HyperFrames/Remotion).
- Prévia visual: \`npm run preview\` e abra http://localhost:5173 (escolha personagem, animação e expressão).

## 2. Convenções

| Item | Valor |
|---|---|
| Unidades | metros; pés em y = 0 |
| Direção | o personagem olha para **+Z**; \`root.rotation.y\` gira o personagem |
| Lado | esquerdo do personagem = **+X** |
| Altura | adulto ≈ ${json.conventions.adultHeightM} m; criança usa escala ≈ ${json.conventions.childScale} |
| Esqueleto | o MESMO para todos: ${JOINTS.join(', ')} |
| Grupos de máscara | ${Object.keys(GROUPS).map((g) => `\`${g}\``).join(', ')} |
| Escala dos clips | \`seatHeight\` e afins estão em metros do personagem **antes** da escala \`height\` |

## 3. Personagens prontos

| id | papel sugerido | altura aprox. | chapéu | cabelo | camisa | veste | na mão |
|---|---|---|---|---|---|---|---|
${characters.map((c) => `| \`${c.id}\` | ${c.role} | ${c.approxHeightM} m | ${c.hat ?? '—'} | ${c.hair} | ${c.top} (${c.sleeves === 'long' ? 'manga longa' : 'manga curta'}) | ${c.bottom} | ${Object.entries(c.held).map(([h, i]) => `${i} (${h === 'R' ? 'direita' : 'esquerda'})`).join(', ') || '—'} |`).join('\n')}

Dicas de elenco: \`construtor\` é o protagonista/narrador; \`engenheiro\`/\`engenheira\` explicam o técnico; \`servente\` faz o braçal; \`homem\`, \`mulher\`, \`velhinho\`, \`velhinha\`, \`crianca\`, \`menina\` são moradores/curiosos que fazem as perguntas; \`motorista\` dirige. Mantenha o MESMO personagem para o MESMO papel durante o vídeo inteiro (consistência).

## 4. Opções para criar/ajustar personagens (\`makeCharacter\` / overrides de \`makePreset\`)

| Campo | Valores |
|---|---|
| \`skin\` | cor hex (ex.: ${['#f3cfae', '#e0ac69', '#c68642', '#8d5524', '#5c3a21'].join(', ')}) |
| \`height\` | escala uniforme (adulto 1, criança ≈ 0.64) |
| \`build\` | largura do corpo (0.85 magro … 1.3 largo) |
| \`headScale\` | cabeça maior/menor (crianças ≈ 1.18) |
| \`top\` | \`{ color, stripe (cor das faixas ou null), sleeves: 'short' \\| 'long' }\` |
| \`bottom\` | \`{ color, type: 'pants' \\| 'shorts' \\| 'skirt' }\` |
| \`shoes\` | cor hex |
| \`hair\` | \`{ style: ${HAIR_STYLES.map((s) => `'${s}'`).join(' | ')}, color }\` (com chapéu, o topo do cabelo some) |
| \`hat\` | \`{ type: ${HAT_TYPES.map((s) => `'${s}'`).join(' | ')}, color }\` |
| \`face\` | \`{ brow, glasses, mustache, beard, facialHairColor }\` |
| \`held\` | \`{ R, L }\` com ${HELD_ITEMS.map((s) => `'${s}'`).join(' | ')} |
| \`stoop\` | costas curvadas em graus (idosos ≈ 10) |

## 5. Animações

Todas funcionam em QUALQUER personagem. "Loop" repete; os demais tocam uma vez e **seguram a pose final**.

| clip | o que faz | loop | duração | afeta | parâmetros |
|---|---|---|---|---|---|
${clips.map((c) => `| \`${c.id}\` | ${c.description}${c.metersPerSecond ? ` Desloca-se a ${c.metersPerSecond} m/s (adulto, speed=1).` : ''} | ${c.loop ? 'sim' : 'não'} | ${c.durationS}s | ${c.affects.join(', ')} | ${paramText(c.params)} |`).join('\n')}

Regras da linha do tempo (\`animate\`):
- Cada **camada** é uma lista de segmentos \`{ clip, start, end?, speed?, params?, fade?, mask?, expression? }\` em ordem de início.
- Camada 0 = corpo base (sem segmento ativo → \`idle\`). Camadas seguintes **sobrepõem só** as juntas do clip; use \`mask\` (ex.: \`['head','face']\`, \`['armR']\`) para limitar.
- Entre segmentos seguidos da mesma camada há transição suave de \`fade\` segundos (padrão 0.3).
- \`speed\` acelera/desacelera o clip. Clips de um lado só aceitam \`params: { side: 'L' }\`.
- Para andar/correr/empurrar/carregar, mova \`root.position\` com \`moveSpeed(personagem, clip, params)\`.
- Lip-sync: no clip \`talk\`, passe \`params: { mouthOpen }\` (0..1, vindo do volume do áudio) a cada frame; sem isso a boca usa fala simulada.

## 6. Expressões

${Object.keys(EXPRESSIONS).map((e) => `\`${e}\``).join(', ')} — use \`expression: 'happy'\` no segmento (ou em \`playClip\`). O clip pode ter rosto próprio (ex.: \`talk\`); a expressão informada prevalece. Os personagens piscam sozinhos.

## 7. Cenário

Mesmas convenções dos personagens (metros, frente para **+Z**, origem no centro da base, \`y = 0\` é o chão). Todos os assets têm **variantes** prontas (\`makeScenery('casa_simples', { variant: 'verde' })\`) e parâmetros (\`makeScenery('arvore_redonda', { height: 8, seed: 4 })\`); o \`seed\` varia o formato de árvores, mantendo o mesmo resultado para o mesmo número.

\`\`\`js
import { makeScenery, setProgress, updateScenery, rollWheels, setupEnvironment, makePreset } from './assets/index.js';

setupEnvironment(scene, { time: 'dia', area: 20 });          // céu, luz e sombra padrão ('dia' | 'tarde' | 'nublado')
const chao = makeScenery('chao', { type: 'grama', size: 60 }); scene.add(chao);
const casa = makeScenery('casa_simples', { variant: 'verde' });
casa.position.set(-8, 0, -6); casa.rotation.y = Math.PI / 2;  // gira a fachada (padrão: olha para +Z)
scene.add(casa);

const obra = makeScenery('casa_obra'); scene.add(obra);
setProgress(obra, t / 20);                                    // etapa 0..1 em função do tempo (frame a frame)

const taxi = makeScenery('carro_sedan', { variant: 'taxi' }); scene.add(taxi);
taxi.position.z = 4 * t; rollWheels(taxi, 4 * t);             // anda e as rodas giram juntas
updateScenery(betoneira, t);                                  // tambor da betoneira gira
\`\`\`

**Alturas do piso** (onde pôr \`personagem.root.position.y\`): chão/grama 0; asfalto 0.06; calçada 0.20 (meio-fio); tabuleiro da ponte = parâmetro \`height\`.
**Escala de referência:** adulto 1.72 m; porta ≈ 2.1 m; pé-direito 2.8 m; carro 4.4 m.
**Peso:** cada malha é um objeto; prédios com muitas janelas têm 100–200. Evite muitas cópias dos maiores (\`predio_apartamentos\`, \`predio_estrutura\`) na mesma cena.
**Como animar:** \`setProgress(obj, 0..1)\` nos assets marcados "etapas"; \`updateScenery(obj, t)\` nos marcados "tempo"; \`rollWheels(obj, metros)\` em veículos, carrinho de mão e rolo compressor.

${Object.entries(CATEGORIES).map(([cat, title]) => {
  const rows = scenery.filter((s) => s.category === cat);
  if (!rows.length) return '';
  return `### ${title}

| id | o que é | tamanho (x × z × altura) | parâmetros | variantes | animação |
|---|---|---|---|---|---|
${rows.map((s) => `| \`${s.id}\` | ${s.description} | ${s.sizeM.x} × ${s.sizeM.z} × ${s.sizeM.y} m | ${Object.keys(s.params).length ? Object.entries(s.params).map(([k, v]) => `\`${k}\` (${JSON.stringify(v.default)}): ${v.description}`).join('<br>') : '—'} | ${s.variants.length ? s.variants.map((v) => `\`${v}\``).join(', ') : '—'} | ${[s.setProgress ? 'etapas (`setProgress`)' : '', s.update ? 'tempo (`updateScenery`)' : '', s.wheels ? 'rodas (`rollWheels`)' : ''].filter(Boolean).join(', ') || '—'} |`).join('\n')}
`;
}).join('\n')}
${scenery.filter((s) => s.stages).map((s) => `- \`${s.id}\` empilha, de baixo para cima: ${s.stages.join(' → ')}.`).join('\n')}
- \`casa_obra\`: fundação (0–0.1) → pilares (–0.25) → paredes de tijolo (–0.55) → laje (–0.65) → madeiramento (–0.82) → telhas (–1).
- \`predio_estrutura\`: cada andar sobe (pilares, depois laje) em sequência até o último.

## 8. Limites conhecidos (seja honesto no roteiro)

- Corpo de peças rígidas (sem pele/skinning): braços e pernas não deformam; mãos sem dedos.
- Na caminhada o pé pode afundar até ~3 cm no chão no fim do passo e o pé de apoio desliza ~0.15 m/s: invisível em plano aberto, evite close nos pés.
- \`sit\` não cria a cadeira: posicione o assento em \`seatHeight\`; mãos em \`arms: 'wheel'\` não seguram um volante real.
- \`think\` levanta a mão esquerda até o queixo: com a prancheta do \`engenheiro\` fica estranho; use \`read_clipboard\`.
- Itens nas mãos são rígidos e não mudam a pose automaticamente (use \`hammer\` com martelo, \`dig\` com pá).
- Cenário: fachadas só têm janelas/portas "coladas" (sem buracos nas paredes) e não há interior das casas. O telhado não tem calhas nem beiral detalhado.
- \`predio_apartamentos\` e \`predio_estrutura\` têm muitas peças; não há estádio, metrô, elevador nem interior de prédio ainda.
- Veículos: sem interior detalhado e sem motorista. Para pôr o \`motorista\`, posicione-o dentro e use \`sit\` com \`arms: 'wheel'\`.
`;
fs.writeFileSync(path.join(outDir, 'CATALOG.md'), md);

// Resumo ULTRACOMPACTO (o agente lê isto uma vez). Núcleo com todos os nomes; V4/V5 agrupados por
// categoria/grupo/família (uma linha por família, com o padrão de nome). Detalhes sob demanda.
const marca = (s) => `${s.id}${s.setProgress ? '*' : ''}${s.update ? '~' : ''}${s.wheels || s.anda ? '>' : ''}`;
const MAX_POR_CAT = 3;
const porCat = (cat) => scenery.filter((s) => s.category === cat && !s.familia);
const linhaCat = (cat, title) => { const rows = porCat(cat); const total = scenery.filter((s) => s.category === cat).length; if (!total) return ''; const mostra = rows.slice(0, MAX_POR_CAT).map(marca).join(', '); return `- **${title} (${total}):** ${mostra}${rows.length > MAX_POR_CAT ? `, … (+${rows.length - MAX_POR_CAT}: lista ${cat})` : ''}`; };
const PADRAO_FAMILIA = { casa: 'casa_<estilo>_<cor>', predio: 'predio_<altura>_<cor>', loja: 'loja_<ramo> (com letreiro)', carro: 'carro_<modelo>_<cor>', movel: '<movel>_<material>', rocha: 'rocha_<forma>_<pedra>', quadrupede: 'animais novos (tatu, quati, cutia…)' };
const familias = [...new Set(scenery.filter((s) => s.familia).map((s) => s.familia))];
const linhaFamilia = (f) => { const rows = scenery.filter((s) => s.familia === f); return `- família **${f} (${rows.length}):** \`${PADRAO_FAMILIA[f] || `${f}_…`}\` (lista ${rows[0].category})`; };
const profissoesV5 = json.options.profissoesV5;
const resumo = `# Catálogo (resumo)

> Detalhes: \`npm run catalogo -- ver|buscar|lista <nome>\` · imagens: \`catalog/galeria.html\`. Marcas: * etapa · ~ mexe sozinho · > anda/rodas.

## Personagens (${characters.length}) — mesmo esqueleto; qualquer animação serve
${characters.filter((c) => !c.v4 && !c.v5).map((c) => c.id).join(', ')}
+${characters.filter((c) => c.v4).length} da V4 (\`lista personagens <categoria>\`): ${[...new Set(characters.filter((c) => c.v4).map((c) => c.categoria))].map((k) => `${k} ${characters.filter((c) => c.v4 && c.categoria === k).length}`).join(', ')}.
+${characters.filter((c) => c.v5).length} da V5: \`<profissao>_homem|mulher\` (${profissoesV5.slice(0, 8).join(', ')}…; lista pecas) ou \`{"preset":"pessoa","profissao":"carteiro"}\`.
Gente comum: \`{"preset":"pessoa","idade","genero","profissao","contexto"}\` · roupas/acessórios/itens: \`lista pecas\`.

## Animações (${clips.length})
${clips.filter((c) => !c.v4 && !c.v5 && !c.v7).map((c) => c.id).join(', ')}
V4/V5/V7 por grupo (\`lista animacoes <grupo>\`): ${[...new Set(clips.filter((c) => c.v4 || c.v5 || c.v7).map((c) => c.grupo))].map((g) => `${g} ${clips.filter((c) => c.grupo === g).length}`).join(' · ')}.
Expressões PT e emoção no corpo (\`ver emocao\`): \`{"emocao":"..."}\` (\`ver emocao\`).

## Objetos (${scenery.length})
${Object.entries(CATEGORIES).map(([cat, title]) => linhaCat(cat, title)).filter(Boolean).join('\n')}
Famílias V5 (variantes por tabela; nome exato: \`buscar <palavra>\`):
${familias.map(linhaFamilia).join('\n')}

## Cenários (${fundos.length}): \`lista cenarios\` (campo, cidade, fazenda, praia, floresta, espaco, interiores…)
V5 (interiores, \`"versao": 5\`): ${fundos.filter((f) => f.v5).map((f) => f.id).join(', ')}.
V7 (cômodos, \`"versao": 7\`): ${fundos.filter((f) => f.v7).map((f) => f.id).join(', ')}.
## Receitas (${Object.keys(RECEITAS).length}): npm run catalogo -- lista receitas
## Partículas (fluxos): ${Object.keys(MATERIAIS).slice(0, 12).join(', ')}… (ajuda -- fluxos)
`;
fs.writeFileSync(path.join(outDir, 'RESUMO.md'), resumo);
console.log(`Catálogo gerado: ${characters.length} personagens, ${clips.length} animações, ${Object.keys(EXPRESSIONS).length} nomes de expressão, ${scenery.length} assets de cenário, ${fundos.length} cenários. RESUMO.md: ${Buffer.byteLength(resumo)} bytes.`);
