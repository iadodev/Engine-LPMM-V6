# Ativação controlada do motor Rust (etapa 18)

Estado: **desde 2026-12-07 o padrão é o motor Rust**, por ordem explícita do
criador ("não testa, só troca"), sem rodar os testes dos outros projetos e
sem zerar o checklist abaixo. Base da decisão (PROVA-FINAL com código 0):
comparação PERTO — exemplo-v5 4,3% e cidade 3,8% dos pixels — e final do
exemplo-v5 em ~137–149 s no Rust contra 476 s no JS (`--sem-cache`), RAM
dentro do orçamento com 1 trabalhador.

- Sem `--motor`: Rust. Se o comando trouxer opção que o Rust ainda não sabe
  (ex.: `--qualidade` do Render Studio, `--perfil`, `--corrigir`, `--de`,
  `--ate`, `--sem-cache`), vai pelo JS sozinho, com aviso de uma linha.
- `--motor js`: motor JS/Chrome, reserva permanente (nada foi apagado).
- `--motor rust`: Rust forçado; opção sem suporte para com erro claro.
- O exe usado é `rust/target/release/mundomodelado-render.exe` (compilado
  do zip "correcoes-encoder-qsv"). Se o disco D: falhar ao compilar, use
  `CARGO_TARGET_DIR` em C: e aponte `MM_RENDER_RUST` para o exe novo.

## Como usar o motor Rust hoje

Na raiz do kit, um trabalhador por vez:

```powershell
npm run video -- projects/<nome> --motor rust --previa --trabalhadores 1
npm run video -- projects/<nome> --motor rust --trabalhadores 1
```

- Com `--motor js`: fluxo antigo (JS/Chrome), intacto.
  `--motor=rust` também vale. Valor ausente ou inválido para com erro claro
  (código 2) antes de renderizar qualquer coisa.
- A validação do storyboard é a mesma nos dois motores e roda antes do
  desvio. Com `--motor rust` não abre Chrome: exporta o pacote `.mmcena`
  sem navegador, desenha com o exe Rust e junta áudio/capa/legendas pelo
  caminho de sempre.
- Opções aceitas no modo Rust: `--previa`, `--sem-som`, `--detalhes` e
  `--trabalhadores <n>` (o Rust usa sempre 1; outro valor é ignorado com
  aviso). Qualquer outra opção (ex.: `--de`, `--ate`, `--perfil`,
  `--qualidade`) é recusada com mensagem clara — para ela, use o motor
  padrão, sem `--motor rust`.
- Requisitos: `ffmpeg` no PATH e o exe `mundomodelado-render.exe`
  encontrável (abaixo). Sem um dos dois, o comando para com erro claro e o
  vídeo anterior, se havia, fica intacto (o `render/relatorio.json` pode
  ser atualizado com a falha).

### Compilar no PC e prova final

A entrega não traz .exe pronto: só código Rust, compilado no PC. Na raiz do kit, `COMPILAR-RUST.bat`
(dois cliques) ou `powershell -ExecutionPolicy Bypass -File
.\COMPILAR-RUST.ps1` roda `cargo build --release` dentro de `rust\` e
deixa o exe em `rust\target\release\mundomodelado-render.exe` (item 2 da
busca abaixo). Sem
cargo no PC, o script para com mensagem clara pedindo permissão para
instalar o Rust — ele não instala nada. O resultado fica em
`compilar-rust-resultado.txt` (log completo em `compilar-rust.log`),
mesmo em falha.

**V7 — Linux e Mac:** `sh COMPILAR-RUST.sh` faz o mesmo (sem instalar nada) e deixa
`rust/target/release/mundomodelado-render`. O motor escolhe o backend pelo sistema: DX12 no
Windows, Metal no Mac, Vulkan/GL no Linux; sem placa, usa o adaptador de software (no Linux, o
pacote `mesa-vulkan-drivers`). `MM_RUST_BACKEND=dx12|vulkan|gl|metal` força um.

`PROVA-FINAL.ps1` (na raiz do kit) junta a prova num script só, um passo
de cada vez e `--trabalhadores 1` onde a opção existe: compila
(`COMPILAR-RUST.ps1`; sem cargo, para pedindo permissão e não prova com
exe velho), compara JS×Rust (`tools/comparar-motores.mjs`), mede
RAM/tempo (`tools/medir-rust.ps1`) e renderiza o final com
`--motor rust`, no projeto `projects/_teste-comparacao` (ou
`-Projeto projects/_teste-<nome>`). No fim gera
`prova-final-resultados.zip` para devolver, mesmo em falha, junto de
`prova-final-resultado.txt` com o código de cada passo.

### Onde o exe é procurado (nesta ordem)

É a ordem real de `acharExe` em `tools/render-rust.mjs`:

1. Variável de ambiente `MM_RENDER_RUST` (caminho do exe; relativo é
   resolvido a partir da raiz do kit). Se apontar para arquivo que não
   existe, é erro claro — **não** cai para os próximos itens.
2. `rust/target/release/mundomodelado-render.exe` (compilado no kit).

### Saídas

| | Prévia (`--previa`) | Final |
|---|---|---|
| Vídeo | `render/previa.mp4` (540×960, até 24 fps) | `render/video.mp4` (1080×1920) |
| Capa | — | `render/capa.png` |
| Legendas | — | `render/legendas.srt` (se há palavras) |
| Relatório | `render/relatorio.json` com `motor: "rust"` | idem |

Inspetor, `folha.jpg` e `folha-problemas.jpg` usam Chrome: no modo Rust
são pulados e declarados no terminal e no `relatorio.json`
(`conferencia.pulado`). O pacote exportado fica em
`render/cache-rust/pacote.mmcena` e hoje é reexportado a cada rodada
(sem cache de pacote ainda).

O que já entra no vídeo Rust: cena 3D com personagens/animação, sombra do
sol, ACES/grade de cor, placas/escritas de canvas, áudio e capa. O que
ainda não entra está no checklist abaixo — nada some em silêncio: o
manifesto do pacote (`naoExportado`) e a saída do exe contam o que foi
pulado ou simplificado.

## Critérios objetivos para um dia virar padrão

Só trocar o padrão quando **todos** estiverem provados no PC do criador
(Windows 11, i5-8265U, Intel UHD 620, 8 GB, `--trabalhadores 1`, um render
por vez) e o criador aprovar explicitamente:

1. **Etapa 15 — compatibilidade V1–V5:** fixtures V1–V5 e cópias
   `_teste-*` exportam e conferem sem perda declarada nova; check/testes
   do kit passando e hashes de expansão inalterados.
2. **Etapa 16 — comparação visual dentro do limiar:** em projeto
   `_teste-*` real, pela régua de `docs/COMPARACAO-VISUAL-RUST.md`, o pior
   quadro fica **VISUALMENTE IGUAL** (menos de 1% dos pixels com diferença
   acima de 8), com diferença média e pior quadro registrados. Resultado
   PERTO (1–5%) não aprova sozinho: só com a folha conferida e aceite
   explícito do criador registrado. DIFERENTE (> 5%) reprova.
3. **Etapa 17 — RAM e tempo no orçamento:** pico total amostrado
   Node + Rust + ffmpeg ≤ 1,2 GB (1228,8 MB) na prévia e ≤ 1,7 GB
   (1740,8 MB) no final, no projeto pesado de referência, medido por
   `tools/medir-rust.ps1` (ver `docs/MEDICAO-RUST.md`); tempo total dos
   dois comandos registrado e comparado ao JS no mesmo projeto/perfil/
   máquina, sem regressão que o criador não aceite.
4. **Checklist abaixo zerado** — ou cada item restante aceito
   explicitamente pelo criador, item a item (aceite genérico não vale).
5. **Um vídeo real completo** (final 1080×1920, com áudio, capa e
   legendas) gerado pelo Rust e conferido pelo criador.

A troca, quando aprovada, é uma linha: o padrão de `motor` em
`tools/video.mjs` passa de `'js'` para `'rust'`, mantendo `--motor js`
como reserva permanente. Depois da troca, conferir numa cópia `_teste-*`
(prévia + final, `relatorio.json` com `motor: "rust"`) antes de fechar.

## Checklist do que falta antes de virar padrão

Visual (declarado no código: `tools/exportar-cena.mjs`,
`tools/render-rust.mjs`, `rust/src/desenho.rs`):

- [ ] Camada 2D/DOM: títulos, textos, guias, cartões, rótulos flutuantes
      e sobreposições ainda não entram no vídeo Rust.
- [ ] Legendas queimadas (DOM) ainda não entram; o `legendas.srt` vai à
      parte.
- [ ] Efeitos DOM/pós do player: flash, lupa/janela/PiP, tela dividida,
      relâmpago.
- [ ] Pós de tela cheia: GTAO, bloom e bokeh ainda não reproduzidos
      (ACES/grade e sombra do sol já entram).
- [ ] Ordenação de transparentes por distância (hoje blend sem ordenar;
      ACES por fragmento, diferente da mistura linear do JS).
- [ ] Ambiente PMREM (`scene.environment`) não exportado.
- [ ] `ShaderMaterial` próprios que não são o domo (GLSL não exportado,
      só hash) e materiais com `onBeforeCompile` (desenha sem ele).
- [ ] Points, LineSegments e sprites: nó exportado, desenho não.
- [ ] Mapas além de difuso/emissivo; `morphAttributes` só com nomes, sem
      dados; normal sem matriz normal completa.
- [ ] Horário dinâmico interpolado (lista/ciclo): usa só o primeiro
      horário.
- [ ] Fonte das texturas de canvas pode ser substituída pela fonte do
      sistema (registrado no manifesto); normal/cor quantizadas podem
      mudar o facetado de leve — conferir na etapa 16.

Fluxo e opções:

- [ ] Inspetor/folha/folha-problemas no modo Rust (hoje pulados,
      declarados) — ou substituto sem Chrome aprovado.
- [ ] Cache de pacote por cena no modo Rust (hoje reexporta sempre).
- [ ] Opções `--de/--ate/--perfil/--qualidade` (e qualquer outra fora da
      lista aceita) no modo Rust — hoje recusadas com mensagem clara.
- [ ] Render Studio sem seletor de motor: o final passa por
      `tools/video.mjs` (herdaria um futuro padrão), o rascunho chama o
      render JS direto. Decidir e declarar antes de virar padrão.
- [ ] Sem fallback automático: se o exe/GPU falhar, o comando para com
      erro (não volta sozinho para o JS). Decidir se o padrão futuro
      exige fallback ou se o erro claro + `--motor js` basta.

Provas no PC do criador:

- [ ] Etapa 15 (compat V1–V5) aprovada.
- [ ] Etapa 16 (comparação visual dentro do limiar) aprovada.
- [ ] Etapa 17 (RAM/tempo no orçamento) aprovada.
- [ ] Vídeo real completo pelo Rust conferido pelo criador.

## Volta atrás (rollback)

- **Hoje:** não há o que desfazer. Tirar o `--motor rust` do comando (ou
  usar `--motor js`) volta ao motor JS na hora. O render JS/Chrome não foi
  alterado pela migração; projetos, storyboards e saídas são os mesmos nos
  dois motores, e nenhum arquivo de projeto precisa ser convertido.
- **Se um dia o padrão virar Rust e der problema:** reverter é voltar a
  linha do padrão em `tools/video.mjs` de `'rust'` para `'js'` (ou, sem
  mexer em código, rodar com `--motor js`). O JS continua no kit como
  reserva permanente; nada é apagado na ativação.

## O que explicitamente NÃO foi feito

- (Superado em 2026-12-07: o padrão foi trocado para Rust; ver "Estado" no topo.)
- O render JS/Chrome **não** foi removido, desativado nem alterado por
  esta etapa; `--motor js` não é legado, é a reserva oficial.
- Nenhum critério das etapas 15–17 é dado como provado aqui, e nenhum
  item do checklist foi implementado nesta etapa — ela só documenta a
  ativação controlada.
- Não há fallback automático Rust → JS em caso de falha do exe/GPU.
- O Render Studio não ganhou seletor de motor.
