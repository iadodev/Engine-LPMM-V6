<#
.SYNOPSIS
  Compila o motor Rust no PC: cargo build --release dentro de rust\.

.DESCRIPTION
  Roteiro curto:
    1. Feche programas pesados (compilar usa CPU e RAM; PC de 8 GB).
    2. Na raiz do kit, rode COMPILAR-RUST.bat (dois cliques) ou:
         powershell -ExecutionPolicy Bypass -File .\COMPILAR-RUST.ps1
    3. Devolva compilar-rust-resultado.txt (na raiz do kit). O log completo
       do cargo fica em compilar-rust.log (UTF-16LE, formato do Tee-Object
       no PowerShell 5.1; abre normal no Bloco de Notas).

  O exe compilado fica em rust\target\release\mundomodelado-render.exe,
  que é onde o render-rust procura (depois da variável MM_RENDER_RUST;
  ver docs/ATIVACAO-RUST.md). Se a variável CARGO_TARGET_DIR estiver
  definida (ex.: pasta de compilação em outro disco), o cargo compila
  para <CARGO_TARGET_DIR>\release\ e é LÁ que este script confere o exe
  (relativo = relativo à pasta rust\, onde o cargo roda, como o cargo
  faz); nesse caso, ao compilar, este script define MM_RENDER_RUST
  nesta janela apontando para esse exe. Sucesso só com cargo código 0
  E exe conferido nesse caminho: regravado nesta compilação, ou já
  atualizado e confirmado pelo cargo (inalterado e mais novo que as
  fontes). Exe velho em outro caminho não conta como sucesso.

  Se o cargo não estiver instalado, este script PARA e pede permissão
  para instalar o Rust. Ele NÃO instala nada, não baixa nada e não muda
  o PATH. Na primeira compilação com cargo presente, o cargo baixa as
  dependências (wgpu etc.) da internet e pode demorar.

  Este script é o dono do resultado: grava compilar-rust-resultado.txt
  na raiz do kit desde o início e a cada passo, mesmo se falhar, com os
  códigos de saída. Código de saída do script: 0 = compilou e o exe
  conferido está no caminho esperado (rust\target\release\ ou
  <CARGO_TARGET_DIR>\release\); 1 = a compilação falhou (ou o exe não
  apareceu/não atualizou nesse caminho); 2 = cargo ausente, parou
  pedindo permissão para instalar o Rust; 3 = não conseguiu gravar
  o resultado; 4 = parâmetro inválido.
#>
param(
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
$script:Resultado = Join-Path $raizKit 'compilar-rust-resultado.txt'
$script:Log = Join-Path $raizKit 'compilar-rust.log'
$script:FalhasEscritaResultado = 0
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
$exeCompilado = Join-Path $pastaTarget 'release\mundomodelado-render.exe'
$cargoTargetDirTexto = 'não definida (padrão rust\target)'
if ($cargoTargetDir) { $cargoTargetDirTexto = "$cargoTargetDir -> $pastaTarget" }
if ($erroCargoTargetDir) { $cargoTargetDirTexto = "inválida ($($env:CARGO_TARGET_DIR)): $erroCargoTargetDir" }
$mmRenderRustAntesTexto = $env:MM_RENDER_RUST
if (-not $mmRenderRustAntesTexto) { $mmRenderRustAntesTexto = 'não definida' }
$cultura = [System.Globalization.CultureInfo]::InvariantCulture

function FormatarMB([int64]$Bytes) {
  return ([math]::Round($Bytes / 1MB, 1)).ToString('0.0', $cultura)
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

function DescreverExe([string]$Caminho) {
  if (Test-Path -LiteralPath $Caminho -PathType Leaf) {
    $item = Get-Item -LiteralPath $Caminho
    return "$Caminho (existe, $(FormatarMB $item.Length) MB, modificado $($item.LastWriteTime.ToString('yyyy-MM-dd HH:mm:ss')))"
  }
  return "$Caminho (não existe)"
}

function TextoUtc($Valor) {
  if ($Valor) { return $Valor.ToString('yyyy-MM-dd HH:mm:ss') }
  return 'sem data'
}

# Foto do exe p/ comparar antes/depois da compilação: existe, tamanho,
# mtime (UTC) e hash SHA-256 se der para ler (disco estragado pode
# recusar a leitura; aí o hash fica vazio e vale mtime+tamanho).
function FotoExe([string]$Caminho) {
  $foto = @{ Existe = $false; Tamanho = $null; MtimeUtc = $null; Hash = $null; Erro = $null }
  if (Test-Path -LiteralPath $Caminho -PathType Leaf) {
    try {
      $item = Get-Item -LiteralPath $Caminho -ErrorAction Stop
      $foto.Existe = $true
      $foto.Tamanho = $item.Length
      $foto.MtimeUtc = $item.LastWriteTimeUtc
    } catch {
      $foto.Erro = $_.Exception.Message
    }
    if ($foto.Existe) {
      try { $foto.Hash = (Get-FileHash -LiteralPath $Caminho -Algorithm SHA256 -ErrorAction Stop).Hash } catch { }
    }
  }
  return $foto
}

# Mtime (UTC) mais novo das fontes do motor: rust\src\*.rs, Cargo.toml,
# Cargo.lock e build.rs se existirem. Distingue "cargo não regravou
# porque já estava atualizado" de exe velho/desatualizado.
function MtimeFonteMaisNova {
  $maisNova = $null
  $arquivos = @()
  $arquivos += @(Get-ChildItem -LiteralPath (Join-Path $pastaRust 'src') -Recurse -Filter '*.rs' -File -ErrorAction SilentlyContinue)
  foreach ($nome in @('Cargo.toml', 'Cargo.lock', 'build.rs')) {
    $caminho = Join-Path $pastaRust $nome
    if (Test-Path -LiteralPath $caminho -PathType Leaf) { $arquivos += Get-Item -LiteralPath $caminho }
  }
  foreach ($arquivo in $arquivos) {
    if ($null -eq $maisNova -or $arquivo.LastWriteTimeUtc -gt $maisNova) { $maisNova = $arquivo.LastWriteTimeUtc }
  }
  return $maisNova
}

# ---------- inicio: resultado nasce antes de qualquer validacao ----------
$cronTotal = [System.Diagnostics.Stopwatch]::StartNew()
$cabecalho = @(
  'Compilar o motor Rust - cargo build --release em rust\'
  "inicio=$((Get-Date).ToString('yyyy-MM-dd HH:mm:ss'))"
  "script=$($MyInvocation.MyCommand.Path)"
  "resultado=$($script:Resultado)"
  "log=$($script:Log)"
  "raizKit=$raizKit"
  "powershell=$($PSVersionTable.PSVersion)"
  "cargoTargetDir=$cargoTargetDirTexto"
  "exeEsperado=$exeCompilado"
  "mmRenderRustAntes=$mmRenderRustAntesTexto"
  "exeCompiladoAntes=$(DescreverExe $exeCompilado)"
)
try {
  Set-Content -LiteralPath $script:Resultado -Value $cabecalho -Encoding UTF8 -ErrorAction Stop
  $cabecalho | Out-Host
} catch {
  Write-Host "ERRO: não consegui gravar o resultado em $($script:Resultado): $($_.Exception.Message)"
  exit 3
}
# Log do passo já no formato do Tee-Object (UTF-16LE no PS 5.1).
'' | Tee-Object -FilePath $script:Log | Out-Host

function Terminar([int]$Codigo, [string[]]$LinhasFinais) {
  $cronTotal.Stop()
  $linhas = @('')
  if ($LinhasFinais) { $linhas += $LinhasFinais }
  $linhas += @(
    "fim=$((Get-Date).ToString('yyyy-MM-dd HH:mm:ss'))"
    "tempoTotalSegundos=$(([math]::Round($cronTotal.Elapsed.TotalSeconds, 1)).ToString('0.0', $cultura))"
    "resultado=$($script:Resultado)"
    "log=$($script:Log)"
    "codigoSaidaScript=$Codigo"
  )
  EscreverResultado $linhas
  if ($script:FalhasEscritaResultado -gt 0) { exit 3 }
  exit $Codigo
}

if ($Resto -and $Resto.Count -gt 0) {
  Terminar 4 @(
    "FALHA DE VALIDAÇÃO: parâmetro não reconhecido: $($Resto -join ' ')."
    'uso: powershell -ExecutionPolicy Bypass -File .\COMPILAR-RUST.ps1 (sem parâmetros)'
  )
}
if ($erroCargoTargetDir) {
  Terminar 1 @(
    "FALHA: CARGO_TARGET_DIR inválida ($($env:CARGO_TARGET_DIR)): $erroCargoTargetDir"
    'Corrija ou apague a variável e rode de novo. Nada foi compilado.'
  )
}
if (-not (Test-Path -LiteralPath (Join-Path $pastaRust 'Cargo.toml') -PathType Leaf)) {
  Terminar 1 @(
    "FALHA: não achei rust\Cargo.toml em $pastaRust. Rode este script na raiz do kit."
  )
}

# ---------- achar o cargo (sem instalar nada) ----------
$cargo = $null
$cargoOrigem = $null
$achadoCargo = Get-Command 'cargo.exe' -ErrorAction SilentlyContinue
if (-not $achadoCargo) { $achadoCargo = Get-Command 'cargo' -ErrorAction SilentlyContinue }
if ($achadoCargo -and $achadoCargo.Source) {
  $cargo = $achadoCargo.Source
  $cargoOrigem = 'PATH'
} elseif ($env:USERPROFILE) {
  # O rustup instala em %USERPROFILE%\.cargo\bin; uma janela aberta antes
  # da instalação pode não ter isso no PATH ainda.
  $candidatoCargo = Join-Path $env:USERPROFILE '.cargo\bin\cargo.exe'
  if (Test-Path -LiteralPath $candidatoCargo -PathType Leaf) {
    $cargo = $candidatoCargo
    $cargoOrigem = 'pasta do rustup (fora do PATH desta janela)'
  }
}

if (-not $cargo) {
  $linhasParada = @(
    ''
    'PAREI: não achei o cargo neste PC (nem no PATH, nem em %USERPROFILE%\.cargo\bin).'
    'Não instalei nada, não baixei nada e não mudei nada no PC.'
    ''
    'Para compilar o motor Rust aqui, precisa instalar o Rust (rustup):'
    'é a oficina que compila; ocupa cerca de 1 a 2 GB em disco e só serve'
    'para compilar.'
    ''
    'Me autoriza a instalar o Rust neste PC? Responde sim ou não.'
    'Se autorizar, a instalação é feita com a sua permissão e depois é só'
    'rodar este script de novo.'
  )
  $linhasParada += @('', 'Sem compilar, o motor rust não roda: a entrega não traz .exe pronto.')
  Terminar 2 $linhasParada
}

EscreverResultado @(
  ''
  "cargo=$cargo (origem: $cargoOrigem)"
)

# Versões (passo informativo; quem decide é o build abaixo).
$rustc = Join-Path (Split-Path $cargo -Parent) 'rustc.exe'
if (-not (Test-Path -LiteralPath $rustc -PathType Leaf)) {
  $achadoRustc = Get-Command 'rustc.exe' -ErrorAction SilentlyContinue
  if ($achadoRustc -and $achadoRustc.Source) { $rustc = $achadoRustc.Source } else { $rustc = $null }
}
EscreverResultado @('--- passo versoes ---')
& $cargo --version 2>&1 | ForEach-Object { "$_" } | Tee-Object -FilePath $script:Log -Append | Out-Host
$codigoCargoVersao = $global:LASTEXITCODE
if ($rustc) {
  & $rustc --version 2>&1 | ForEach-Object { "$_" } | Tee-Object -FilePath $script:Log -Append | Out-Host
  $codigoRustcVersao = $global:LASTEXITCODE
} else {
  $codigoRustcVersao = -1
  EscreverResultado @('rustc=não encontrado (o cargo vai reclamar no build, se faltar)')
}
EscreverResultado @("codigoCargoVersao=$codigoCargoVersao codigoRustcVersao=$codigoRustcVersao")

# ---------- compilar: cargo build --release dentro de rust\ ----------
EscreverResultado @(
  ''
  '--- passo compilar ---'
  'comando=cargo build --release (dentro de rust\)'
  "cargoTargetDir=$cargoTargetDirTexto"
  "exeEsperado=$exeCompilado"
  'Na primeira vez o cargo baixa as dependências da internet e pode demorar. Não feche a janela.'
  "inicio=$((Get-Date).ToString('yyyy-MM-dd HH:mm:ss'))"
)
# Sem cor ANSI no log; o comando continua sendo exatamente o de cima.
$env:CARGO_TERM_COLOR = 'never'
$codigoBuild = -1
$erroBuild = $null
$inicioBuildUtc = $null
$fotoAntes = FotoExe $exeCompilado
$mtimeFonteMaisNova = MtimeFonteMaisNova
$cronBuild = [System.Diagnostics.Stopwatch]::StartNew()
Push-Location -LiteralPath $pastaRust
try {
  $global:LASTEXITCODE = -1
  $inicioBuildUtc = [System.DateTime]::UtcNow
  & $cargo build --release 2>&1 | ForEach-Object { "$_" } | Tee-Object -FilePath $script:Log -Append | Out-Host
  if ($null -ne $global:LASTEXITCODE) { $codigoBuild = [int]$global:LASTEXITCODE }
} catch {
  $erroBuild = $_.Exception.Message
} finally {
  Pop-Location
}
$cronBuild.Stop()
$tempoBuild = ([math]::Round($cronBuild.Elapsed.TotalSeconds, 1)).ToString('0.0', $cultura)

$fotoDepois = FotoExe $exeCompilado
$hashAntesTexto = 'sem hash (não existe ou não deu para ler)'
if ($fotoAntes.Hash) { $hashAntesTexto = $fotoAntes.Hash }
$hashDepoisTexto = 'sem hash (não existe ou não deu para ler)'
if ($fotoDepois.Hash) { $hashDepoisTexto = $fotoDepois.Hash }
$linhasBuild = @(
  "fim=$((Get-Date).ToString('yyyy-MM-dd HH:mm:ss'))"
  "tempoBuildSegundos=$tempoBuild"
  "codigoBuild=$codigoBuild"
  "exeEsperado=$exeCompilado"
  "inicioBuildUtc=$(TextoUtc $inicioBuildUtc)"
  "exeMtimeAntesUtc=$(TextoUtc $fotoAntes.MtimeUtc)"
  "exeMtimeDepoisUtc=$(TextoUtc $fotoDepois.MtimeUtc)"
  "fonteMaisNovaUtc=$(TextoUtc $mtimeFonteMaisNova)"
  "exeHashAntes=$hashAntesTexto"
  "exeHashDepois=$hashDepoisTexto"
  "exeCompiladoDepois=$(DescreverExe $exeCompilado)"
)
if ($fotoAntes.Erro) { $linhasBuild += "exeAntesErro=$($fotoAntes.Erro)" }
if ($fotoDepois.Erro) { $linhasBuild += "exeDepoisErro=$($fotoDepois.Erro)" }
if ($erroBuild) { $linhasBuild += "erroAoRodarCargo=$erroBuild" }
EscreverResultado $linhasBuild

# Sucesso só olhando o exe do caminho esperado: cargo código 0 E exe
# presente E (regravado nesta compilação: mtime a partir do início do
# build; OU inalterado antes/depois e mais novo que as fontes = o
# cargo confirmou que já estava atualizado e não precisou regravar).
# Qualquer outra combinação é falha clara: nunca "COMPILOU" olhando
# exe velho, de outro caminho ou desatualizado.
$exeRegravado = $false
if ($fotoDepois.Existe -and $fotoDepois.MtimeUtc -and $inicioBuildUtc -and $fotoDepois.MtimeUtc -ge $inicioBuildUtc) {
  $exeRegravado = $true
}
$exeJaAtualizado = $false
if ($fotoAntes.Existe -and $fotoDepois.Existe -and
    $fotoAntes.MtimeUtc -eq $fotoDepois.MtimeUtc -and
    $fotoAntes.Tamanho -eq $fotoDepois.Tamanho -and
    (-not $fotoAntes.Hash -or -not $fotoDepois.Hash -or $fotoAntes.Hash -eq $fotoDepois.Hash) -and
    $mtimeFonteMaisNova -and $fotoDepois.MtimeUtc -gt $mtimeFonteMaisNova) {
  $exeJaAtualizado = $true
}
EscreverResultado @("exeRegravadoNestaCompilacao=$exeRegravado exeJaEstavaAtualizado=$exeJaAtualizado")

if ($codigoBuild -eq 0 -and $fotoDepois.Existe -and ($exeRegravado -or $exeJaAtualizado)) {
  $linhasSucesso = @()
  if ($exeRegravado) {
    $linhasSucesso += "COMPILOU: o exe novo está em $exeCompilado"
  } else {
    $linhasSucesso += "COMPILOU (já estava atualizado): o cargo confirmou e não regravou o exe em $exeCompilado (inalterado, mais novo que as fontes, mtime $(TextoUtc $fotoDepois.MtimeUtc) UTC)."
  }
  if ($cargoTargetDir) {
    $mmAntes = $env:MM_RENDER_RUST
    $env:MM_RENDER_RUST = $exeCompilado
    $textoMmAntes = ''
    if ($mmAntes -and $mmAntes -ne $exeCompilado) { $textoMmAntes = " (antes: $mmAntes)" }
    $linhasSucesso += "MM_RENDER_RUST definido nesta janela: $exeCompilado$textoMmAntes"
    $linhasSucesso += 'Em janela nova, defina MM_RENDER_RUST para esse exe antes de usar --motor rust (sem a variável, o render procura em rust\target\release\).'
  } else {
    $linhasSucesso += 'É esse exe que o --motor rust usa.'
  }
  $linhasSucesso += 'Devolva compilar-rust-resultado.txt.'
  Terminar 0 $linhasSucesso
}

$motivoFalha = $null
if ($codigoBuild -ne 0) {
  $motivoFalha = "o cargo saiu com código $codigoBuild"
} elseif (-not $fotoDepois.Existe) {
  $motivoFalha = "o cargo saiu com código 0, mas o exe não apareceu em $exeCompilado"
} else {
  $motivoFalha = "o cargo saiu com código 0, mas o exe em $exeCompilado não foi regravado nesta compilação nem está inalterado e mais novo que as fontes (mtime exe $(TextoUtc $fotoDepois.MtimeUtc) UTC, fonte mais nova $(TextoUtc $mtimeFonteMaisNova) UTC): não declaro sucesso olhando exe velho"
}
Terminar 1 @(
  "NÃO COMPILOU: $motivoFalha."
  'Veja as últimas linhas do cargo acima e o log compilar-rust.log.'
  'Devolva compilar-rust-resultado.txt e compilar-rust.log.'
)
