# ScoreDAW for Windows 11 x64

**0.1.6 preview** · [Web edition](https://www.master-the-guitar.com/herramientas/scoredaw/) · [Guía de pruebas](LEEME-PRUEBAS.md) · [Cambios de esta versión](docs/Comparativa-web-Windows-0.1.6.md)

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

Tests use Node.js 22 or newer and isolated profiles. Plugin fixture tests run only when a local tests/native-plugin-fixtures.json is supplied. The rebuilt application goes to artifacts/ScoreDAW-Windows-x64-0.1.6. **Abrir ScoreDAW.cmd** prefers that build when available and otherwise runs the bundled executable.

The C# host lives under src/Host and the native C++ sources under src/Native. The web folder contains the desktop application assets. The included build-info.json identifies the prebuilt executable. The provenance folder records upstream versions and development history. Machine-specific profiles, backups, local plugin paths, SDK files and development logs are excluded.

## Checksums and licenses

See [SHA256SUMS.txt](SHA256SUMS.txt) for the portable binaries. The [MIT license](LICENSE) covers the ScoreDAW source. Third-party components and samples retain their own terms. See [licenses](licenses), [Voz Viva credits](web/tools/voz-viva/FUENTES-Y-LICENCIAS.md) and the included instrument credits.


## ScoreDAW 0.1.6

En el Inspector, selecciona una pista con un instrumento de Rig y abre **Guitar Rig**, **Piano Rig** o **Wind Rig**. Las ilustraciones usan una escala uniforme. En las guitarras puedes pulsar las pastillas o los micrófonos para escuchar otra posición.

En **File → Exchange with other DAWs…** puedes exportar un paquete MIDI, pistas WAV alineadas o una partitura MusicXML para Cubase. Para recuperar las notas, importa MIDI. La conversión experimental de FLP y ALS utiliza plantillas de confianza y solo transfiere notas de arreglos compatibles. Usa las pistas WAV para conservar el sonido. Los archivos CPR no son compatibles.

### English

Open **Guitar Rig**, **Piano Rig** or **Wind Rig** from the Inspector on a supported track. The vector drawings preserve each instrument's proportions. Click a pickup or microphone to change the selected position.

Use **File → Exchange with other DAWs…** for multitrack MIDI, aligned WAV stems and MusicXML score export for Cubase. Experimental FLP and ALS conversion uses trusted templates for export and transfers notes from compatible arrangements. Keep the originals and use WAV stems for audio. CPR is unsupported.


## ScoreDAW 0.1.4

En **Create Song → Genre**, elige **Classical** para música de cámara o **Symphonic** para orquesta. Abre **Classical style** para elegir la obra.

- Cámara incluye fuga a cuatro voces, cuarteto de cuerdas, guitarra latinoamericana y piano romántico virtuoso.
- Sinfónico incluye ópera bel canto, zarzuela, ballet romántico, concierto para chelo, coral y réquiem. El chelo solista utiliza la biblioteca de chelos de la orquesta.
- En los estilos vocales, el selector **Voz Viva** permite elegir voces u orquesta sola. Bel canto y zarzuela usan vocalizaciones. Coral y réquiem utilizan el motor de coro con cuatro partes escritas de soprano, contralto, tenor y bajo.

### Reproducción

Play comprueba que el reloj de audio funciona, espera la decodificación de los clips iniciales y muestra los segundos de preparación. Stop cancela la espera. Algunos pasajes de voz tardan varios segundos en sintetizarse la primera vez. Las guitarras eléctricas esperan su entrada y las frases pendientes de una canción anterior se descartan al cambiar de proyecto.

En **Settings → Audio → Guitar amp playback**, Auto puede usar un amplificador más ligero si el navegador informa de pérdidas continuas. El timbre puede cambiar durante la escucha. Stop restablece el amplificador. Original amps conserva las capturas seleccionadas y Light preview reduce la carga desde el principio. La exportación de audio conserva los ajustes originales.

### Interpretación

Las canciones nuevas distribuyen el tiempo entre sílabas según la palabra, su posición y el espacio para respirar. El clímax puede superar un compás si la frase y el tempo lo permiten. La melodía del violín solista invierte la dirección de las escalas al llegar al límite de su registro. Se mantienen los patrones de acompañamiento y los proyectos guardados.
