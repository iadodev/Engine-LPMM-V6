# Voz personalizada (Applio/RVC) e app do celular

Faça as narrações saírem com **uma voz própria ou autorizada**, gerada **no seu notebook**, e acompanhe os vídeos pelo celular (Render Studio).

> **Regra:** use só a **sua** voz ou uma voz com **autorização do dono**. Ao importar, a engine pede essa declaração (`--autorizo`) e a grava em `.voz/rvc/<voz>/consentimento.json`. O áudio e o modelo **não saem do seu computador**.

## Como funciona
1. Uma voz pronta e grátis (Kokoro, em português) lê o roteiro **no notebook**.
2. O modelo RVC, treinado com o seu áudio de demonstração, **converte** essa fala para a voz personalizada, também no notebook.
3. Os tempos de cada palavra são os da voz base, então as legendas e as cenas continuam sincronizadas.
4. A música abaixa sozinha durante a fala e o vídeo sai normalizado em −14 LUFS.

## 1. Instalação no notebook (Windows)
Pensada para um notebook **sem placa NVIDIA** (ex.: Dell Latitude 3400, 16 GB, Intel UHD 620): tudo roda na **CPU**.

1. Instale (se ainda não tiver):
   - **Node.js** (nodejs.org).
   - **Python 3.11** (python.org, marcando *Add python.exe to PATH*).
   - **Git** (`winget install Git.Git`).
   - **ffmpeg** (`winget install ffmpeg`).
2. Dê dois cliques em **`Instalar-Voz-Personalizada.bat`**. Ele:
   - instala a voz grátis (Kokoro + Whisper, ~0,6 GB);
   - instala o **Applio** na versão testada, com o **PyTorch para CPU** (~1,8 GB; muito menor que a versão com CUDA);
   - baixa só os modelos base necessários (~0,75 GB);
   - baixa a voz que roda dentro do celular (Piper pt-BR, ~63 MB).

   Tudo fica em `.voz/`, dentro do kit. Para desinstalar, apague essa pasta.
3. Pelo terminal, o mesmo é feito com: `node tools/voz.mjs instalar`, `node tools/voz.mjs rvc instalar` e `node tools/voz.mjs celular`.

**O que foi testado:** a instalação do zero (Applio + PyTorch CPU + modelos) num computador Linux de 4 núcleos, sem placa de vídeo, levou 1 min 21 s com internet rápida. **Não testei num Windows de verdade**: os comandos são os mesmos, mas confira na primeira vez. O Applio original para Windows baixa as bibliotecas da NVIDIA (vários GB), que não servem para a UHD 620; o nosso instalador evita isso.

## 2. Importar o áudio de demonstração
- **Áudio ideal:** 2 a 10 minutos de fala limpa, de uma pessoa só, sem música nem eco. Qualquer formato serve (mp3, wav, m4a…).
- **Pelo terminal:** `node tools/voz.mjs rvc importar "C:\caminho\audio.mp3" --nome minha_voz --autorizo`
- **Mais áudios deixam a voz mais parecida.** Importe outro áudio com o **mesmo nome**: ele é **acrescentado** (não apaga o primeiro). Depois treine de novo; o treino continua de onde parou. Para começar a voz do zero, use `--substituir`.

## 3. Treinar (CPU)
- **Comando:** `node tools/voz.mjs rvc treinar minha_voz --epocas 60` (ou dois cliques em **`Treinar-Voz.bat`**).
- **Tempo medido:** com 2 min 40 s de áudio, cada época levou **~1,5 min** numa CPU de 4 núcleos (mais, se o computador estiver ocupado). 60 épocas ≈ **1,5 a 3 h**. Deixe o notebook na tomada.
- **Pausas:** o treino salva a cada 10 épocas. Se parar no meio, aproveite o que já foi aprendido com `node tools/voz.mjs rvc extrair minha_voz`.
- **Continuar treinando:** o treino sempre continua do último ponto salvo. Ex.: a voz tem 40 épocas e você acrescentou um áudio → `rvc treinar minha_voz --epocas 60` treina da 41 até a 60, já com os dois áudios. Para recomeçar do zero: `--do-zero`.
- **Tempo com dois áudios** (5 min 22 s no total): ~3 min por época com a CPU livre; 20 épocas a mais ≈ 1 h a 2 h.
- **Qualidade medida aqui** (semelhança com a voz original, de 0 a 1, medida por um modelo de reconhecimento de voz, numa narração de 55 s):

  | Narração comparada com a voz original | Semelhança |
  |---|---|
  | Voz base (Kokoro), sem conversão | 0,76 |
  | Convertida com 1 áudio e 40 épocas, no tom e na entonação da voz base (como era) | 0,95 |
  | O mesmo modelo, com tom automático e animação 1 | 0,967 |
  | **Com 2 áudios e 60 épocas**, tom automático e animação 1 | **0,973** |
  | Outro trecho da própria voz original (o máximo possível) | 0,99 |

  Mais áudio da mesma voz ajuda mais que mais épocas. Ouça antes de publicar.

## 4. Usar nos vídeos
```bash
node tools/voz.mjs configurar-rvc --modelo minha_voz [--voz-base pm_alex] [--tom auto] [--animacao 1]
node tools/voz.mjs gerar projects/<nome>        # narração já na voz personalizada
```
- `--tom auto` (padrão): a fala vai para a **altura média da sua voz**, medida nos áudios que você importou. Com um número (ex.: `--tom 2`), o tom fica fixo nesse valor em semitons.
- `--animacao`: quanto a entonação sobe e desce.
  - `0`: igual à voz base, mais "reta".
  - `1` (padrão): a **mesma variação da sua voz original**.
  - Até `1.5`: mais animada que o original.

  Só a curva da frase é ampliada; o tremor fino da voz continua igual, para não soar tremida. A fala também nunca passa do mais grave nem do mais agudo que a sua voz alcança nos áudios.

  **Medido aqui** (narração de 55 s; "entonação" é o quanto o tom sobe e desce na frase, em semitons):

  | Versão | Tom médio | Entonação | Tremor |
  |---|---|---|---|
  | Voz original (os 2 áudios) | 150–163 Hz | 16,8–17,7 | 1,20 |
  | Como era (tom e entonação da voz base) | 129 Hz | 13,2 | 1,01 |
  | Animação 0,7 | 154 Hz | 16,0 | 1,07 |
  | **Animação 1 (padrão)** | 155 Hz | 17,8 | 1,09 |
  | Animação 1,3 | 153 Hz | 18,6 | 1,12 |
- `--voz-base`: `pm_alex`, `pm_santa` ou `pf_dora`.
- **Ver o perfil da sua voz:** `node tools/voz.mjs rvc perfil minha_voz` mostra o tom médio e quanto a entonação varia.
- Para voltar à voz grátis: `node tools/voz.mjs instalar`. Para a voz paga: `configurar-paga`.
- **Converter qualquer áudio:** `node tools/voz.mjs rvc converter entrada.wav saida.wav --nome minha_voz [--tom auto] [--animacao 1]`
- **Apagar** o modelo, o treino e o áudio importado: `node tools/voz.mjs rvc apagar minha_voz`

## 5. Pelo celular: Render Studio na rede Wi-Fi
O antigo "app do celular" procurava a interface em `tools/voz/app/`, que **não vem neste kit** (o servidor abria uma página vazia).
Agora o comando abre o **MundoModelado Render Studio** (pasta `web/`), com código de pareamento:

1. No notebook: `npm run app-celular` (o mesmo que `node tools/voz.mjs servidor` ou `npm run studio -- --rede`). Aparece um endereço com código, ex.: `http://192.168.0.12:8787/?c=K7Q2XM`.
2. No celular, **na mesma rede Wi-Fi**, abra esse endereço no Chrome (ou digite o código na tela de pareamento).
3. No painel: escolha o projeto, escreva o roteiro, gere a narração (a voz personalizada aparece como provedor quando estiver pronta), prepare, renderize, assista e baixe.

**Tudo é processado no notebook** (voz, conversão RVC e render); o celular só controla e assiste. A voz paga (ElevenLabs) é marcada como serviço externo e pede concordância antes de enviar o texto.

**O que continua só no terminal** (de propósito, porque envolve autorização do dono da voz e horas de CPU): importar o áudio de demonstração, treinar, extrair e apagar vozes (`node tools/voz.mjs rvc …`). As rotas antigas dessas funções continuam disponíveis no servidor, com o mesmo código de pareamento, em `/api/voz/…` (veja o cabeçalho de `tools/voz/servidor.mjs`), mas o painel não tem telas para elas.

**Voz Piper dentro do celular:** `node tools/voz.mjs celular` ainda baixa o modelo (~63 MB) para `.voz/piper/`, mas a interface antiga que o usava dentro do navegador do celular não faz parte deste kit; o Render Studio não usa o Piper.

### Limitações honestas
- **O Applio completo não roda no Android.** Ele precisa de Python, PyTorch e de vários GB de modelos; por isso o treino e a voz personalizada são feitos no notebook.
- **Pela rede de casa o endereço é `http://`.** O código de pareamento protege o acesso, mas o tráfego na rede local não é criptografado: use só em redes de confiança.
- O código de pareamento fica em `.voz/servidor.json`. Para trocar, apague esse arquivo.

## Problemas comuns
| Sintoma | O que fazer |
|---|---|
| "Precisa do Python 3.10–3.12" | Instale o Python 3.11 marcando *Add to PATH* e rode de novo. |
| Treino muito lento | É normal na CPU. Use menos épocas (40) ou deixe rodando à noite. Feche outros programas. |
| Voz robótica ou com chiado | Áudio de demonstração com ruído ou música. Grave de novo num lugar silencioso, com 2+ minutos. |
| Voz com o tom errado | Use `--tom auto`; se ainda estiver estranho, um número fixo (±12 = uma oitava). |
| Fala "reta", sem emoção | Suba `--animacao` (ex.: 1.2). Fala "cantada" demais: desça (ex.: 0.7). |
| O celular não conecta | Confira se está no mesmo Wi-Fi, se o Studio foi iniciado com `--rede` (`npm run app-celular`) e se o Firewall do Windows liberou o Node.js (*Permitir acesso*). |
