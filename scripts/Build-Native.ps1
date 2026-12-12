$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$cmakeCommand = Get-Command cmake -ErrorAction SilentlyContinue
$cmakeExe = if ($cmakeCommand) { $cmakeCommand.Source } else { 'C:\Program Files\Microsoft Visual Studio\2022\Professional\Common7\IDE\CommonExtensions\Microsoft\CMake\CMake\bin\cmake.exe' }
if (!(Test-Path -LiteralPath $cmakeExe)) { throw 'Instala Visual Studio 2022 con Desarrollo de escritorio C++ y CMake.' }
$buildDir = Join-Path $projectRoot 'src\Native\build-vs-x64'
& $cmakeExe -S (Join-Path $projectRoot 'src\Native') -B $buildDir -G 'Visual Studio 17 2022' -A x64
if ($LASTEXITCODE -ne 0) { throw 'Fallo la configuracion del motor C++.' }
& $cmakeExe --build $buildDir --config Release --parallel 4
if ($LASTEXITCODE -ne 0) { throw 'Fallo la compilacion del motor C++.' }
Write-Host 'Motor C++ preparado en native\win-x64. Ejecuta Compilar.cmd para actualizar el portable.'
