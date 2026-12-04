# Opciones gratuitas de voz natural para el reel de Tomixel

Consulta: 7 de noviembre de 2026. No se instaló software ni se generaron nuevas muestras en esta búsqueda.

## Primera opción: Kokoro mediante kokoro-onnx

Repositorio: https://github.com/thewh1teagle/kokoro-onnx
Modelo original: https://github.com/hexgrad/kokoro

Motor MIT y modelo Apache 2.0. Inferencia local con CPU o GPU. El README indica aproximadamente 300 MB de modelo, u 80 MB cuantizado, además de dependencias y voces. Las voces españolas oficiales son ef_dora, em_alex y em_santa. Propongo generar muestras con Dora y Alex para comparar con las voces de Windows; la naturalidad y la pronunciación de Tomixel requieren escuchar el resultado, no se garantizan por el nombre del modelo.

Lista oficial: https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md

## Alternativa: Chatterbox Multilingual

https://github.com/resemble-ai/chatterbox

Código MIT; modelo multilingüe con español y controles de expresividad. El README enlaza un modelo específico para español latinoamericano. El mismo README avisa que es investigación retirada y sin mantenimiento desde agosto de 2026. Por ello se propone como alternativa, no como primera instalación para este reel.

## Próximo paso propuesto

Preparar un entorno aislado, descargar modelo y dependencias de Kokoro y generar dos muestras cortas con el texto de Tomixel. Comparar pronunciación, pausas y naturalidad antes de incorporar una voz al MP4. Ejecutarlo localmente evita tarifas por uso de una API; utiliza recursos del equipo.
