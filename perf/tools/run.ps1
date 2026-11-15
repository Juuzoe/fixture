<#
.SYNOPSIS
  Runs one k6 script and watches this PC while it runs, so a slow result can be told apart from a slow PC.

.DESCRIPTION
  The k6 skill's monitor (lg-monitor.sh) is for macOS and Linux. This does its job on Windows: it samples the PC's
  idle CPU every five seconds during the run and gives the same verdict afterwards.
    OK       idle never fell under 30%
    NOTE     idle dipped to 10-30%: the PC had little to spare
    WARNING  idle fell under 10%: the PC was the limit, and the k6 numbers are not the server's

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File perf\tools\run.ps1 perf\tests\w1-browse\smoke.js
  powershell -ExecutionPolicy Bypass -File perf\tools\run.ps1 perf\tests\w2-find\stress.js -BaseUrl http://localhost:3000
#>
param(
  [Parameter(Mandatory = $true, Position = 0)][string]$Script,
  [string]$BaseUrl
)

$k6 = (Get-Command k6 -ErrorAction SilentlyContinue).Source
if (-not $k6) { $k6 = Join-Path $env:LOCALAPPDATA 'Programs\k6\k6.exe' }
if (-not (Test-Path $k6)) { throw 'k6 is not installed. In an administrator PowerShell: winget install GrafanaLabs.k6' }

$out = Join-Path $env:TEMP 'perf-lg-monitor'
New-Item -ItemType Directory -Force $out | Out-Null
$name = '{0}-{1}-{2}' -f (Split-Path (Split-Path $Script -Parent) -Leaf), [IO.Path]::GetFileNameWithoutExtension($Script), (Get-Date -Format 'yyyyMMdd-HHmmss')
$csv = Join-Path $out "$name.csv"
$log = Join-Path $out "$name.k6.log"

Write-Host "=== $name"
Write-Host "PC samples: $csv"
Write-Host "k6 log    : $log"

# The class, not the '\Processor(_Total)\% Idle Time' counter: counter names are translated on a non-English Windows.
$monitor = Start-Job -ArgumentList $csv -ScriptBlock {
  param($csv)
  while ($true) {
    $idle = (Get-CimInstance Win32_PerfFormattedData_PerfOS_Processor -Filter "Name='_Total'").PercentIdleTime
    Add-Content -Path $csv -Value ('{0},{1}' -f (Get-Date -Format 'HH:mm:ss'), [int]$idle)
    Start-Sleep -Seconds 5
  }
}

if ($BaseUrl) { $env:BASE_URL = $BaseUrl }
$env:K6_BROWSER_HEADLESS = 'true'
& $k6 run $Script 2>&1 | Tee-Object -FilePath $log
$code = $LASTEXITCODE

Stop-Job $monitor
Remove-Job $monitor

$idle = @(Get-Content $csv -ErrorAction SilentlyContinue | ForEach-Object { [int]($_ -split ',')[1] })
Write-Host ''
if ($idle.Count -lt 2) {
  Write-Host 'PC: too few samples to judge.'
} else {
  $min = ($idle | Measure-Object -Minimum).Minimum
  $avg = [int]($idle | Measure-Object -Average).Average
  $verdict = if ($min -lt 10) { 'WARNING: this PC was the limit; the numbers above are not the server''s' } elseif ($min -lt 30) { 'NOTE: this PC had little to spare' } else { 'OK: this PC had plenty to spare' }
  Write-Host ("PC idle CPU: least {0}%, average {1}%, {2} samples. {3}" -f $min, $avg, $idle.Count, $verdict)
}
exit $code
