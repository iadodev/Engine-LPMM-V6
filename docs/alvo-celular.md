## Onde você está rodando: CELULAR (app do Claude, sessão na nuvem)
- O criador está no **celular**, no app do Claude; você roda numa máquina na nuvem temporária. Nada é instalado no celular.
- **Entrega pelo chat:** ao terminar, **envie o `render/video.mp4`, a `capa.png` e o `postagem.md` como arquivos no chat** (o criador baixa no celular). Respostas curtas (tela pequena).
- **Primeiro passo de cada sessão:** descompacte o kit enviado (se ainda não estiver aberto) e rode `npm install`. O Chromium da nuvem é achado sozinho; se faltar o ffmpeg, instale (`apt-get install -y ffmpeg`) avisando em uma linha.
- **Voz:** a paga (ElevenLabs) precisa de uma chave: peça pelo cofre de segredos do ambiente (nunca no chat). A grátis (Kokoro) baixa ~1 GB a cada sessão nova; avise antes.
- **Sem placa de vídeo**, cada quadro em 1080p leva ~2–3 s: prefira conferir com `--folha` e `--previa`; o final usa o cache (só refaz o que mudou). Para vídeos longos, `"qualidade": "media"` acelera ~40%; `--perfil economico` confere ainda mais rápido.
- **A máquina é temporária:** no fim, ofereça mandar o projeto em `.zip` (ou subir para um repositório do GitHub, se o criador quiser) para não perder o trabalho.
- Se o criador quiser não reinstalar tudo a cada sessão, sugira salvar um script de preparação do ambiente (npm install + ffmpeg).
