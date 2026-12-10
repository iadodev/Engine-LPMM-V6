// Servidor estático mínimo (sem dependências). Uso: npm run preview
// Também é importado pelo render (tools/render.mjs) com startServer(0) para usar uma porta livre.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.md': 'text/plain; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wav': 'audio/wav',
  '.mp4': 'video/mp4',
};

export function startServer(port = 5173) {
  const server = http.createServer((req, res) => {
    let rel;
    try { rel = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end('bad request'); return; }
    if (rel === '/api/projetos') {
      const dir = path.join(root, 'projects');
      const lista = fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory() && !d.name.startsWith('_') && fs.existsSync(path.join(dir, d.name, 'storyboard.json'))).map((d) => {
        const v = path.join(dir, d.name, 'render', 'video.mp4');
        return { nome: d.name, video: fs.existsSync(v) ? `/projects/${d.name}/render/video.mp4` : null, folha: fs.existsSync(path.join(dir, d.name, 'render', 'folha.jpg')) ? `/projects/${d.name}/render/folha.jpg` : null };
      }) : [];
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }).end(JSON.stringify(lista));
      return;
    }
    // Redireciona (em vez de servir direto) para que os caminhos relativos da página (./main.js) funcionem.
    if (rel === '/' || rel === '/preview') { res.writeHead(302, { Location: '/preview/estudio.html' }).end(); return; }
    const file = path.resolve(root, `.${path.sep}${rel}`);
    // só arquivos DENTRO do kit (o separador no fim evita pastas vizinhas com nome parecido)
    if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403).end('forbidden'); return; }
    // Segredos nunca são servidos.
    if (/(^|[\\/])(\.env|\.voz)([\\/]|$)/.test(path.relative(root, file))) { res.writeHead(403).end('forbidden'); return; }
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404).end('not found'); return; }
      res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(data);
    });
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    // por padrão só este computador acessa; "--rede" (ou ESTUDIO_REDE=1) libera para a rede local
    server.listen(port, process.argv.includes('--rede') || process.env.ESTUDIO_REDE ? '0.0.0.0' : '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const port = Number(process.env.PORT) || 5173;
  startServer(port)
    .then(async ({ port: p }) => {
      const os = await import('node:os');
      const rede = Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => `http://${i.address}:${p}`);
      const naRede = process.argv.includes('--rede') || process.env.ESTUDIO_REDE;
      console.log(`Estúdio em http://localhost:${p}${naRede && rede.length ? `  ·  no celular (mesma rede Wi-Fi): ${rede[0]}` : '  ·  para abrir no celular da mesma rede: npm run estudio -- --rede'}`);
    })
    .catch((e) => { console.error(e.code === 'EADDRINUSE' ? `A porta ${port} já está em uso (talvez o preview já esteja aberto).` : e.message); process.exit(1); });
}
