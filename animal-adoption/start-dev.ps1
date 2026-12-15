[CmdletBinding()]
param(
  [switch]$SkipDb
)

$ErrorActionPreference = 'Stop'
$rootDir = $PSScriptRoot
$apiDir = Join-Path $rootDir 'api'
$webDir = Join-Path $rootDir 'web'
$apiProc = $null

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

try {
  # 1. Start PostgreSQL & wait for healthcheck
  if (-not $SkipDb) {
    Write-Host '[1/3] Starting PostgreSQL (docker compose up -d)...' -ForegroundColor Cyan
    Push-Location $rootDir
    try {
      & docker compose up -d
      if ($LASTEXITCODE -ne 0) {
        throw 'docker compose up -d failed. Make sure Docker Desktop is running.'
      }
    } finally {
      Pop-Location
    }

    Write-Host '      Waiting for pawfinder-postgres on :5432...' -ForegroundColor DarkGray
    $deadline = (Get-Date).AddSeconds(60)
    $dbReady = $false
    while ((Get-Date) -lt $deadline) {
      $health = (& docker inspect --format '{{.State.Health.Status}}' pawfinder-postgres 2>$null)
      if ($health -eq 'healthy') {
        $dbReady = $true
        break
      }
      if ([string]::IsNullOrWhiteSpace($health) -and (Test-TcpPort -Port 5432)) {
        $dbReady = $true
        break
      }
      Start-Sleep -Seconds 2
    }
    if (-not $dbReady) {
      throw 'Timed out waiting for PostgreSQL to become healthy after 60s.'
    }
    Write-Host '      PostgreSQL is healthy.' -ForegroundColor Green
  }

  foreach ($port in @(3000, 5173)) {
    $existing = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($existing) {
      $ownerPid = $existing.OwningProcess
      $procName = (Get-Process -Id $ownerPid -ErrorAction SilentlyContinue).ProcessName
      Write-Host "Port $port is already in use by $procName (PID $ownerPid)." -ForegroundColor Red
      $answer = Read-Host "Close PID $ownerPid to free port $port and continue? [y/N]"
      if ($answer -match '^(y|yes)$') {
        Stop-Process -Id $ownerPid -Force
        Start-Sleep -Milliseconds 500
      } else {
        exit 1
      }
    }
  }

  # 2. Start NestJS API & wait for :3000
  Write-Host '[2/3] Starting NestJS API (api/)...' -ForegroundColor Cyan
  $apiProc = Start-Process -FilePath 'cmd.exe' `
    -ArgumentList '/c', 'npm run start:dev' `
    -WorkingDirectory $apiDir `
    -NoNewWindow `
    -PassThru

  $apiDeadline = (Get-Date).AddSeconds(60)
  $apiReady = $false
  while ((Get-Date) -lt $apiDeadline) {
    if ($apiProc.HasExited) {
      throw "NestJS API exited early with code $($apiProc.ExitCode)."
    }
    try {
      $res = Invoke-WebRequest -Uri 'http://localhost:3000' -UseBasicParsing -TimeoutSec 2
      if ($res.StatusCode -ge 200 -and $res.StatusCode -lt 500) {
        $apiReady = $true
        break
      }
    } catch {
      # Keep waiting while NestJS compiles
    }
    Start-Sleep -Seconds 2
  }
  if (-not $apiReady) {
    throw 'Timed out waiting for NestJS API on http://localhost:3000 after 60s.'
  }
  Write-Host '      NestJS API is ready.' -ForegroundColor Green

  # 3. Start Vue frontend in foreground
  Write-Host ''
  Write-Host 'Paw Finder Stack Ready:' -ForegroundColor Yellow
  Write-Host '  Postgres : localhost:5432'
  Write-Host '  API      : http://localhost:3000'
  Write-Host '  Swagger  : http://localhost:3000/api/docs'
  Write-Host '  Web      : http://localhost:5173'
  Write-Host ''
  Write-Host '[3/3] Starting Vue Frontend (web/)... Press Ctrl+C to stop.' -ForegroundColor Cyan

  Push-Location $webDir
  try {
    & npm run dev
  } finally {
    Pop-Location
  }
} finally {
  if ($null -ne $apiProc -and -not $apiProc.HasExited) {
    Write-Host 'Stopping NestJS API...' -ForegroundColor DarkGray
    & cmd.exe /c "taskkill /PID $($apiProc.Id) /T /F" 2>$null | Out-Null
  }
}
