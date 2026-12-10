// Etapa 13: pipe para o ffmpeg. Desenha os quadros do pacote em ordem e
// escreve rawvideo RGBA direto no stdin do ffmpeg do PATH (sem conversao
// RGBA->RGB na CPU: medido aqui, frames decodificados identicos aos da
// entrada rgb24 e pipe mais rapido; o alfa e ignorado pelo yuv420p),
// gerando o mp4 direto, sem imagens intermediarias. Fatia velocidade: o
// escritor roda numa thread propria com canal limitado (2 quadros), entao
// escrita no pipe/codificacao sobrepoem desenho+leitura da GPU; progresso
// no stderr a cada quadro (quadro N/total, q/s, falta ~; mudanca do
// criador: de 10 em 10 parecia travado). Encoder: previa libx264
// veryfast/CRF 26 (como o render.mjs); final --encoder auto (padrao)
// testa h264_qsv na hora (global_quality 18) e usa se funcionar, senao
// volta p/ libx264 medium/CRF 18; --encoder qsv|libx264 forca. O log
// declara o encoder usado. pix_fmt yuv420p,
// fps do pacote com o teto da previa (min(fps, 24), subamostrando os
// quadros p/ duracao nao mudar) e -movflags +faststart da juncao final.
// SEM audio nesta fatia (-an): narracao/musica/efeitos seguem no fluxo
// atual e entram na juncao da etapa 14 (pendencia declarada).
// Grava em "<saida>.parcial.mp4" e renomeia no fim, como o render.mjs:
// falha no meio apaga o parcial e nao estraga um mp4 anterior.

use crate::desenho;
use crate::pacote::Pacote;
use std::io::{Read, Write};
use std::process::{Child, ChildStdin, Command, Stdio};
use std::sync::mpsc;
use std::time::Instant;

type Resultado<T> = Result<T, String>;

#[derive(Clone, Copy)]
pub struct Opcoes {
    pub largura: u32,
    pub altura: u32,
    pub previa: bool,
    pub cena: Option<usize>,
    pub de: Option<usize>,
    pub ate: Option<usize>,
    // progresso global quando o render-rust divide em partes/faixas:
    // quadro exibido = base + desenhados nesta chamada, de total
    pub progresso_base: usize,
    pub progresso_total: Option<usize>,
    /// --sem-2d (comparacao justa): repassado ao desenho de cada quadro.
    pub sem_2d: bool,
    pub encoder: EncoderPedido,
}

/// Encoder pedido (--encoder): auto = QSV no final se o teste passar.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum EncoderPedido { Auto, Qsv, Libx264 }

impl EncoderPedido {
    pub fn analisar(texto: &str) -> Option<Self> {
        match texto { "auto" => Some(Self::Auto), "qsv" => Some(Self::Qsv),
            "libx264" => Some(Self::Libx264), _ => None }
    }
}

/// Encoder resolvido p/ esta chamada (depois do teste do QSV).
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Encoder { Qsv, Libx264 }

impl Encoder {
    pub fn rotulo(self, previa: bool) -> &'static str {
        match self { Encoder::Qsv => "h264_qsv global_quality=18",
            Encoder::Libx264 if previa => "libx264 preset=veryfast crf=26",
            Encoder::Libx264 => "libx264 preset=medium crf=18" }
    }
}

/// Linha de progresso (stderr): "quadro 120/1094 (8,3 q/s, falta ~2 min)".
/// feitos = exibido (global, com base das partes/faixas anteriores);
/// feitos_locais/segundos = taxa desta chamada.
pub fn linha_progresso(
    feitos: usize,
    total: usize,
    feitos_locais: usize,
    segundos: f64,
) -> String {
    let taxa = if segundos > 0.0 {
        feitos_locais as f64 / segundos
    } else {
        0.0
    };
    let falta = if taxa > 0.0 && total > feitos {
        (total - feitos) as f64 / taxa
    } else {
        0.0
    };
    let falta_txt = if falta < 90.0 {
        format!("~{} s", falta.round() as i64)
    } else if falta < 5400.0 {
        format!("~{} min", (falta / 60.0).round().max(1.0) as i64)
    } else {
        format!(
            "~{} h {} min",
            (falta / 3600.0).floor() as i64,
            ((falta % 3600.0) / 60.0).round() as i64
        )
    };
    format!(
        "quadro {feitos}/{total} ({:.1} q/s, falta {falta_txt})",
        taxa
    )
    .replace('.', ",")
}

pub struct Plano {
    /// (cena, quadro) a desenhar, em ordem, ja subamostrado na previa.
    pub pedidos: Vec<(usize, usize)>,
    pub quadros_origem: usize,
    pub fps_origem: f64,
    pub fps_saida: f64,
}

/// Monta a lista de quadros: todas as cenas em ordem (ou so --cena), faixa
/// --de/--ate inclusiva (global sem --cena; dentro da cena com --cena).
pub fn planejar(pacote: &Pacote, opcoes: &Opcoes) -> Resultado<Plano> {
    if opcoes.largura < 2
        || opcoes.altura < 2
        || opcoes.largura > 4096
        || opcoes.altura > 4096
        || opcoes.largura % 2 != 0
        || opcoes.altura % 2 != 0
    {
        return Err(format!(
            "tamanho {}x{} invalido p/ video (par, 2..4096: yuv420p exige par)",
            opcoes.largura, opcoes.altura
        ));
    }
    if pacote.cenas.is_empty() {
        return Err("pacote sem cenas".to_string());
    }
    let cenas: Vec<usize> = match opcoes.cena {
        Some(c) => {
            if c >= pacote.cenas.len() {
                return Err(format!(
                    "cena {c} nao existe (pacote tem {})",
                    pacote.cenas.len()
                ));
            }
            vec![c]
        }
        None => (0..pacote.cenas.len()).collect(),
    };
    let fps_origem = pacote.cenas[cenas[0]].fps;
    if !fps_origem.is_finite() || fps_origem <= 0.0 {
        return Err(format!("fps do pacote invalido: {fps_origem}"));
    }
    for &c in &cenas {
        let cena = &pacote.cenas[c];
        if cena.quadros == 0 {
            return Err(format!("cena {c} sem quadros"));
        }
        if (cena.fps - fps_origem).abs() > 1e-9 {
            return Err(format!(
                "cenas com fps diferentes ({} e {}): video unico nao suporta; use --cena",
                fps_origem, cena.fps
            ));
        }
    }
    // lista cheia da faixa pedida, antes da subamostragem da previa
    let mut cheios: Vec<(usize, usize)> = Vec::new();
    for &c in &cenas {
        for q in 0..pacote.cenas[c].quadros {
            cheios.push((c, q));
        }
    }
    let de = opcoes.de.unwrap_or(0);
    let ate = opcoes.ate.unwrap_or(cheios.len() - 1);
    if de > ate || ate >= cheios.len() {
        return Err(format!(
            "faixa --de {de} --ate {ate} fora dos quadros disponiveis (0..{}){}",
            cheios.len() - 1,
            if opcoes.cena.is_some() { " da cena" } else { " do pacote" }
        ));
    }
    let faixa = &cheios[de..=ate];
    // previa: mesmo teto do render.mjs (fps = min(fps, 24)); como os
    // quadros do pacote ja vem no fps cheio, subamostra p/ manter a
    // duracao (o render.mjs desenha direto nos tempos da previa)
    let fps_saida = if opcoes.previa { fps_origem.min(24.0) } else { fps_origem };
    let pedidos: Vec<(usize, usize)> = if fps_saida < fps_origem {
        let n = ((faixa.len() as f64 * fps_saida / fps_origem).round() as usize).max(1);
        (0..n)
            .map(|k| {
                let p = ((k as f64 * fps_origem / fps_saida).round() as usize)
                    .min(faixa.len() - 1);
                faixa[p]
            })
            .collect()
    } else {
        faixa.to_vec()
    };
    Ok(Plano {
        quadros_origem: faixa.len(),
        pedidos,
        fps_origem,
        fps_saida,
    })
}

fn texto_fps(fps: f64) -> String {
    if (fps - fps.round()).abs() < 1e-9 {
        format!("{}", fps.round() as i64)
    } else {
        let s = format!("{fps:.6}");
        s.trim_end_matches('0').trim_end_matches('.').to_string()
    }
}

/// Argumentos exatos do ffmpeg (sem o nome do programa).
pub fn argumentos_ffmpeg(
    largura: u32,
    altura: u32,
    fps_saida: f64,
    previa: bool,
    encoder: Encoder,
    saida: &str,
) -> Vec<String> {
    let fps = texto_fps(fps_saida);
    let codec: Vec<String> = match encoder {
        Encoder::Qsv => vec!["-c:v".into(), "h264_qsv".into(),
            "-global_quality".into(), "18".into()],
        Encoder::Libx264 => vec!["-c:v".into(), "libx264".into(),
            "-preset".into(), if previa { "veryfast".into() } else { "medium".into() },
            "-crf".into(), if previa { "26".into() } else { "18".into() }],
    };
    let mut args = vec![
        "-y".into(),
        "-loglevel".into(),
        "error".into(),
        "-f".into(),
        "rawvideo".into(),
        "-pix_fmt".into(),
        "rgba".into(),
        "-s".into(),
        format!("{largura}x{altura}"),
        "-r".into(),
        fps.clone(),
        "-i".into(),
        "pipe:0".into(),
        "-an".into(),
    ];
    args.extend(codec);
    args.extend([
        "-pix_fmt".into(),
        "yuv420p".into(),
        "-r".into(),
        fps,
        "-movflags".into(),
        "+faststart".into(),
        saida.to_string(),
    ]);
    args
}

/// Teste rapido do QSV no tamanho/fps reais (2 quadros sinteticos p/
/// null): encoder listado nao basta, tem de abrir o device e codificar.
pub fn testar_qsv(programa: &str, largura: u32, altura: u32, fps_saida: f64) -> Resultado<()> {
    let saida = Command::new(programa).args([
        "-y", "-loglevel", "error", "-f", "lavfi", "-i",
        &format!("color=black:s={largura}x{altura}:r={}", texto_fps(fps_saida)),
        "-frames:v", "2", "-an", "-c:v", "h264_qsv",
        "-global_quality", "18", "-pix_fmt", "yuv420p", "-f", "null", "-",
    ]).stdout(Stdio::null()).stderr(Stdio::piped()).output()
        .map_err(|e| format!("nao consegui testar o h264_qsv: {e}"))?;
    if saida.status.success() { Ok(()) } else {
        Err(format!("h264_qsv nao funcionou no teste{}",
            cauda(&String::from_utf8_lossy(&saida.stderr))))
    }
}

/// Resolve o encoder: auto so tenta QSV no final; forcado qsv que falha
/// e erro claro; auto que falha volta p/ libx264 declarando no log.
pub fn resolver_encoder(pedido: EncoderPedido, previa: bool,
    largura: u32, altura: u32, fps_saida: f64) -> Resultado<(Encoder, String)> {
    match pedido {
        EncoderPedido::Libx264 => Ok((Encoder::Libx264, "forcado".into())),
        EncoderPedido::Qsv => testar_qsv("ffmpeg", largura, altura, fps_saida)
            .map(|()| (Encoder::Qsv, "forcado, teste ok".into())),
        EncoderPedido::Auto if previa =>
            Ok((Encoder::Libx264, "auto: previa segue libx264".into())),
        EncoderPedido::Auto => match testar_qsv("ffmpeg", largura, altura, fps_saida) {
            Ok(()) => Ok((Encoder::Qsv, "auto: teste qsv ok".into())),
            Err(e) => Ok((Encoder::Libx264, format!("auto: volta p/ libx264 ({e})"))),
        },
    }
}

/// Confere o ffmpeg no PATH antes de desenhar (como o render.mjs).
pub fn verificar_ffmpeg(programa: &str) -> Resultado<()> {
    match Command::new(programa)
        .arg("-version")
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .status()
    {
        Ok(status) if status.success() => Ok(()),
        Ok(status) => Err(format!(
            "{programa} -version saiu com codigo {}: ffmpeg quebrado no PATH",
            status.code().map(|c| c.to_string()).unwrap_or_else(|| "?".into())
        )),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Err(format!(
            "ffmpeg nao encontrado no PATH ({programa}): instale o ffmpeg e tente de novo"
        )),
        Err(e) => Err(format!("nao consegui rodar o ffmpeg ({programa}): {e}")),
    }
}

fn cauda(texto: &str) -> String {
    let linhas: Vec<&str> = texto.lines().filter(|l| !l.trim().is_empty()).collect();
    let ultimas = &linhas[linhas.len().saturating_sub(4)..];
    if ultimas.is_empty() {
        String::new()
    } else {
        format!(": {}", ultimas.join(" | "))
    }
}

/// Escritor de quadros crus pro stdin do ffmpeg. O processo so nasce no
/// primeiro quadro (falha de GPU antes nao cria arquivo nenhum) e o
/// stderr dele e drenado numa thread p/ nao travar o pipe nem se perder.
pub struct EscritorVideo {
    programa: String,
    argumentos: Vec<String>,
    largura: u32,
    altura: u32,
    filho: Option<Child>,
    stdin: Option<ChildStdin>,
    stderr_rx: Option<mpsc::Receiver<String>>,
    pub quadros_escritos: usize,
    /// Soma do tempo dentro do write_all p/ o stdin do ffmpeg (inclui
    /// esperar espaco no pipe = ritmo de consumo/codificacao dele).
    pub escrita_ms_total: f64,
}

impl EscritorVideo {
    pub fn novo(
        saida: &str,
        largura: u32,
        altura: u32,
        fps_saida: f64,
        previa: bool,
        encoder: Encoder,
    ) -> Self {
        Self::com_programa("ffmpeg", saida, largura, altura, fps_saida, previa, encoder)
    }

    pub fn com_programa(
        programa: &str,
        saida: &str,
        largura: u32,
        altura: u32,
        fps_saida: f64,
        previa: bool,
        encoder: Encoder,
    ) -> Self {
        EscritorVideo {
            programa: programa.to_string(),
            argumentos: argumentos_ffmpeg(largura, altura, fps_saida, previa, encoder, saida),
            largura,
            altura,
            filho: None,
            stdin: None,
            stderr_rx: None,
            quadros_escritos: 0,
            escrita_ms_total: 0.0,
        }
    }

    fn nascer(&mut self) -> Resultado<()> {
        let mut filho = Command::new(&self.programa)
            .args(&self.argumentos)
            .stdin(Stdio::piped())
            .stdout(Stdio::null())
            .stderr(Stdio::piped())
            .spawn()
            .map_err(|e| {
                if e.kind() == std::io::ErrorKind::NotFound {
                    format!(
                        "ffmpeg nao encontrado no PATH ({}): instale o ffmpeg e tente de novo",
                        self.programa
                    )
                } else {
                    format!("nao consegui rodar o ffmpeg ({}): {e}", self.programa)
                }
            })?;
        self.stdin = filho.stdin.take();
        if let Some(mut stderr) = filho.stderr.take() {
            let (tx, rx) = mpsc::channel();
            std::thread::spawn(move || {
                let mut texto = String::new();
                let _ = stderr.read_to_string(&mut texto);
                let _ = tx.send(texto);
            });
            self.stderr_rx = Some(rx);
        }
        self.filho = Some(filho);
        Ok(())
    }

    /// Espera o ffmpeg terminar e monta o erro se ele saiu mal.
    fn esperar(&mut self, contexto: &str) -> Resultado<()> {
        drop(self.stdin.take());
        let Some(mut filho) = self.filho.take() else {
            return Ok(());
        };
        let status = filho
            .wait()
            .map_err(|e| format!("nao consegui esperar o ffmpeg: {e}"))?;
        let stderr = self
            .stderr_rx
            .take()
            .and_then(|rx| rx.recv().ok())
            .unwrap_or_default();
        if status.success() {
            Ok(())
        } else {
            Err(format!(
                "ffmpeg falhou ({contexto}, codigo {}){}",
                status.code().map(|c| c.to_string()).unwrap_or_else(|| "?".into()),
                cauda(&stderr)
            ))
        }
    }

    /// Mata o ffmpeg sem finalizar o arquivo (desenho falhou no meio).
    pub fn abortar(&mut self) {
        drop(self.stdin.take());
        if let Some(mut filho) = self.filho.take() {
            let _ = filho.kill();
            let _ = filho.wait();
        }
        if let Some(rx) = self.stderr_rx.take() {
            let _ = rx.recv();
        }
    }

    pub fn escrever_quadro(&mut self, rgba: &[u8]) -> Resultado<()> {
        let esperado = (self.largura * self.altura * 4) as usize;
        if rgba.len() != esperado {
            return Err(format!(
                "quadro com {} B, esperado {esperado} B ({}x{} RGBA)",
                rgba.len(),
                self.largura,
                self.altura
            ));
        }
        if self.filho.is_none() {
            self.nascer()?;
        }
        let inicio_escrita = Instant::now();
        let escrita = match self.stdin.as_mut() {
            Some(stdin) => stdin.write_all(rgba),
            None => {
                return Err("stdin do ffmpeg fechado".to_string());
            }
        };
        self.escrita_ms_total += inicio_escrita.elapsed().as_secs_f64() * 1000.0;
        if let Err(e) = escrita {
            // ffmpeg morreu no meio: para de escrever e reporta o dele
            let dele = self.esperar("morreu escrevendo quadro");
            return Err(match dele {
                Err(msg) => msg,
                Ok(()) => format!("nao consegui escrever quadro no ffmpeg: {e}"),
            });
        }
        self.quadros_escritos += 1;
        Ok(())
    }

    /// Media do write_all por quadro escrito (ms).
    pub fn media_escrita_ms(&self) -> f64 {
        self.escrita_ms_total / self.quadros_escritos.max(1) as f64
    }

    pub fn finalizar(mut self) -> Resultado<usize> {
        if self.filho.is_none() {
            return Err("nenhum quadro escrito: ffmpeg nem nasceu".to_string());
        }
        self.esperar("gravando o mp4")?;
        Ok(self.quadros_escritos)
    }
}

fn caminho_parcial(saida: &str) -> String {
    // como o render.mjs: troca ".mp4" final (se houver) por ".parcial.mp4"
    let base = if saida.to_ascii_lowercase().ends_with(".mp4") {
        &saida[..saida.len() - 4]
    } else {
        saida
    };
    format!("{base}.parcial.mp4")
}

/// Resumo medio por parte do quadro (1 linha, stderr ao fim do video e
/// no relatorio; o render-rust captura p/ o fases-*.json e a
/// PROVA-FINAL mostra). GPU = timestamp query entre passes; CPU =
/// preparo/copia/escrita, que sobrepoem a GPU (nao somam com ela).
/// escritaFfmpeg inclui esperar espaco no pipe (ritmo do x264).
pub fn linha_tempos_partes(
    resumo: &desenho::ResumoQuadros,
    quadros: usize,
    escrita_ffmpeg_ms_media: f64,
    espera_canal_ms_media: f64,
    parede_ms_media: f64,
) -> String {
    let preparo_media =
        resumo.preparos_ms.iter().sum::<f64>() / resumo.preparos_ms.len().max(1) as f64;
    // sobra = parede menos o maior gargalo sobreposto (GPU, escrita no
    // pipe, preparo+copia): o que nenhum relogio explica (energia do
    // chip, sincronizacao, ffmpeg fora do pipe).
    let gargalo = resumo.partes_media.soma()
        .max(escrita_ffmpeg_ms_media)
        .max(preparo_media + resumo.copia_cpu_ms_media);
    let sobra = parede_ms_media - gargalo;
    let cpu = format!(
        "cpuSobreposto preparo={preparo_media:.2} copiaLeitura={:.2} escritaFfmpeg={escrita_ffmpeg_ms_media:.2} esperaCanalFfmpeg={espera_canal_ms_media:.2} paredePorQuadro={parede_ms_media:.2} sobraNaoExplicada={sobra:.2} sombraCacheHit={}/{} cortadosFrustumCamera={} cortadosFrustumSombra={}",
        resumo.copia_cpu_ms_media,
        resumo.sombra_cache_hit,
        resumo.sombra_cache_hit + resumo.sombra_cache_miss,
        resumo.cortados_camera,
        resumo.cortados_sombra
    );
    if resumo.quadros_com_timestamp == 0 {
        return format!(
            "temposPartesMs sem timestamp query nesta placa (quadrosComTimestamp=0/{quadros}) {cpu}"
        );
    }
    let p = &resumo.partes_media;
    format!(
        "temposPartesMs media/quadro gpu sombra={:.2} cena={:.2} gtao={:.2} gbuffer={:.2} denoise={:.2} bloom={:.2} bokeh={:.2} saida={:.2} efeitos={:.2} 2d={:.2} leitura={:.2} somaGpu={:.2} quadrosComTimestamp={}/{quadros} {cpu}",
        p.sombra,
        p.cena,
        p.gtao,
        p.gbuffer,
        p.denoise,
        p.bloom,
        p.bokeh,
        p.saida,
        p.efeitos,
        p.camada2d,
        p.leitura,
        p.soma(),
        resumo.quadros_com_timestamp,
    )
}

/// Gera o mp4 do pacote: planeja, confere ffmpeg, desenha tudo em ordem
/// escrevendo no pipe, renomeia o parcial no fim. Devolve o relatorio.
pub fn gerar(pacote: &Pacote, saida: &str, opcoes: &Opcoes) -> Resultado<String> {
    let inicio_total = Instant::now();
    let plano = planejar(pacote, opcoes)?;
    verificar_ffmpeg("ffmpeg")?;
    let (encoder, encoder_motivo) = resolver_encoder(
        opcoes.encoder, opcoes.previa, opcoes.largura, opcoes.altura, plano.fps_saida)?;
    eprintln!("ffmpeg: encoder={} ({encoder_motivo})", encoder.rotulo(opcoes.previa));
    let parcial = caminho_parcial(saida);
    let escritor = EscritorVideo::novo(
        &parcial,
        opcoes.largura,
        opcoes.altura,
        plano.fps_saida,
        opcoes.previa,
        encoder,
    );
    // escritor numa thread com canal limitado: pipe do ffmpeg e
    // codificacao sobrepoem preparo (CPU) e desenho/leitura (GPU).
    // Some(pixels) = quadro; None = abortar (desenho falhou).
    let (tx, rx) = mpsc::sync_channel::<Option<Vec<u8>>>(2);
    let fio_escritor = std::thread::spawn(move || {
        let mut escritor = escritor;
        loop {
            match rx.recv() {
                Ok(Some(pixels)) => {
                    if let Err(e) = escritor.escrever_quadro(&pixels) {
                        escritor.abortar();
                        return Err(e);
                    }
                }
                Ok(None) => {
                    escritor.abortar();
                    return Err("escrita abortada (desenho falhou)".to_string());
                }
                Err(_) => break,
            }
        }
        let media_escrita = escritor.media_escrita_ms();
        escritor.finalizar().map(|n| (n, media_escrita))
    });
    let total_progresso = opcoes
        .progresso_total
        .unwrap_or(opcoes.progresso_base + plano.pedidos.len());
    let inicio_desenho = Instant::now();
    let mut entregues = 0usize;
    let mut espera_canal_ms_total = 0.0f64;
    let desenhado = desenho::desenhar_quadros(
        pacote,
        &plano.pedidos,
        opcoes.largura,
        opcoes.altura,
        opcoes.sem_2d,
        &mut |quadro| {
            // espera no canal limitado = pipe/ffmpeg atrasado (backpressure)
            let t_envio = Instant::now();
            let envio = tx.send(Some(quadro.pixels));
            espera_canal_ms_total += t_envio.elapsed().as_secs_f64() * 1000.0;
            envio.map_err(|_| "escritor do ffmpeg parou".to_string())?;
            entregues += 1;
            // progresso a CADA quadro (mudanca do criador, preservada)
            eprintln!(
                "{}",
                linha_progresso(
                    opcoes.progresso_base + entregues,
                    total_progresso,
                    entregues,
                    inicio_desenho.elapsed().as_secs_f64()
                )
            );
            Ok(())
        },
    );
    let segundos_desenho = inicio_desenho.elapsed().as_secs_f64();
    let resumo = match desenhado {
        Ok(r) => r,
        Err(e) => {
            let _ = tx.send(None);
            drop(tx);
            let _ = fio_escritor.join();
            let _ = std::fs::remove_file(&parcial);
            return Err(e);
        }
    };
    drop(tx);
    let (quadros, escrita_ffmpeg_ms_media) = match fio_escritor.join() {
        Ok(Ok(n_media)) => n_media,
        Ok(Err(e)) => {
            let _ = std::fs::remove_file(&parcial);
            return Err(e);
        }
        Err(_) => {
            let _ = std::fs::remove_file(&parcial);
            return Err("thread do escritor do ffmpeg caiu".to_string());
        }
    };
    std::fs::rename(&parcial, saida)
        .map_err(|e| format!("nao consegui renomear {parcial} p/ {saida}: {e}"))?;
    let bytes = std::fs::metadata(saida).map(|m| m.len()).unwrap_or(0);
    let soma: f64 = resumo.tempos_ms.iter().sum();
    let media = soma / resumo.tempos_ms.len().max(1) as f64;
    let minimo = resumo.tempos_ms.iter().cloned().fold(f64::INFINITY, f64::min);
    let maximo = resumo.tempos_ms.iter().cloned().fold(f64::NEG_INFINITY, f64::max);
    let mut relatorio = String::new();
    relatorio.push_str(&resumo.linha_placa);
    relatorio.push_str(&format!(
        "video quadrosOrigem={} quadrosEscritos={} tamanho={}x{} fps={}->{} previa={}\n",
        plano.quadros_origem,
        quadros,
        opcoes.largura,
        opcoes.altura,
        texto_fps(plano.fps_origem),
        texto_fps(plano.fps_saida),
        opcoes.previa
    ));
    relatorio.push_str(&format!(
        "ffmpeg: encoder={} ({encoder_motivo}) pix_fmt=yuv420p entrada=rgba pipe movflags=+faststart\n",
        encoder.rotulo(opcoes.previa)
    ));
    relatorio.push_str(&format!(
        "triangulosPorQuadro(ultimo)={}\n",
        resumo.triangulos_ultimo
    ));
    relatorio.push_str(&resumo.contagem_ultimo);
    relatorio.push_str(&format!(
        "desenhoLeituraMs media={media:.2} min={minimo:.2} max={maximo:.2}\n"
    ));
    let preparo_media =
        resumo.preparos_ms.iter().sum::<f64>() / resumo.preparos_ms.len().max(1) as f64;
    relatorio.push_str(&format!(
        "preparoCpuMs media={preparo_media:.2} vazaoQuadrosPorSegundo={:.2} pipeline=leituraRodizio{}+escritorThread\n",
        quadros as f64 / segundos_desenho.max(1e-9),
        desenho::QUADROS_EM_VOO
    ));
    // resumo por parte: stderr (terminal/PROVA-FINAL) + relatorio
    let linha_tempos = linha_tempos_partes(
        &resumo, quadros, escrita_ffmpeg_ms_media,
        espera_canal_ms_total / quadros.max(1) as f64,
        segundos_desenho * 1000.0 / quadros.max(1) as f64,
    );
    eprintln!("{linha_tempos}");
    relatorio.push_str(&linha_tempos);
    relatorio.push('\n');
    relatorio.push_str("declarado: sem audio nesta fatia (etapa 14 junta); pos do palco nas notas do ultimo quadro\n");
    relatorio.push_str(&format!(
        "totalMs={:.2}\n",
        inicio_total.elapsed().as_secs_f64() * 1000.0
    ));
    relatorio.push_str(&format!("saida: {saida} ({bytes} B)\n"));
    Ok(relatorio)
}

#[cfg(test)]
mod testes {
    use super::*;
    use crate::json::Valor;
    use crate::pacote::Cena;

    fn cena(fps: f64, quadros: usize) -> Cena {
        Cena {
            indice: 0,
            fps,
            quadros,
            nos: Vec::new(),
            trilhas: Vec::new(),
            trilha_por_no: Vec::new(),
            matrizes_locais_base_offset: 0,
            camera: (0, 0),
            luzes: (0, 0, 0),
            luzes_tipos: Vec::new(),
            fundo_nevoa: (0, 0),
        }
    }

    fn pacote(cenas: Vec<Cena>) -> Pacote {
        Pacote {
            secoes: Vec::new(),
            manifesto: Valor::Nulo,
            projeto: "teste".to_string(),
            geometrias: Vec::new(),
            materiais: Vec::new(),
            texturas: Vec::new(),
            cenas,
            nao_exportado: 0,
        }
    }

    fn opcoes() -> Opcoes {
        Opcoes {
            largura: 540,
            altura: 960,
            previa: false,
            cena: None,
            de: None,
            ate: None,
            progresso_base: 0,
            progresso_total: None,
            sem_2d: false,
            encoder: EncoderPedido::Auto,
        }
    }

    #[test]
    fn progresso_formato_quadro_qs_falta() {
        // 120 quadros em 14,46 s = 8,3 q/s; faltam 974 -> ~117 s -> 2 min
        assert_eq!(
            linha_progresso(120, 1094, 120, 14.46),
            "quadro 120/1094 (8,3 q/s, falta ~2 min)"
        );
        assert_eq!(
            linha_progresso(10, 100, 10, 2.0),
            "quadro 10/100 (5,0 q/s, falta ~18 s)"
        );
        assert_eq!(
            linha_progresso(100, 100, 100, 20.0),
            "quadro 100/100 (5,0 q/s, falta ~0 s)"
        );
    }

    #[test]
    fn linha_tempos_partes_formato_e_sem_timestamp() {
        let mut resumo = desenho::ResumoQuadros {
            linha_placa: String::new(),
            contagem_ultimo: String::new(),
            triangulos_ultimo: 0,
            tempos_ms: vec![80.0],
            preparos_ms: vec![12.0],
            partes_media: desenho::TemposPartes {
                sombra: 1.0,
                cena: 30.0,
                gtao: 10.0,
                gbuffer: 4.0,
                denoise: 3.0,
                bloom: 2.0,
                bokeh: 0.0,
                saida: 3.0,
                efeitos: 0.0,
                camada2d: 1.0,
                leitura: 2.0,
            },
            quadros_com_timestamp: 148,
            copia_cpu_ms_media: 1.5,
            sombra_cache_hit: 100,
            sombra_cache_miss: 50,
            cortados_camera: 3000,
            cortados_sombra: 200,
        };
        assert_eq!(
            linha_tempos_partes(&resumo, 150, 40.0, 5.0, 88.0),
            "temposPartesMs media/quadro gpu sombra=1.00 cena=30.00 gtao=10.00 gbuffer=4.00 denoise=3.00 bloom=2.00 bokeh=0.00 saida=3.00 efeitos=0.00 2d=1.00 leitura=2.00 somaGpu=49.00 quadrosComTimestamp=148/150 cpuSobreposto preparo=12.00 copiaLeitura=1.50 escritaFfmpeg=40.00 esperaCanalFfmpeg=5.00 paredePorQuadro=88.00 sobraNaoExplicada=39.00 sombraCacheHit=100/150 cortadosFrustumCamera=3000 cortadosFrustumSombra=200"
        );
        resumo.quadros_com_timestamp = 0;
        let linha = linha_tempos_partes(&resumo, 150, 40.0, 5.0, 88.0);
        assert!(linha.contains("sem timestamp query"), "{linha}");
        assert!(linha.contains("escritaFfmpeg=40.00"), "{linha}");
    }

    #[test]
    fn argumentos_ffmpeg_exatos() {
        assert_eq!(
            argumentos_ffmpeg(1080, 1920, 30.0, false, Encoder::Libx264, "video.mp4"),
            [
                "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgba",
                "-s", "1080x1920", "-r", "30", "-i", "pipe:0", "-an", "-c:v",
                "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt",
                "yuv420p", "-r", "30", "-movflags", "+faststart", "video.mp4",
            ]
        );
        assert_eq!(
            argumentos_ffmpeg(540, 960, 24.0, true, Encoder::Libx264, "previa.parcial.mp4"),
            [
                "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgba",
                "-s", "540x960", "-r", "24", "-i", "pipe:0", "-an", "-c:v",
                "libx264", "-preset", "veryfast", "-crf", "26", "-pix_fmt",
                "yuv420p", "-r", "24", "-movflags", "+faststart",
                "previa.parcial.mp4",
            ]
        );
        // QSV do final: global_quality 18, sem preset/crf do x264
        let qsv = argumentos_ffmpeg(1080, 1920, 30.0, false, Encoder::Qsv, "video.mp4");
        assert!(qsv.windows(2).any(|w| w == ["-c:v", "h264_qsv"]), "{qsv:?}");
        assert!(qsv.windows(2).any(|w| w == ["-global_quality", "18"]), "{qsv:?}");
        assert!(!qsv.iter().any(|a| a == "-crf" || a == "libx264"), "{qsv:?}");
        assert_eq!(EncoderPedido::analisar("auto"), Some(EncoderPedido::Auto));
        assert_eq!(EncoderPedido::analisar("banana"), None);
        assert_eq!(texto_fps(29.97), "29.97");
        assert_eq!(caminho_parcial("render/video.mp4"), "render/video.parcial.mp4");
        assert_eq!(caminho_parcial("render/video"), "render/video.parcial.mp4");
        assert_eq!(caminho_parcial("€€"), "€€.parcial.mp4");
        assert_eq!(caminho_parcial("vídeo.MP4"), "vídeo.parcial.mp4");
    }

    #[test]
    fn encoder_auto_previa_e_forcado_sem_qsv() {
        // previa auto nunca tenta QSV; forcado libx264 idem
        let (e, _) = resolver_encoder(EncoderPedido::Auto, true, 540, 960, 24.0).unwrap();
        assert_eq!(e, Encoder::Libx264);
        let (e, _) = resolver_encoder(EncoderPedido::Libx264, false, 1080, 1920, 30.0).unwrap();
        assert_eq!(e, Encoder::Libx264);
        // auto no final: QSV se o teste passar aqui, senao volta (nunca erro)
        let (e, motivo) = resolver_encoder(EncoderPedido::Auto, false, 320, 568, 30.0).unwrap();
        eprintln!("encoder auto nesta maquina: {e:?} ({motivo})");
        if e == Encoder::Libx264 { assert!(motivo.contains("volta p/ libx264"), "{motivo}"); }
    }

    #[test]
    fn plano_todas_as_cenas_e_faixas() {
        let p = pacote(vec![cena(30.0, 90), cena(30.0, 60)]);
        let plano = planejar(&p, &opcoes()).unwrap();
        assert_eq!(plano.pedidos.len(), 150);
        assert_eq!(plano.pedidos[0], (0, 0));
        assert_eq!(plano.pedidos[90], (1, 0));
        assert_eq!(plano.pedidos[149], (1, 59));
        assert_eq!(plano.fps_saida, 30.0);
        // faixa global cruzando a fronteira das cenas
        let mut o = opcoes();
        o.de = Some(88);
        o.ate = Some(91);
        assert_eq!(
            planejar(&p, &o).unwrap().pedidos,
            [(0, 88), (0, 89), (1, 0), (1, 1)]
        );
        // --cena: faixa dentro da cena
        let mut o = opcoes();
        o.cena = Some(1);
        o.de = Some(10);
        o.ate = Some(12);
        assert_eq!(planejar(&p, &o).unwrap().pedidos, [(1, 10), (1, 11), (1, 12)]);
        // erros claros
        let mut o = opcoes();
        o.ate = Some(150);
        assert!(planejar(&p, &o).err().unwrap().contains("fora dos quadros"));
        let mut o = opcoes();
        o.cena = Some(2);
        assert!(planejar(&p, &o).err().unwrap().contains("nao existe"));
        let mut o = opcoes();
        o.largura = 541;
        assert!(planejar(&p, &o).err().unwrap().contains("yuv420p"));
        let p2 = pacote(vec![cena(30.0, 10), cena(24.0, 10)]);
        assert!(planejar(&p2, &opcoes()).err().unwrap().contains("fps diferentes"));
    }

    #[test]
    fn plano_previa_limita_fps_subamostrando() {
        let p = pacote(vec![cena(30.0, 90)]);
        let mut o = opcoes();
        o.previa = true;
        let plano = planejar(&p, &o).unwrap();
        assert_eq!(plano.fps_origem, 30.0);
        assert_eq!(plano.fps_saida, 24.0);
        assert_eq!(plano.quadros_origem, 90);
        assert_eq!(plano.pedidos.len(), 72); // mesma duracao: 90/30 = 72/24
        assert_eq!(plano.pedidos[0], (0, 0));
        assert_eq!(plano.pedidos[71], (0, 89));
        // fps ja <= 24: previa nao mexe
        let p = pacote(vec![cena(24.0, 48)]);
        let plano = planejar(&p, &o).unwrap();
        assert_eq!(plano.pedidos.len(), 48);
        assert_eq!(plano.fps_saida, 24.0);
    }

    #[test]
    fn ffmpeg_ausente_e_quadro_errado_sem_panic() {
        let erro = verificar_ffmpeg("ffmpeg-que-nao-existe-mm").unwrap_err();
        assert!(erro.contains("nao encontrado no PATH"), "{erro}");
        let mut escritor = EscritorVideo::com_programa(
            "ffmpeg-que-nao-existe-mm",
            "x.mp4",
            64,
            96,
            24.0,
            true,
            Encoder::Libx264,
        );
        let quadro = vec![0u8; 64 * 96 * 4];
        let erro = escritor.escrever_quadro(&quadro).unwrap_err();
        assert!(erro.contains("nao encontrado no PATH"), "{erro}");
        // tamanho errado nem tenta nascer
        let mut escritor = EscritorVideo::novo("x.mp4", 64, 96, 24.0, true, Encoder::Libx264);
        assert!(escritor.escrever_quadro(&[0u8; 10]).is_err());
        assert!(escritor.finalizar().is_err());
    }

    #[test]
    fn ffmpeg_morrendo_no_meio_reporta() {
        if verificar_ffmpeg("ffmpeg").is_err() {
            eprintln!("sem ffmpeg aqui: teste pulado");
            return;
        }
        // pasta que nao existe: ffmpeg sai mal; escrever/finalizar reporta
        let mut escritor = EscritorVideo::novo(
            "/pasta-que-nao-existe-mm/video.mp4",
            64,
            96,
            24.0,
            true,
            Encoder::Libx264,
        );
        let quadro = vec![128u8; 64 * 96 * 4];
        let mut resultado = Ok(());
        for _ in 0..48 {
            resultado = escritor.escrever_quadro(&quadro);
            if resultado.is_err() {
                break;
            }
        }
        let erro = match resultado {
            Err(e) => e,
            Ok(()) => escritor.finalizar().unwrap_err(),
        };
        assert!(erro.contains("ffmpeg falhou"), "{erro}");
    }

    #[test]
    fn pipe_gera_mp4_valido_com_quadros_sinteticos() {
        if verificar_ffmpeg("ffmpeg").is_err() {
            eprintln!("sem ffmpeg aqui: teste pulado");
            return;
        }
        let (largura, altura, fps, total) = (64u32, 96u32, 24.0f64, 48usize);
        let saida = std::env::temp_dir().join(format!(
            "mundomodelado-teste-video-{}.mp4",
            std::process::id()
        ));
        let saida_texto = saida.to_string_lossy().to_string();
        let mut escritor = EscritorVideo::novo(&saida_texto, largura, altura, fps, false, Encoder::Libx264);
        for i in 0..total {
            // degradê + bloco andando: quadro sintetico gerado em codigo
            let mut quadro = vec![0u8; (largura * altura * 4) as usize];
            for y in 0..altura {
                for x in 0..largura {
                    let p = ((y * largura + x) * 4) as usize;
                    quadro[p] = (x * 255 / largura) as u8;
                    quadro[p + 1] = (y * 255 / altura) as u8;
                    quadro[p + 2] = 128;
                    quadro[p + 3] = 255;
                    if x >= (i as u32 % largura) && x < (i as u32 % largura) + 8 && y < 8 {
                        quadro[p] = 255;
                        quadro[p + 1] = 255;
                        quadro[p + 2] = 255;
                    }
                }
            }
            escritor.escrever_quadro(&quadro).unwrap();
        }
        assert_eq!(escritor.finalizar().unwrap(), total);
        let bytes = std::fs::metadata(&saida).unwrap().len();
        assert!(bytes > 0, "mp4 vazio");
        // confere com ffprobe; sem ele, ffmpeg -i
        let probe = Command::new("ffprobe")
            .args([
                "-v", "error", "-select_streams", "v:0", "-count_frames",
                "-show_entries",
                "stream=codec_name,width,height,r_frame_rate,nb_read_frames:format=duration",
                "-of", "default=noprint_wrappers=1",
                &saida_texto,
            ])
            .output();
        match probe {
            Ok(saida_probe) if saida_probe.status.success() => {
                let texto = String::from_utf8_lossy(&saida_probe.stdout);
                assert!(texto.contains("codec_name=h264"), "{texto}");
                assert!(texto.contains("width=64"), "{texto}");
                assert!(texto.contains("height=96"), "{texto}");
                assert!(texto.contains("r_frame_rate=24/1"), "{texto}");
                assert!(texto.contains("nb_read_frames=48"), "{texto}");
                let duracao: f64 = texto
                    .lines()
                    .find_map(|l| l.strip_prefix("duration="))
                    .and_then(|v| v.parse().ok())
                    .expect("duration no ffprobe");
                assert!((duracao - 2.0).abs() < 0.1, "duracao {duracao}");
            }
            _ => {
                let info = Command::new("ffmpeg")
                    .args(["-i", &saida_texto])
                    .output()
                    .unwrap();
                let texto = String::from_utf8_lossy(&info.stderr);
                assert!(texto.contains("64x96"), "{texto}");
                assert!(texto.contains("24 fps"), "{texto}");
            }
        }
        // arquivo fica no temp p/ conferencia manual da oficina
        eprintln!("mp4 sintetico: {saida_texto} ({bytes} B)");
    }
}
