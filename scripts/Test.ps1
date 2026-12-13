$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
if (!(Get-Command node -ErrorAction SilentlyContinue)) { throw 'Las pruebas automaticas necesitan Node.js 22 o posterior. La aplicacion no necesita Node.' }
Push-Location $projectRoot
try {
    & node '.\tests\smoke-0.1.10.cjs'
    if ($LASTEXITCODE -ne 0) { throw 'Revisa tests\smoke-report-0.1.10.json.' }
    & node '.\tests\rock-voices-0.1.10.cjs'
    if ($LASTEXITCODE -ne 0) { throw 'Revisa tests/rock-voices-report-0.1.10.json.' }
    & node '.\tests\test-rigs-0.1.10.cjs'
    if ($LASTEXITCODE -ne 0) { throw 'Revisa tests/rig-report-0.1.10.json.' }
    & node '.\tests\test-instruments-0.1.10.cjs'
    if ($LASTEXITCODE -ne 0) { throw 'Revisa tests/test-instruments-report-0.1.10.json.' }
    Write-Host 'Pruebas del EXE completadas. Informe: tests\smoke-report-0.1.10.json'
} finally { Pop-Location }
