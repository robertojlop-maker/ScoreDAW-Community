# ScoreDAW for Windows 11 x64

## ScoreDAW 0.1.32

**ES** · Create Song → Blues permite alternar voz y guitarra en ciclos de doce compases. Standard y Extended añaden solos completos según el tempo y la idea. Auto prepara la resolución final. Algunas canciones incluyen intervenciones vocales breves durante el solo. Las voces renderizadas viajan con el proyecto. Crear nuevas tomas requiere el entorno local de canto y los perfiles correspondientes, que no se distribuyen aquí.

**EN** · Create Song → Blues now plans complete twelve-bar exchanges, instrumental choruses and a tonic ending. Standard and Extended adapt to tempo. Some solos include brief vocal ad-libs. Saved vocal audio travels with the project. New vocal renders require a separately configured local singing environment and profiles, which are not distributed here.

**0.1.32 preview** · [Web edition](https://www.master-the-guitar.com/herramientas/scoredaw/) · [Guía de pruebas](LEEME-PRUEBAS.md) · [Cambios de esta versión](docs/Comparativa-web-Windows-0.1.10.md)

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

Tests use Node.js 22 or newer and isolated profiles. Plugin fixture tests run only when a local tests/native-plugin-fixtures.json is supplied. The rebuilt application goes to artifacts/ScoreDAW-Windows-x64-0.1.32. **Abrir ScoreDAW.cmd** prefers that build when available and otherwise runs the bundled executable.

The C# host lives under src/Host and the native C++ sources under src/Native. The web folder contains the desktop application assets. The included build-info.json identifies the prebuilt executable. The provenance folder records upstream versions and development history. Machine-specific profiles, backups, local plugin paths, SDK files and development logs are excluded.

## Checksums and licenses

See [SHA256SUMS.txt](SHA256SUMS.txt) for the portable binaries. The [MIT license](LICENSE) covers the ScoreDAW source. Third-party components and samples retain their own terms. See [licenses](licenses), [Voz Viva credits](web/tools/voz-viva/FUENTES-Y-LICENCIAS.md) and the included instrument credits.




[Windows VST3 - Guitarra Viva Studio / 40 presets](GuitarraViva/README.md)

## ScoreDAW 0.1.10

**ES** · Para crear una pieza de guitarra sola, abre **Create Song → Genre → Jazz → Jazz style → Chord Melody · solo guitar**. Elige **Melody & chords**, **More space** o **Moving bass**. La partitura y la tablatura muestran la melodía y el bajo en una sola pista. Para volver a la banda, elige **Jazz ensemble**.

En **Arrangement** puedes variar la entrada, el puente y el final. Prueba **Drums & bass → Snare → toms → ride bell** o un final de guitarra con fundido de 16 compases. También puedes repetir el coro dos veces sobre el solo y cerrar con un golpe o un fundido. Activa la guitarra principal y la voz para escuchar ambas partes. Se amplían las progresiones de jazz y blues y la protección de reproducción en arreglos grandes.

**EN** · Choose **Create Song → Genre → Jazz → Jazz style → Chord Melody · solo guitar** to write a single playable guitar part with an upper melody, chord voicings and bass. Compare **Melody & chords**, **More space** and **Moving bass** in **Score + Tab**. Choose **Jazz ensemble** to bring the band back.

Under **Arrangement**, try different openings, bridges and endings. Choose **Drums & bass → Snare → toms → ride bell** for a cascading fill. End with a 16-bar lead guitar solo that fades out, or repeat the chorus twice with a solo and finish with a fade or a final hit. Enable both vocal and lead guitar for the repeated vocal ending. This update expands jazz and blues progressions and improves playback protection for large arrangements.

**Windows preview** · En algunas pruebas se registraron breves interrupciones al primer arranque de audio. / Brief audio underruns were observed on some first starts.


## ScoreDAW 0.1.8

**ES** · En **Library → Synths** puedes arrastrar un instrumento al arreglo y elegir sus presets. Cada pista conserva sus ajustes. **Import** añade audio o MIDI al inicio o en el cursor. Para grabar elige **Record**. Para obtener una mezcla, pistas separadas o partituras usa **Export**. La partitura muestra las notas sostenidas entre compases con ligaduras.

El generador añade contrastes para puentes y solos, acentos, respiraciones y variaciones del bajo y la guitarra en canciones nuevas. Usa proporciones estadísticas agregadas. Las canciones guardadas conservan sus notas. La protección de reproducción reduce el trabajo de los motores en reposo y limita la preparación de voces en segundo plano. La exportación conserva los efectos completos.

**EN** · Drag an instrument from **Library → Synths**, then choose a preset for that track. Use **Import** to insert audio or MIDI at the song start or cursor, **Record** for live takes and **Export** for mixes, stems or notation. Sustained notes now display ties across measures.

New songs gain extra harmonic choices, phrasing and rhythmic accents. Playback releases idle signal paths and limits background voice jobs. Offline rendering keeps the full signal path. The browser uses built-in instruments. The Windows branch also supports native plug-ins.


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
