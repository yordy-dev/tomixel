# Subtítulos en los formatos y ubicación sobre el video

## Alcance

Horizontal, Vertical, Retrato y Cuadrado reutilizan la transcripción de la toma y los cuatro estilos existentes, además del panel Personalizar. Original conserva la grabación original.

Al pausar, arrastrar las palabras mueve el bloque completo; hacer clic permite corregir la frase en el video. La posición se guarda por formato. Restablecer ubicación recupera el lugar inicial. La edición de palabras conserva su funcionamiento y la barra de reproducción mantiene prioridad sobre el área del subtítulo.

## Implementación

- El tamaño, los saltos de línea y el área de texto se calculan según la proporción real del formato. Presentación conserva su ubicación inicial aprobada.
- Las ubicaciones se guardan como centros relativos de la imagen; se validan al leer el formato y el bloque completo se mantiene dentro del video.
- Durante el arrastre solo cambia la vista previa. Al soltar se guarda una única posición. Escape o cancelar el gesto conserva la ubicación anterior.
- Canvas y MP4 usan la misma geometría. La exportación utiliza la altura real del formato, en lugar de asumir siempre 16:9.
- Mover el bloque reutiliza las medidas del texto y las capas de la composición. No inicia otro reconocimiento ni modifica audio, zoom o teleprompter.

## Registro de trabajo

1. Se añadieron pruebas del dominio para los cuatro formatos, límites, persistencia y coordenadas MP4; fallaron con la implementación anterior.
2. Se generalizaron la geometría y la validación. Pasaron las pruebas nuevas y las existentes.
3. Se añadieron el arrastre, cancelación y restauración de ubicación.
4. La prueba de interfaz detectó que el editor podía montarse antes que el canvas; ahora ambos se activan juntos.
5. Se dejó el texto inicial de los formatos nuevos por encima de los controles del reproductor. Presentación mantiene su ubicación aprobada.

## Validación

- `npm run build`: aprobado.
- `npm test`: 79 pruebas aprobadas.
- `node tests/caption-formats-drag.mjs`: aprobado en los cuatro formatos. Comprueba estilos disponibles, arrastre sin abrir edición, edición por clic, cancelación, posiciones independientes, reapertura, restauración y cuatro exportaciones MP4. La posición del fondo del subtítulo en el MP4 coincide con la vista previa dentro de la tolerancia de compresión.
- `node tests/caption-seek-label.mjs`: aprobado. Adelantar en pausa y durante reproducción, pantalla completa, edición deliberada y fondo Etiqueta ajustado a las palabras visibles.

Evidencia local: `test-results/caption-formats-drag-1797428172234/results.json` y `test-results/caption-seek-label-1797428246534/results.json`.

Las pruebas no toman capturas de la pantalla ni usan la cámara o el micrófono del usuario; emplean videos y subtítulos de prueba. No se volvió a evaluar la precisión del reconocimiento de voz, cuyo motor no cambió.

Herramientas complementarias de ub-mode: crapper, dryer y mutator no están disponibles como herramientas ni comandos en esta sesión. Se utiliza compilación, pruebas del dominio e integración real de Electron.
