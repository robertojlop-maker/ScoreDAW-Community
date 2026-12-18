# ScoreDAW para Windows — version de pruebas 0.1.32

## ScoreDAW 0.1.32

**ES** · Create Song → Blues permite alternar voz y guitarra en ciclos de doce compases. Standard y Extended añaden solos completos según el tempo y la idea. Auto prepara la resolución final. Algunas canciones incluyen intervenciones vocales breves durante el solo. Las voces renderizadas viajan con el proyecto. Crear nuevas tomas requiere el entorno local de canto y los perfiles correspondientes, que no se distribuyen aquí.

**EN** · Create Song → Blues now plans complete twelve-bar exchanges, instrumental choruses and a tonic ending. Standard and Extended adapt to tempo. Some solos include brief vocal ad-libs. Saved vocal audio travels with the project. New vocal renders require a separately configured local singing environment and profiles, which are not distributed here.

Abre **ScoreDAW.exe**. Manten junto al ejecutable las carpetas `web` y `licenses`,
`ScoreDawEngine.dll` y `ScoreDawScan.exe`. Para moverlo a otro equipo, copia toda
la carpeta extraída, no solamente el archivo EXE.

Esta compilacion incluye .NET 10. Windows necesita Microsoft Edge WebView2
Evergreen Runtime: normalmente esta instalado en Windows 11. Si falta, la
aplicacion muestra la direccion oficial de Microsoft para instalarlo.
No requiere XAMPP, navegador externo ni un servidor web en ejecucion.

## Validacion practica

1. Crea una cancion; selecciona guitarra, bateria, bajo y piano. Revisa el cambio
   de editor y el pentagrama doble del piano.
2. Comprueba Play, pausa, Stop, marcador de inicio y rebobinado.
3. Genera una voz realista con letra inglesa y espera la preparacion. Reproduce
   y exporta un WAV; compara con la version web que ya has probado.
4. Guarda un proyecto, cierra la aplicacion y vuelve a abrir el archivo. Revisa
   notas, letras, clips de audio y ajustes.
5. Importa un MP3 y un MIDI. Graba con tu microfono/interfaz y controlador MIDI.
   Revisa cuenta de entrada, rangos, tomas y la reproduccion del material grabado.
6. Prueba efectos, congelar pista, marcadores, mezcla final y pistas separadas.
7. Si utilizas plugins, abre Library → Plugins, escanea tus carpetas VST3/CLAP,
   carga uno y verifica su reproduccion, editor, guardado y exportacion.

La carpeta de datos es `%LOCALAPPDATA%\ScoreDAW.Windows`. Contiene ajustes,
perfil WebView2, recuperacion local y `logs\host.log`. Es independiente del
almacenamiento de la pagina web y de la anterior aplicacion Windows.
Los proyectos se guardan en el lugar elegido con Guardar/Guardar como.

Los bancos opcionales comerciales de Ableton/FL Studio no forman parte de esta
distribucion. Se conservan los instrumentos y recursos incluidos en la version
web; tambien puedes conectar tus carpetas de sonidos desde Library → Folders.

Este es el ejecutable para validar juntos. El setup se preparara despues de
aprobar las pruebas. Las pruebas automaticas no sustituyen la escucha ni la
validacion fisica de microfonos, MIDI, interfaces y plugins que utilices.

<!-- Windows 0.1.1 changes -->

## Rendimiento y clímax vocal

Esta versión prepara los bancos en segundo plano y comparte el modelo vocal
en el host Windows. En esta PC el primer Play con voz bajó de 20,2 a 8,1 segundos.
El tiempo depende del equipo, de los bancos y de las frases que se necesiten.

Para la voz: **Lead Vocal → Inspector → Sound Slot → Vocal arc**. Elige
**Natural build and release**, **Dramatic climax** u **Original interpretation**.
**Go to climax** lleva el marcador al punto destacado. Ctrl+Z deshace el cambio.
Natural se usa por defecto en las canciones nuevas con voz realista y letra;
los proyectos anteriores conservan su interpretación hasta cambiar ese ajuste.

Escucha la comparación en **examples/vocal-arc/index.html** del proyecto.
Consulta **docs/PERFORMANCE-Y-CLIMAX.md** para medidas, pruebas y límites.

## Novedades de la versión 0.1.2

**Guitarist → Eddie Van Halen** comparte el estilo de **Band → Van Halen**.
En los estilos de rock, **Singing sound → Auto · Match style** elige la voz
y el registro para cada idea. **Singer → Keep current singer** conserva el
intérprete al rehacer la pista. Se mantiene la voz en los cambios parciales.

Consulta [Registros vocales](docs/REGISTROS-VOCALES.md) para probar los
clímax, elegir una voz concreta y revisar las referencias de cada estilo.

## Novedades de la versión 0.1.3

En Auto Generate Full Song, abre Band para probar Michael Jackson, Bruno Mars,
Journey o The Police. Prueba el arco acústico y eléctrico en las bandas de rock.
En Guitarist, prueba los palos flamencos de Paco de Lucía, el jazz de Joe Pass
y los nuevos perfiles de guitarra. Classical y Symphonic incluyen más variantes.
El bajo tiene más movimiento. Al generar una canción o pista, el cursor vuelve
al inicio. Si aparece el reloj de arena, Play espera a que carguen los instrumentos.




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
