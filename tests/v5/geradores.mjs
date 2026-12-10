// Autoteste da V5 (tokens): geradores, membros, rótulos em lote, grupos e câmera curta. Usado pelo npm run check.
// Devolve a lista do que falhou (vazia = tudo certo).
export function testarGeradores(prepararStoryboard) {
  const sb = { versao: 5, diretor: false, contexto: false, vida: false, creditos: false, mundo: {
    objetos: [{ id: 'casas', gerar: 'grade', n: 6, linhas: 2, origem: [0, -9], passo: [5, 18], assets: ['casa_simples', 'sobrado'], escala: 0.5, virar: 'para_rua' },
      { gerar: 'circulo', nome: 'bancos', n: 4, centro: [0, 0], raio: 5, asset: 'banco', virar: 'centro' },
      { gerar: 'espalhar', nome: 'arv', n: 5, area: [-10, -10, 10, 10], asset: 'arvore_redonda' },
      { gerar: 'ao_longo', nome: 'postes', n: 3, pontos: [[0, 0], [10, 0], [10, 10]], asset: 'poste', virar: 'caminho' },
      { gerar: 'pilha', nome: 'cx', n: 3, pos: [2, 2], asset: 'caixa' },
      { gerar: 'prateleira', nome: 'pote', n: 4, colunas: 2, origem: [0, 3], passo: [0.5, 0.4], base: 1, asset: 'caixa' }],
    personagens: [{ gerar: 'fileira', nome: 'gente', n: 4, origem: [8, -4.5], passo: [4.5, 0], zigue: [0, 9], preset: 'pessoa', variar: { genero: ['f', 'm'] } }],
    escritas: [{ rotulos: 'casas', textos: 'Casa {n}' }, { rotulos: 'casas[0..1]', textos: ['A', 'B'], ids: 'x_{n}' }, { rotulos: 'casas[2]', textos: 'arquivo:nomes.txt', ids: 'y' }] },
  cenas: [{ dur: 3, camera: 'geral:casas', grupos: [{ grupo: 'gente', andar: [6, 0], alternar: true, ate: '+2.9' }] },
    { dur: 3, camera: 'sobrevoo:casas', objetos: [{ id: 'casas.ultima', cor: '#f00' }], grupos: [{ grupo: 'gente', acao: 'ir_para', alvo: 'casas', ate: '+2' }] },
    { dur: 3, camera: 'segue:gente[1]', oculta: 'casas[0..2]', grupos: [{ grupo: 'gente', ir_para: [0, 0], formacao: 'roda', acao: 'wave' }] },
    { dur: 3, camera: 'entra:casas[-1]' }] };
  const { sb: x, avisos } = prepararStoryboard(sb, { lerArquivo: (n) => (n === 'nomes.txt' ? 'Zé\n' : null) });
  const [c0, c1, c2, c3] = x.cenas;
  const de = (c, p) => c.objetos.filter((o) => o.id.startsWith(p));
  const casas = de(c0, 'casas_'); const b = de(c0, 'bancos_'); const a = de(c0, 'arv_'); const po = de(c0, 'postes_'); const cx = de(c0, 'cx_'); const pt = de(c0, 'pote_');
  const g = c0.personagens.filter((o) => o.id.startsWith('gente_'));
  const g1 = c1.personagens.filter((o) => o.id.startsWith('gente_'));
  const g2 = c2.personagens.filter((o) => o.id.startsWith('gente_'));
  const casos = [
    ['sem avisos', !avisos.length],
    ['grade (2 fileiras, olham para a rua, modelos alternados)', casas.length === 6 && casas[1].pos[1] === 9 && casas[1].giro === 180 && casas[0].giro === 0 && casas[2].pos[0] === 5 && casas[1].asset === 'sobrado'],
    ['círculo olhando para o centro', b[0].pos[1] === 5 && b[0].giro === 180],
    ['espalhar sem encostar', a.length === 5 && a.every((p, i) => a.every((q, j) => i === j || Math.hypot(p.pos[0] - q.pos[0], p.pos[1] - q.pos[1]) >= 2.5))],
    ['ao_longo do caminho', po[1].pos[0] === 10 && po[1].pos[1] === 0 && po[2].pos[1] === 10 && po[0].giro === 90],
    ['pilha', cx[2].pos.length === 3 && cx[2].pos[1] === 2],
    ['prateleira', pt[3].pos[1] === 1.4 && pt[3].pos[0] === 0.5],
    ['fileira + variar + semente própria', g[1].pos[0] === 12.5 && g[1].pos[1] === 4.5 && g[1].genero === 'm' && g[1].semente === 107],
    ['grupo andar alternando', g[0].movimentos[0].para[0] === 14 && g[1].movimentos[0].para[0] === 6.5],
    ['rótulos por molde, lista com faixa e arquivo', c0.escritas.find((e) => e.id === 'tag_casas_1')?.texto === 'Casa 1' && c0.escritas.find((e) => e.id === 'x_2')?.texto === 'B' && c0.escritas.find((e) => e.id === 'y')?.ancora === 'casas_3'],
    ['câmera "geral:grupo"', c0.camera.alvos?.length === 6 && c0.camera.plano === 'geral'],
    ['câmera "sobrevoo:grupo"', c1.camera.tipo === 'drone' && Array.isArray(c1.camera.centro)],
    ['membro .ultima', c1.objetos.find((o) => o.id === 'casas_6')?.cor === '#f00'],
    ['ir_para cada_um_na_sua (frente da casa)', g1[0].movimentos[0].para[1] === -6.8],
    ['câmera "segue:membro"', c2.camera.tipo === 'segue' && c2.camera.alvo === 'gente_2'],
    ['oculta faixa de membros', !c2.objetos.some((o) => ['casas_1', 'casas_2', 'casas_3'].includes(o.id)) && c2.objetos.some((o) => o.id === 'casas_4')],
    ['ir_para em roda + ação', g2[0].acoes?.[0]?.clip === 'wave' && g2[0].movimentos[0].para[1] > 0],
    ['câmera "entra:" aproxima do membro', c3.camera.alvo === 'casas_6' && c3.camera.aproxima < 1],
  ];
  // animais em grupo: bando/rebanho curto, fase variada, determinístico
  const sbAnimais = { versao: 5, diretor: false, contexto: false, vida: false, creditos: false,
    mundo: { objetos: [{ grupo: { asset: 'vaca', n: 6, area: [-8, -6, 8, 2], nome: 'rebanho', pastar: true } }] },
    cenas: [{ dur: 3, camera: 'geral:rebanho' }] };
  const ra = prepararStoryboard(sbAnimais); const rb = prepararStoryboard(sbAnimais);
  const reb = ra.sb.cenas[0].objetos.filter((o) => o.id.startsWith('rebanho_'));
  casos.push(
    ['animais em grupo (6, fase variada, pastar alternado)', reb.length === 6 && new Set(reb.map((o) => o.params.fase)).size === 6 && reb.some((o) => o.params.comportamento === 'pastar')],
    ['animais em grupo determinístico + câmera do grupo', JSON.stringify(ra.sb) === JSON.stringify(rb.sb) && ra.sb.cenas[0].camera.alvos?.length === 6 && !ra.avisos.length],
  );
  return casos.filter(([, ok]) => !ok).map(([n]) => n);
}
