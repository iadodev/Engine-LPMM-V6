// Ponto de entrada do kit de assets. Tudo que o Claude precisa importar está aqui.
//
//   import { makePreset, animate, moveSpeed } from './assets/index.js';

export { makeCharacter, DEFAULT_CONFIG, applyFaceState } from './characters/makeCharacter.js';
export { compartilhar, COMPARTILHADOS } from './characters/helpers.js';
export { PRESETS, PRESET_NAMES, makePreset, pessoaAleatoria, makeRandomPerson, gerarPessoa, PROFISSOES, PROFISSOES_NOMES, CONTEXTOS_NOMES, PRESET_CATEGORIAS, PRESETS_V4_NOMES } from './characters/presets.js';
export { HAIR_STYLES_V4, HAT_TYPES_V4, TOP_TYPES, SHOE_TYPES, ACCESSORIES, HELD_ITEMS_V4 } from './characters/parts_v4.js';
export { HAIR_STYLES, HAT_TYPES, HELD_ITEMS } from './characters/parts.js';
export { JOINTS, GROUPS, DIMS } from './characters/skeleton.js';
export { CLIPS, CLIP_NAMES, EXPRESSIONS, curve } from './animations/clips.js';
export {
  sampleClip, playClip, animate, evaluateTimeline, applyPose,
  blendPoses, overlayPose, mirrorPose, moveSpeed,
} from './animations/animator.js';
export {
  SCENERY, SCENERY_IDS, CATEGORIES, SKIES, makeScenery, setProgress, updateScenery, rollWheels, sceneryBox,
  setupEnvironment, setEnvironmentTime,
} from './scenery/index.js';
