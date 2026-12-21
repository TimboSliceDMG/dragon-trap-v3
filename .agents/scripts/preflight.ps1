$ErrorActionPreference = 'SilentlyContinue'
$rawInput = [Console]::In.ReadToEnd()
$cwd = (Get-Location).Path
if ($rawInput) {
  try {
    $payload = $rawInput | ConvertFrom-Json
    if ($payload.cwd) { $cwd = $payload.cwd }
  } catch {}
}

$checks = @()
if (Test-Path (Join-Path $cwd 'package.json')) {
  if (Test-Path (Join-Path $cwd 'node_modules')) {
    $checks += 'node_modules: ready'
  } else {
    $checks += 'node_modules: MISSING (run npm install)'
  }
}

if (Test-Path (Join-Path $cwd '.env')) {
  $checks += '.env: present'
} elseif (Test-Path (Join-Path $cwd '.env.example')) {
  $checks += '.env: MISSING (.env.example found)'
}

if (Test-Path (Join-Path $cwd 'data\local.db')) {
  $checks += 'local SQLite DB: ready (data/local.db)'
}

$branch = & git -C $cwd rev-parse --abbrev-ref HEAD 2>$null
if ($branch) {
  $checks += "git branch: $branch"
}

if ($checks.Count -eq 0) {
  Write-Output '{}'
  exit 0
}

$msg = "Workspace pre-flight ($cwd): " + ($checks -join ' | ')
$result = @{
  injectSteps = @(
    @{
      systemMessage = @{
        systemMessage = $msg
      }
    }
  )
} | ConvertTo-Json -Depth 5 -Compress

Write-Output $result
