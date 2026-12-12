param([switch]$Run)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$sdkExe = Join-Path $projectRoot 'tools\dotnet\dotnet.exe'
if (!(Test-Path -LiteralPath $sdkExe)) { throw 'Ejecuta scripts\Get-Sdk.ps1 para preparar el SDK local .NET 10.' }
$env:DOTNET_ROOT = Split-Path -Parent $sdkExe
$env:DOTNET_CLI_TELEMETRY_OPTOUT = '1'
$env:DOTNET_NOLOGO = '1'
$env:DOTNET_SKIP_FIRST_TIME_EXPERIENCE = '1'
$releaseDir = Join-Path $projectRoot 'artifacts\ScoreDAW-Windows-x64-0.1.6'
New-Item -ItemType Directory -Path $releaseDir -Force | Out-Null
Push-Location $projectRoot
try {
    & $sdkExe publish 'src\Host\ScoreDAW.csproj' -c Release -r win-x64 --self-contained true -o $releaseDir
    if ($LASTEXITCODE -ne 0) { throw "La compilacion fallo ($LASTEXITCODE)." }
    foreach ($nativeName in @('ScoreDawEngine.dll','ScoreDawScan.exe')) {
        $nativeSource = Join-Path $projectRoot "native\win-x64\$nativeName"
        $nativeTarget = Join-Path $releaseDir $nativeName
        Copy-Item -LiteralPath $nativeSource -Destination $nativeTarget -Force
        if ((Get-FileHash -LiteralPath $nativeSource -Algorithm SHA256).Hash -ne (Get-FileHash -LiteralPath $nativeTarget -Algorithm SHA256).Hash) { throw "Motor nativo incompleto: $nativeName" }
    }
    & robocopy (Join-Path $projectRoot 'web') (Join-Path $releaseDir 'web') /E /COPY:DAT /R:1 /W:1 /NFL /NDL /NJH /NJS /NP /XD __pycache__ /XF *.pyc
    if ($LASTEXITCODE -ge 8) { throw 'No se pudieron copiar todos los recursos.' }
    Copy-Item -LiteralPath (Join-Path $projectRoot 'LICENSE') -Destination $releaseDir -Force
    Copy-Item -LiteralPath (Join-Path $projectRoot 'licenses') -Destination $releaseDir -Recurse -Force
    foreach ($document in @('LEEME-PRUEBAS.md','README.md')) { Copy-Item -LiteralPath (Join-Path $projectRoot $document) -Destination $releaseDir -Force }
    foreach ($folder in @('docs','examples','provenance')) { Copy-Item -LiteralPath (Join-Path $projectRoot $folder) -Destination $releaseDir -Recurse -Force }
    $build = [ordered]@{ product='ScoreDAW for Windows'; version='0.1.6-preview.1'; architecture='x64'; runtime='self-contained .NET 10'; builtAt=[DateTimeOffset]::Now.ToString('O'); sdk=(& $sdkExe --version); sourceManifest='provenance/windows-changes-0.1.6.json'; baselineManifest='provenance/web-source.json'; executableSha256=(Get-FileHash -LiteralPath (Join-Path $releaseDir 'ScoreDAW.exe') -Algorithm SHA256).Hash.ToLowerInvariant() }
    $build | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $releaseDir 'build-info.json') -Encoding utf8
    Write-Host "Ejecutable de pruebas: $releaseDir\ScoreDAW.exe"
    if ($Run) { Start-Process -FilePath (Join-Path $releaseDir 'ScoreDAW.exe') -WorkingDirectory $releaseDir -WindowStyle Hidden }
} finally { Pop-Location }
exit 0
