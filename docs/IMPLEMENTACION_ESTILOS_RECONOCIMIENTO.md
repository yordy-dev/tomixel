# Reconocimiento y estilos aprobados

El usuario aprobó implementar los cuatro estilos propuestos (Clásico, Acento, Etiqueta y Una palabra) más Personalizar en Subtítulos. Se aplica ub-mode y el contrato de EGM existente, sin revisión independiente. Se quitan Español · Procesado en tu equipo, Cambios guardados, la instrucción de pausar y el botón Frase completa.

El editor sobre el video abre la oración completa, permitiendo seleccionar y modificar cualquier palabra con el mouse. Los estilos se guardan por toma, se ven al cambiar y se incluyen en el MP4. El panel de Personalizar se integra al inspector, con tamaño, peso, color, acento, contorno, sombra y fondo con opacidad; permite restablecer.

Se comparará el reconocimiento actual con un modelo multilingüe más preciso sobre el mismo audio. No se promete reconocimiento infalible ni consumo gratuito. No se cambia la mezcla de voz ni el teleprompter ni las geometrías de los diseños.

## Implementación

Whisper large-v3-turbo q5_0 sustituye al modelo small. Se mantiene el idioma español, CPU con dos hilos, detector Silero separado y DTW sobre la onda original para conservar silencios. Se añade únicamente el nombre propio Tomixel como vocabulario, sin incluir el guion en el prompt. El modelo está fijado por revisión y SHA-256 en `shared/speech-assets.ts`.

La muestra de voz española generada con Microsoft Sabina, con dos segundos de silencio inicial, pasó de confundir Tomixel a reconocer la oración de referencia. El proceso nuevo necesitó aproximadamente 61 segundos para nueve segundos de audio, frente a unos 19 del anterior; no es una garantía de exactitud con la voz del usuario. La descarga inicial es de 574 MB y la inferencia utiliza más memoria.

Los estilos son datos validados en el formato de cada toma. La personalización conserva el comportamiento del estilo de partida y permite cambiarlo explícitamente. Noto Sans regular, seminegrita y negrita se distribuyen bajo OFL; se usa el mismo peso en Canvas y ASS. El MP4 incluye colores, resaltado, contorno, sombra y fondo mediante texto y formas vectoriales, sin cajas negras accidentales.

Se eliminó el botón Frase completa y el código de edición parcial asociado. El clic en el video pausado abre el texto completo. Los mensajes de éxito y la instrucción solicitados se retiraron de la interfaz. Se conserva la información de errores y el progreso del trabajo.

Volver a reconocer genera un resultado nuevo sin borrar el anterior antes de terminar. Usa revisiones para no sobrescribir cambios y conserva el texto en caso de fallo. Si se guarda una corrección durante el reconocimiento, se cancela el trabajo pendiente.

## Evidencia

- 75 pruebas generales aprobadas, incluidas validación de estilos, contraste al reducir a cero la opacidad, persistencia y reintentos con conservación del texto anterior.
- `test-results/captions-editor-1797399083059/results.json`: motor real, edición completa/cancelación, silencio, fondos, cámaras, persistencia y exportación con cortes.
- `test-results/caption-styles-editor-1797399197448/results.json`: cuatro estilos y panel personalizado, colores en MP4, fondo, tamaño y peso, guardado y reapertura. No se tomaron capturas de pantalla.
- Instalador 1.8.9 extraído y verificado: `test-results/installer-1.8.9.json`, app.asar y 43 archivos del motor coincidentes con la compilación.
- Reconocimiento y edición en la app empaquetada: `test-results/captions-editor-1797399573123/results.json`, aprobados.
- Estilos en la app empaquetada: `test-results/caption-styles-editor-1797399705243/results.json`, aprobados los cuatro estilos y Personalizar, incluida exportación con pesos 400, 600 y 700 y reapertura del formato guardado.
- Dryer no detectó candidatos duplicados en los cambios (`test-results/styles-dryer.log`). La primera invocación usó Python sin las dependencias del analizador; se repitió correctamente con su entorno instalado. No se afirma una prueba de mutación ni una revisión Goldfish.
- Release y descarga pública verificadas; app abierta mediante arranque normal: [publicación 1.8.9](PUBLICACION_1.8.9.md).
