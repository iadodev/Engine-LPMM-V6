<#
.SYNOPSIS
  Etapa 17 (RAM/desempenho): mede prévia + final do motor Rust no PC.

.DESCRIPTION
  Roteiro curto:
    1. Copie o projeto pesado para projects\_teste-<nome>, com nome simples
       (letras, números, ponto, hífen, sublinhado; este script só aceita
       projeto _teste-*; nunca mede no projeto original).
    2. Feche programas pesados e não rode outro render ao mesmo tempo.
    3. Na raiz do kit, rode:
         powershell -ExecutionPolicy Bypass -File tools\medir-rust.ps1 -Projeto projects/_teste-<nome>
       Padrão: prévia + final com 1 trabalhador (o padrão do render).
       Com 2 trabalhadores: acrescente -Trabalhadores 2 (mede prévia E
       final com 2; o padrão continua 1). Só um dos dois: -Modo previa
       ou -Modo final (padrão -Modo ambos).
    4. Espere a prévia e o final terminarem (um passo de cada vez).
    5. Devolva tools\medicao-rust-resultado.txt (ao lado deste script;
       com -Trabalhadores 2: tools\medicao-rust-trab2-resultado.txt, p/
       não apagar a medição de 1 trabalhador).
       O log de cada passo fica em tools\medicao-rust-previa.log e
       tools\medicao-rust-final.log (com 2: medicao-rust-trab2-*.log;
       stdout+stderr intercalados pela leitura, sem linhas vazias).
       Cada rodada sobrescreve resultado e logs do seu nº de
       trabalhadores: copie/devolva antes de rodar de novo.

  Se CARGO_TARGET_DIR estiver definida e MM_RENDER_RUST não, este
  script define MM_RENDER_RUST para <CARGO_TARGET_DIR>\release\
  mundomodelado-render.exe antes de medir (exe compilado em outro
  disco; relativo = relativo à pasta rust\, como o cargo). Com
  MM_RENDER_RUST já definida, ela manda e a divergência, se houver,
  sai declarada no resultado.

  O que mede: tempo de parede de cada comando e, amostrando a árvore de
  processos a cada -IntervaloMs (padrão 500 ms), a soma do WorkingSet de
  node.exe + mundomodelado-render.exe + ffmpeg.exe. Orçamento do plano
  (docs/PLANO-V5-RUST.md): pico total <= 1,2 GB na prévia e <= 1,7 GB no
  final, aqui comparados como 1228.8 MB e 1740.8 MB (1 GB = 1024 MB,
  1 MB = 1048576 bytes). O veredito sai no próprio resultado.
  Com -Trabalhadores 2 o pico é reportado contra ESSE MESMO limite
  (margem/excedente em MB, sem esconder estouro: 2 exe + 2 ffmpeg
  devem passar dele) E contra a RAM total da máquina (8 GB: percentual
  e margem) e contra a RAM livre no início (pico acima do livre =
  risco de swap com os programas abertos). O orçamento de 1,2/1,7 GB
  é do padrão de 1 trabalhador, então com 2 o código de saída julga
  só se os passos rodaram e o pico coube na RAM total; o estouro do
  orçamento sai declarado no veredito e nas linhas de margem.

  Limites honestos da medida: é pico AMOSTRADO (pico mais curto que o
  intervalo pode escapar); WorkingSet conta página compartilhada em cada
  processo (conservador, mesmo método de tests\linha-de-base\medir.ps1); e
  memória gráfica compartilhada da GPU integrada pode não estar toda no
  WorkingSet do exe. Serve para comparar com o orçamento, não é um teto
  absoluto de RAM da máquina.

  Este script é o dono do resultado: grava medicao-rust-resultado.txt ao
  lado dele desde o início e a cada passo, mesmo se um passo falhar, com
  os códigos de saída. Código de saída do script: 0 = passos pedidos
  terminaram com código 0 e (1 trabalhador) dentro do orçamento ou
  (2 trabalhadores) com pico dentro da RAM total; 1 = passo falhou,
  passou do orçamento (1 trabalhador) ou do total de RAM (2);
  2 = parâmetro/projeto inválido; 3 = não conseguiu gravar o resultado.
#>
param(
  [string]$Projeto = '',
  [string]$IntervaloMs = '500',
  [string]$Trabalhadores = '1',
  [string]$Modo = 'ambos',
  [Parameter(ValueFromRemainingArguments = $true)]
  [string[]]$Resto = @()
)

$ErrorActionPreference = 'Continue'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8

# ---------- caminhos ----------
$pastaScript = $PSScriptRoot
if (-not $pastaScript) { $pastaScript = (Get-Location).Path }
try { $pastaScript = (Resolve-Path -LiteralPath $pastaScript).Path } catch { }
$raizKit = [System.IO.Path]::GetFullPath((Join-Path $pastaScript '..'))
# 2 trabalhadores grava em arquivos -trab2 (não apaga a medição de 1);
# valor inválido cai no arquivo padrão e a validação abaixo recusa
$script:Sufixo = if ($Trabalhadores -eq '2') { '-trab2' } else { '' }
$script:TrabalhadoresNum = 1
$script:RamTotalMB = $null
$script:RamLivreInicioMB = $null
$script:Resultado = Join-Path $pastaScript "medicao-rust$($script:Sufixo)-resultado.txt"
$script:FalhasLeituraLog = 0
$script:FalhasEscritaResultado = 0
$cultura = [System.Globalization.CultureInfo]::InvariantCulture

function FormatarNumero([double]$Valor, [int]$Casas = 1) {
  return $Valor.ToString('0.' + ('0' * $Casas), $cultura)
}
function ParaMB([int64]$Bytes) {
  return [math]::Round($Bytes / 1MB, 1)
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

function RamSistema {
  try {
    $os = Get-CimInstance Win32_OperatingSystem -ErrorAction Stop
    return @{
      TotalMB = [math]::Round($os.TotalVisibleMemorySize / 1024)
      LivreMB = [math]::Round($os.FreePhysicalMemory / 1024)
    }
  } catch {
    return $null
  }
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

# Soma o WorkingSet da árvore do processo raiz, separado por nome.
# Orcamento = node + rust + ffmpeg; cmd/npm shim e afins vao em 'outros'.
function AmostrarArvore([int]$PidRaiz) {
  $todos = Get-CimInstance Win32_Process -Property ProcessId, ParentProcessId, Name, WorkingSetSize -ErrorAction Stop
  $porId = @{}
  $filhos = @{}
  foreach ($x in $todos) {
    $porId[[int]$x.ProcessId] = $x
    $pai = [int]$x.ParentProcessId
    if (-not $filhos.ContainsKey($pai)) { $filhos[$pai] = @() }
    $filhos[$pai] += $x
  }
  $somas = @{ node = [int64]0; rust = [int64]0; ffmpeg = [int64]0; outros = [int64]0; qtdNode = 0; qtdRust = 0; qtdFfmpeg = 0 }
  $visitados = @{}
  $fila = New-Object System.Collections.Queue
  $fila.Enqueue($PidRaiz)
  $qtd = 0
  while ($fila.Count -gt 0) {
    $id = [int]$fila.Dequeue()
    if ($visitados.ContainsKey($id)) { continue }
    $visitados[$id] = $true
    if ($porId.ContainsKey($id)) {
      $proc = $porId[$id]
      $qtd++
      $ws = [int64]0
      if ($null -ne $proc.WorkingSetSize) { $ws = [int64]$proc.WorkingSetSize }
      switch -Regex ([string]$proc.Name) {
        '^node\.exe$' { $somas.node += $ws; $somas.qtdNode++; break }
        '^mundomodelado-render\.exe$' { $somas.rust += $ws; $somas.qtdRust++; break }
        '^ffmpeg\.exe$' { $somas.ffmpeg += $ws; $somas.qtdFfmpeg++; break }
        default { $somas.outros += $ws }
      }
    }
    if ($filhos.ContainsKey($id)) {
      foreach ($f in $filhos[$id]) { $fila.Enqueue([int]$f.ProcessId) }
    }
  }
  $somas['total'] = [int64]($somas.node + $somas.rust + $somas.ffmpeg)
  $somas['processos'] = $qtd
  return $somas
}

# Mostra o que o passo escreveu desde a ultima leitura e grava no log do
# passo. So emite até a última quebra de linha (linha parcial espera a
# próxima leitura; com -Final emite o resto). Tee-Object no PS 5.1 grava
# UTF-16LE, por isso o log do passo e arquivo separado do resultado UTF-8.
function MostrarNovos([string]$Caminho, [ref]$Deslocamento, [string]$LogPasso, [switch]$Final) {
  if (-not (Test-Path -LiteralPath $Caminho)) { return }
  $fluxo = $null
  try {
    $fluxo = New-Object System.IO.FileStream($Caminho, [System.IO.FileMode]::Open, [System.IO.FileAccess]::Read, [System.IO.FileShare]::ReadWrite)
    $restante = [int64]($fluxo.Length - $Deslocamento.Value)
    if ($restante -le 0) { return }
    $null = $fluxo.Seek($Deslocamento.Value, [System.IO.SeekOrigin]::Begin)
    $bytes = New-Object byte[] ([int]$restante)
    $lidos = 0
    while ($lidos -lt $restante) {
      $n = $fluxo.Read($bytes, $lidos, [int]($restante - $lidos))
      if ($n -le 0) { break }
      $lidos += $n
    }
    if ($lidos -le 0) { return }
    $corte = $lidos
    if (-not $Final) {
      $corte = 0
      for ($i = $lidos - 1; $i -ge 0; $i--) {
        if ($bytes[$i] -eq 10 -or $bytes[$i] -eq 13) { $corte = $i + 1; break }
      }
      if ($corte -eq 0) { return }
    }
    $texto = [System.Text.Encoding]::UTF8.GetString($bytes, 0, $corte)
    $Deslocamento.Value = [int64]($Deslocamento.Value + $corte)
    $linhas = @($texto -split "`r`n|`n|`r" | Where-Object { $_ -ne '' })
    if ($linhas.Count -gt 0) {
      $linhas | Tee-Object -FilePath $LogPasso -Append | Out-Host
    }
  } catch {
    $script:FalhasLeituraLog++
  } finally {
    if ($fluxo) { $fluxo.Dispose() }
  }
}

# Roda um passo (previa ou final) amostrando RAM e tempo. Devolve só o
# objeto de metricas; toda a saída do passo vai para a tela e para o log.
function RodarPasso {
  param(
    [string]$Nome,
    [string]$Rotulo,
    [string[]]$ArgumentosNpm,
    [double]$LimiteMB
  )
  $logPasso = Join-Path $pastaScript "medicao-rust$($script:Sufixo)-$Nome.log"
  $tmpOut = Join-Path $pastaScript "medicao-rust$($script:Sufixo)-$Nome.stdout.tmp"
  $tmpErr = Join-Path $pastaScript "medicao-rust$($script:Sufixo)-$Nome.stderr.tmp"
  foreach ($arq in @($logPasso, $tmpOut, $tmpErr)) {
    Remove-Item -LiteralPath $arq -Force -ErrorAction SilentlyContinue
  }
  # Cria o log já no formato do Tee-Object (UTF-16LE no PS 5.1) para os
  # -Append seguintes ficarem consistentes.
  '' | Tee-Object -FilePath $logPasso | Out-Host

  $comandoTexto = 'npm ' + ($ArgumentosNpm -join ' ')
  EscreverResultado @(
    ''
    "--- passo $Nome : $Rotulo ---"
    "comando=$comandoTexto"
    "trabalhadores=$($script:TrabalhadoresNum)"
    "limiteMB=$(FormatarNumero $LimiteMB) (orçamento de 1 trabalhador; com 2, reportado p/ comparar, sem esconder estouro)"
    "inicio=$((Get-Date).ToString('yyyy-MM-dd HH:mm:ss'))"
  )

  $script:FalhasLeituraLog = 0
  $cron = [System.Diagnostics.Stopwatch]::StartNew()
  $processo = $null
  $erroInicio = $null
  try {
    $processo = Start-Process -FilePath 'cmd.exe' `
      -ArgumentList (@('/c', 'npm') + $ArgumentosNpm) `
      -WorkingDirectory $raizKit -NoNewWindow -PassThru `
      -RedirectStandardOutput $tmpOut -RedirectStandardError $tmpErr -ErrorAction Stop
    # Segura o handle para o ExitCode continuar legivel depois do fim.
    try { $null = $processo.Handle } catch { }
  } catch {
    $erroInicio = $_.Exception.Message
  }

  $amostras = 0
  $falhasAmostra = 0
  $picoTotal = [int64]0
  $picoNode = [int64]0
  $picoRust = [int64]0
  $picoFfmpeg = [int64]0
  $noPico = @{ node = [int64]0; rust = [int64]0; ffmpeg = [int64]0; outros = [int64]0; processos = 0; qtdNode = 0; qtdRust = 0; qtdFfmpeg = 0 }
  $codigo = -1

  if ($processo) {
    $deslocOut = [int64]0
    $deslocErr = [int64]0
    while (-not $processo.HasExited) {
      try {
        $a = AmostrarArvore -PidRaiz $processo.Id
        $amostras++
        if ($a.node -gt $picoNode) { $picoNode = [int64]$a.node }
        if ($a.rust -gt $picoRust) { $picoRust = [int64]$a.rust }
        if ($a.ffmpeg -gt $picoFfmpeg) { $picoFfmpeg = [int64]$a.ffmpeg }
        if ($a.total -gt $picoTotal) {
          $picoTotal = [int64]$a.total
          $noPico = $a
        }
      } catch {
        $falhasAmostra++
      }
      MostrarNovos $tmpOut ([ref]$deslocOut) $logPasso
      MostrarNovos $tmpErr ([ref]$deslocErr) $logPasso
      Start-Sleep -Milliseconds $IntervaloMs
      try { $processo.Refresh() } catch { }
    }
    try { $processo.WaitForExit() } catch { }
    $cron.Stop()
    MostrarNovos $tmpOut ([ref]$deslocOut) $logPasso -Final
    MostrarNovos $tmpErr ([ref]$deslocErr) $logPasso -Final
    if ($null -ne $processo.ExitCode) { $codigo = [int]$processo.ExitCode }
  } else {
    $cron.Stop()
  }
  Remove-Item -LiteralPath $tmpOut, $tmpErr -Force -ErrorAction SilentlyContinue

  $tempoSegundos = [math]::Round($cron.Elapsed.TotalSeconds, 1)
  $picoTotalMB = ParaMB $picoTotal
  if ($erroInicio) {
    $veredito = "FALHOU AO INICIAR: $erroInicio"
  } elseif ($codigo -ne 0) {
    $veredito = "FALHOU (codigoSaida=$codigo)"
  } elseif ($amostras -eq 0) {
    $veredito = 'SEM AMOSTRA DE RAM (não dá para julgar o orçamento)'
  } elseif ($picoTotal -le ($LimiteMB * 1MB)) {
    $veredito = 'DENTRO DO ORÇAMENTO'
  } elseif ($script:TrabalhadoresNum -gt 1) {
    $veredito = 'ACIMA DO ORÇAMENTO de 1 trabalhador (esperado com 2: julgar pelo pico vs RAM total/livre nas linhas abaixo; estouro declarado, não escondido)'
  } else {
    $veredito = 'ACIMA DO ORÇAMENTO'
  }
  $margemLimiteMB = [math]::Round($LimiteMB - $picoTotalMB, 1)
  $excedeuLimiteMB = [math]::Round([math]::Max(0, $picoTotalMB - $LimiteMB), 1)

  $linhas = @(
    "fim=$((Get-Date).ToString('yyyy-MM-dd HH:mm:ss'))"
    "tempoParedeSegundos=$(FormatarNumero $tempoSegundos)"
    "codigoSaida=$codigo"
    "amostras=$amostras intervaloNominalMs=$IntervaloMs falhasAmostra=$falhasAmostra falhasLeituraLog=$($script:FalhasLeituraLog)"
    "picoTotalMB=$(FormatarNumero $picoTotalMB) (node+rust+ffmpeg, simultâneo amostrado)"
    "noPico: nodeMB=$(FormatarNumero (ParaMB $noPico.node)) rustMB=$(FormatarNumero (ParaMB $noPico.rust)) ffmpegMB=$(FormatarNumero (ParaMB $noPico.ffmpeg)) outrosArvoreMB=$(FormatarNumero (ParaMB $noPico.outros)) processos=$($noPico.processos) qtdNode=$($noPico.qtdNode) qtdRust=$($noPico.qtdRust) qtdFfmpeg=$($noPico.qtdFfmpeg)"
    "picoNodeMB=$(FormatarNumero (ParaMB $picoNode)) picoRustMB=$(FormatarNumero (ParaMB $picoRust)) picoFfmpegMB=$(FormatarNumero (ParaMB $picoFfmpeg)) (máximos por nome, podem ser em instantes diferentes)"
    "limiteMB=$(FormatarNumero $LimiteMB) margemLimiteMB=$(FormatarNumero $margemLimiteMB) excedeuLimiteMB=$(FormatarNumero $excedeuLimiteMB)"
    "veredito=$veredito"
    $(if ($script:RamTotalMB) { "picoVsRamTotal: picoPercentualRamTotal=$(FormatarNumero ([math]::Round(100 * $picoTotalMB / $script:RamTotalMB, 1))) margemRamTotalMB=$(FormatarNumero ([math]::Round($script:RamTotalMB - $picoTotalMB, 1))) ramSistemaTotalMB=$($script:RamTotalMB)" } else { 'picoVsRamTotal=RAM total não consultada' })
    $(if ($null -ne $script:RamLivreInicioMB) { "picoVsRamLivreInicio: ramLivreInicioMB=$($script:RamLivreInicioMB) picoMenosLivreInicioMB=$(FormatarNumero ([math]::Round($picoTotalMB - $script:RamLivreInicioMB, 1))) (positivo = pico passou do livre no início: risco de swap com programas abertos)" } else { 'picoVsRamLivreInicio=RAM livre inicial não consultada' })
    "logPasso=$logPasso"
    'últimas linhas do passo:'
  )
  $cauda = @(Get-Content -LiteralPath $logPasso -Tail 25 -ErrorAction SilentlyContinue |
    Where-Object { $_ -ne '' })
  if ($cauda.Count -eq 0) {
    $linhas += '  | (sem saída)'
  } else {
    foreach ($linha in $cauda) { $linhas += "  | $linha" }
  }
  EscreverResultado $linhas

  return [pscustomobject]@{
    Nome = $Nome
    Codigo = $codigo
    TempoSegundos = $tempoSegundos
    PicoTotalMB = $picoTotalMB
    LimiteMB = $LimiteMB
    Veredito = $veredito
    Dentro = ($codigo -eq 0 -and $amostras -gt 0 -and $picoTotal -le ($LimiteMB * 1MB))
    Ok = ($codigo -eq 0 -and $amostras -gt 0)
    DentroRamTotal = (-not $script:RamTotalMB -or $picoTotalMB -le $script:RamTotalMB)
  }
}

# ---------- inicio: resultado nasce antes de qualquer validacao ----------
$cronTotal = [System.Diagnostics.Stopwatch]::StartNew()
$cabecalho = @(
  'Medição Rust - etapa 17 (RAM/desempenho)'
  "inicio=$((Get-Date).ToString('yyyy-MM-dd HH:mm:ss'))"
  "script=$($MyInvocation.MyCommand.Path)"
  "resultado=$($script:Resultado)"
  "raizKit=$raizKit"
  "projetoParametro=$Projeto"
  "intervaloNominalMs=$IntervaloMs"
  "trabalhadoresParametro=$Trabalhadores modoParametro=$Modo (padrão: 1 trabalhador, prévia+final)"
  'orçamento: previa picoTotalMB <= 1228.8 (1.2 x 1024); final picoTotalMB <= 1740.8 (1.7 x 1024)'
  'método: soma WorkingSet de node.exe+mundomodelado-render.exe+ffmpeg.exe na árvore do comando, amostrada; outros processos da árvore (cmd etc.) reportados à parte, fora do orçamento'
)
try {
  Set-Content -LiteralPath $script:Resultado -Value $cabecalho -Encoding UTF8 -ErrorAction Stop
  $cabecalho | Out-Host
} catch {
  Write-Host "ERRO: não consegui gravar o resultado em $($script:Resultado): $($_.Exception.Message)"
  exit 3
}

function FalharValidacao([string]$Mensagem) {
  $codigoValidacao = 2
  if ($script:FalhasEscritaResultado -gt 0) { $codigoValidacao = 3 }
  EscreverResultado @(
    ''
    "FALHA DE VALIDAÇÃO: $Mensagem"
    'uso: powershell -ExecutionPolicy Bypass -File tools\medir-rust.ps1 -Projeto projects/_teste-<nome> [-Trabalhadores 1|2] [-Modo ambos|previa|final]'
    "codigoSaidaScript=$codigoValidacao"
  )
  if ($script:FalhasEscritaResultado -gt 0) { exit 3 }
  exit 2
}

if ($Resto -and $Resto.Count -gt 0) {
  FalharValidacao "parâmetro não reconhecido: $($Resto -join ' ')."
}
$intervaloParseado = 0
if (-not [int]::TryParse($IntervaloMs, [ref]$intervaloParseado) -or $intervaloParseado -lt 100 -or $intervaloParseado -gt 5000) {
  FalharValidacao "-IntervaloMs deve ser um inteiro entre 100 e 5000 (recebido: $IntervaloMs)."
}
$IntervaloMs = $intervaloParseado
if ($Trabalhadores -notin @('1', '2')) {
  FalharValidacao "-Trabalhadores deve ser 1 ou 2 (recebido: $Trabalhadores; padrão 1)."
}
$script:TrabalhadoresNum = [int]$Trabalhadores
if ($Modo -notin @('ambos', 'previa', 'final')) {
  FalharValidacao "-Modo deve ser ambos, previa ou final (recebido: $Modo; padrão ambos)."
}
if (-not $Projeto -or -not $Projeto.Trim()) {
  FalharValidacao 'faltou -Projeto projects/_teste-<nome>.'
}

$normalizado = $Projeto.Trim().Trim('"') -replace '/', '\'
$normalizado = $normalizado.TrimEnd('\')
if ($normalizado -notmatch '\\') { $normalizado = 'projects\' + $normalizado }
if ([System.IO.Path]::IsPathRooted($normalizado)) {
  $caminhoProjeto = [System.IO.Path]::GetFullPath($normalizado)
} else {
  $caminhoProjeto = [System.IO.Path]::GetFullPath((Join-Path $raizKit $normalizado))
}
$pastaProjects = [System.IO.Path]::GetFullPath((Join-Path $raizKit 'projects'))
$nomeProjeto = Split-Path $caminhoProjeto -Leaf
$paiProjeto = Split-Path $caminhoProjeto -Parent

if ($paiProjeto -ine $pastaProjects) {
  FalharValidacao "o projeto tem de ficar direto em projects\ do kit (recebido: $caminhoProjeto)."
}
if ($nomeProjeto -cnotmatch '^_teste-[A-Za-z0-9][A-Za-z0-9._-]*$' -or $nomeProjeto.EndsWith('.')) {
  FalharValidacao "só mede projeto _teste-<nome> com nome simples (letras, números, ponto, hífen, sublinhado; sem espaço nem caractere que quebra o cmd); copie o projeto pesado para projects\_teste-<nome>; recebido: $nomeProjeto."
}
if (-not (Test-Path -LiteralPath $caminhoProjeto -PathType Container)) {
  FalharValidacao "não achei a pasta do projeto: $caminhoProjeto."
}
if (-not (Test-Path -LiteralPath (Join-Path $caminhoProjeto 'storyboard.json') -PathType Leaf)) {
  FalharValidacao "não achei storyboard.json em $caminhoProjeto."
}
$projetoRelativo = 'projects/' + $nomeProjeto

# ---------- contexto da máquina (fora da amostragem) ----------
$ram = RamSistema
# CARGO_TARGET_DIR: mesma resolução do COMPILAR-RUST.ps1 (relativo =
# relativo à pasta rust\, onde o cargo roda). Se definida e
# MM_RENDER_RUST não estiver definida, define MM_RENDER_RUST para o
# exe de <CARGO_TARGET_DIR>\release\ neste processo, para o render
# medido usar o exe compilado lá e não o velho de rust\target\.
# Com MM_RENDER_RUST já definida, ela manda (prioridade do render-rust).
$pastaRust = Join-Path $raizKit 'rust'
$cargoTargetDir = $null
$erroCargoTargetDir = $null
$exeCargoTargetDir = $null
if ($env:CARGO_TARGET_DIR) {
  $cargoTargetDir = $env:CARGO_TARGET_DIR.Trim().Trim('"').Trim()
  if (-not $cargoTargetDir) { $cargoTargetDir = $null }
}
if ($cargoTargetDir) {
  try {
    if ($cargoTargetDir -match '^[A-Za-z]:[\\/]' -or $cargoTargetDir -match '^\\\\') {
      $pastaTarget = [System.IO.Path]::GetFullPath($cargoTargetDir)
    } elseif ($cargoTargetDir -match '^[A-Za-z]:') {
      $pastaTarget = [System.IO.Path]::GetFullPath($cargoTargetDir)
    } elseif ($cargoTargetDir -match '^[\\/]') {
      $raizDisco = [System.IO.Path]::GetPathRoot($pastaRust)
      $pastaTarget = [System.IO.Path]::GetFullPath((Join-Path $raizDisco ($cargoTargetDir -replace '^[\\/]+', '')))
    } else {
      $pastaTarget = [System.IO.Path]::GetFullPath((Join-Path $pastaRust $cargoTargetDir))
    }
    $exeCargoTargetDir = Join-Path $pastaTarget 'release\mundomodelado-render.exe'
  } catch {
    $erroCargoTargetDir = $_.Exception.Message
    $exeCargoTargetDir = $null
  }
}
$cargoTargetDirTexto = 'não definida (padrão rust\target)'
if ($cargoTargetDir) { $cargoTargetDirTexto = "$cargoTargetDir -> $pastaTarget" }
if ($erroCargoTargetDir) { $cargoTargetDirTexto = "inválida ($($env:CARGO_TARGET_DIR)): $erroCargoTargetDir (ignorada pelo medir)" }
$mmDefinidoPeloMedir = $false
if ($exeCargoTargetDir -and -not $env:MM_RENDER_RUST) {
  $env:MM_RENDER_RUST = $exeCargoTargetDir
  $mmDefinidoPeloMedir = $true
}
$exeRust = 'não encontrado (render-rust vai recusar; veja o log do passo)'
$candidatoEnv = $null
if ($env:MM_RENDER_RUST) {
  # mesma regra do render-rust: variável apontando para o nada é erro, sem
  # cair para o próximo candidato
  if ([System.IO.Path]::IsPathRooted($env:MM_RENDER_RUST)) {
    $candidatoEnv = $env:MM_RENDER_RUST
  } else {
    $candidatoEnv = Join-Path $raizKit $env:MM_RENDER_RUST
  }
  if (Test-Path -LiteralPath $candidatoEnv -PathType Leaf) {
    if ($mmDefinidoPeloMedir) {
      $exeRust = "$candidatoEnv (MM_RENDER_RUST definido pelo medir a partir de CARGO_TARGET_DIR)"
    } else {
      $exeRust = "$candidatoEnv (MM_RENDER_RUST)"
    }
  } else {
    $exeRust = "MM_RENDER_RUST aponta para $candidatoEnv, que não existe (render-rust vai recusar)"
  }
} else {
  $candidatosExe = @(
    (Join-Path $raizKit 'rust\target\release\mundomodelado-render.exe'),
    (Join-Path $raizKit 'mundomodelado-render.exe')
  )
  foreach ($candidato in $candidatosExe) {
    if (Test-Path -LiteralPath $candidato -PathType Leaf) { $exeRust = $candidato; break }
  }
}
$avisoExe = $null
if ($exeCargoTargetDir -and $candidatoEnv -and -not $mmDefinidoPeloMedir -and $candidatoEnv -ine $exeCargoTargetDir) {
  $avisoExe = "AVISO exe: MM_RENDER_RUST ($candidatoEnv) difere do exe de CARGO_TARGET_DIR ($exeCargoTargetDir); a medição usa MM_RENDER_RUST, que tem prioridade no render-rust."
}
$mmRenderRustTexto = $env:MM_RENDER_RUST
if (-not $mmRenderRustTexto) { $mmRenderRustTexto = 'não definida' }
# Formato esperado: o do storyboard, com o padrão do kit (1080x1920x30,
# engine/padroes.js) quando o campo falta. Prévia = metade, até 24 fps;
# final = formato cheio. Se não for 1080x1920, avisa no resultado: a medida
# vale, mas não é a prova do formato padrão da etapa 17.
$formatoLargura = 1080
$formatoAltura = 1920
$formatoFps = 30
$formatoAviso = $null
try {
  $sbBruto = Get-Content -LiteralPath (Join-Path $caminhoProjeto 'storyboard.json') -Raw -Encoding UTF8 -ErrorAction Stop | ConvertFrom-Json -ErrorAction Stop
  if ($sbBruto.formato) {
    if ($sbBruto.formato.largura) { $formatoLargura = [int]$sbBruto.formato.largura }
    if ($sbBruto.formato.altura) { $formatoAltura = [int]$sbBruto.formato.altura }
    if ($sbBruto.formato.fps) { $formatoFps = [int]$sbBruto.formato.fps }
  }
} catch {
  $formatoAviso = "não li o formato do storyboard.json ($($_.Exception.Message)); assumindo o padrão 1080x1920x30 só para este aviso"
}
$previaLargura = [int][math]::Floor($formatoLargura * 0.5 + 0.5)
$previaAltura = [int][math]::Floor($formatoAltura * 0.5 + 0.5)
$previaFps = [math]::Min($formatoFps, 24)
if (($formatoLargura -ne 1080 -or $formatoAltura -ne 1920) -and -not $formatoAviso) {
  $formatoAviso = "formato do storyboard é ${formatoLargura}x${formatoAltura}, não o padrão 1080x1920: a medida vale para este formato, não como prova do padrão"
}
$linhasContexto = @(
  "projeto=$projetoRelativo"
  "formatoStoryboard=${formatoLargura}x${formatoAltura} fps=$formatoFps previaEsperada=${previaLargura}x${previaAltura} ate ${previaFps}fps finalEsperado=${formatoLargura}x${formatoAltura} ${formatoFps}fps"
  "powershell=$($PSVersionTable.PSVersion)"
  "node=$(VersaoDe 'node' @('--version'))"
  "npm=$(VersaoDe 'npm' @('--version'))"
  "ffmpeg=$(VersaoDe 'ffmpeg' @('-version'))"
  "exeRust=$exeRust"
  "cargoTargetDir=$cargoTargetDirTexto"
  "mmRenderRust=$mmRenderRustTexto"
  "trabalhadores=$($script:TrabalhadoresNum) modo=$Modo"
)
if ($formatoAviso) { $linhasContexto += "AVISO formato: $formatoAviso" }
if ($avisoExe) { $linhasContexto += $avisoExe }
if ($ram) {
  $script:RamTotalMB = $ram.TotalMB
  $script:RamLivreInicioMB = $ram.LivreMB
  $linhasContexto += "ramSistemaTotalMB=$($ram.TotalMB) ramSistemaLivreInicioMB=$($ram.LivreMB)"
} else {
  $linhasContexto += 'ramSistema=não consegui consultar'
}
EscreverResultado $linhasContexto

# ---------- os passos pedidos, um de cada vez ----------
$trabTexto = [string]$script:TrabalhadoresNum
$previa = $null
$final = $null
if ($Modo -in @('ambos', 'previa')) {
  $previa = RodarPasso -Nome 'previa' `
    -Rotulo "prévia (metade da resolução, até 24 fps, $trabTexto trabalhador(es))" `
    -ArgumentosNpm @('run', 'video', '--', $projetoRelativo, '--motor', 'rust', '--previa', '--trabalhadores', $trabTexto) `
    -LimiteMB 1228.8
}
if ($Modo -in @('ambos', 'final')) {
  $final = RodarPasso -Nome 'final' `
    -Rotulo "final (resolução e fps do storyboard, $trabTexto trabalhador(es))" `
    -ArgumentosNpm @('run', 'video', '--', $projetoRelativo, '--motor', 'rust', '--trabalhadores', $trabTexto) `
    -LimiteMB 1740.8
}

$cronTotal.Stop()
$ramFim = RamSistema
$rodados = @($previa, $final) | Where-Object { $null -ne $_ }
$codigoScript = 1
if ($script:TrabalhadoresNum -gt 1) {
  # orçamento é do padrão de 1: com 2, sucesso = rodou e coube na RAM
  # total; o estouro do orçamento está declarado no veredito/margens
  if (@($rodados | Where-Object { -not ($_.Ok -and $_.DentroRamTotal) }).Count -eq 0) { $codigoScript = 0 }
} elseif (@($rodados | Where-Object { -not $_.Dentro }).Count -eq 0) {
  $codigoScript = 0
}
if ($script:FalhasEscritaResultado -gt 0) { $codigoScript = 3 }
$resumo = @(
  ''
  '--- resumo ---'
  "trabalhadores=$($script:TrabalhadoresNum) modo=$Modo"
)
if ($previa) {
  $resumo += "previa: tempoParedeSegundos=$(FormatarNumero $previa.TempoSegundos) picoTotalMB=$(FormatarNumero $previa.PicoTotalMB) limiteMB=$(FormatarNumero $previa.LimiteMB) codigoSaida=$($previa.Codigo) veredito=$($previa.Veredito)"
} else {
  $resumo += 'previa: não rodada (-Modo final)'
}
if ($final) {
  $resumo += "final: tempoParedeSegundos=$(FormatarNumero $final.TempoSegundos) picoTotalMB=$(FormatarNumero $final.PicoTotalMB) limiteMB=$(FormatarNumero $final.LimiteMB) codigoSaida=$($final.Codigo) veredito=$($final.Veredito)"
} else {
  $resumo += 'final: não rodada (-Modo previa)'
}
$resumo += "tempoTotalSegundos=$(FormatarNumero ([math]::Round($cronTotal.Elapsed.TotalSeconds, 1)))"
if ($ramFim) { $resumo += "ramSistemaLivreFimMB=$($ramFim.LivreMB)" }
$resumo += @(
  "resultado=$($script:Resultado)"
  "codigoSaidaScript=$codigoScript"
)
EscreverResultado $resumo
if ($script:FalhasEscritaResultado -gt 0) { exit 3 }
exit $codigoScript
