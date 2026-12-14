# Tomixel 1.8.5: tamaño de cámara conservado

Publicado el 2026-12-14. Código compilado y etiquetado: `76e700a2b870c102d970a6e258dd0c81d5d93d7b`.

- [Descargar instalador Windows x64](https://github.com/yordy-dev/tomixel/releases/download/v1.8.5/Tomixel.Setup.1.8.5.exe).
- [Release 1.8.5](https://github.com/yordy-dev/tomixel/releases/tag/v1.8.5).
- [Checksum SHA-256](https://github.com/yordy-dev/tomixel/releases/download/v1.8.5/SHA256.txt).

## Problema y solución

La imagen del usuario mostraba una cámara excesiva para la opción pequeña. Igualar Esencial y Ambiente con Esquina en 1.8.4 no resolvía el origen: los tres diseños imponían una proporción fija y las fuentes no guardaban el tamaño elegido al grabar.

Ahora cada toma nueva guarda su tamaño inicial y la proporción del contenedor de cámara respecto del monitor, usando dimensiones DIP para evitar confundir escalado de Windows con píxeles del video. El compositor original utiliza esa proporción; Esencial, Ambiente y Esquina la comparten en la vista previa, las máscaras y el MP4. Los marcos conservan sus propios márgenes interiores.

Una toma existente no cambia al seleccionar después otro tamaño en Ajustes. Para fuentes antiguas que carecen del dato se utiliza un pequeño estable de 200/1080 del alto. No se intenta adivinar su tamaño original a partir de los ajustes actuales.

Las miniaturas aprobadas, otros diseños y formatos mantienen su geometría. No se cambiaron el procesamiento de audio, el zoom, el teleprompter ni los cortes.

## Comprobaciones

- Compilación y 52 pruebas generales aprobadas, incluyendo tamaños pequeño/mediano/grande, distintas resoluciones, validación, normalización y persistencia al guardar/reabrir.
- Herramientas ub-mode sobre el modelo de tamaño: sin duplicados candidatos; complejidad máxima 7 sin medición de cobertura; 20/20 mutaciones ejecutadas y detectadas por las pruebas.
- Captura desde el ejecutable extraído del instalador, con pantalla, cámara y audio sintéticos: inicio, pausa, reanudación, ocultar cámara, detener, metadatos y exportación vertical. Tamaño inicial pequeño guardado como 200/900; el original conserva esa escala con el margen interior del marco Normal. Cambiar después a grande no altera los metadatos existentes. Audio original Opus audible y exportación AAC; pistas alineadas con diferencias inferiores a 0,2 segundos. Evidencia: `test-results/vertical-recording-1797228395269/results.json`.
- Miniaturas verificadas desde la app empaquetada en cuatro esquinas y con inspector estrecho/ancho, sin capturas: `test-results/design-miniatures-1797228436030/results.json`.
- Exportaciones reales de Esencial, Ambiente y Esquina desde la app empaquetada: los tres miden 116 px de cámara en lienzos de vista previa de 928 px y 240 px en MP4 de 1920 px, correspondientes a la proporción inicial 200/900. Verificados píxeles, máscaras, H.264/AAC, audio sintético audible y cortes. Evidencia: `test-results/presentation-editor-1797228456951/results.json`.
- Compatibilidad antigua sin metadatos comprobada con tres MP4: diámetro de 200 px sobre salida 1920×1080. Evidencia: `test-results/presentation-editor-1797228037271/results.json`.
- Instalador y ejecutable extraído identificados como 1.8.5. El ASAR extraído coincide con el paquete compilado: `393e805600abbb158b096303bc2a4596c3347d686d4f5de4a60c01384756d89c`.
- Instalador de 126135225 bytes; SHA-256 `b148b98889fe63f6b5f46a516b1e2fc44b497e9dec71e8f1f4cdf56cf3c8b0f2`. Se comprobaron tamaño/digest de los archivos subidos y ambas descargas públicas completas sin autenticación. Evidencia: `test-results/release-1.8.5.json`, `publicVerified: true`.
- Tomixel 1.8.5 quedó abierto y visible desde el ejecutable extraído, conservando el perfil anterior. Vista de video y panel preparados, sin desbordamiento vertical del editor. Evidencia: `test-results/open-app-1.8.5.json`. No se ejecutó el asistente sobre la instalación personal; para actualizarla, cerrar Tomixel y ejecutar el instalador descargado.

## Límites

Pantalla completa amplía proporcionalmente todo el video; no convierte pequeño en mediano o grande. Los cambios de tamaño realizados durante una toma conservan su comportamiento en el original; estos tres diseños usan el tamaño inicial guardado, sin crear una nueva línea de tiempo de tamaños.

Los MP4 anteriores no se reescriben: deben exportarse otra vez para aplicar la corrección. El original de una grabación antigua ya contiene sus píxeles y no se modifica. Las pruebas de imagen utilizaron medios sintéticos; no se grabó la cámara o pantalla personal ni se tomaron capturas. Las propuestas históricas sin seguimiento, perfiles y evidencias locales no se publicaron.
