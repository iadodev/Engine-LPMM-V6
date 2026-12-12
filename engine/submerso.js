// V7: câmera debaixo d'água. Quando a câmera fica dentro do volume de um "agua_subindo" e abaixo do nível
// da água, o fundo e a névoa viram a cor da água (perto e densa): tudo fica azul (ou marrom, na enchente) e
// some com a distância, como num vídeo submerso. Sai da água, volta o ambiente da cena.
// Mesma função no player e no exportador do Rust (a névoa e o fundo já vão por quadro no pacote).
import * as THREE from 'three';

const V = new THREE.Vector3();

function aguasDa(cena) {
  if (cena._aguasV7) return cena._aguasV7;
  const lista = [];
  for (const ent of Object.values(cena.ents || {})) {
    if (ent.def?.asset !== 'agua_subindo') continue;
    let alvo = null;
    ent.holder.traverse((o) => { if (!alvo && o.userData?.aguaV7) alvo = o; });
    if (alvo) lista.push({ ent, obj: alvo });
  }
  return (cena._aguasV7 = lista);
}

const visivel = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };

// devolve a água em que a câmera está (ou null)
export function aguaNaCamera(cena, camPos) {
  for (const { obj } of aguasDa(cena)) {
    if (!visivel(obj)) continue;
    const a = obj.userData.aguaV7;
    obj.updateWorldMatrix(true, false);
    obj.worldToLocal(V.copy(camPos));
    if (Math.abs(V.x) < a.largura / 2 && Math.abs(V.z) < a.comprimento / 2 && V.y > -0.3 && V.y < a.nivel() - 0.03) return a;
  }
  return null;
}

// aplica (ou desfaz) o visual submerso; chame depois de ajustar a névoa do quadro
export function aplicarSubmerso(scene, cena, camPos) {
  if (!scene.fog) return false;
  const agua = cena ? aguaNaCamera(cena, camPos) : null;
  let s = scene.userData._submersoV7;
  // o ambiente da cena foi aplicado de novo (troca de cena): a base passa a ser o que está agora
  if (s && !(scene.fog.color.equals(s.aplicado) && scene.fog.near === s.near)) s = scene.userData._submersoV7 = null;
  if (agua) {
    if (!s) {
      s = scene.userData._submersoV7 = {
        base: { cor: scene.fog.color.clone(), near: scene.fog.near, far: scene.fog.far, fundo: scene.background },
        aplicado: new THREE.Color(), near: 0.2, far: 0,
      };
    }
    s.aplicado.set(agua.corSubmersa);
    s.far = agua.alcance;
    scene.fog.color.copy(s.aplicado);
    scene.fog.near = s.near;
    scene.fog.far = s.far;
    scene.background = s.aplicado.clone();
    return true;
  }
  if (s) {
    const b = s.base;
    if (scene.fog.far === s.far) scene.fog.far = b.far;
    scene.fog.color.copy(b.cor);
    scene.fog.near = b.near;
    scene.background = b.fundo;
    scene.userData._submersoV7 = null;
  }
  return false;
}
