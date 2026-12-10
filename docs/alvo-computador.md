## Onde você está rodando: COMPUTADOR (Windows, Mac ou Linux)
- Você roda no computador do criador (Claude Code ou outro agente). Os arquivos ficam na pasta do kit; diga o caminho de `render/video.mp4`.
- Navegador: Chrome, Edge, Brave ou Chromium instalado (ou `CHROME_PATH`). ffmpeg no PATH (Windows: `winget install ffmpeg`; Mac: `brew install ffmpeg`).
- Voz grátis (Kokoro, ~0,5–1 GB em `.voz/`) ou paga (ElevenLabs, chave no `.env`). Peça permissão antes de instalar.
- Com placa de vídeo o render é rápido (na V4 os "lotes" ligam sozinhos e juntam peças paradas); `--trabalhadores N` usa mais núcleos. No player, o perfil `auto` detecta o computador. Prévia: `npm run video -- projects/<nome> --previa`.
