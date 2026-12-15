[CmdletBinding()]
param(
  [switch]$Headed
)

$ErrorActionPreference = 'Stop'
$rootDir = $PSScriptRoot
$webDir = Join-Path $rootDir 'web'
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
$webUrl = "http://localhost:$webPort"

$apiUp = Test-HttpUp -Url $apiUrl
$webUp = Test-HttpUp -Url $webUrl

Write-Host ''
Write-Host '=== E2E Pre-Flight Status ===' -ForegroundColor Yellow
Write-Host ("  API ({0}) : {1}" -f $apiUrl, $(if ($apiUp) { 'CONNECTED' } else { 'NOT REACHABLE' })) -ForegroundColor $(if ($apiUp) { 'Green' } else { 'Red' })
Write-Host ("  Web ({0}) : {1}" -f $webUrl, $(if ($webUp) { 'CONNECTED' } else { 'NOT REACHABLE' })) -ForegroundColor $(if ($webUp) { 'Green' } else { 'Red' })
Write-Host ''

if (-not $apiUp -or -not $webUp) {
  Write-Host 'Start the stack first with .\start-dev.ps1 (or .\start-db.ps1, .\start-api.ps1, .\start-web.ps1).' -ForegroundColor Yellow
  exit 1
}

Push-Location $webDir
try {
  $argsList = @('playwright', 'test', 'e2e/full-stack.spec.ts', '--project=chromium', '--reporter=list')
  if ($Headed) { $argsList += '--headed' }
  & npx @argsList
  exit $LASTEXITCODE
} finally {
  Pop-Location
}
