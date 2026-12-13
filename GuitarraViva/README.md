# Guitarra Viva Studio · Windows x64
**ES** · Copia el archivo `dist/Guitarra Viva.vst3` a `%LOCALAPPDATA%\Programs\Common\VST3`. Crea la carpeta si hace falta. Vuelve a abrir ScoreDAW y elige **Synths → Guitar**. En FL Studio añade esa carpeta a Plugin Manager y busca el plugin. También puedes abrir el EXE independiente de la carpeta dist.

**EN** · Copy `dist/Guitarra Viva.vst3` into `%LOCALAPPDATA%\Programs\Common\VST3`. Restart ScoreDAW and open **Synths → Guitar**. In FL Studio scan the folder using Plugin Manager. The standalone EXE in dist works independently of ScoreDAW. Keep the included sample credits and Steinberg license.

## Para empezar

Abre **dist/Guitarra Viva Studio.exe**. Selecciona un modelo, pulsa **Am** y después **Arpegio**. Prueba subir la calidez mientras suena. Con las flechas de arriba puedes recorrer los 40 presets. Un clic en el nombre muestra los ocho presets de cada modelo.

- Toca una cuerda sobre la caja para escucharla al aire. En el mástil, pulsa entre dos trastes para cambiar la altura. Los botones E2 a E4 tocan las seis cuerdas. En la aplicación independiente también puedes usar 1 a 6 y la barra espaciadora para silenciar.
- **Rasgueo** y **Arpegio** usan el acorde elegido. **Silenciar** corta el sonido y las colas de efectos de esta instancia.
- Arrastra verticalmente cualquier perilla o usa la rueda del ratón. Doble clic restaura el valor del preset de fábrica. El asterisco indica que modificaste el sonido.
- **Guardar como** crea un archivo .gvs que puedes recuperar con **Abrir preset** en el programa o en otra instancia del VST3. El programa independiente arranca con Granada.
- En el VST3, escribe notas en el piano roll o envía MIDI desde el DAW. Responde a la velocidad y, si el host los envía, al pedal CC64, al vibrato CC1 y a la rueda de tono de ±2 semitonos. Los botones de prueba no escriben notas en la canción.

## En ScoreDAW para Windows 0.1.7

1. En Library, abre **Synths**. Arrastra **Guitar** al espacio vacío del arreglo para crear una pista. En una pista melódica existente, la acción sustituye su sonido y conserva sus notas.
2. En el panel elige **Use Guitarra Viva · 40 presets** para abrir el plugin. El menú superior dentro del plugin selecciona el sonido de esta pista. También puedes escoger una guitarra interna y abrir Guitar Rig.
3. Crea otra pista con Guitar y selecciona otro preset. Para volver a editar una pista, pulsa **Presets & controls** en el Inspector o **Edit** en Plugins. La selección de otra guitarra interna reemplaza el VST3 de esa pista. Guarda los sonidos que quieras reutilizar antes de cambiar de motor.
4. **Voices** reúne los ocho cantantes internos de Voz Viva. Elige cantante, vocal, técnica y ambiente. La letra y el arco vocal siguen en el Inspector. Las voces forman parte de ScoreDAW para Windows.
5. Al guardar la canción se incluye el estado de cada plugin. Conserva el VST3 instalado en la misma ruta. El panel de Guitar permite activar la copia verificada de esta versión. Para otras versiones usa Plugins y vuelve a escanear.

## Archivos y compilación

- **dist** contiene el programa y el VST3.
- **src**, **assets**, **sdk**, **CMakeLists.txt** y **Build.ps1** forman el proyecto. Compila con PowerShell y Visual Studio 2022, C++ para escritorio, Windows SDK y CMake. Ejecuta `./Build.ps1` desde el proyecto. La compilación crea los binarios en dist y conserva la copia instalada.
- Las muestras ya están incluidas. Para reconstruirlas, tools/banks.py recibe la raíz de ScoreDAW Windows y necesita Python, NumPy, soundfile y SciPy. Para regenerar las ilustraciones originales de ScoreDAW usa tools/art.cjs con Node, Playwright y Edge.
- Prueba sin abrir la salida de audio con el ejecutable y el argumento `--test` en un directorio de trabajo temporal. Produce capturas PNG y devuelve 0 si pasan los controles. Para validar el motor, tools/test_host.py recibe la carpeta que contiene ScoreDawEngine.dll y la ruta del VST3. Usa un directorio de trabajo temporal para los WAV de prueba.
- Consulta assets/Credits.md para la atribución y las licencias de las grabaciones y sdk/LICENSE.txt para el SDK de Steinberg. Conserva los créditos al distribuir los binarios.
