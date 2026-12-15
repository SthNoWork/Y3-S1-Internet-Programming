$ErrorActionPreference = 'Stop'
$rootDir = $PSScriptRoot
$rootEnv = Join-Path $rootDir '.env'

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

$dbHost = '127.0.0.1'
$dbPort = [int](Get-EnvValue -FilePath $rootEnv -Key 'POSTGRES_PORT' -Default '5432')
$apiUrl = Get-EnvValue -FilePath $rootEnv -Key 'API_URL' -Default 'http://localhost:3000'

Write-Host '[DB] Starting PostgreSQL (docker compose up -d)...' -ForegroundColor Cyan
Push-Location $rootDir
try {
  & docker compose up -d
  if ($LASTEXITCODE -ne 0) {
    throw 'docker compose up -d failed. Make sure Docker Desktop is running.'
  }
} finally {
  Pop-Location
}

$deadline = (Get-Date).AddSeconds(60)
$dbReady = $false
while ((Get-Date) -lt $deadline) {
  $health = (& docker inspect --format '{{.State.Health.Status}}' pawfinder-postgres 2>$null)
  if ($health -eq 'healthy' -or ([string]::IsNullOrWhiteSpace($health) -and (Test-TcpPort -HostName $dbHost -Port $dbPort))) {
    $dbReady = $true
    break
  }
  Start-Sleep -Seconds 2
}

if (-not $dbReady) {
  throw "Timed out waiting for PostgreSQL ($dbHost`:$dbPort) to become healthy."
}

$apiUp = Test-HttpUp -Url $apiUrl

Write-Host ''
Write-Host '=== Database Status ===' -ForegroundColor Yellow
Write-Host "  Database ($dbHost`:$dbPort) : RUNNING (healthy)" -ForegroundColor Green
if ($apiUp) {
  Write-Host "  API ($apiUrl)      : CONNECTED" -ForegroundColor Green
} else {
  Write-Host "  API ($apiUrl)      : NOT RUNNING (run .\start-api.ps1)" -ForegroundColor DarkYellow
}
