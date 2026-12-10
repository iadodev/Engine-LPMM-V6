<#
.SYNOPSIS
  Prova final do motor Rust no PC, num script só: compila, compara
  JS x Rust, mede RAM/tempo, renderiza com --motor rust e junta tudo
  num zip para devolver.

.DESCRIPTION
  Roteiro curto:
    1. Feche programas pesados e não rode outro render ao mesmo tempo
       (PC de 8 GB: um passo de cada vez, --trabalhadores 1 onde a
       opção existe).
    2. Na raiz do kit, rode:
         powershell -ExecutionPolicy Bypass -File .\PROVA-FINAL.ps1
       Sem parâmetro, prova DOIS projetos: projects\exemplo-v5 e
       projects\_cidade-simulacao (o que existir; o que faltar é
       declarado e pulado). Cada um é copiado para
       projects\_teste-prova-<nome> (sem a pasta render) e a prova roda
       na cópia: nunca prova no projeto original.
       Um projeto só: acrescente -Projeto projects/_teste-<nome>
       (cópia _teste-* feita por você, igual à medição).
    3. Devolva prova-final-resultados.zip (e prova-final-resultado.txt,
       se quiser mandar os dois).

  Passos, um de cada vez, reaproveitando as ferramentas que já existem:
    1. compilar   COMPILAR-RUST.ps1 (cargo build --release em rust\).
                  Sem cargo, ele para pedindo permissão para instalar o
                  Rust, sem instalar nada, e a prova para junto: não faz
                  sentido provar com exe velho fingindo que é o novo.
                  Se CARGO_TARGET_DIR estiver definida, compila e
                  confere o exe em <CARGO_TARGET_DIR>\release\ e define
                  MM_RENDER_RUST para esse exe nos passos seguintes
                  (comparação/medição/render); sem ela, rust\target\
                  release\ como sempre.
    2. por projeto (exemplo-v5 e cidade, um de cada vez):
       comparacao node tools/comparar-motores.mjs <copia _teste>
                    --saida prova-final-resultados/comparacao-<nome>
                  (1 quadro por cena, 540x960; esse comando não tem
                  --trabalhadores: roda o lado JS e depois o lado Rust,
                  um de cada vez. Código 3 = PERTO ou DIFERENTE, que é
                  resultado da comparação, não quebra do script; o
                  veredito exato vem do relatorio.json da comparação:
                  VISUALMENTE IGUAL e PERTO contam como sucesso da prova,
                  DIFERENTE conta como falha.)
       medicao    tools/medir-rust.ps1 -Projeto <copia _teste>
                  (prévia + final do motor Rust, --trabalhadores 1,
                  pico de RAM amostrado contra o orçamento; o cache de
                  pacote da cópia é apagado antes, p/ medir exportação
                  fria na prévia e no final)
       render     npm run video -- <copia _teste> --motor rust
                    --trabalhadores 1
                  (o render final avulso, do jeito que o criador roda;
                  aqui o pacote já está em cache, então a fase exportar
                  deve vir perto de zero: é a prova do cache)
       medicao-trab2
                  tools/medir-rust.ps1 -Projeto <copia _teste>
                    -Trabalhadores 2
                  (prévia E final com 2 trabalhadores, nos DOIS
                  projetos, com pico de RAM amostrado de verdade —
                  antes este passo era só uma prévia avulsa sem medir
                  RAM. O pacote já está em cache dos passos acima,
                  então exportar vem perto de zero e o que se compara
                  é desenhar/folha e o pico com 2 exe + 2 ffmpeg. O
                  pico sai contra o orçamento de 1 trabalhador (com
                  margem/excedente, sem esconder estouro) e contra a
                  RAM total/livre da máquina. Acrescenta prévia+final
                  trab2 por projeto ao tempo da prova; é o preço de
                  medir o final com 2, que é onde a RAM aperta.)
       Os tempos por fase (exportar/desenhar/audio/ffmpeg/capa/folha)
       de cada projeto entram no resultado (linhas fases-previa-<nome>
       e fases-final-<nome>, de render\cache-rust\fases-*.json).

  Se um passo (depois da compilação) falhar, os seguintes rodam mesmo
  assim: a prova junta a evidência inteira, com o código de cada passo.
  Este script é o dono do resultado: grava prova-final-resultado.txt na
  raiz do kit desde o início e a cada passo, mesmo se falhar, e gera
  prova-final-resultados.zip no fim mesmo em falha. O log completo dos
  passos fica em prova-final.log (UTF-16LE, formato do Tee-Object no
  PowerShell 5.1; abre normal no Bloco de Notas).

  O zip leva: resultado, log, por projeto a comparação (quadros, folha
  e relatórios), a medição (resultado e logs), a compilação (resultado
  e log) e do render final o relatorio.json, a capa.png, o legendas.srt
  e os fases-*.json se existirem.
  Fora do zip, declarados no resultado com tamanho: o pacote .mmcena da
  comparação e os .mp4 (pesados; ficam no PC, mande à parte se pedirem).
  A pasta prova-final-resultados\ é refeita a cada rodada (sobrescreve a
  anterior): devolva o zip antes de rodar de novo.

  Código de saída do script: 0 = todos os passos ok e comparação
  VISUALMENTE IGUAL ou PERTO; 1 = algum passo falhou ou a comparação deu
  DIFERENTE (ou não completou); 2 = parâmetro/
  projeto inválido ou cargo ausente (parou pedindo permissão); 3 = não
  conseguiu gravar o resultado ou gerar o zip.
#>
param(
  [string]$Projeto = 'projects/_teste-comparacao',
  [Parameter(ValueFromRemainingArguments = $true)]
  [string[]]$Resto = @()
)

$ErrorActionPreference = 'Continue'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8

# ---------- caminhos ----------
$raizKit = $PSScriptRoot
if (-not $raizKit) { $raizKit = (Get-Location).Path }
try { $raizKit = (Resolve-Path -LiteralPath $raizKit).Path } catch { }
$script:Resultado = Join-Path $raizKit 'prova-final-resultado.txt'
$script:Log = Join-Path $raizKit 'prova-final.log'
$script:PastaResultados = Join-Path $raizKit 'prova-final-resultados'
$script:Zip = Join-Path $raizKit 'prova-final-resultados.zip'
$env:MM_ETAPAS = '1'
$script:FalhasEscritaResultado = 0
$script:Passos = @()
$cultura = [System.Globalization.CultureInfo]::InvariantCulture
# CARGO_TARGET_DIR: se definida, o cargo compila para
# <CARGO_TARGET_DIR>\release\ e é lá que o exe é conferido (não no
# rust\target\ velho). Relativo resolve como o cargo faz: a partir da
# pasta onde o cargo roda, que aqui é rust\ (o COMPILAR-RUST faz
# Push-Location para rust\ antes do cargo build). Sem a variável,
# comportamento de sempre: rust\target\release\.
$pastaRust = Join-Path $raizKit 'rust'
$cargoTargetDir = $null
$erroCargoTargetDir = $null
if ($env:CARGO_TARGET_DIR) {
  $cargoTargetDir = $env:CARGO_TARGET_DIR.Trim().Trim('"').Trim()
  if (-not $cargoTargetDir) { $cargoTargetDir = $null }
}
$pastaTarget = Join-Path $pastaRust 'target'
if ($cargoTargetDir) {
  try {
    if ($cargoTargetDir -match '^[A-Za-z]:[\\/]' -or $cargoTargetDir -match '^\\\\') {
      # absoluto com disco (C:\...) ou rede (\\servidor\pasta)
      $pastaTarget = [System.IO.Path]::GetFullPath($cargoTargetDir)
    } elseif ($cargoTargetDir -match '^[A-Za-z]:') {
      # relativo ao disco (C:pasta): resolve pela pasta atual daquele
      # disco, como o cargo; GetFullPath faz o mesmo
      $pastaTarget = [System.IO.Path]::GetFullPath($cargoTargetDir)
    } elseif ($cargoTargetDir -match '^[\\/]') {
      # raiz sem disco (\pasta): disco da pasta rust\, onde o cargo roda
      $raizDisco = [System.IO.Path]::GetPathRoot($pastaRust)
      $pastaTarget = [System.IO.Path]::GetFullPath((Join-Path $raizDisco ($cargoTargetDir -replace '^[\\/]+', '')))
    } else {
      $pastaTarget = [System.IO.Path]::GetFullPath((Join-Path $pastaRust $cargoTargetDir))
    }
  } catch {
    $erroCargoTargetDir = $_.Exception.Message
    $pastaTarget = Join-Path $pastaRust 'target'
  }
}
$exeEsperado = Join-Path $pastaTarget 'release\mundomodelado-render.exe'
$cargoTargetDirTexto = 'não definida (padrão rust\target)'
if ($cargoTargetDir) { $cargoTargetDirTexto = "$cargoTargetDir -> $pastaTarget" }
if ($erroCargoTargetDir) { $cargoTargetDirTexto = "inválida ($($env:CARGO_TARGET_DIR)): $erroCargoTargetDir" }
$mmRenderRustAntesTexto = $env:MM_RENDER_RUST
if (-not $mmRenderRustAntesTexto) { $mmRenderRustAntesTexto = 'não definida' }

function FormatarNumero([double]$Valor, [int]$Casas = 1) {
  return $Valor.ToString('0.' + ('0' * $Casas), $cultura)
}
function FormatarMB([int64]$Bytes) {
  return FormatarNumero ([math]::Round($Bytes / 1MB, 1))
}

# Grava no resultado E mostra na tela. Nunca devolve valor (não polui retorno).
function EscreverResultado([string[]]$Linhas) {
  try {
    Add-Content -LiteralPath $script:Resultado -Value $Linhas -Encoding UTF8
  } catch {
    $script:FalhasEscritaResultado++
    Write-Host "AVISO: não consegui gravar em $($script:Resultado): $($_.Exception.Message)"
  }
  $Linhas | Out-Host
}

function VersaoDe([string]$Comando, [string[]]$ArgumentosVersao) {
  $achado = Get-Command $Comando -ErrorAction SilentlyContinue
  if (-not $achado) { return 'não encontrado no PATH' }
  try {
    $v = & $Comando @ArgumentosVersao 2>$null | Select-Object -First 1
    if ($v) { return ([string]$v).Trim() }
    return 'sem saída'
  } catch {
    return "erro ao consultar: $($_.Exception.Message)"
  }
}

function DescreverArquivo([string]$Caminho) {
  if (Test-Path -LiteralPath $Caminho -PathType Leaf) {
    $item = Get-Item -LiteralPath $Caminho
    return "$Caminho (existe, $(FormatarMB $item.Length) MB, modificado $($item.LastWriteTime.ToString('yyyy-MM-dd HH:mm:ss')))"
  }
  return "$Caminho (não existe)"
}

# Copia um arquivo de resultado para a pasta que vai no zip, declarando
# no resultado se ele não existir (nada some em silêncio).
function CopiarParaResultados([string]$Origem, [string]$PastaDestino) {
  if (Test-Path -LiteralPath $Origem -PathType Leaf) {
    try {
      Copy-Item -LiteralPath $Origem -Destination $PastaDestino -Force -ErrorAction Stop
    } catch {
      EscreverResultado @("AVISO: não consegui copiar $Origem para ${PastaDestino}: $($_.Exception.Message)")
    }
  } else {
    EscreverResultado @("AVISO: não achei para copiar ao zip: $Origem")
  }
}

# Roda um passo mostrando a saída na tela e gravando no log. Devolve só
# o código de saída; o resto vai para a tela, o log e o resultado.
function RodarPasso {
  param(
    [string]$Nome,
    [string]$Rotulo,
    [string]$Comando,
    [string[]]$Argumentos
  )
  $comandoTexto = $Comando
  foreach ($arg in $Argumentos) {
    if ($arg -match '\s') { $comandoTexto += " `"$arg`"" } else { $comandoTexto += " $arg" }
  }
  EscreverResultado @(
    ''
    "--- passo $Nome : $Rotulo ---"
    "comando=$comandoTexto"
    "inicio=$((Get-Date).ToString('yyyy-MM-dd HH:mm:ss'))"
  )
  $cron = [System.Diagnostics.Stopwatch]::StartNew()
  $codigo = -1
  $erroInicio = $null
  try {
    $global:LASTEXITCODE = -1
    & $Comando @Argumentos 2>&1 | ForEach-Object { "$_" } | Tee-Object -FilePath $script:Log -Append | Out-Host
    if ($null -ne $global:LASTEXITCODE) { $codigo = [int]$global:LASTEXITCODE }
  } catch {
    $erroInicio = $_.Exception.Message
  }
  $cron.Stop()
  $tempo = FormatarNumero ([math]::Round($cron.Elapsed.TotalSeconds, 1))
  $linhas = @(
    "fim=$((Get-Date).ToString('yyyy-MM-dd HH:mm:ss'))"
    "tempoParedeSegundos=$tempo"
    "codigoSaida=$codigo"
  )
  if ($erroInicio) { $linhas += "erroAoIniciar=$erroInicio" }
  EscreverResultado $linhas
  $script:Passos += [pscustomobject]@{ Nome = $Nome; Codigo = $codigo; TempoSegundos = $tempo }
  return $codigo
}

# Gera o zip com os resultados, mesmo em falha. Fora do zip (declarados):
# *.mmcena e *.mp4. Devolve $true se o zip ficou pronto e não vazio.
function GerarZip {
  $arquivos = @()
  foreach ($raiz in @($script:Resultado, $script:Log)) {
    if (Test-Path -LiteralPath $raiz -PathType Leaf) { $arquivos += Get-Item -LiteralPath $raiz }
  }
  $excluidos = @()
  if (Test-Path -LiteralPath $script:PastaResultados -PathType Container) {
    foreach ($item in @(Get-ChildItem -LiteralPath $script:PastaResultados -Recurse -File)) {
      if ($item.Extension -in @('.mmcena', '.mp4')) { $excluidos += $item } else { $arquivos += $item }
    }
  }
  foreach ($fora in $excluidos) {
    EscreverResultado @("foraDoZip=$(DescreverArquivo $fora.FullName)")
  }
  Remove-Item -LiteralPath $script:Zip -Force -ErrorAction SilentlyContinue
  try {
    # PS 5.1/.NET Framework: ZipFile fica em .FileSystem, mas
    # ZipArchiveMode fica em System.IO.Compression: carregar as duas,
    # senão "tipo System.IO.Compression.ZipArchiveMode não encontrado".
    Add-Type -AssemblyName 'System.IO.Compression' -ErrorAction Stop
    Add-Type -AssemblyName 'System.IO.Compression.FileSystem' -ErrorAction Stop
    $zip = [System.IO.Compression.ZipFile]::Open($script:Zip, [System.IO.Compression.ZipArchiveMode]::Create)
    try {
      foreach ($arquivo in $arquivos) {
        if ($arquivo.FullName.StartsWith($script:PastaResultados)) {
          $entrada = 'prova-final-resultados/' + $arquivo.FullName.Substring($script:PastaResultados.Length).TrimStart('\').Replace('\', '/')
        } else {
          $entrada = $arquivo.Name
        }
        $null = [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $arquivo.FullName, $entrada)
      }
    } finally {
      $zip.Dispose()
    }
  } catch {
    EscreverResultado @("AVISO: zip pela biblioteca falhou ($($_.Exception.Message)); tentando Compress-Archive (esse leva a pasta inteira, com .mmcena/.mp4 se houver).")
    try {
      $origens = @($script:Resultado, $script:Log, $script:PastaResultados) |
        Where-Object { Test-Path -LiteralPath $_ }
      Compress-Archive -LiteralPath $origens -DestinationPath $script:Zip -Force -ErrorAction Stop
    } catch {
      EscreverResultado @("ERRO: não consegui gerar o zip $($script:Zip): $($_.Exception.Message)")
      return $false
    }
  }
  if ((Test-Path -LiteralPath $script:Zip -PathType Leaf) -and (Get-Item -LiteralPath $script:Zip).Length -gt 0) {
    # Esta linha entra no resultado da raiz; a cópia dentro do zip é a de
    # antes dela (o zip não pode conter a própria confirmação).
    EscreverResultado @(
      "zip=$(DescreverArquivo $script:Zip)"
      "arquivosNoZip=$($arquivos.Count) (resultado, log e pasta prova-final-resultados; foraDoZip acima, se houver)"
    )
    return $true
  }
  EscreverResultado @("ERRO: o zip $($script:Zip) não ficou pronto ou ficou vazio.")
  return $false
}

# Copia um projeto p/ a cópia de teste da prova (sem render\: pacote e
# vídeos velhos não entram, a medição começa fria). Só apaga/recria
# pasta _teste-prova-* direto em projects\, conferindo o caminho.
function PrepararCopiaTeste([string]$OrigemRel, [string]$DestinoRel) {
  $origem = Join-Path $raizKit $OrigemRel
  $destino = [System.IO.Path]::GetFullPath((Join-Path $raizKit $DestinoRel))
  $pastaProjects = [System.IO.Path]::GetFullPath((Join-Path $raizKit 'projects'))
  if ((Split-Path $destino -Parent) -ine $pastaProjects -or
      (Split-Path $destino -Leaf) -cnotmatch '^_teste-prova-[a-z0-9-]+$') {
    EscreverResultado @("ERRO: cópia de teste fora do padrão, não copiei: $destino")
    return $false
  }
  if (-not (Test-Path -LiteralPath (Join-Path $origem 'storyboard.json') -PathType Leaf)) {
    EscreverResultado @("projetoAusente=$OrigemRel (sem storyboard.json; pulado, declarado)")
    return $false
  }
  if (Test-Path -LiteralPath $destino -PathType Container) {
    Remove-Item -LiteralPath $destino -Recurse -Force -ErrorAction SilentlyContinue
  }
  $null = New-Item -ItemType Directory -Force -Path $destino
  try {
    Get-ChildItem -LiteralPath $origem -Force |
      Where-Object { $_.Name -ne 'render' } |
      ForEach-Object { Copy-Item -LiteralPath $_.FullName -Destination $destino -Recurse -Force -ErrorAction Stop }
  } catch {
    EscreverResultado @("ERRO: falhou copiar $OrigemRel para ${DestinoRel}: $($_.Exception.Message)")
    return $false
  }
  EscreverResultado @("copiaTeste=$DestinoRel (de $OrigemRel, sem render\)")
  return $true
}

# Apaga o cache de pacote da cópia de teste antes da medição: prévia e
# final medem exportação fria (o render avulso depois prova o cache).
function LimparCacheRust([string]$ProjetoRel) {
  $cache = [System.IO.Path]::GetFullPath((Join-Path $raizKit "$ProjetoRel\render\cache-rust"))
  if ((Split-Path $cache -Leaf) -eq 'cache-rust' -and
      (Split-Path (Split-Path $cache -Parent) -Leaf) -eq 'render' -and
      (Test-Path -LiteralPath $cache -PathType Container)) {
    Remove-Item -LiteralPath $cache -Recurse -Force -ErrorAction SilentlyContinue
    EscreverResultado @("cacheRustLimpoAntesMedicao=$cache")
  } else {
    EscreverResultado @("cacheRustLimpoAntesMedicao=sem cache para limpar em $ProjetoRel")
  }
}

# Tempos por fase do render-rust (fases-previa/final.json) p/ o resultado.
function EscreverFases([string]$ProjetoRel, [string]$Rotulo) {
  foreach ($tipo in @('previa', 'final')) {
    $arquivo = Join-Path $raizKit "$ProjetoRel\render\cache-rust\fases-$tipo.json"
    if (Test-Path -LiteralPath $arquivo -PathType Leaf) {
      try {
        $f = Get-Content -LiteralPath $arquivo -Raw -Encoding UTF8 | ConvertFrom-Json
        $fs = $f.fasesSegundos
        EscreverResultado @("fases-$tipo-$Rotulo=exportar=$($fs.exportar)($($f.pacoteCache)) desenhar=$($fs.desenhar) audio=$($fs.audio) ffmpeg=$($fs.ffmpeg) capa=$($fs.capa) folha=$($fs.folha) total=$($f.totalSegundos)")
        # resumo medio por parte do desenho (exe -> fases-*.json), 1 linha
        # por parte/faixa; fases antigas sem o campo nao imprimem nada
        if ($f.encoders) {
          foreach ($linhaEncoder in @($f.encoders)) {
            EscreverResultado @("encoder-$tipo-$Rotulo=$linhaEncoder (pedido=$($f.encoderPedido))")
          }
        }
        if ($f.temposPartesMs) {
          foreach ($linhaTempos in @($f.temposPartesMs)) {
            EscreverResultado @("temposPartes-$tipo-$Rotulo=$linhaTempos")
          }
        }
      } catch {
        EscreverResultado @("fases-$tipo-$Rotulo=não li $arquivo ($($_.Exception.Message))")
      }
    } else {
      EscreverResultado @("fases-$tipo-$Rotulo=sem arquivo $arquivo (render não chegou a gravar fases)")
    }
  }
}


# Compara os encoders do final num trecho de 10 s do video.mp4 ja
# gerado: libx264 medium crf18 x h264_qsv global_quality 18 (tempo,
# tamanho e PSNR entre os dois). Os mp4 do teste sao apagados; ficam
# os numeros. QSV ausente/quebrado vira linha declarada, nao falha.
function CompararEncoders([string]$ProjetoRel, [string]$Rotulo) {
  $video = Join-Path $raizKit "$ProjetoRel\render\video.mp4"
  if (-not (Test-Path -LiteralPath $video -PathType Leaf)) {
    EscreverResultado @("encoderComparacao-$Rotulo=sem video.mp4 p/ comparar")
    return
  }
  $pasta = Join-Path $script:PastaResultados "render-$Rotulo"
  $resultados = @{}
  foreach ($enc in @(
    @{ Nome = 'libx264'; Args = @('-c:v','libx264','-preset','medium','-crf','18') },
    @{ Nome = 'h264_qsv'; Args = @('-c:v','h264_qsv','-global_quality','18') }
  )) {
    $saidaEnc = Join-Path $pasta "encoder-teste-$($enc.Nome).mp4"
    $cron = [System.Diagnostics.Stopwatch]::StartNew()
    $logEnc = & ffmpeg -y -loglevel error -i $video -t 10 -an @($enc.Args) -pix_fmt yuv420p $saidaEnc 2>&1
    $codigoEnc = $LASTEXITCODE
    $cron.Stop()
    if ($codigoEnc -eq 0 -and (Test-Path -LiteralPath $saidaEnc -PathType Leaf)) {
      $bytes = (Get-Item -LiteralPath $saidaEnc).Length
      $resultados[$enc.Nome] = $saidaEnc
      EscreverResultado @("encoderComparacao-$Rotulo-$($enc.Nome)=trecho10s tempoSegundos=$([math]::Round($cron.Elapsed.TotalSeconds,1)) tamanhoBytes=$bytes")
    } else {
      $cauda = (@($logEnc) | Select-Object -Last 2) -join ' | '
      EscreverResultado @("encoderComparacao-$Rotulo-$($enc.Nome)=falhou codigo=$codigoEnc $cauda")
      Remove-Item -LiteralPath $saidaEnc -Force -ErrorAction SilentlyContinue
    }
  }
  if ($resultados.Count -eq 2) {
    $logPsnr = & ffmpeg -loglevel info -i $resultados['libx264'] -i $resultados['h264_qsv'] -lavfi psnr -f null - 2>&1
    $linhaPsnr = @($logPsnr | Where-Object { $_ -match 'PSNR' } | Select-Object -Last 1)
    EscreverResultado @("encoderComparacao-$Rotulo-psnrEntreEncoders=$linhaPsnr")
  }
  foreach ($arq in $resultados.Values) { Remove-Item -LiteralPath $arq -Force -ErrorAction SilentlyContinue }
}

# ---------- inicio: resultado nasce antes de qualquer validacao ----------
$cronTotal = [System.Diagnostics.Stopwatch]::StartNew()
$cabecalho = @(
  'Prova final do motor Rust - compila, compara JS x Rust, mede e renderiza'
  "inicio=$((Get-Date).ToString('yyyy-MM-dd HH:mm:ss'))"
  "script=$($MyInvocation.MyCommand.Path)"
  "resultado=$($script:Resultado)"
  "log=$($script:Log)"
  "raizKit=$raizKit"
  "projetoParametro=$Projeto"
  "cargoTargetDir=$cargoTargetDirTexto"
  "exeEsperado=$exeEsperado"
  "mmRenderRustAntes=$mmRenderRustAntesTexto"
  'um passo de cada vez, --trabalhadores 1 onde a opção existe; feche programas pesados'
)
try {
  Set-Content -LiteralPath $script:Resultado -Value $cabecalho -Encoding UTF8 -ErrorAction Stop
  $cabecalho | Out-Host
} catch {
  Write-Host "ERRO: não consegui gravar o resultado em $($script:Resultado): $($_.Exception.Message)"
  exit 3
}
# Log dos passos já no formato do Tee-Object (UTF-16LE no PS 5.1).
'' | Tee-Object -FilePath $script:Log | Out-Host

$codigoFinal = 1
Push-Location -LiteralPath $raizKit
try {
  # Pasta de resultados refeita a cada rodada. Só apaga a pasta fixa
  # deste script, conferindo o caminho inteiro antes.
  $pastaEsperada = [System.IO.Path]::GetFullPath((Join-Path $raizKit 'prova-final-resultados'))
  if ($script:PastaResultados -eq $pastaEsperada -and
      (Split-Path $script:PastaResultados -Leaf) -eq 'prova-final-resultados' -and
      (Test-Path -LiteralPath $script:PastaResultados -PathType Container)) {
    Remove-Item -LiteralPath $script:PastaResultados -Recurse -Force -ErrorAction SilentlyContinue
  }
  foreach ($sub in @('compilacao')) {
    $null = New-Item -ItemType Directory -Force -Path (Join-Path $script:PastaResultados $sub)
  }

  # ---------- projetos da prova ----------
  # Sem -Projeto: exemplo-v5 + cidade, copiados p/ _teste-prova-*.
  # Com -Projeto: um _teste-* só (mesma régua da medição).
  $erroValidacao = $null
  $listaProjetos = @()
  if ($erroCargoTargetDir) {
    $erroValidacao = "CARGO_TARGET_DIR inválida ($($env:CARGO_TARGET_DIR)): $erroCargoTargetDir. Corrija ou apague a variável e rode de novo."
  } elseif ($Resto -and $Resto.Count -gt 0) {
    $erroValidacao = "parâmetro não reconhecido: $($Resto -join ' ')."
  } elseif ($PSBoundParameters.ContainsKey('Projeto')) {
    $normalizado = $Projeto.Trim().Trim('"') -replace '\\', '/'
    $normalizado = $normalizado.TrimEnd('/')
    if ($normalizado -notmatch '/') { $normalizado = 'projects/' + $normalizado }
    if ($normalizado -cnotmatch '^projects/_teste-[A-Za-z0-9][A-Za-z0-9._-]*$' -or $normalizado.EndsWith('.')) {
      $erroValidacao = "só prova projeto _teste-<nome> direto em projects\, com nome simples (letras, números, ponto, hífen, sublinhado); recebido: $Projeto."
    } elseif (-not (Test-Path -LiteralPath (Join-Path $raizKit $normalizado) -PathType Container)) {
      $erroValidacao = "não achei a pasta do projeto: $(Join-Path $raizKit $normalizado)."
    } elseif (-not (Test-Path -LiteralPath (Join-Path $raizKit "$normalizado\storyboard.json") -PathType Leaf)) {
      $erroValidacao = "não achei storyboard.json em $(Join-Path $raizKit $normalizado)."
    } else {
      $rotuloUnico = ($normalizado -split '/')[-1] -replace '^_teste-', ''
      $listaProjetos += @{ Rotulo = $rotuloUnico; Relativo = $normalizado }
    }
  } else {
    foreach ($fonte in @(
      @{ Rotulo = 'exemplo-v5'; Origem = 'projects/exemplo-v5'; Destino = 'projects/_teste-prova-exemplo-v5' },
      @{ Rotulo = 'cidade'; Origem = 'projects/_cidade-simulacao'; Destino = 'projects/_teste-prova-cidade' }
    )) {
      if (PrepararCopiaTeste $fonte.Origem $fonte.Destino) {
        $listaProjetos += @{ Rotulo = $fonte.Rotulo; Relativo = $fonte.Destino }
      }
    }
    if ($listaProjetos.Count -eq 0) {
      $erroValidacao = 'não achei projects\exemplo-v5 nem projects\_cidade-simulacao com storyboard.json; nada para provar.'
    }
  }

  if ($erroValidacao) {
    EscreverResultado @(
      ''
      "FALHA DE VALIDAÇÃO: $erroValidacao"
      'uso: powershell -ExecutionPolicy Bypass -File .\PROVA-FINAL.ps1 [-Projeto projects/_teste-<nome>]'
      'nenhum passo rodou.'
    )
    $codigoFinal = 2
  } else {
    # ---------- contexto da máquina ----------
    $ramLivreMB = 'não consegui consultar'
    try {
      $os = Get-CimInstance Win32_OperatingSystem -ErrorAction Stop
      $ramLivreMB = [math]::Round($os.FreePhysicalMemory / 1024)
    } catch { }
    EscreverResultado @(
      "projetos=$(($listaProjetos | ForEach-Object { "$($_.Rotulo)=$($_.Relativo)" }) -join ' ')"
      "powershell=$($PSVersionTable.PSVersion)"
      "node=$(VersaoDe 'node' @('--version'))"
      "npm=$(VersaoDe 'npm' @('--version'))"
      "ffmpeg=$(VersaoDe 'ffmpeg' @('-version'))"
      "cargoNoPath=$(VersaoDe 'cargo' @('--version')) (o passo compilar também procura em %USERPROFILE%\.cargo\bin)"
      "ramSistemaLivreInicioMB=$ramLivreMB"
      "cargoTargetDir=$cargoTargetDirTexto"
      "exeEsperado=$exeEsperado"
      "mmRenderRustAntes=$mmRenderRustAntesTexto"
      "exeCompilado=$(DescreverArquivo $exeEsperado)"
    )

    # ---------- passo 1: compilar (para a prova se não compilar) ----------
    $codigoCompilar = RodarPasso -Nome 'compilar' `
      -Rotulo 'compila o motor Rust (cargo build --release em rust\)' `
      -Comando 'powershell.exe' `
      -Argumentos @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', (Join-Path $raizKit 'COMPILAR-RUST.ps1'))
    CopiarParaResultados (Join-Path $raizKit 'compilar-rust-resultado.txt') (Join-Path $script:PastaResultados 'compilacao')
    CopiarParaResultados (Join-Path $raizKit 'compilar-rust.log') (Join-Path $script:PastaResultados 'compilacao')

    # Conferência da prova, além da do COMPILAR-RUST: o exe tem de estar
    # no caminho esperado (CARGO_TARGET_DIR\release\ se definida, senão
    # rust\target\release\). Sem ele, para: nada de provar com exe
    # velho de outro caminho.
    $exeConfere = Test-Path -LiteralPath $exeEsperado -PathType Leaf
    EscreverResultado @("exeCompiladoDepois=$(DescreverArquivo $exeEsperado)")
    if ($codigoCompilar -eq 0 -and -not $exeConfere) {
      EscreverResultado @(
        ''
        "PROVA PARADA: o passo compilar disse sucesso, mas o exe não está em $exeEsperado."
        'Os passos seguintes não rodaram para não provar com exe velho de outro caminho.'
      )
      $codigoFinal = 1
    } elseif ($codigoCompilar -ne 0) {
      if ($codigoCompilar -eq 2) {
        EscreverResultado @(
          ''
          'PROVA PARADA na compilação: cargo ausente. Nada foi instalado.'
          'Me autoriza a instalar o Rust neste PC? Com a permissão e o Rust'
          'instalado, rode a prova de novo. Os passos seguintes não rodaram'
          'para não provar com exe velho fingindo que é o novo.'
        )
        $codigoFinal = 2
      } else {
        EscreverResultado @(
          ''
          "PROVA PARADA na compilação (codigoSaida=$codigoCompilar): veja o passo compilar acima e compilar-rust.log."
          'Os passos seguintes não rodaram para não provar com exe velho.'
        )
        $codigoFinal = 1
      }
    } else {
      # Com CARGO_TARGET_DIR, os passos seguintes (comparação, medição,
      # render, medição trab2) herdam MM_RENDER_RUST apontando para o
      # exe recém-compilado lá; sem ela, MM_RENDER_RUST fica como estava.
      if ($cargoTargetDir) {
        $mmAntes = $env:MM_RENDER_RUST
        $env:MM_RENDER_RUST = $exeEsperado
        $textoMmAntes = ''
        if ($mmAntes -and $mmAntes -ne $exeEsperado) { $textoMmAntes = " (antes: $mmAntes)" }
        EscreverResultado @("mmRenderRustUsado=$exeEsperado (definido pela prova a partir de CARGO_TARGET_DIR$textoMmAntes)")
      } elseif ($env:MM_RENDER_RUST) {
        EscreverResultado @("mmRenderRustUsado=$($env:MM_RENDER_RUST) (já estava definido; CARGO_TARGET_DIR não definida)")
      } else {
        EscreverResultado @('mmRenderRustUsado=não definido (o render procura em rust\target\release\)')
      }
      $todosOk = $true
      foreach ($proj in $listaProjetos) {
        $rotulo = $proj.Rotulo
        $projetoRelativo = $proj.Relativo
        foreach ($sub in @("comparacao-$rotulo", "medicao-$rotulo", "render-$rotulo")) {
          $null = New-Item -ItemType Directory -Force -Path (Join-Path $script:PastaResultados $sub)
        }
        EscreverResultado @('', "===== projeto $rotulo ($projetoRelativo) =====")

        # comparação JS x Rust
        $codigoComparacao = RodarPasso -Nome "comparacao-$rotulo" `
          -Rotulo 'compara a imagem JS (Chrome) x Rust, 1 quadro por cena, 540x960 (sem --trabalhadores: essa opção não existe aqui; um lado de cada vez)' `
          -Comando 'node' `
          -Argumentos @('tools/comparar-motores.mjs', $projetoRelativo, '--saida', "prova-final-resultados/comparacao-$rotulo")
        # Código 3 junta PERTO e DIFERENTE: o veredito exato vem do
        # relatorio.json. IGUAL/PERTO = sucesso da prova; DIFERENTE,
        # incompleto ou relatório ilegível = falha (nada mascarado).
        $comparacaoOk = $false
        $vereditoComparacao = $null
        try {
          $relComparacao = Get-Content -LiteralPath (Join-Path $raizKit "prova-final-resultados\comparacao-$rotulo\relatorio.json") -Raw -Encoding UTF8 -ErrorAction Stop | ConvertFrom-Json
          $vereditoComparacao = [string]$relComparacao.veredito
        } catch { }
        if ($codigoComparacao -eq 0 -and $vereditoComparacao -like 'VISUALMENTE IGUAL*') {
          $comparacaoOk = $true
          EscreverResultado @("comparacaoVeredito-$rotulo=VISUALMENTE IGUAL (pior quadro abaixo de 1% acima do limiar)")
        } elseif ($codigoComparacao -eq 3 -and $vereditoComparacao -like 'PERTO*') {
          $comparacaoOk = $true
          EscreverResultado @("comparacaoVeredito-$rotulo=PERTO (sucesso da prova; olhar a folha em prova-final-resultados\comparacao-$rotulo)")
        } elseif ($codigoComparacao -eq 3 -and $vereditoComparacao -like 'DIFERENTE*') {
          EscreverResultado @("comparacaoVeredito-$rotulo=DIFERENTE (falha da prova; veja prova-final-resultados\comparacao-$rotulo\relatorio.txt e a folha)")
        } else {
          EscreverResultado @("comparacaoVeredito-$rotulo=comparação não completou ou veredito ilegível (codigoSaida=$codigoComparacao veredito=$vereditoComparacao; veja o passo acima)")
        }

        # medição RAM/tempo + fases, com cache de pacote frio
        LimparCacheRust $projetoRelativo
        $codigoMedicao = RodarPasso -Nome "medicao-$rotulo" `
          -Rotulo 'mede prévia + final do motor Rust, --trabalhadores 1 (tools/medir-rust.ps1)' `
          -Comando 'powershell.exe' `
          -Argumentos @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', (Join-Path $raizKit 'tools\medir-rust.ps1'), '-Projeto', $projetoRelativo)
        CopiarParaResultados (Join-Path $raizKit 'tools\medicao-rust-resultado.txt') (Join-Path $script:PastaResultados "medicao-$rotulo")
        CopiarParaResultados (Join-Path $raizKit 'tools\medicao-rust-previa.log') (Join-Path $script:PastaResultados "medicao-$rotulo")
        CopiarParaResultados (Join-Path $raizKit 'tools\medicao-rust-final.log') (Join-Path $script:PastaResultados "medicao-$rotulo")
        EscreverFases $projetoRelativo $rotulo

        # render final avulso com --motor rust (pacote em cache)
        $codigoRender = RodarPasso -Nome "render-$rotulo" `
          -Rotulo 'render final do jeito do criador: npm run video -- <projeto> --motor rust --trabalhadores 1' `
          -Comando 'npm' `
          -Argumentos @('run', 'video', '--', $projetoRelativo, '--motor', 'rust', '--trabalhadores', '1')
        $pastaRender = Join-Path $raizKit "$projetoRelativo\render"
        foreach ($nome in @('relatorio.json', 'capa.png', 'legendas.srt')) {
          $origem = Join-Path $pastaRender $nome
          if (Test-Path -LiteralPath $origem -PathType Leaf) {
            CopiarParaResultados $origem (Join-Path $script:PastaResultados "render-$rotulo")
          } else {
            EscreverResultado @("renderSemArquivo-$rotulo=$nome (não existe em $pastaRender)")
          }
        }
        foreach ($nome in @('fases-previa.json', 'fases-final.json')) {
          $origem = Join-Path $pastaRender "cache-rust\$nome"
          if (Test-Path -LiteralPath $origem -PathType Leaf) {
            CopiarParaResultados $origem (Join-Path $script:PastaResultados "render-$rotulo")
          }
        }
        EscreverFases $projetoRelativo "$rotulo-apos-render"
        EscreverResultado @(
          "videoFinal-$rotulo=$(DescreverArquivo (Join-Path $pastaRender 'video.mp4')) (fora do zip: pesado, fica no PC)"
          "previaDaMedicao-$rotulo=$(DescreverArquivo (Join-Path $pastaRender 'previa.mp4')) (fora do zip: pesado, fica no PC)"
        )
        CompararEncoders $projetoRelativo $rotulo
        # prévia + final com 2 trabalhadores, medindo RAM de verdade
        # (medir-rust -Trabalhadores 2; pacote em cache dos passos acima,
        # padrão continua 1; resultado/logs -trab2 não apagam os de 1)
        $codigoTrab2 = RodarPasso -Nome "medicao-trab2-$rotulo" `
          -Rotulo 'mede prévia + final do motor Rust, --trabalhadores 2, pico de RAM vs orçamento de 1 e vs RAM total/livre (tools/medir-rust.ps1 -Trabalhadores 2; pacote em cache)' `
          -Comando 'powershell.exe' `
          -Argumentos @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', (Join-Path $raizKit 'tools\medir-rust.ps1'), '-Projeto', $projetoRelativo, '-Trabalhadores', '2')
        CopiarParaResultados (Join-Path $raizKit 'tools\medicao-rust-trab2-resultado.txt') (Join-Path $script:PastaResultados "medicao-$rotulo")
        CopiarParaResultados (Join-Path $raizKit 'tools\medicao-rust-trab2-previa.log') (Join-Path $script:PastaResultados "medicao-$rotulo")
        CopiarParaResultados (Join-Path $raizKit 'tools\medicao-rust-trab2-final.log') (Join-Path $script:PastaResultados "medicao-$rotulo")
        EscreverFases $projetoRelativo "$rotulo-trab2"
        if (-not $comparacaoOk -or $codigoMedicao -ne 0 -or $codigoRender -ne 0 -or $codigoTrab2 -ne 0) { $todosOk = $false }
      }
      if ($todosOk) { $codigoFinal = 0 } else { $codigoFinal = 1 }
    }
  }
} catch {
  EscreverResultado @(
    ''
    "ERRO INESPERADO na prova: $($_.Exception.Message)"
    'O zip com o que deu para juntar sai mesmo assim, abaixo.'
  )
  if ($codigoFinal -eq 0) { $codigoFinal = 1 }
} finally {
  Pop-Location
}

# ---------- resumo + zip (sempre, mesmo em falha) ----------
$cronTotal.Stop()
$resumo = @(
  ''
  '--- resumo ---'
)
if ($script:Passos.Count -eq 0) {
  $resumo += 'nenhum passo rodou'
} else {
  foreach ($passo in $script:Passos) {
    $resumo += "$($passo.Nome): codigoSaida=$($passo.Codigo) tempoParedeSegundos=$($passo.TempoSegundos)"
  }
}
$resumo += @(
  "tempoTotalSegundos=$(FormatarNumero ([math]::Round($cronTotal.Elapsed.TotalSeconds, 1)))"
  "fim=$((Get-Date).ToString('yyyy-MM-dd HH:mm:ss'))"
  "codigoSaidaScript=$codigoFinal"
  'devolva: prova-final-resultados.zip (e prova-final-resultado.txt, se quiser os dois)'
)
EscreverResultado $resumo

$zipOk = GerarZip
if (-not $zipOk) { $codigoFinal = 3 }
if ($script:FalhasEscritaResultado -gt 0) { $codigoFinal = 3 }
EscreverResultado @("codigoSaidaScriptFinal=$codigoFinal")
exit $codigoFinal
