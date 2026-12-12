# ScoreDAW Windows 0.1.1 — rendimiento y arco vocal

11 de diciembre de 2026. Ejecutable de pruebas para Windows 11 x64.

## Lo que cambió

El retraso más grande estaba en la preparación neuronal de las voces con letra.
Ahora todas las frases comparten una sesión ONNX Runtime CPU en el host Windows,
en vez de cargar un modelo por worker. La inferencia usa un máximo de cuatro
hilos y una cola limitada; el cálculo de la letra, los fonemas y la expresión
sigue en el motor vocal existente. Se conserva el renderer WASM de compatibilidad.

Los bancos de guitarra, piano y viento utilizados por la canción se preparan
en segundo plano. Las cargas compartidas evitan decodificar de nuevo un banco
ya disponible. Se conservaron las muestras y las funciones de los instrumentos.
Los datos binarios del vocoder/WASM se leen directamente en Windows; también
se conservan los paquetes codificados para la ruta de compatibilidad.
WebView2 conserva su caché entre arranques; la invalida al cambiar la versión.

El modelo vocal es el mismo, comprobado por SHA-256:

`3880a7bf207da0f02b1f33c5db790f00e62a1cf15789d80298a3652e1fed71eb`

## Medición en esta PC

Canción Pop, semilla 731, voz realista predeterminada y perfiles de prueba
independientes. Tiempo desde pulsar Play hasta que el transporte empieza:

| Caso | 0.1.0 | 0.1.1 |
| --- | ---: | ---: |
| Primer Play con voz | 20,166 ms | 8,149 ms |
| Play repetido inmediatamente | 11,966 ms | 17 ms |

La primera espera bajó aproximadamente un 60 %. En la versión anterior el primer
Play alcanzaba el límite de espera de 20 segundos y la voz aún se estaba
preparando; por eso también retrasaba el siguiente intento. En la nueva medición
la preparación vocal inicial terminó en 8,021 ms. Los bancos de guitarra y piano
de esa medición tardaron aproximadamente entre 160 y 447 ms.

Estas cifras describen preparación y transporte en esta máquina. No son una
medición de latencia de la interfaz de audio, MIDI o micrófono, ni garantizan
el mismo resultado en otros equipos. Un banco nuevo y una frase nueva todavía
necesitan carga/cálculo; no se anuncia reproducción instantánea en frío.

Evidencias: `tests/performance/baseline-Pop.json`, `final-Pop.json` y
`ready-Instruments.json`; el script reproducible es `tests/profile.cjs`.

## Arco dinámico y clímax vocal

La interpretación puede crecer desde una estrofa contenida hasta una nota más
alta y sostenida, y después recuperar la calma. El clímax suele funcionar en el
último coro; no tiene que coincidir con el puente. Si la estructura no tiene
coros, se busca el puente o la última sección cantada.

En el generador de canciones, junto a la voz realista y la letra, aparece
**Vocal arc**. Para una canción existente: selecciona **Lead Vocal** y abre
**Inspector → Sound Slot → Vocal arc**.

| Opción | Comportamiento |
| --- | --- |
| Original interpretation | Conserva/restaura la melodía previa al arco |
| Natural build and release | Estrofa suave, crecimiento, clímax sostenido y salida tranquila |
| Dramatic climax | Mayor contraste, punto más alto y nota sostenida más larga |

**Go to climax** lleva el marcador al punto destacado para escucharlo con el
arreglo. Las modificaciones se ven y se editan en la partitura. Ctrl+Z deshace
la operación. El modo, las notas y la letra se guardan en el proyecto; MIDI y
MusicXML mantienen las notas resultantes y MusicXML conserva la letra.

Las canciones nuevas con voz realista y letra usan Natural por defecto. Un
proyecto anterior conserva su interpretación hasta elegir otro modo. Se
mantienen las sílabas y los demás instrumentos. Regenerar una sola sección
conserva el contenido y la navegación al clímax fuera de esa sección.

El cambio modifica altura, duración, intensidad y un matiz de presencia vocal.
El vibrato adicional es pequeño, rápido y aparece al final de la nota larga.
No se añadió otra voz ni una capa hablada. Un grito/desgarro de garganta
convincente requiere una técnica o modelo vocal específico y validación por
escucha; no se presenta esta modificación como ese resultado ya conseguido.

## Escuchar y validar

Abre `examples/vocal-arc/index.html`. Hay tres muestras de la misma voz y letra:
Original, Natural y Dramatic. Cada muestra contiene estrofa → clímax → calma,
con pausas cortas entre fragmentos. Son extractos del motor real del programa,
sin acompañamiento, para comparar la voz. No se igualó el volumen de cada
fragmento por separado. Los números de audio verifican señal válida; no
demuestran naturalidad humana ni sustituyen tu escucha.

Las 15 pruebas generales del EXE pasaron después del cambio. Las pruebas del
arco cubrieron ocho voces en cuatro estilos, un solo clímax, rangos de voz,
sílabas, ausencia de solapamiento, original reversible, deshacer, edición manual,
guardado y regeneración parcial. También se forzó un fallo de inferencia nativa
y el renderer WASM produjo audio válido.


Las pruebas de grabación utilizaron una señal simulada. El rendimiento depende del equipo y de la interfaz de audio.
