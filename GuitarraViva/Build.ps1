$env:CL='/MP6'
$ErrorActionPreference='Stop'
$cmake='C:\Program Files\Microsoft Visual Studio\2022\Professional\Common7\IDE\CommonExtensions\Microsoft\CMake\CMake\bin\cmake.exe'
if(!(Test-Path $cmake)){$cmake='cmake'}
& $cmake -S $PSScriptRoot -B "$PSScriptRoot\build" -G "Visual Studio 17 2022" -A x64
if($LASTEXITCODE){exit 1}
& $cmake --build "$PSScriptRoot\build" --config Release --parallel 1
if($LASTEXITCODE){exit 1}

