param([string]$Rotulo, [string]$Saida, [Parameter(ValueFromRemainingArguments=$true)][string[]]$Cmd)
# Uso (na raiz do kit): powershell -File tests/linha-de-base/medir.ps1 -Rotulo nome -Saida arq.jsonl tools/video.mjs projects/<p> --previa --trabalhadores 1
# Roda um comando e mede tempo total + pico de RAM (working set) da arvore de processos (node + Chrome filhos).
$kit = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path  # raiz do kit
$psi = New-Object System.Diagnostics.ProcessStartInfo
$psi.FileName = 'node'
$psi.Arguments = ($Cmd | ForEach-Object { if ($_ -match '\s') { '"' + $_ + '"' } else { $_ } }) -join ' '
$psi.WorkingDirectory = $kit
$psi.UseShellExecute = $false
$psi.RedirectStandardOutput = $true
$psi.RedirectStandardError = $true
$sw = [Diagnostics.Stopwatch]::StartNew()
$p = [Diagnostics.Process]::Start($psi)
$outTask = $p.StandardOutput.ReadToEndAsync(); $errTask = $p.StandardError.ReadToEndAsync()
$pico = 0; $picoChrome = 0; $picoNode = 0
while (-not $p.HasExited) {
  $todos = Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId,Name,WorkingSetSize
  $filhos = @{}; foreach ($x in $todos) { if (-not $filhos.ContainsKey([int]$x.ParentProcessId)) { $filhos[[int]$x.ParentProcessId] = @() }; $filhos[[int]$x.ParentProcessId] += $x }
  $fila = New-Object System.Collections.Queue; $fila.Enqueue([int]$p.Id); $soma = 0; $sc = 0; $sn = 0
  $porId = @{}; foreach ($x in $todos) { $porId[[int]$x.ProcessId] = $x }
  if ($porId.ContainsKey([int]$p.Id)) { $sn += $porId[[int]$p.Id].WorkingSetSize }
  while ($fila.Count) { $id = $fila.Dequeue(); foreach ($f in $filhos[$id]) { if ($f.Name -match 'chrome') { $sc += $f.WorkingSetSize } else { $sn += $f.WorkingSetSize }; $fila.Enqueue([int]$f.ProcessId) } }
  $soma = $sc + $sn
  if ($soma -gt $pico) { $pico = $soma; $picoChrome = $sc; $picoNode = $sn }
  Start-Sleep -Milliseconds 700
}
$p.WaitForExit(); $sw.Stop()
$out = $outTask.Result + $errTask.Result
$linhas = ($out -split "`n").Count
$res = [ordered]@{ rotulo = $Rotulo; comando = $psi.Arguments; segundos = [math]::Round($sw.Elapsed.TotalSeconds, 1); picoMB = [math]::Round($pico/1MB); chromeMB = [math]::Round($picoChrome/1MB); nodeMB = [math]::Round($picoNode/1MB); codigo = $p.ExitCode; linhasSaida = $linhas; bytesSaida = $out.Length }
$json = $res | ConvertTo-Json -Compress
Add-Content -Path $Saida -Value $json -Encoding utf8
Set-Content -Path ($Saida + '.' + $Rotulo + '.log') -Value $out -Encoding utf8
$json
