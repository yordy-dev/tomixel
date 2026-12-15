# Subtítulos automáticos en Presentación horizontal

Fecha: 2026-12-15. Propuesta aprobada por el usuario para implementación el 2026-12-15; sin revisión independiente Goldfish.

## Comportamiento propuesto

Al seleccionar Horizontal → Presentación, generar los subtítulos automáticamente si todavía no existen. Mostrar «Generando subtítulos…» con progreso real cuando el motor lo permita, sin bloquear la reproducción. Si ya se generaron, reutilizarlos; cambiar de diseño no repite el trabajo. Ocultarlos y editar el texto deben ser acciones sencillas dentro del inspector actual.

Procesar después de terminar la toma, en un proceso separado con recursos limitados. Si comienza otra grabación, pausar o detener ese trabajo auxiliar. Esta decisión busca reducir competencia de recursos, pero no garantiza consumo nulo ni permite prometer tiempos sin medirlos en el equipo.

## Espacio y aspecto

La plantilla actual reserva aproximadamente el 20 % inferior del lienzo para cámara y texto. Colocar los subtítulos junto a la cámara, centrados en el espacio disponible, con márgenes que también contemplen borde y sombra. Al cambiar la cámara de lado, reflejar la zona del texto.

Punto de partida para 1920×1080: Segoe UI seminegrita, 40–44 px, máximo dos líneas, espaciado suficiente y frases divididas por sentido. Escalar con la salida y medir el texto con la fuente realmente cargada; si no cabe, repartir el fragmento en el tiempo antes de reducir la letra. Contraste adaptado al fondo y sombra ligera. Entrada/salida breve, sin saltos de posición ni animaciones por palabra.

El título opcional existente ocupa hoy la misma franja. Decisión aprobada: mientras se muestran subtítulos, usar esa zona para ellos y conservar el título guardado para cuando se oculten. Así no se reduce la pantalla ni se superpone texto.

## Audio y reconocimiento

La grabación principal actual mezcla micrófono y audio del sistema (`src/services/recorder.ts`); las fuentes auxiliares existentes son solo de video (`src/services/reframe-capture.ts`). Para subtitular solo la voz del usuario, hace falta conservar una pista auxiliar del micrófono con el mismo reloj, pausas y silenciamientos. No cambiar la mezcla ni el procesamiento de voz actuales. Esa pista y los datos de subtítulos se guardan con el borrador y se eliminan al descartar la toma.

Primera opción a evaluar: whisper.cpp con un modelo multilingüe local. Probar precisión en español y rendimiento antes de elegir el modelo definitivo. Requiere distribuir el motor y disponer del modelo, con descarga inicial visible y validada; después puede funcionar sin enviar el audio a un servicio externo. Los modelos consumen CPU y memoria durante la generación; no es una función de costo cero.

Usar detección de voz para reducir transcripciones en silencios. Ningún motor garantiza cero errores: permitir corregir palabras, conservar cambios y reintentar. Una toma sin voz muestra un estado claro, sin subtítulos inventados. Las tomas antiguas con audio mezclado necesitan una limitación explícita: el motor puede transcribir también las voces del sistema.

## Sincronización, guardado y fallos

Guardar texto y tiempos sobre el reloj original de la grabación. Los cortes deben remapear esos tiempos igual que el audio y el video; evitar desfasajes acumulativos y no volver a reconocer toda la toma por cambiar un fondo. La misma tipografía, zonas, saltos y tiempos deben aparecer en vista previa y MP4.

Un fallo de descarga, falta de audio o transcripción no bloquea la grabación ni su reproducción. Si se exporta antes de terminar, ofrecer esperar o exportar sin subtítulos de forma explícita, conservando la toma. Evitar procesos duplicados y borrar modelos solo por una decisión separada; no eliminar un modelo compartido al borrar una grabación.

La implementación y su evidencia se documentan en [el contrato de implementación](IMPLEMENTACION_SUBTITULOS_PRESENTACION.md). La tipografía definitiva es Noto Sans seminegrita, distribuida bajo OFL para usar la misma fuente en vista previa y exportación. El motor elegido es whisper.cpp CPU con el modelo multilingüe small q5_1 y detección de voz Silero.

## Fuentes

- [whisper.cpp: plataformas, modelos, memoria y ejecución local](https://github.com/ggml-org/whisper.cpp).
- [whisper.cpp: salida por segmentos y marcas temporales](https://github.com/ggml-org/whisper.cpp/blob/master/examples/cli/cli.cpp).
- [Clipchamp: generación automática y corrección de texto](https://support.microsoft.com/en-us/clipchamp/how-to-use-autocaptions-in-clipchamp). Referencia de interacción; su servicio utiliza Azure y no determina la arquitectura propuesta para Tomixel.
