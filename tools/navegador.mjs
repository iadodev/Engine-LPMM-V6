// Acha um Chrome/Edge/Brave instalado (o render usa o navegador que já existe no computador).
import fs from 'node:fs';
import path from 'node:path';

export function acharNavegador() {
  const env = process.env.CHROME_PATH;
  if (env && fs.existsSync(env)) return env;
  const L = process.env.LOCALAPPDATA || '';
  const lista = process.platform === 'win32'
    ? [
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
      path.join(L, 'Google\\Chrome\\Application\\chrome.exe'), 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
      'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe',
    ]
    : process.platform === 'darwin'
      ? [
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
        '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser', '/Applications/Chromium.app/Contents/MacOS/Chromium',
      ]
      : ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge', '/snap/bin/chromium'];
  const achado = lista.find((p) => fs.existsSync(p));
  if (achado) return achado;
  // Chromium do Playwright/Puppeteer (sessões na nuvem e Linux sem Chrome instalado)
  const bases = ['/opt/pw-browsers', path.join(process.env.HOME || '', '.cache', 'ms-playwright'), path.join(process.env.HOME || '', '.cache', 'puppeteer', 'chrome')];
  for (const b of bases) {
    if (!fs.existsSync(b)) continue;
    for (const d of fs.readdirSync(b).filter((x) => /^(chromium|chrome)/.test(x) && !/headless/.test(x)).sort().reverse()) {
      for (const sub of ['chrome-linux64/chrome', 'chrome-linux/chrome', 'chrome-win/chrome.exe', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium']) {
        const p = path.join(b, d, sub);
        if (fs.existsSync(p)) return p;
      }
      const fundo = path.join(b, d);
      for (const f of fs.readdirSync(fundo)) { const p = path.join(fundo, f, 'chrome'); if (fs.existsSync(p)) return p; }
    }
  }
  return undefined;
}
