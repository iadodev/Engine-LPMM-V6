# Render final numa janela visível, com status ao vivo, e cópia para a pasta Videos no fim.
# Uso: powershell -ExecutionPolicy Bypass -File tools\render-ao-vivo.ps1 <projeto> "<Título simples>"
# Motor padrão (Rust); se ele não gerar o vídeo, refaz sozinho com --motor js (reserva), sem precisar da sessão.
param([string]$Projeto, [string]$Titulo, [switch]$Previa, [int]$Trabalhadores = 1)
$kit = Split-Path $PSScriptRoot -Parent
Set-Location $kit
$Host.UI.RawUI.WindowTitle = "Render: $Titulo"
$env:Path = [Environment]::GetEnvironmentVariable('Path','User') + ';' + [Environment]::GetEnvironmentVariable('Path','Machine')
$p = "projects/$Projeto"
$inicio = Get-Date
$hora = { '[{0:HH:mm:ss}]' -f (Get-Date) }

$visto = @{}
$pastas = "$p/render/cache", "$p/render/cache-rust"
Get-ChildItem $pastas -Recurse -File -ErrorAction SilentlyContinue | ForEach-Object { $visto[$_.FullName] = 1 }
$novos = 0; $ultimoRam = Get-Date '2000-01-01'
$mostrar = {
  param($linha)
  # o motor rust avisa cada quadro desenhado ("quadro N/T ..."); vira "novo frame gerado" com %
  if ("$linha" -match 'quadro\s+(\d+)\s*/\s*(\d+)') {
    $n = [int]$Matches[1]; $t = [int]$Matches[2]
    Write-Host ("{0} novo frame gerado {1}/{2} ({3:N1}%)" -f (& $hora), $n, $t, (100 * $n / [Math]::Max(1, $t))) -ForegroundColor Green
  } elseif ("$linha" -match '^parte=(\d+)') {
    Write-Host "$(& $hora) preparando cena $($Matches[1]) para desenhar..." -ForegroundColor Cyan
  } else { Write-Host "$(& $hora) $linha" }
}
# roda um render e mostra o progresso; chamado com "." para $novos/$ultimoRam continuarem no escopo do script
$rodar = {
  param([string]$Motor)
  $job = Start-Job -ArgumentList $kit, $p, $env:Path, $Motor, $Previa.IsPresent, $Trabalhadores -ScriptBlock {
    param($k, $p, $path, $m, $pv, $tb) Set-Location $k; $env:Path = $path; $env:MM_ETAPAS = "1"  # sem TTY o video.mjs só mostraria o progresso no fim
    $a = @('--trabalhadores', "$tb"); if ($m) { $a += '--motor', $m }; if ($pv) { $a += '--previa' }
    node tools/video.mjs $p @a 2>&1 | ForEach-Object { "$_" }
  }
  Write-Host "$(& $hora) Render de $Projeto começou ($Trabalhadores trabalhador(es), motor $(if ($Motor) { $Motor } else { 'padrão' }))." -ForegroundColor Cyan
  while ($job.State -eq 'Running') {
    Receive-Job $job | ForEach-Object { & $mostrar $_ }
    Get-ChildItem $pastas -Recurse -File -ErrorAction SilentlyContinue | Where-Object { -not $visto[$_.FullName] } | ForEach-Object {
      $visto[$_.FullName] = 1; $novos++
      Write-Host "$(& $hora) novo trecho gerado #$novos ($($_.Name), $([int]($_.Length/1KB)) KB)" -ForegroundColor Green
    }
    if (((Get-Date) - $ultimoRam).TotalSeconds -ge 15) {
      $os = Get-CimInstance Win32_OperatingSystem
      Write-Host ("{0} RAM livre: {1:N1} GB · tempo: {2:mm\:ss}" -f (& $hora), ($os.FreePhysicalMemory / 1MB), ((Get-Date) - $inicio)) -ForegroundColor DarkGray
      $ultimoRam = Get-Date
    }
    Start-Sleep -Milliseconds 700
  }
  Receive-Job $job | ForEach-Object { & $mostrar $_ }
}
$saida = if ($Previa) { 'previa.mp4' } else { 'video.mp4' }
$novoVideo = { $v = Get-Item "$p/render/$saida" -ErrorAction SilentlyContinue; if ($v -and $v.LastWriteTime -gt $inicio) { $v } }
. $rodar ''
$video = & $novoVideo
if (-not $video) {
  Write-Host "$(& $hora) O motor padrão não gerou o vídeo. Tentando de novo com o motor js (reserva)..." -ForegroundColor Yellow
  . $rodar 'js'
  $video = & $novoVideo
}
if ($video -and $Previa) {
  Write-Host "$(& $hora) PRÉVIA PRONTA: $($video.FullName) (folha em $p/render/folha.jpg)" -ForegroundColor Yellow
} elseif ($video) {
  $destino = "D:\Videos & ferramentas\Videos\$Titulo.mp4"
  Copy-Item $video.FullName $destino -Force
  Write-Host "$(& $hora) PRONTO! Vídeo salvo em: $destino" -ForegroundColor Yellow
} else {
  Write-Host "$(& $hora) O render não gerou o vídeo final. Veja as mensagens acima." -ForegroundColor Red
}
