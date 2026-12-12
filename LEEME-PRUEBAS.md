# ScoreDAW para Windows — version de pruebas 0.1.3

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
