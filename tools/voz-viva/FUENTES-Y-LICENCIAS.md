# Fuentes y atribución

## Audio incluido

Las muestras se derivaron de **VocalSet: A Singing Voice Dataset**, por **Julia Wilkins, Prem Seetharaman, Alison Wahl y Bryan Pardo**, versión 1.2, DOI **10.5281/zenodo.1442513**. Se usaron tomas anónimas de vocales cantadas y ejercicios, obtenidas del archivo VocalSet11.zip listado en el registro. Cada muestra registra su archivo de origen y el inicio del recorte en assets/voices/index.json. Los nombres del laboratorio son alias de las voces anónimas.

Se seleccionaron, recortaron, filtraron, reescalaron y normalizaron las tomas. Los WAV de salida rearticulan esas grabaciones mediante edición de duración, afinación y mezcla. Los créditos se incluyen en el laboratorio, en el índice y en el campo ICMT del WAV. Al redistribuir las muestras o audio derivado, conserva la atribución, el enlace a la licencia y la indicación de modificación. La licencia permite reutilización y adaptación comercial con atribución. [Registro oficial de VocalSet](https://zenodo.org/records/1442513) · [Creative Commons BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.es)

«La luna me mira» usa curvas de afinación e intensidad medidas en tomas cantadas de VocalSet. Las curvas se suavizaron y ajustaron a la duración de cada sílaba. El campo `performance` de `assets/voices/pronunciacion-es.json` registra los segmentos utilizados. El WAV acredita VocalSet y la fuente de la dicción en español.

## Proyectos y herramientas investigados

La dicción de las líneas en español se generó con los perfiles ef_dora, em_alex y em_santa de **Kokoro-82M v1.0** de hexgrad. Se alinearon las sílabas y se midieron el tono y los pulsos vocales para reconstruir cada parte con su melodía y ritmo. El laboratorio distribuye las tomas preparadas y conserva el crédito en los WAV que las usan. Para reconstruirlas, **tools/build-pronunciation.py** usa NumPy, SciPy, ONNX Runtime y los archivos de la publicación model-files-v1.1 de Kokoro ONNX. [Kokoro-82M y su licencia Apache 2.0](https://huggingface.co/hexgrad/Kokoro-82M) · [Publicación de Kokoro ONNX](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.1)

| Fuente | Qué aporta |
| --- | --- |
| [VocalSet Vowel Voicebanks en GitHub](https://github.com/mblackman/vocalset-vowel-voicebanks) | Referencia para seleccionar y extraer vocales estables. Voz Viva construye su propio banco de múltiples notas, dinámicas y técnicas desde VocalSet. |
| [OpenVPI DiffSinger en GitHub](https://github.com/openvpi/DiffSinger) | Posible backend para canto con fonemas, melodía y contornos de expresión. El repositorio de código declara Apache 2.0. |
| [Soporte de DiffSinger en OpenUtau](https://github.com/openutau/OpenUtau/wiki/DiffSinger-support) | Referencia para separar la partitura, el fonemizador y las curvas de afinación/expresión de un banco cantado. |
| [Vocoderes publicados por OpenVPI](https://github.com/openvpi/vocoders/releases) | Los pesos listados con términos CC BY-NC-SA no se incorporaron. Para integrar canto con letra conviene comprobar por separado datos de entrenamiento, voz y pesos. |
| [WORLD en GitHub](https://github.com/mmorise/World) | Referencia para el análisis y manipulación independiente del tono y timbre. Voz Viva usa su propio procesamiento de muestras. |
| [Web Audio API en MDN](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API) | Referencia de AudioBuffer y reproducción. El motor también puede generar WAV sin navegador. |

El paquete incluye código propio, muestras derivadas de VocalSet y frases originales de prueba. El audio y su atribución se pueden rastrear independientemente del código.


## Letras cantadas en inglés (ScoreDAW, diciembre de 2026)

Las 100 letras de `docs/English-Lyrics-100.md` son composiciones originales creadas
para ScoreDAW. Cada plantilla incluye estrofa, coro, segunda estrofa y puente.
Se distribuyen con la licencia del código de ScoreDAW. Las letras y los recursos
de dicción son independientes de los WAV de VocalSet existentes.

El banco inglés utiliza los perfiles de Kokoro-82M indicados a continuación.
No son la misma identidad vocal que los cantantes anónimos de VocalSet: los
alias de ScoreDAW seleccionan estos perfiles cuando se cantan palabras inglesas.

| Alias / ID de ScoreDAW | Perfil inglés de Kokoro |
|---|---|
| `f01` | `af_heart` |
| `f02` | `af_bella` |
| `f05` | `af_nicole` |
| `f08` | `af_sarah` |
| `m01` | `am_michael` |
| `m02` | `am_adam` |
| `m08` | `am_fenrir` |
| `m11` | `am_echo` |

Se prepararon 1.122 palabras por perfil, con consonantes, núcleos vocálicos,
marcas de pulsos y curvas de tono. El motor reconstruye las sílabas a la altura
y duración de las notas; no utiliza la síntesis de voz del navegador.
Los sonidos se generaron con [Kokoro-82M de hexgrad](https://huggingface.co/hexgrad/Kokoro-82M),
publicado bajo [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0).
La preparación offline usa ONNX Runtime y eSpeak NG para la transcripción.
El modelo generador de dicción Kokoro no se necesita durante la reproducción.
La interpretación neuronal inglesa utiliza el vocoder separado descrito más abajo.

Para palabras personalizadas, se incluye una copia del
[CMU Pronouncing Dictionary](https://github.com/cmusphinx/cmudict) y su licencia
íntegra en `assets/voices/CMUDICT-LICENSE.txt`. Las palabras del diccionario que no
están en el banco natural se aproximan concatenando fonemas: no se garantiza la
misma inteligibilidad o naturalidad. Nombres o grafías desconocidas requieren
corrección. La afinación medida y la ausencia de errores no equivalen a una
evaluación perceptiva ni a una grabación de un cantante humano interpretando la obra.


## Letras cantadas en inglés (ScoreDAW, diciembre de 2026)

Las 100 letras de `docs/English-Lyrics-100.md` son composiciones originales creadas
para ScoreDAW. Cada plantilla incluye estrofa, coro, segunda estrofa y puente.
Se distribuyen con la licencia del código de ScoreDAW. Las letras y los recursos
de dicción son independientes de los WAV de VocalSet existentes.

El banco inglés utiliza los perfiles de Kokoro-82M indicados a continuación.
No son la misma identidad vocal que los cantantes anónimos de VocalSet: los
alias de ScoreDAW seleccionan estos perfiles cuando se cantan palabras inglesas.

| Alias / ID de ScoreDAW | Perfil inglés de Kokoro |
|---|---|
| `f01` | `af_heart` |
| `f02` | `af_bella` |
| `f05` | `af_nicole` |
| `f08` | `af_sarah` |
| `m01` | `am_michael` |
| `m02` | `am_adam` |
| `m08` | `am_fenrir` |
| `m11` | `am_echo` |

Se prepararon 1.122 palabras por perfil, con consonantes, núcleos vocálicos,
marcas de pulsos y curvas de tono. El motor reconstruye las sílabas a la altura
y duración de las notas; no utiliza la síntesis de voz del navegador.
Los sonidos se generaron con [Kokoro-82M de hexgrad](https://huggingface.co/hexgrad/Kokoro-82M),
publicado bajo [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0).
La preparación offline usa ONNX Runtime y eSpeak NG para la transcripción.
El modelo generador de dicción Kokoro no se necesita durante la reproducción.
La interpretación neuronal inglesa utiliza el vocoder separado descrito más abajo.

Para palabras personalizadas, se incluye una copia del
[CMU Pronouncing Dictionary](https://github.com/cmusphinx/cmudict) y su licencia
íntegra en `assets/voices/CMUDICT-LICENSE.txt`. Las palabras del diccionario que no
están en el banco natural se aproximan concatenando fonemas: no se garantiza la
misma inteligibilidad o naturalidad. Nombres o grafías desconocidas requieren
corrección. La afinación medida y la ausencia de errores no equivalen a una
evaluación perceptiva ni a una grabación de un cantante humano interpretando la obra.


## Interpretación inglesa aprobada: vocoder neuronal (11 diciembre 2026)

Solo las letras inglesas de voces solistas usan el nuevo backend `src/neural.mjs`.
Los fonemas y consonantes proceden de los ocho perfiles ingleses anteriores.
La melodía procede de la partitura y las curvas suaves de tono e intensidad se
midieron en VocalSet: reescaladas en tiempo, centradas sobre cada nota y suavizadas.
No se mezcla voz hablada ni se utiliza la identidad vocal o el modelo acústico de
Chiaki. Los coros y las vocales sin letra conservan su motor anterior.

- Vocoder separado **NSF-HiFiGAN de Chiaki.C**, versión `2026.12.1`, licencia
  **Apache-2.0**. Fuente: <https://huggingface.co/chiakic/chiaki-diffsinger>,
  archivo `Chiaki/dsvocoder/chiaki_vocoder_2026.12.1.onnx` del paquete oficial.
  SHA-256: `3880a7bf207da0f02b1f33c5db790f00e62a1cf15789d80298a3652e1fed71eb`.
  Se conserva sin modificar, dividido en paquetes para carga local.
  Licencia, NOTICE y configuración originales están en `neural-runtime/VOCODER-*`.
- **ONNX Runtime Web 1.23.2**, Microsoft, **MIT**. Runtime WASM incluido para
  funcionamiento sin servicios remotos; licencia y avisos de terceros en
  `neural-runtime/LICENSE` y `ThirdPartyNotices.txt`. Fuente:
  <https://github.com/microsoft/onnxruntime/tree/v1.23.2>.
- **VocalSet**, Julia Wilkins, Prem Seetharaman, Alison Wahl y Bryan Pardo,
  **CC BY 4.0**. Sus grabaciones conservan las atribuciones del banco original.
  Los paquetes `assets/voices/neural/expression` registran la toma fuente de cada
  curva. Esta transformación no convierte la salida en una grabación humana nueva.

`assets/voices/neural/features` contiene espectros log-mel cuantizados, regiones
voceadas y alineación, derivados de la dicción Kokoro Apache-2.0; no sustituye los
originales. `build/build-neural-bank.py` reproduce su preparación. El navegador
ejecuta un único flujo melódico a 44.1 kHz, con una cantidad de expresión ajustable
y persistente. Las palabras fuera de las 100 letras usan la aproximación fonética
CMU documentada arriba.
