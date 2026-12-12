# ScoreDAW for Windows 11 x64

**0.1.3 preview** · [Web edition](https://www.master-the-guitar.com/herramientas/scoredaw/) · [Guía de pruebas](LEEME-PRUEBAS.md) · [Cambios de esta versión](docs/Comparativa-web-Windows-0.1.3.md)

## Ejecutar en Windows

1. En la rama **windows**, selecciona **Code → Download ZIP**.
2. Extrae todo el ZIP en una carpeta local de ruta corta.
3. Abre **ScoreDAW.exe** en la carpeta extraída. Conserva junto al programa el motor y el escáner de plugins, los recursos de web y las licencias.

Esta edición portátil incluye .NET 10 y requiere Microsoft Edge WebView2 Evergreen. Puedes usarla sin XAMPP. Los ajustes y la recuperación local se guardan en la carpeta de datos de la aplicación dentro de %LOCALAPPDATA%\ScoreDAW.Windows. Guarda tus canciones como proyectos para transportarlas.

## Run the portable preview

Select **Code → Download ZIP** on the **windows** branch. Extract the entire archive to a short local path and run **ScoreDAW.exe** from that folder. The app includes .NET 10 and requires the Microsoft Edge WebView2 Evergreen Runtime. Keep the native DLL, scanner, web assets and licenses next to the executable. The optional commercial sound packs are excluded.

## Build and test

Use PowerShell from the extracted project folder. The SDK script obtains the pinned .NET 10 SDK and verifies its SHA-512. The build uses the included native engine and scanner. To rebuild those two binaries from source, run the optional Build-Native script first with Visual Studio 2022 C++ tools and CMake.

~~~powershell
.\scripts\Get-Sdk.ps1
.\scripts\Build.ps1
.\scripts\Test.ps1
~~~

Tests use Node.js 22 or newer and isolated profiles. Plugin fixture tests run only when a local tests/native-plugin-fixtures.json is supplied. The rebuilt application goes to artifacts/ScoreDAW-Windows-x64-0.1.3. **Abrir ScoreDAW.cmd** prefers that build when available and otherwise runs the bundled executable.

The C# host lives under src/Host and the native C++ sources under src/Native. The web folder contains the desktop application assets. The included build-info.json identifies the prebuilt executable. The provenance folder records upstream versions and development history. Machine-specific profiles, backups, local plugin paths, SDK files and development logs are excluded.

## Checksums and licenses

See [SHA256SUMS.txt](SHA256SUMS.txt) for the portable binaries. The [MIT license](LICENSE) covers the ScoreDAW source. Third-party components and samples retain their own terms. See [licenses](licenses), [Voz Viva credits](web/tools/voz-viva/FUENTES-Y-LICENCIAS.md) and the included instrument credits.
