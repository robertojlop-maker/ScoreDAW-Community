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
