// MundoModelado Render Studio: painel web local para gerar a voz, preparar os arquivos e renderizar os vídeos.
//   npm run studio                    → http://localhost:8787 (só este computador)
//   npm run studio -- --porta 9000    → outra porta (se estiver ocupada, usa a próxima livre)
//   npm run studio -- --rede          → também na rede Wi-Fi, com código de pareamento
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { iniciarRenderStudio } from './studio/servidor.mjs';
import { criarRotasVozLegadas } from './voz/servidor.mjs';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const valor = (n) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };
const porta = Number(valor('porta') || process.env.PORT) || 8787;

try {
  const s = await iniciarRenderStudio(raiz, { porta, rede: args.includes('--rede'), rotasExtras: criarRotasVozLegadas(raiz) });
  const sair = () => { console.log('\nDesligando o Render Studio…'); s.encerrar(); setTimeout(() => process.exit(0), 1500).unref(); };
  process.on('SIGINT', sair);
  process.on('SIGTERM', sair);
} catch (e) {
  console.error(`Não consegui iniciar o Render Studio: ${e.message}`);
  process.exit(1);
}
