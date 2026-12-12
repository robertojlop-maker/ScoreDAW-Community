$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$record = Get-Content -LiteralPath (Join-Path $projectRoot 'provenance\dotnet-sdk.json') -Raw | ConvertFrom-Json
$downloadDir = Join-Path $projectRoot 'tools\downloads'
New-Item -ItemType Directory -Path $downloadDir -Force | Out-Null
$archive = Join-Path $downloadDir 'dotnet-sdk-win-x64.zip'
if (!(Test-Path -LiteralPath $archive) -or (Get-FileHash -LiteralPath $archive -Algorithm SHA512).Hash -ne $record.sha512) { Invoke-WebRequest -Uri $record.url -OutFile $archive }
if ((Get-FileHash -LiteralPath $archive -Algorithm SHA512).Hash -ne $record.sha512) { throw 'El SDK no coincide con el SHA-512 oficial.' }
Expand-Archive -LiteralPath $archive -DestinationPath (Join-Path $projectRoot 'tools\dotnet') -Force
Write-Host "SDK local $($record.version) preparado."
