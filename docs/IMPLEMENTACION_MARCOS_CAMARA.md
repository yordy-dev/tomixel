# Marcos de cámara implementados

Fecha: 4 de diciembre de 2026.

## Uso

En **Ajustes → Cámara → Marcos**, elige Normal, Fader H, Floating, Liquid Glass, Trazo, Pulso, Bubble o Water Wave. Recorre la fila con sus flechas, arrastrándola o con la barra horizontal. La tarjeta seleccionada queda marcada y la elección se guarda automáticamente.

Las muestras utilizan una silueta fija. El cambio se refleja en la burbuja real y en las nuevas grabaciones, también al exportar a MP4. Los archivos grabados anteriormente conservan su aspecto. En pantalla completa se conserva la cámara rectangular sin marco circular.

## Cambios y motivo

- Registro único de ocho diseños en `shared/camera-frames.ts`; preferencia tipada y validada, con Normal como valor de migración para perfiles anteriores.
- Selector independiente en `src/components/CameraFrames.tsx`, colocado entre Luz y color y Fondo. Tarjetas accesibles, navegación horizontal y prevención de selecciones accidentales al arrastrar.
- Dibujo compartido en `src/services/camera-frame.ts` para las muestras, la burbuja y el compositor del video. Evita que una animación exista solamente en la interfaz.
- Fader H aplica una máscara gradual en una superficie local, preservando la pantalla detrás de la cámara. Bubble y Water Wave mantienen el solape aprobado entre imagen y borde.
- Bubble reutiliza texturas; solo se animan las tarjetas visibles. No se abre otra cámara para mostrar las opciones y no se reinicia la captura al elegir un marco.
- La imagen de reemplazo utiliza los mismos marcos. Se mantienen cámara pequeña/mediana, espejo de vista previa y pantalla completa rectangular.

No se modificó el teleprompter, el procesamiento de audio, los cortes ni los controles de zoom durante esta integración. Se aplicaron los pasos pequeños y verificables de ub-mode y una revisión local de efectos, limpieza de recursos y accesibilidad de React; las herramientas complementarias Crapper, Dryer y Mutator no estaban disponibles en esta sesión.

## Comprobaciones

| Comprobación | Resultado |
| --- | --- |
| `npm run build` | Tipos, interfaz y proceso Electron compilados. Advertencia existente por tamaño del paquete JavaScript; sin error de compilación. |
| `npm test` | 14 pruebas aprobadas, incluida validación de los ocho marcos. |
| `node tests/camera-frame-rendering.mjs` | Ocho centros intactos; cinco marcos animados; esquinas transparentes; Fader H preserva el fondo; Bubble/Water Wave sin huecos en 44 fases y 180 ángulos por fase. |
| `node tests/camera-settings.mjs` | Ocho selecciones visibles en la misma burbuja sin nuevas solicitudes de cámara; persistencia en disco; flechas y arrastre; brillo; imagen; claro/oscuro; pantalla completa y retorno a pequeña. |
| `node tests/camera-frame-recording.mjs` | Grabación real del flujo de la app con cámara sintética uniforme. Water Wave y Bubble conservan el centro y la animación dentro del WebM y del MP4 exportado; cambio durante grabación correcto. |
| `node tests/camera-frame-hardware.mjs` | Cámara real 1920×1080 a 30 FPS: cadencia del archivo aproximadamente 29,12 FPS en Normal, 29,99 en Bubble y 30,02 en Water Wave. Sin caída relevante frente a Normal. |
| `node tests/window-transitions.mjs` | Cuenta regresiva, controlador, zoom y restauración de posición correctos. |
| `node tests/recording-start.mjs` | Primer segundo sin cuenta regresiva en inicio normal, repetido, omisión y contador cero; cancelar no crea una toma. |
| `node tests/audio-playback.mjs` | Voz de prueba audible en vista previa y MP4, con y sin cortes, a −4,3 dB de pico; original intacto. |

En la prueba con cámara real, las medianas del transporte hasta la burbuja fueron 12, 14 y 18 ms respectivamente; máximos 39, 45 y 21 ms. Son tiempos de transporte medidos por la aplicación, no una medición de latencia completa entre lente y monitor. La prueba dura unos nueve segundos y no garantiza el mismo rendimiento en cualquier equipo o con separación de fondo activada.

Evidencias locales: `test-results/camera-frame-rendering.json`, `test-results/camera-frame-recording-1796394126765/results.json` y `test-results/camera-frame-hardware-1796394213588/results.json`. Las pruebas no tomaron capturas de pantalla.

## Alcance de entrega

Código local compilado para probar en Tomixel. Esta tarea no publica en GitHub ni genera un instalador nuevo. La propuesta histórica y las decisiones finales se conservan en `PROPUESTA_MARCOS_CAMARA.md`.
