# Cómo hacen el reencuadre y qué aportaría Rust

Autor: yordy-dev. Fecha: 4 de diciembre de 2026.

Investigación y demostración previa a implementación. Esta entrega no modifica el motor de Tomixel. Amplía `PROPUESTA_FORMATOS_REENCUADRE.md` y actualiza la evaluación de Rust con fuentes consultadas hoy. No es una revisión Goldfish.

## Conclusión

Rust no es necesario para ofrecer formatos verticales, cámara arriba y seguimiento del cursor. Tampoco basta con migrar la interfaz a Tauri para reducir la carga del video. La prioridad es conservar fuentes independientes, evitar copias y codificaciones innecesarias y separar el trabajo de grabación del de exportación.

Sí podría justificarse un módulo nativo pequeño en Rust para captura, temporización y codificación si una comparación medida demuestra que la ruta actual consume demasiado. La interfaz y el resto de las funciones pueden mantenerse. No hay una medición nueva de ahorro de RAM o CPU de un prototipo Rust: ese prototipo todavía no existe, así que no se prometen porcentajes.

## Lo verificable de cada aplicación

### Screen Studio

Su [guía de formatos](https://screen.studio/guide/aspect-ratio) documenta un recorte que cambia de posición según el cursor cuando se activa Always keep zoomed in. El formato se elige después de grabar. Su [exportación de archivos originales](https://screen.studio/guide/extracting-raw-recording-files) permite extraer cámara, pantalla y micrófono del proyecto: las fuentes existen antes de la composición final.

Su [guía de rendimiento](https://screen.studio/guide/performance-settings) distingue Quality, Performance y Power Saving. Performance puede quitar efectos de la vista previa para mejorar los FPS; el ahorro de energía también puede reducir los FPS de previsualización. Esto demuestra una decisión de producto útil: el editor no tiene que ejecutar siempre todos los efectos con la calidad final.

Las guías consultadas no revelan el código completo de su suavizado ni demuestran que Rust sea responsable de su rendimiento. Proponer una zona de estabilidad, interpolación y límites de borde para Tomixel es nuestra propuesta técnica, no una reproducción de su algoritmo privado.

### Camtasia

[TechSmith](https://www.techsmith.com/camtasia/) documenta pantalla, cámara, micrófono y audio del sistema en pistas separadas, junto con metadatos del cursor. Su [guía TREC/TSCPROJ](https://support.techsmith.com/hc/en-us/articles/203730028-Working-with-Camtasia-Editor-TSCPROJ-and-TREC-Files) distingue material grabado del proyecto de edición.

[SmartFocus](https://www.techsmith.com/camtasia/features/ai-auto-zoom-and-pan/) utiliza movimientos, clics y desplazamientos de una grabación .trec para proponer acercamientos y desplazamientos. El usuario puede ajustar tiempos y encuadres. Esto evita depender únicamente de encontrar visualmente el ratón en un MP4 ya mezclado.

La documentación explica el flujo y el comportamiento, no permite afirmar cuál es todo su algoritmo interno ni atribuirlo a Rust.

### Riverside

Su [glosario](https://support.riverside.com/hc/en-us/articles/5599382543389-Glossary) explica la grabación local y las pistas de alta calidad. Su [guía de Smart layouts](https://support.riverside.com/hc/en-us/articles/5500983027101-Apply-smart-layouts-to-your-video) permite escenas y distribuciones editables. Fit conserva todo el contenido dentro del hueco; Fill rellena recortando. [Esta demostración oficial](https://riverside.com/university-videos/freely-resize-your-shared-slides-and-media) enseña mover y redimensionar pantalla o diapositivas dentro de la distribución.

Smart layouts puede basarse en quién habla. Eso no equivale a que entienda automáticamente qué celda, fórmula o menú de una pantalla importa. Para Tomixel se requiere una lógica de enfoque de contenido distinta. Además, Riverside es un servicio con carga y procesamiento de archivos; no se debe comparar sin más su consumo local con el de una aplicación que exporta todo sin conexión.

## La arquitectura que propondría

1. Capturar una sola fuente de pantalla limpia y una sola fuente de cámara completa, conservando la referencia temporal del audio.
2. Guardar posiciones y clics del cursor con el tiempo del video, normalizados respecto de la fuente. Mantener correctos pausa, cortes, escalado de Windows y coordenadas de monitores.
3. Conservar la composición como instrucciones: distribución, proporción, encuadre, marcos y movimientos. El usuario no administra esas pistas ni archivos manualmente.
4. Mostrar una vista previa escalada al tamaño del reproductor. Si hace falta, ofrecer un modo ligero que conserve geometría y tiempos, reduciendo solo efectos costosos. Debe identificarse para no confundirlo con la calidad exportada.
5. Dibujar el video final una vez al exportar, desde las fuentes originales. Evitar guardar además una tercera composición completa durante toda la grabación si no es necesaria.
6. Permitir seguimiento estable, encuadre fijo o vista general por tramo. Ningún seguidor puede mostrar a la vez, grandes y legibles, dos objetos que no caben en el recorte.

Separar las fuentes no es gratis: agrega almacenamiento, escritura y posiblemente una segunda codificación. La implementación debe comprobar ese coste antes de reemplazar el flujo que hoy funciona.

## Dónde puede ayudar Rust

La [documentación de Rust](https://rust-lang.org/) destaca control de memoria sin recolector de basura y su integración con otros lenguajes. Eso permite construir componentes de procesamiento, pero no hace más pequeños los fotogramas ni elimina el trabajo del codificador.

Con [windows-rs](https://github.com/microsoft/windows-rs) es posible acceder a APIs de Windows desde Rust. [Windows Graphics Capture](https://learn.microsoft.com/en-us/windows/apps/develop/media-authoring-processing/screen-capture) proporciona fotogramas de pantalla o ventana. [Media Foundation](https://learn.microsoft.com/en-us/windows/win32/medfound/hardware-mfts) contempla componentes de codificación y procesamiento por hardware cuando están disponibles. Un módulo diseñado alrededor de estas rutas podría reducir copias, controlar colas y aprovechar la GPU.

Es una posibilidad de arquitectura; ni usar windows-rs ni escribir en Rust garantiza automáticamente una ruta sin copias, un codificador disponible, menor latencia o cero fallos. Los controladores, formatos de píxel y sincronía siguen importando.

| Trabajo | Decisión inicial |
| --- | --- |
| Elegir 9:16 y distribuir cámara/pantalla | Mantenerlo en el editor actual. Rust no es necesario. |
| Calcular un encuadre suave desde coordenadas | Comenzar con lógica local sencilla. Su coste es pequeño frente al video; medir antes de moverla a otro lenguaje. |
| Exportar una composición mediante el FFmpeg ya integrado | Optimizar esa ruta primero. Cambiar el proceso que lo lanza a Rust no acelera automáticamente FFmpeg. |
| Captura nativa y entrega al codificador por hardware | Candidato a prototipo Rust si las medidas muestran un cuello de botella. |
| Sustituir un monitor de ratón externo por un componente nativo | Posible mejora acotada, pero no resuelve por sí sola el consumo de la composición. |
| Reescribir toda la app en Tauri | No lo recomiendo para introducir esta función. Amplía mucho el riesgo y no garantiza ahorro del motor multimedia. |

[Tauri documenta](https://v2.tauri.app/concept/process-model/) que su núcleo Rust no dibuja la interfaz: abre procesos WebView que ejecutan HTML, CSS y JavaScript. Utiliza WebView2 en Windows y no incluye su biblioteca dentro del ejecutable. Esto puede reducir lo que distribuye el instalador; no prueba una reducción concreta de RAM mientras se captura y procesa video. Su [documentación de IPC](https://v2.tauri.app/develop/calling-rust/#accessing-raw-request) también contempla transferencias binarias: pasar grandes imágenes repetidamente por un puente mal diseñado puede introducir nuevas copias y sobrecarga.

## Por qué importa más el recorrido del fotograma

Ejemplo teórico de RGBA sin compresión: 3840×2160×4 bytes son 31,64 MiB por fotograma. Copiar una secuencia así 30 veces por segundo mueve unos 949 MiB/s por copia. No significa que debamos retener un segundo entero en RAM, ni que esa sea la representación real usada por nuestra GPU o el códec. Ilustra por qué copiar varias superficies grandes importa más que calcular unas coordenadas con JavaScript o con Rust.

La prioridad sería usar un número acotado de búferes, no acumular fotogramas antiguos en una cola y evitar convertir, leer desde GPU y volver a subir la misma imagen innecesariamente. La vista previa puede saltar un fotograma obsoleto; la pista guardada debe preservar una cadencia y sincronía correctas.

## Cómo decidir con mediciones

Comparar el flujo actual, una primera versión con fuentes separadas y, solo si hace falta, el prototipo nativo. Usar el mismo equipo, cámara, códec objetivo y configuración; grabaciones de al menos un minuto tras calentamiento, con recorridos repetibles.

Medir memoria privada total y pico, CPU, GPU (incluido Video Encode), FPS efectivos, separación de tiempos entre audio/cámara/pantalla, retraso de vista previa, colas, tamaño en disco y tiempo de exportación. Separar memoria de la interfaz de los búferes y procesos multimedia. Incluir 1080p, 4K si el equipo lo admite, zoom, marcos y cámara; las primeras pruebas sin separación de fondo para no mezclar causas.

Cualquier cambio debe conservar audio, teleprompter protegido, bordes de captura, posición del cursor, pausa/reanudación, cortes y borradores. Si Rust no mejora de forma repetible un cuello de botella sin dañar estos flujos, se descarta ese módulo.

## Muestra visual

Se entrega una simulación diseñada para comparar el original horizontal, un recorte vertical fijo y un seguimiento suave, con cámara 30% arriba y pantalla 70% abajo. Al final se muestra una vista general para enseñar el compromiso entre detalle y contexto. La cámara es una silueta y el documento es ficticio. No es una grabación hecha por la nueva función ni una captura de los productos investigados.

Proyecto editable: `docs/demo-formatos`. Archivo MP4 y validación: consultar `docs/demo-formatos/REVIEW.md` al terminar el render.
