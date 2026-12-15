$ErrorActionPreference = 'Stop'
$apiDir = $PSScriptRoot
$apiEnv = Join-Path $apiDir '.env'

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

function Test-TcpPort {
  param([string]$HostName = '127.0.0.1', [int]$Port)
  $client = New-Object System.Net.Sockets.TcpClient
  try {
    $iar = $client.BeginConnect($HostName, $Port, $null, $null)
    if ($iar.AsyncWaitHandle.WaitOne(500, $false)) {
      $client.EndConnect($iar)
      return $true
    }
    return $false
  } catch {
    return $false
  } finally {
    $client.Dispose()
  }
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

$apiPort = [int](Get-EnvValue -FilePath $apiEnv -Key 'PORT' -Default '3000')
$frontendUrl = (Get-EnvValue -FilePath $apiEnv -Key 'FRONTEND_URL' -Default 'http://localhost:5173').Split(',')[0].Trim()
$dbUrl = Get-EnvValue -FilePath $apiEnv -Key 'DATABASE_URL' -Default ''
$dbHost = '127.0.0.1'
$dbPort = 5432
if ($dbUrl -match '@([^:/]+):(\d+)') {
  $dbHost = $Matches[1]
  $dbPort = [int]$Matches[2]
}

$existing = Get-NetTCPConnection -LocalPort $apiPort -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
if ($existing) {
  $ownerPid = $existing.OwningProcess
  $procName = (Get-Process -Id $ownerPid -ErrorAction SilentlyContinue).ProcessName
  Write-Host "Port $apiPort is already in use by $procName (PID $ownerPid)." -ForegroundColor Red
  $answer = Read-Host "Close PID $ownerPid to free port $apiPort and continue? [y/N]"
  if ($answer -match '^(y|yes)$') {
    Stop-Process -Id $ownerPid -Force
    Start-Sleep -Milliseconds 500
  } else {
    exit 1
  }
}

$dbUp = Test-TcpPort -HostName $dbHost -Port $dbPort
$webUp = Test-HttpUp -Url $frontendUrl

Write-Host ''
Write-Host '=== API Pre-Flight Status ===' -ForegroundColor Yellow
if ($dbUp) {
  Write-Host "  Database ($dbHost`:$dbPort) : CONNECTED" -ForegroundColor Green
} else {
  Write-Host "  Database ($dbHost`:$dbPort) : NOT REACHABLE (run ..\start-db.ps1)" -ForegroundColor Red
}
if ($webUp) {
  Write-Host "  Web ($frontendUrl)       : CONNECTED" -ForegroundColor Green
} else {
  Write-Host "  Web ($frontendUrl)       : NOT RUNNING (run ..\start-web.ps1)" -ForegroundColor DarkYellow
}
Write-Host "  API URL                  : http://localhost:$apiPort" -ForegroundColor Cyan
Write-Host "  Swagger Docs             : http://localhost:$apiPort/api/docs" -ForegroundColor Cyan
Write-Host ''

Push-Location $apiDir
try {
  & npm run start:dev
} finally {
  Pop-Location
}
