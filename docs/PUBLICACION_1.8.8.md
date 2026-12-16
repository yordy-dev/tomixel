# Tomixel 1.8.8: subtítulos de Presentación

Fecha: 15 de diciembre de 2026, America/Lima. Código: `1a3756c323ce76c14db5804e2c89fb55b26bd87a`, subido a `main` y etiquetado `v1.8.8`.

Los subtítulos se generan al elegir Horizontal → Presentación y se corrigen desde Subtítulos → Editar texto. Se guardan con la toma, pueden ocultarse y se incluyen en el MP4 siguiendo los cortes. La franja se refleja con la posición de cámara y el título guardado reaparece al ocultarlos. El reconocimiento usa el micrófono auxiliar y conserva la mezcla original del video.

## Entrega verificada

- [Release pública 1.8.8](https://github.com/yordy-dev/tomixel/releases/tag/v1.8.8).
- [Instalador Windows x64](https://github.com/yordy-dev/tomixel/releases/download/v1.8.8/Tomixel.Setup.1.8.8.exe): 133.091.179 bytes; SHA-256 `56be99eab5717d039bfc18ef10380b0ba67317268eaea9670dbfe59ca3edef9d`.
- [Comprobación SHA256](https://github.com/yordy-dev/tomixel/releases/download/v1.8.8/SHA256.txt). Ambos archivos se descargaron públicamente sin autenticación y coincidieron en tamaño y SHA-256. Evidencia local: `test-results/release-1.8.8.json`.
- Instalador extraído, app.asar y 43 archivos nativos verificados: `test-results/installer-1.8.8.json`. La aplicación de ese instalador se abrió en el perfil de pruebas conservado, con versión y renderer actualizados, cámara y micrófono activados: `test-results/open-app-1.8.8.json`. Esto no sobrescribe la instalación personal.

## Comprobaciones

Compilación y 65 pruebas generales aprobadas. Prueba integrada del motor real en español y de edición, título, cámara a ambos lados, fondos claros/oscuros, silencios, cortes, persistencia y MP4: `test-results/captions-editor-1797348437399/results.json`.

Captura empaquetada con micrófono y sistema sintéticos, pausa y silenciamiento: `test-results/vertical-recording-1797348628566/results.json`. El video conserva ambas señales; el audio auxiliar conserva solo el micrófono.

Regresión de los cuatro formatos, geometría, cámaras, fondos, cortes y exportación H.264/AAC: `test-results/presentation-editor-1797348673781/results.json`. Miniaturas y posiciones: `test-results/design-miniatures-1797348790396/results.json`. No se tomaron capturas de pantalla.

## Límites

La primera vez se descarga un modelo local de aproximadamente 191 MB. La generación usa CPU y memoria y puede tardar más que la duración del video: una muestra de unos cinco segundos necesitó aproximadamente 14,4 segundos con dos hilos en este equipo. Los nombres y términos técnicos pueden requerir corrección; la edición y su inclusión en el MP4 fueron comprobadas. Las tomas antiguas usan audio mezclado y lo indican. En esta versión se reconoce español.

Se usaron ub-mode y el contrato aprobado de EGM para ejecutar la propuesta, sin revisión independiente Goldfish. Dryer no detectó duplicados; Crapper aportó complejidad sin cobertura instrumentada. Mutator no terminó por un bloqueo de limpieza en Windows, por lo que no se presenta como aprobado. [Contrato y evidencia completa](IMPLEMENTACION_SUBTITULOS_PRESENTACION.md).
