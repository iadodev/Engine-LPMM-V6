// Autoteste da V6 (ambientes): chão em corte com camadas de solo (V6.1), fundo povoado (V6.2) e raios de sol (V6.3).
// V1–V5 intocados, camadas na ordem, nada abaixo da profundidade, nada do povoado a menos de 100 m, custo no alvo e
// determinismo. Roda sozinho (node tests/v6/ambiente.mjs, sai ≠ 0 se falhar; --custo imprime os números) ou por testarAmbienteV6().
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { Canvas2D } from '../../tools/canvas2d.mjs';
import { criarFundos, GIRO_RAIOS } from '../../engine/fundos.js';
import { normalizarCorte, normalizarBuraco, errosBuraco, ladoCaixa, montarCorte, geometriaChaoCortado, criarPovoado, densidadePovoado, tipoPovoado, errosCorte, EIXOS_CORTE, POVOADO_RAIO } from '../../engine/terreno.js';

const TIPOS = ['casas', 'predios', 'arvores'];
const FUNDO_DO_TIPO = { casas: 'bairro', predios: 'cidade', arvores: 'campo' };
const camPos = new THREE.Vector3(0, 4, 14); const camLook = new THREE.Vector3(0, 1, 0);

// desenhos e triângulos do que está visível sob o objeto (InstancedMesh conta count instâncias)
function custo(raiz) {
  let desenhos = 0; let triangulos = 0; let instancias = 0;
  raiz.traverseVisible((o) => {
    if (!o.isMesh) return;
    const n = o.isInstancedMesh ? o.count : 1;
    if (!n) return;
    desenhos++;
    triangulos += ((o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3) * n;
    if (o.isInstancedMesh) instancias += n;
  });
  return { desenhos, triangulos, instancias };
}
// assinatura do que a cena desenha (nome/tipo + visibilidade efetiva), para comparar V5 com e sem os campos novos
function assinatura(scene) {
  const out = [];
  scene.traverseVisible((o) => { if (o.isMesh || o.isPoints || o.isLine) out.push(`${o.name || o.type}:${o.isInstancedMesh ? o.count : 1}`); });
  return out.join('|');
}
const grupoAtual = (scene) => scene.children.find((o) => o.name.startsWith('fundo:') && o.visible);
const bytes = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength);

function casosAmbiente(imprimirCusto = false) {
  const casos = [];
  const ok = (nome, cond) => casos.push([nome, !!cond]);
  const semDocumento = typeof globalThis.document === 'undefined';
  if (semDocumento) globalThis.document = { createElement: () => new Canvas2D() }; // canvas sem navegador, como o exportador
  try {
    const novo = (opc = {}) => { const scene = new THREE.Scene(); return { scene, f: criarFundos(scene, { lotes: true, ...opc }) }; };
    const amb = (f, extra) => f.aplicar({}, { fundo: 'campo', clima: 'limpo', horario: 'tarde', v4: true, v5: true, ...extra });
    const V6 = { corte: true, povoado: 1, raios: true };

    // (1) sem v6 nada muda: V5 com os campos novos desenha exatamente o mesmo que V5 sem eles
    for (const fundo of ['campo', 'bairro', 'cidade']) {
      const A = novo(); const B = novo();
      const a1 = amb(A.f, { fundo }); const b1 = amb(B.f, { fundo, ...V6, corte: { eixo: 'x', em: 1 } });
      A.f.atualizar(2, camPos, camLook, a1); B.f.atualizar(2, camPos, camLook, b1);
      ok(`V5 (${fundo}) com corte/povoado/raios = V5 sem eles (mesmas malhas visíveis, sem "@6" nem corte no cenário)`,
        assinatura(A.scene) === assinatura(B.scene) && !/@6|corte/.test(grupoAtual(B.scene).name) && B.f.chaoMesh.visible && b1.corte === null);
    }

    // (2) pedido do A3: v6 chega ao ctx do cenário e separa o cache
    {
      const { scene, f } = novo();
      amb(f, { v6: true });
      const g6 = grupoAtual(scene);
      amb(f, {});
      const g5 = grupoAtual(scene);
      ok('cenário V6 com ctx.v6 e chave "@6"; V5 em outro grupo sem v6', g6 !== g5 && /@6$/.test(g6.name) && g6.userData.ctx.v6 === true && !g5.userData.ctx.v6);
    }

    // (3) V6.1 chão em corte
    {
      ok('"corte": true usa os padrões (z, 2 m, 6 m, grama → terra → argila → areia → rocha)', JSON.stringify(normalizarCorte(true, 'grama')) === JSON.stringify({ eixo: 'z', em: 2, camadas: ['grama', 'terra', 'argila', 'areia', 'rocha'], profundidade: 6 }));
      ok('sem "camadas", a de cima é o chão do cenário (pelo nome do solo ou pela cor)', normalizarCorte(true, 'areia').camadas.join() === 'areia,terra,argila,rocha'
        && normalizarCorte(true, 'capim_seco', '#C9B26A').camadas.join() === '#c9b26a,terra,argila,areia,rocha');
      ok('erros do corte para o validador', errosCorte(true).length === 0 && errosCorte({ eixo: 'y' }).length === 1 && errosCorte({ camadas: ['lava'] }).length === 1 && errosCorte({ profundidade: 200 }).length === 1);
      const P = new THREE.Vector3();
      let chaoOk = true; let frenteOk = true;
      for (const eixo of Object.keys(EIXOS_CORTE)) {
        const c = normalizarCorte({ eixo, em: 3 });
        const chao = new THREE.Mesh(geometriaChaoCortado(c));
        chao.rotation.x = -Math.PI / 2; chao.updateMatrixWorld();
        const p = chao.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) {
          P.fromBufferAttribute(p, i).applyMatrix4(chao.matrixWorld);
          const v = eixo.endsWith('x') ? P.x : P.z;
          if (eixo[0] === '-' ? v < 3 - 1e-6 : v > 3 + 1e-6) chaoOk = false;
        }
        const face = montarCorte(c); face.updateMatrixWorld(true);
        const frente = new THREE.Vector3(0, 0, 1).transformDirection(face.matrixWorld); // a face olha para o lado removido
        const k = eixo.endsWith('x') ? frente.x : frente.z;
        if (Math.abs(Math.abs(k) - 1) > 1e-9 || (eixo[0] === '-' ? k > 0 : k < 0)) frenteOk = false;
      }
      ok('chão para no corte nos 4 eixos (nenhum vértice do lado removido)', chaoOk);
      ok('face do corte virada para o lado removido (onde fica a câmera) nos 4 eixos', frenteOk);

      const c = normalizarCorte({ eixo: 'z', em: 2, camadas: ['grama', 'terra', 'argila', 'areia', 'rocha'], profundidade: 6 });
      const face = montarCorte(c);
      const fx = face.userData.faixas;
      ok('camadas na ordem (de cima para baixo, coladas, do chão até a profundidade)', fx.map((x) => x.nome).join() === c.camadas.join()
        && fx.every((x, k) => x.topo > x.base && (k === 0 || Math.abs(fx[k - 1].base - x.topo) < 1e-9)) && Math.abs(fx[0].topo + 0.04) < 1e-9 && fx.at(-1).base === -6);
      // cor por vértice: na coluna do meio, cada camada tem a cor do seu solo (variação de tom ±14%) e a ordem de cima para baixo
      const malha = face.getObjectByName('corte:face'); const pos = malha.geometry.attributes.position; const cor = malha.geometry.attributes.color;
      const tons = new Map();
      for (let i = 0; i < pos.count; i++) if (Math.abs(pos.getX(i) - 0.25) < 0.26) { const y = pos.getY(i); const k = fx.findIndex((x) => y <= x.topo + 0.31 && y >= x.base - 0.31); if (k >= 0) (tons.get(k) || tons.set(k, []).get(k)).push(cor.getX(i) + cor.getY(i) + cor.getZ(i)); }
      ok('faces da fatia com cor por vértice em faixas', tons.size === 5 && malha.material.vertexColors);
      let minY = Infinity; malha.geometry.computeBoundingBox(); minY = malha.geometry.boundingBox.min.y;
      const ped = face.getObjectByName('corte:pedras'); const M = new THREE.Matrix4(); const B = new THREE.Box3();
      const pp = ped.geometry.attributes.position;
      for (let i = 0; i < ped.count; i++) { ped.getMatrixAt(i, M); for (let j = 0; j < pp.count; j++) minY = Math.min(minY, P.fromBufferAttribute(pp, j).applyMatrix4(M).y); }
      ok(`0 vértice abaixo da profundidade (mais fundo: ${minY.toFixed(3)} m, pedrinhas incluídas)`, minY >= -6 - 1e-6);
      const cf = custo(face); const c8 = custo(montarCorte(normalizarCorte({ camadas: ['grama', 'terra', 'argila', 'areia', 'rocha', 'brita', 'lama', 'rocha'], profundidade: 20 })));
      const cl = custo(montarCorte(c, { leve: true }));
      ok(`corte ≤ 2 desenhos e ≤ 4 mil triângulos (5 camadas: ${cf.triangulos}; 8 camadas: ${c8.triangulos}; econômico: ${cl.triangulos})`, cf.desenhos <= 2 && c8.desenhos <= 2 && cf.triangulos <= 4000 && c8.triangulos <= 4000 && cl.triangulos < cf.triangulos);
      const iguais = (a, b) => { const ma = a.getObjectByName('corte:pedras'); const mb = b.getObjectByName('corte:pedras'); return bytes(ma.instanceMatrix.array).equals(bytes(mb.instanceMatrix.array)) && bytes(ma.instanceColor.array).equals(bytes(mb.instanceColor.array)) && bytes(a.getObjectByName('corte:face').geometry.attributes.position.array).equals(bytes(b.getObjectByName('corte:face').geometry.attributes.position.array)); };
      ok('corte: mesma configuração → mesmas malhas, pedrinhas e cores', iguais(face, montarCorte(c)));
      if (imprimirCusto) console.log(`corte: 5 camadas ${cf.desenhos} desenhos / ${cf.triangulos} triângulos · 8 camadas ${c8.triangulos} · econômico ${cl.triangulos}`);

      // na cena: chão inteiro e tufos inteiros somem, entram o chão cortado, a face e os tufos do lado que fica
      const { scene, f } = novo();
      const a = amb(f, { v6: true, corte: true });
      f.atualizar(1, camPos, camLook, a);
      const chaoC = scene.getObjectByName('chao:corte'); const faceC = scene.getObjectByName('corte');
      const tufos = f.decoracao.children.filter((m) => m.visible);
      let tufosOk = tufos.length === 2 && tufos.every((m) => m.name.endsWith(':corte'));
      for (const m of tufos) for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); if (M.elements[14] > 2) tufosOk = false; }
      ok('cena V6 com corte: chão inteiro escondido, chão cortado e face visíveis, mesmo material do chão', !f.chaoMesh.visible && chaoC?.visible && faceC?.visible && chaoC.material === f.chaoMesh.material && a.corte?.em === 2);
      ok('tufos e flores só do lado que fica', tufosOk);
      amb(f, { v6: true });
      ok('cena seguinte sem corte: tudo volta', f.chaoMesh.visible && !chaoC.visible && !faceC.visible && f.decoracao.children.filter((m) => m.visible).every((m) => !m.name.endsWith(':corte')));

      // cenário podado (cidade V3: rua, calçadas e prédios em volta; lotes fundidos): nada inteiro do lado removido,
      // instâncias que encostam no corte com escala 0, o que cruza o corte com plano de corte; parado na origem
      const aC = amb(f, { fundo: 'cidade', v3: true, v6: true, corte: { em: -1 } });
      f.atualizar(1, camPos, camLook, aC);
      const g = grupoAtual(scene);
      g.updateMatrixWorld(true);
      let sobra = 0; let cortadas = 0; let zeradas = 0;
      g.traverseVisible((o) => {
        if (!(o.isMesh || o.isLine || o.isPoints) || o.userData.segueCamera) return;
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        if (o.isInstancedMesh) {
          for (let i = 0; i < o.instanceMatrix.count; i++) {
            o.getMatrixAt(i, M);
            if (M.elements[0] === 0 && M.elements[5] === 0 && M.elements[10] === 0) { zeradas++; continue; }
            if (B.copy(o.geometry.boundingBox).applyMatrix4(M.premultiply(o.matrixWorld)).max.z > -1 + 0.02) sobra++;
          }
          return;
        }
        B.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
        const mats = [o.material].flat();
        if (B.max.z > -1 + 0.02) { if (mats.every((m) => m.clippingPlanes?.length === 1 && m.clippingPlanes[0].distanceToPoint(new THREE.Vector3(0, 0, 0)) < 0)) cortadas++; else sobra++; }
      });
      ok(`cenário podado no corte: ${cortadas} malha(s) cortadas no shader, ${zeradas} instância(s) tiradas, 0 sobrando (achadas: ${sobra})`, sobra === 0 && cortadas > 0 && g.position.lengthSq() === 0 && /\|corte/.test(g.name));
      const rotas = f.rotasAtuais(); const xz = (p) => (p.length === 3 ? [p[0], p[2]] : p);
      const pontosRota = Object.values(rotas).filter(Array.isArray).flat().flatMap((o) => (o && typeof o === 'object' && !Array.isArray(o) ? [...(Number.isFinite(o.z) ? [[o.x, o.z]] : []), ...(o.pts || []).map(xz), ...['a', 'b'].filter((k) => Array.isArray(o[k])).map((k) => xz(o[k]))] : []));
      ok(`rotas da vida sem nada a menos de 1 m do corte nem do lado removido (${pontosRota.length} pontos)`, pontosRota.length > 0 && pontosRota.every(([, z]) => z <= -2));
      const pares = g.userData.ctx.copias;
      f.noite(1); f.atualizar(1, camPos, camLook, aC);
      ok('cópias com plano de corte seguem as animações do original (janelas à noite)', pares.length > 0 && pares.every(([o, k]) => !o.emissive || k.emissiveIntensity === o.emissiveIntensity));
    }

    // (3b) V6.1 buraco: retângulo cavado no chão, paredes em camadas viradas para dentro, fundo, cidade recortada em volta
    {
      const b = normalizarBuraco({ x: 2, z: -1, largura: 6, comprimento: 4, profundidade: 12 }, 'asfalto');
      ok('buraco: padrões, limites e camada de cima = chão do cenário', JSON.stringify(normalizarBuraco(true)) .includes('"x0":-3,"x1":3,"z0":-3,"z1":3') && normalizarBuraco(true).profundidade === 8
        && b.x0 === -1 && b.x1 === 5 && b.z0 === -3 && b.z1 === 1 && b.camadas[0] === 'asfalto' && normalizarBuraco({ largura: 999 }).largura === 200);
      ok('erros do buraco para o validador', errosBuraco(true).length === 0 && errosBuraco({ largura: 0 }).length === 1 && errosBuraco({ camadas: ['lava'] }).length === 1 && errosBuraco({ profundidade: 99 }).length === 1 && errosBuraco('x').length === 1);
      const B = new THREE.Box3(); const caixa = (x0, x1, z0, z1) => B.set(new THREE.Vector3(x0, 0, z0), new THREE.Vector3(x1, 1, z1));
      ok('buraco: caixa fora fica, dentro sai, na borda cruza', ladoCaixa(b, caixa(6, 7, 0, 0.5)) === 'fica' && ladoCaixa(b, caixa(0, 1, -2, 0)) === 'sai' && ladoCaixa(b, caixa(4, 6, 0, 0.5)) === 'cruza');
      // chão com furo: nenhum triângulo com o centro dentro do buraco, área = plano inteiro menos o buraco
      const geo = geometriaChaoCortado(b).toNonIndexed(); const p = geo.attributes.position; const P = new THREE.Vector3(); let dentro = 0; let area = 0;
      const t = new THREE.Triangle();
      for (let i = 0; i < p.count; i += 3) {
        t.set(...[0, 1, 2].map((j) => new THREE.Vector3(p.getX(i + j), 0, -p.getY(i + j)))); t.getMidpoint(P); area += t.getArea();
        if (P.x > b.x0 && P.x < b.x1 && P.z > b.z0 && P.z < b.z1) dentro++;
      }
      ok(`chão com furo do buraco (área ${Math.round(area)} m², 0 triângulo dentro)`, dentro === 0 && Math.abs(area - (1400 * 1400 - 24)) < 1);
      const g = montarCorte(b); g.updateMatrixWorld(true);
      const faces = []; g.traverse((o) => { if (o.name === 'buraco:face') faces.push(o); });
      const centro = new THREE.Vector3(b.x, -6, b.z);
      const dentroDasParedes = faces.every((o) => { const n = new THREE.Vector3(0, 0, 1).transformDirection(o.matrixWorld); const q = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld); return n.dot(centro.clone().sub(q)) > 0; });
      const bb = new THREE.Box3().setFromObject(g.getObjectByName('buraco:face'));
      ok('buraco: 4 paredes viradas para dentro, fundo na profundidade, camadas até o fundo', faces.length === 4 && dentroDasParedes && g.getObjectByName('buraco:fundo').position.y === -12 && g.userData.faixas.at(-1).base === -12 && bb.min.y >= -12 - 1e-6);
      const cb = custo(g);
      ok(`buraco leve (${cb.desenhos} desenhos, ${cb.triangulos} triângulos)`, cb.desenhos <= 9 && cb.triangulos <= 6000);

      // na cidade: chão inteiro some, entram chão furado e paredes; o que cruza o buraco é recortado no shader (4 planos, intersecção)
      const { scene, f } = novo();
      const a = amb(f, { fundo: 'cidade', v3: true, v6: true, buraco: { x: 0, z: 0, largura: 8, comprimento: 8, profundidade: 15 } });
      f.atualizar(1, camPos, camLook, a);
      const gC = grupoAtual(scene); gC.updateMatrixWorld(true);
      const c = a.corte;
      let sobra = 0; let cortadas = 0; const M = new THREE.Matrix4();
      gC.traverseVisible((o) => {
        if (!(o.isMesh || o.isLine || o.isPoints) || o.userData.segueCamera) return;
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        if (o.isInstancedMesh) { for (let i = 0; i < o.instanceMatrix.count; i++) { o.getMatrixAt(i, M); if (M.elements[0] === 0 && M.elements[5] === 0 && M.elements[10] === 0) continue; if (ladoCaixa(c, B.copy(o.geometry.boundingBox).applyMatrix4(M.premultiply(o.matrixWorld))) !== 'fica') sobra++; } return; }
        if (ladoCaixa(c, B.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)) === 'fica') return;
        if ([o.material].flat().every((m) => m.clipIntersection && m.clippingPlanes?.length === 4 && m.clippingPlanes.every((pl) => pl.distanceToPoint(new THREE.Vector3(0, 0, 0)) < 0))) cortadas++; else sobra++;
      });
      ok(`cidade com buraco: ${cortadas} malha(s) recortadas, 0 sobrando dentro (achadas: ${sobra}), parada na origem`, a.corte?.buraco && sobra === 0 && cortadas > 0 && gC.position.lengthSq() === 0 && /buraco/.test(gC.name)
        && !f.chaoMesh.visible && scene.getObjectByName('chao:corte')?.visible && scene.getObjectByName('buraco')?.visible);
      const rotas = f.rotasAtuais(); const xz = (q) => (q.length === 3 ? [q[0], q[2]] : q);
      const pts = Object.values(rotas).filter(Array.isArray).flat().flatMap((o) => (o && typeof o === 'object' && !Array.isArray(o) ? [...(Number.isFinite(o.z) ? [[o.x, o.z]] : []), ...(o.pts || []).map(xz), ...['a', 'b'].filter((k) => Array.isArray(o[k])).map((k) => xz(o[k]))] : []));
      ok(`rotas da vida longe do buraco (${pts.length} pontos, nenhum a menos de 1 m)`, pts.length > 0 && pts.every(([x, z]) => !(x > -5 && x < 5 && z > -5 && z < 5)));
      amb(f, { fundo: 'cidade', v3: true, v6: true });
      ok('cena seguinte sem buraco: tudo volta', f.chaoMesh.visible && !scene.getObjectByName('buraco').visible);
    }

    // (4) V6.2 fundo povoado
    {
      const M = new THREE.Matrix4(); const V = new THREE.Vector3();
      for (const tipo of TIPOS) {
        const p = criarPovoado(tipo);
        // vértice (XZ) mais perto da câmera (origem do grupo); o ponto mais perto dentro de uma face de até 30 m a 100 m
        // fica no máximo 1,2 m mais perto que o vértice: a meta vira ≥ 101,2 m nos vértices
        let perto = Infinity;
        for (const m of p.children) {
          const pos = m.geometry.attributes.position;
          for (let i = 0; i < m.count; i++) {
            m.getMatrixAt(i, M);
            for (let j = 0; j < pos.count; j++) { V.fromBufferAttribute(pos, j).applyMatrix4(M); perto = Math.min(perto, Math.hypot(V.x, V.z)); }
          }
        }
        const cAlto = custo(Object.assign(p, { visible: true }));
        const p2 = criarPovoado(tipo);
        p2.visible = true;
        densidadePovoado(p2, 0.5);
        const cEco = custo(p2);
        const det = p.children.every((m, i) => bytes(m.instanceMatrix.array).equals(bytes(p2.children[i].instanceMatrix.array)) && bytes(m.userData.base).equals(bytes(p2.children[i].userData.base)));
        ok(`povoado ${tipo}: nada a menos de 100 m (vértice mais perto: ${perto.toFixed(1)} m)`, perto >= 101.2);
        ok(`povoado ${tipo}: ≤ 4 desenhos e ≤ 40 mil triângulos no alto (${cAlto.desenhos} / ${cAlto.triangulos}); econômico com metade dos itens (${cEco.instancias} de ${cAlto.instancias})`,
          cAlto.desenhos <= 4 && cAlto.triangulos <= 40000 && cEco.triangulos <= cAlto.triangulos * 0.6 && cEco.instancias <= cAlto.instancias * 0.6);
        ok(`povoado ${tipo}: mesma semente → mesmas matrizes e cores`, det);
        ok(`povoado ${tipo}: InstancedMesh com MeshBasicMaterial + cor por vértice e por instância, sem névoa, fora do GTAO`,
          p.children.every((m) => m.isInstancedMesh && m.material.type === 'MeshBasicMaterial' && m.material.vertexColors && !m.material.fog && m.instanceColor && m.userData.semAO === true));
        if (imprimirCusto) console.log(`povoado ${tipo}: alto ${cAlto.desenhos} desenhos / ${cAlto.triangulos} triângulos / ${cAlto.instancias} instâncias · econômico ${cEco.triangulos} / ${cEco.instancias} · mais perto ${perto.toFixed(1)} m (anel ${POVOADO_RAIO.join('–')} m)`);
      }
      ok('tipo pelo cenário (bairro → casas, cidade → prédios, campo → árvores; deserto, praia e interior sem)',
        tipoPovoado('bairro') === 'casas' && tipoPovoado('cidade') === 'predios' && tipoPovoado('campo') === 'arvores' && !tipoPovoado('deserto') && !tipoPovoado('praia') && !tipoPovoado('interior'));
      const { scene, f } = novo();
      const vis = () => scene.children.filter((o) => o.name.startsWith('povoado:') && o.visible);
      const a = amb(f, { v6: true, fundo: 'bairro' });
      const camLonge = new THREE.Vector3(37, 9, -21);
      f.atualizar(0, camLonge, camLook, a);
      const pv = vis();
      ok('cena V6 no bairro: povoado de casas visível, seguindo a câmera em XZ', pv.length === 1 && pv[0].name === 'povoado:casas' && pv[0].position.x === 37 && pv[0].position.z === -21 && pv[0].position.y === 0);
      const n1 = pv[0].getObjectByName('povoado:paredes').count;
      amb(f, { v6: true, fundo: 'bairro', povoado: 0.5 });
      const n05 = pv[0].getObjectByName('povoado:paredes').count;
      ok(`"povoado": 0.5 corta os itens pela metade (${n1} → ${n05}); false e interior desligam`, Math.abs(n05 - n1 / 2) <= 1
        && (amb(f, { v6: true, fundo: 'bairro', povoado: false }), vis().length === 0) && (amb(f, { v6: true, fundo: 'cozinha' }), vis().length === 0));
      const eco = novo({ texturaLeve: true });
      amb(eco.f, { v6: true, fundo: 'bairro' });
      ok('perfil econômico: metade das casas', Math.abs(eco.scene.getObjectByName('povoado:paredes').count - n1 / 2) <= 1);
      const corBase = (h) => (amb(f, { v6: true, fundo: 'campo', horario: h }), scene.getObjectByName('povoado:pinheiros').instanceColor.array.slice(0, 3));
      const dia = corBase('tarde'); const noite = corBase('noite');
      ok('perspectiva aérea segue o céu (noite mais escura que a tarde)', noite[0] + noite[1] + noite[2] < (dia[0] + dia[1] + dia[2]) * 0.6);
    }

    // (5) V6.3 raios de sol
    {
      const { scene, f } = novo();
      const raios = scene.getObjectByName('raios_sol');
      const ver = (extra, t = 3) => { const a = amb(f, extra); f.atualizar(t, camPos, camLook, a); return raios.visible; };
      ok('raios: V6 à tarde com sol; não na V5, à noite, com "raios": false, no nublado nem de dia sem o disco do sol',
        ver({ v6: true }) && !ver({}) && !ver({ v6: true, horario: 'noite' }) && !ver({ v6: true, raios: false }) && !ver({ v6: true, clima: 'chuva' }) && !ver({ v6: true, horario: 'dia' }) && ver({ v6: true, horario: 'dia', sol: true }));
      ok('raios: 1 desenho, MeshBasicMaterial transparente com cor por vértice, sem escrever profundidade',
        custo(raios).desenhos === 1 && raios.material.type === 'MeshBasicMaterial' && raios.material.transparent && raios.material.vertexColors && raios.material.depthWrite === false && !raios.material.fog);
      const quat = (t) => (ver({ v6: true }, t), raios.quaternion.clone());
      const q1 = quat(4); quat(9); const q1b = quat(4);
      const giro = q1.angleTo(quat(4 + 1));
      ok(`raios em volta do disco do sol, girando por t (${GIRO_RAIOS} rad/s) e iguais fora de ordem`,
        (ver({ v6: true }), raios.position.equals(f.sol.position)) && q1.equals(q1b) && Math.abs(giro - GIRO_RAIOS) < 1e-6);
      const c = raios.geometry.attributes.color.array; const p = raios.userData.ponta;
      ok('raios: claros no sol e na cor do céu na ponta', p[0] === 0 && p[1] === 1 && c[0] + c[1] + c[2] > c[3] + c[4] + c[5]);
    }
  } finally {
    if (semDocumento) delete globalThis.document;
  }
  return casos;
}

export function testarAmbienteV6() {
  return casosAmbiente().filter(([, c]) => !c).map(([n]) => n);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const casos = casosAmbiente(process.argv.includes('--custo'));
  for (const [n, c] of casos) console.log(`${c ? '✓' : '✗'} ${n}`);
  const falhas = casos.filter(([, c]) => !c).length;
  console.log(falhas ? `${falhas} falha(s)` : 'ambiente V6: tudo certo');
  process.exit(falhas ? 1 : 0);
}
