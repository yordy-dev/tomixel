# Ajuste aprobado de subtítulos

Se aplica ub-mode y el contrato de EGM existente. Alcance solicitado: aparición progresiva por palabra, conservando puntuación; edición en el propio video pausado, tanto de lo visible como de la frase completa. Las propuestas de estilo se investigan y se presentan antes de integrarlas.

Los subtítulos nuevos conservarán tiempos de tokens del motor, agrupados en palabras completas. No se deben mostrar sílabas separadas. Las tomas antiguas sin esos tiempos usarán una distribución aproximada, preservando correcciones; no se borran ni se vuelven a transcribir sin permiso. Los cambios de texto redistribuyen únicamente la zona modificada y conservan las palabras anteriores y posteriores.

Al pausar, hacer clic en el texto permite editar lo visible sobre el lienzo. Una acción pequeña «Frase completa» permite ampliar la edición sin cambiar de panel. Enter o salir guarda; Escape cancela. Escribir, seleccionar o borrar no debe activar reproducción ni cortes. En pantalla completa se usa el mismo editor. El MP4 debe tener la misma aparición progresiva que la vista previa.

Validar palabras divididas en tokens, puntuación, silencios, saltos de línea/página, edición parcial y completa, persistencia, teclado y exportación. No se hace una revisión independiente Goldfish.

## Resultado y decisiones técnicas

Implementadas la aparición progresiva y la edición sobre el video. Se quitó la lista de textos del inspector: ahora explica que se debe pausar y pulsar las palabras. Enter guarda, Escape cancela y Frase completa permite reemplazar todo el fragmento. Se conserva el texto posterior cuando se edita solo la parte visible. La caja de edición se limita al interior del lienzo.

Se comprobó un fallo del JSON nativo con VAD: los tiempos de tokens quedaban en la pista con silencios eliminados. [Incidencia del motor](https://github.com/ggml-org/whisper.cpp/issues/4046). Para evitar reconstrucciones aproximadas en tomas nuevas, Silero comprueba la presencia de voz por separado y Whisper alinea sobre la onda original mediante DTW. Se desactiva Flash Attention para esa alineación porque el motor no permite ambas opciones a la vez. El audio del video no se modifica. La muestra de nueve segundos conserva dos segundos de silencio y empieza a mostrar su primera palabra a los 2,26 segundos.

Las tomas anteriores que solo guardaban frases mantienen sus correcciones y usan tiempos aproximados por palabra, indicado en la interfaz. Las palabras añadidas o reemplazadas manualmente se distribuyen dentro de su intervalo original: editar texto no regraba la voz ni garantiza una alineación acústica nueva.

Pruebas: 70/70 generales aprobadas, incluidas cinco específicas de palabras. La prueba integrada con voz española, edición parcial/completa y cancelación, persistencia, fondos, cámara y MP4 con cortes pasó también después del ajuste de posición final: `test-results/captions-editor-1797397512429/results.json`. La decodificación del MP4 mostró 1.581 píxeles de texto al principio y 7.321 al terminar la frase: `progressive-mp4.json` en esa misma carpeta. Esto verifica que el archivo no muestra toda la oración desde el comienzo. No se tomaron capturas. [Cuatro propuestas de estilo y panel personalizado](ESTILOS_SUBTITULOS_PROPUESTA.md).
