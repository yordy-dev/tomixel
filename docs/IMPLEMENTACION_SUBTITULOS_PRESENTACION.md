# Subtítulos de Presentación: contrato aprobado

Fecha: 2026-12-15. Base: fad73c9 / Tomixel 1.8.7. Autorización: el usuario aprobó la propuesta y pidió implementarla, incluyendo el uso de la franja del título. Se aplica ub-mode; esta es ejecución de la propuesta aprobada, sin simular una revisión Goldfish.

- [x] Modelo validado, motor nativo CPU de whisper.cpp y fuente redistribuible. Preparación reproducible del motor; descarga inicial visible del modelo, validada por SHA-256. Reconocimiento local después de grabar.
- [x] Copia auxiliar de micrófono, con pausas y silenciamientos, independiente de la mezcla de audio existente. Guardar con la toma y borrar al descartarla.
- [x] Subtítulos persistentes y editables por toma; activar automáticamente en Presentación, ocultar y reintentar, estados de descarga/proceso/silencio/fallo, sin bloquear reproducción ni duplicar trabajos. Interrumpir al grabar o eliminar la toma.
- [x] Franja inferior junto a la cámara, dos líneas como máximo, fuente proporcional de 44 px a 1080p, contraste y transición breve. Mantener título guardado y mostrarlo al ocultar subtítulos. Conservar todos los diseños y geometrías aprobados.
- [x] Una línea temporal original para subtítulos, pausas y cortes. Mismos textos, saltos y zonas en vista previa y MP4. Exportación explícita cuando el reconocimiento aún no terminó.
- [x] Validar dominio, persistencia/limpieza, micrófono separado, motor real con voz y silencio, edición, posiciones/fondos, cortes, exportación, fallos y cancelación. Probar empaquetado y dejar la app lista; publicar actualización con verificación de descarga cuando esté completa.

No se promete reconocimiento infalible ni tiempo de procesamiento sin medir. Las tomas antiguas solo tienen audio mezclado: se advertirá al usuario. No se cambiarán la voz, cámara, teleprompter, zoom ni otros formatos.

## Implementación y evidencia

- Preparación: `scripts/prepare-subtitles.mjs` fija whisper.cpp b5907, verifica el archivo nativo y distribuye su licencia. Modelo small q5_1 multilingüe y Silero VAD con tamaño y SHA-256 fijados en `shared/speech-assets.ts`. Fuente Noto Sans seminegrita bajo OFL.
- Captura: una salida auxiliar del micrófono ya procesado alimenta un MediaRecorder de audio; la mezcla original sigue intacta. Se guarda bajo `.captions/<id>/` con la toma. Los procesos auxiliares terminan al grabar, salir o eliminarla; los datos propios se limpian al descartarla.
- Persistencia: documento validado con revisión y guardado atómico; cola de edición, auto guardado y verificación antes de exportar. Audio y tiempos originales se conservan; el filtro ASS se aplica antes de los cortes.
- Interfaz: acordeón Subtítulos integrado en el inspector actual. Mostrar/ocultar, progreso, edición, eliminación de fragmentos, navegación al tiempo y recuperación de errores. No se añade otro panel flotante.
- Dominio y fallos: 65/65 pruebas de `npm test`, incluidas descargas incorrectas/interrumpidas, silencio, falta de audio, revisión concurrente, limpieza, trabajos duplicados, cambio rápido de toma y cancelación al grabar.
- Motor real: voz española de prueba generada con Microsoft Sabina; aproximadamente cinco segundos de voz necesitaron unos 14,4 segundos de reconocimiento con dos hilos en este equipo. Un tono sin voz devolvió una transcripción vacía. Estas cifras no garantizan velocidad ni exactitud para otros equipos o voces.
- Aplicación empaquetada 1.8.8: `test-results/captions-editor-1797348437399/results.json`. Reconocimiento automático, silencio inicial, corrección persistente, título conservado, fondos claros/oscuros, cámara izquierda/derecha, cortes y MP4 H.264/AAC con texto incrustado; reapertura y eliminación completa verificadas sin capturas.
- Captura empaquetada: `test-results/vertical-recording-1797348628566/results.json`. El video contiene micrófono y sistema; la pista auxiliar conserva micrófono y silencio al desactivarlo. La fuente de prueba conserva referencias explícitas a sus AudioContexts para no perder el tono simulado por recolección de basura.
- Instalador extraído: versión 1.8.8 y app.asar verificados, junto con 43 archivos del motor nativo. La ejecución empaquetada se prueba en perfiles aislados; no equivale a sobrescribir la instalación personal de Windows.
- Calidad complementaria: Dryer no encontró candidatos duplicados; Crapper informó complejidad sin cobertura instrumentada, por lo que no se afirma una puntuación CRAP validada. Mutator no terminó por un bloqueo de archivos de Windows al limpiar su worker; no se cuenta como prueba aprobada.
- Regresión empaquetada: `test-results/presentation-editor-1797348673781/results.json` y `test-results/design-miniatures-1797348790396/results.json`, aprobadas. Release, instalador, descarga pública y app abierta verificados: [entrega 1.8.8](PUBLICACION_1.8.8.md).

## Límites prácticos

El modelo requiere una descarga inicial de aproximadamente 191 MB y consume CPU y memoria mientras procesa. No se sube audio para reconocerlo. Nombres propios y términos técnicos pueden necesitar corrección: la muestra confundió «Tomixel», y el flujo de edición corrigió ese texto antes de exportar. Las tomas antiguas utilizan audio mezclado y lo advierten. El reconocimiento se limita a español en esta versión.
