// Marcadores de etapa para quem acompanha um comando de fora (ex.: o Render Studio).
// Só aparecem quando a variável MM_ETAPAS=1 está definida; no terminal comum a saída não muda.
//   @@etapa <chave> [texto]
export function etapa(chave, texto = '') {
  if (process.env.MM_ETAPAS === '1') console.log(`@@etapa ${chave}${texto ? ` ${texto}` : ''}`);
}
