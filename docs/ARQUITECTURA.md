# Arquitectura de la edicion Windows

## Decision

Se usa **C# / .NET 10 LTS + WebView2**, manteniendo HTML/CSS/JavaScript para los
editores actuales, y **C++** para el motor nativo de plugins existente. La
interfaz queda integrada en una ventana Windows; el contenido se carga desde
la carpeta `web` del propio ejecutable mediante el origen virtual HTTPS local
`https://app.scoredaw/`, sin depender del dominio, XAMPP ni un puerto HTTP.

Esto conserva AudioWorklet, workers, WebAssembly/ONNX, Web Audio, IndexedDB,
Web MIDI y captura de microfono bajo un origen seguro. El EXE y las DLL son
componentes nativos Windows. Reescribir todos los editores en otro lenguaje no
aportaria una ventaja que justifique perder la compatibilidad con las funciones
y el modelo de proyecto existentes.

## Capas y crecimiento

1. **Interfaz y composicion:** `web/js`, `web/css`, `web/tools`. Se pueden seguir
   incorporando estilos y editores conservando los proyectos actuales.
2. **Servicios Windows:** `src/Host`. Ventana, permisos del origen local,
   descargas/guardar, arranque con un proyecto, manuales, configuracion, logs y
   puente nativo. Mantiene separados el perfil de pruebas y el perfil normal.
3. **Audio nativo:** `src/Native`. WASAPI compartido, VST3/CLAP, ventanas de
   plugins, estados y render offline. El escaneo utiliza un proceso separado
   para aislar fallos al descubrir plugins.

La salida de instrumentos integrados sigue el motor Web Audio actual; las
pistas de plugins usan el motor C++. Se conserva la sincronizacion de relojes
del puente existente. Un backend unificado de audio, ASIO y el procesamiento de
plugins sobre pistas sintetizadas en Web Audio son trabajos futuros; no se
anuncian como implementados en esta conversion.

## Archivos, aislamiento y distribucion

El inventario `provenance/web-source.json` registra la base web inicial 0.1.0.
`provenance/windows-changes-0.1.1.json` identifica las modificaciones posteriores
propias de Windows frente a esa base. El ejecutable no busca la interfaz
en XAMPP ni en la version Windows antigua. .NET esta incluido en el portable;
WebView2 Evergreen es una dependencia de sistema verificada al arrancar.

Solo el origen local de la aplicacion puede usar el puente nativo. Los enlaces
externos se abren en el navegador normal; los manuales locales se abren en una
ventana de documentos sin puente de plugins. No se habilita ningun puerto de
depuracion por defecto. Los logs son locales y no se envian a ningun servidor.

La validacion automatica ejercita el EXE y sus recursos. La aprobacion del
usuario y las pruebas con los dispositivos/plugins de destino se realizan
antes de construir el instalador.

## Referencias de implementacion

- .NET 10 LTS: https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core
- Contenido local y contexto seguro en WebView2:
  https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/working-with-local-content
- Aislamiento del puente:
  https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/security
- Distribucion de WebView2:
  https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/distribution

## Preparación de voces en 0.1.1

`src/Host/NativeSinger.cs` comparte una sesión ONNX Runtime CPU 1.23.2 para las
frases vocales. El puente acepta matrices de características con dimensiones
limitadas y comprueba el SHA-256 del modelo. Los workers siguen calculando las
sílabas y la expresión; el PCM vuelve al renderer existente para su salida.
Si falla esa inferencia, se conserva la ruta WASM probada de compatibilidad.
Esto no sustituye el backend Web Audio de los demás instrumentos.

`web/js/vocal-arc.js` modifica de forma reversible la partitura vocal, conserva
las sílabas y las otras pistas y guarda el modo en el proyecto. Consulta
`PERFORMANCE-Y-CLIMAX.md` para las pruebas y las mediciones de esta entrega.
