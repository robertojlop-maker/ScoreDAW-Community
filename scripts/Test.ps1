$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
if (!(Get-Command node -ErrorAction SilentlyContinue)) { throw 'Las pruebas automaticas necesitan Node.js 22 o posterior. La aplicacion no necesita Node.' }
Push-Location $projectRoot
try {
    & node '.\tests\QA-0.1.32\cycles32.cjs'
    if ($LASTEXITCODE -ne 0) { throw 'Blues QA failed' }
} finally { Pop-Location }
