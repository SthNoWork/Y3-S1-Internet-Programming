$ErrorActionPreference = 'Stop'
$webDir = $PSScriptRoot
$webEnv = Join-Path $webDir '.env'

function Get-EnvValue {
  param([string]$FilePath, [string]$Key, [string]$Default = '')
  if (-not (Test-Path $FilePath)) { return $Default }
  foreach ($line in Get-Content $FilePath) {
    $trimmed = $line.Trim()
    if (-not $trimmed -or $trimmed.StartsWith('#')) { continue }
    $parts = $trimmed.Split('=', 2)
    if ($parts.Count -eq 2 -and $parts[0].Trim() -eq $Key) {
      return $parts[1].Trim().Trim('"').Trim("'")
    }
  }
  return $Default
}

function Test-HttpUp {
  param([string]$Url)
  try {
    $res = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 2
    return ($res.StatusCode -ge 200 -and $res.StatusCode -lt 500)
  } catch {
    return $false
  }
}

$webPort = [int](Get-EnvValue -FilePath $webEnv -Key 'VITE_PORT' -Default '5173')
$apiUrl = Get-EnvValue -FilePath $webEnv -Key 'VITE_API_URL' -Default 'http://localhost:3000'

$existing = Get-NetTCPConnection -LocalPort $webPort -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
if ($existing) {
  $ownerPid = $existing.OwningProcess
  $procName = (Get-Process -Id $ownerPid -ErrorAction SilentlyContinue).ProcessName
  Write-Host "Port $webPort is already in use by $procName (PID $ownerPid)." -ForegroundColor Red
  $answer = Read-Host "Close PID $ownerPid to free port $webPort and continue? [y/N]"
  if ($answer -match '^(y|yes)$') {
    Stop-Process -Id $ownerPid -Force
    Start-Sleep -Milliseconds 500
  } else {
    exit 1
  }
}

$apiUp = Test-HttpUp -Url $apiUrl

Write-Host ''
Write-Host '=== Web Pre-Flight Status ===' -ForegroundColor Yellow
if ($apiUp) {
  Write-Host "  API ($apiUrl) : CONNECTED" -ForegroundColor Green
} else {
  Write-Host "  API ($apiUrl) : NOT REACHABLE (run ..\start-api.ps1)" -ForegroundColor DarkYellow
}
Write-Host "  Web URL                 : http://localhost:$webPort" -ForegroundColor Cyan
Write-Host ''

Push-Location $webDir
try {
  & npm run dev -- --port $webPort
} finally {
  Pop-Location
}
