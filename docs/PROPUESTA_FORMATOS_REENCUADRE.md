# Formatos y reencuadre para Tomixel

Autor: yordy-dev. Fecha: 4 de diciembre de 2026.

Estado: investigación y propuesta para conversar. No se modificó el funcionamiento de la app. No se ejecutó una revisión Goldfish; esta es la fase de exploración de EGM Brainstorm.

## Alcance vigente: solo vertical

La última indicación del usuario limita esta primera etapa a **vertical 9:16, cámara arriba y pantalla abajo**, con **30/70 como reparto inicial**. Se muestra **35/65 como alternativa de comparación**, no como afirmación de que sea más habitual ni como obligación de añadirla. Las demás proporciones y distribuciones quedan fuera de esta etapa y solo se reconsiderarán después de validar funcionamiento y rendimiento.

La propuesta visual integra un botón Formato junto a Guardar borrador y Descargar MP4 del editor. El panel indica Vertical 9:16 directamente, sin un selector con una sola opción. Dentro se elige el reparto y, por separado, el encuadre de pantalla: Fijo, Seguir o Mostrar todo. La cámara permanece arriba. La vista previa responde a la selección y permite reproducir un ejemplo o mover su tiempo.

Esta decisión sustituye el alcance amplio del selector descrito más abajo. Los apartados de otros formatos se conservan como historial de ideas, no como trabajo aprobado para ahora. La implementación de la función todavía no se inicia en esta entrega.

## Refinamiento pendiente: seleccionar tramos en una fila de encuadre

Después de probar las marcas puntuales, el usuario indica que siguen siendo difíciles de manejar. La alternativa propuesta es reutilizar el gesto de selección del editor en dos filas sincronizadas y con nombre visible: Video y Encuadre. Esta propuesta aún no se implementa ni sustituye una aprobación del usuario.

En Video, arrastrar conserva la selección para recortar que ya existe. En Encuadre, arrastrar selecciona un intervalo y muestra junto a él las opciones Fijo, Seguir y Mostrar todo. Elegir una aplica el comportamiento solo al intervalo; al terminar, continúa el encuadre que correspondía después. La selección indica inicio y fin, y el bloque resultante muestra el nombre del modo. Sus extremos ajustan la duración; pulsar su centro abre las opciones. Arrastrar el cuerpo selecciona tiempo; desplazar un bloque completo no se introduce en esta primera propuesta para evitar gestos ambiguos.

Ejemplo: arrastrar en Encuadre desde 00:10 hasta 00:18 y elegir Seguir. El seguimiento funciona únicamente durante esos ocho segundos. Los límites actúan como puntos temporales automáticos, sin exigir que el usuario construya keyframes manualmente. No se corta el video ni se cambia el audio.

Una nueva selección que coincida con encuadres existentes reemplaza únicamente su intervalo; conserva los comportamientos de antes y después. La acción debe poder deshacerse. Toda la grabación empieza con un encuadre base, de modo que siempre hay un comportamiento definido. El coste de la propuesta es una fila adicional; su nombre, las etiquetas de los bloques y sus extremos deben distinguirla de los recortes sin depender solamente del color. No se añaden controles permanentes para activar herramientas.

### Muestra interactiva para probar los tramos

Se creó una nueva propuesta interactiva con las dos filas. Arrastrar en Encuadre, en cualquier dirección, selecciona un intervalo y abre Fijo, Seguir y Mostrar todo. Elegir una opción modifica solo ese intervalo y muestra el resultado. Una selección superpuesta divide los tramos anteriores únicamente donde corresponde. Los extremos permiten ajustar la duración; Precisar tiempos ofrece una alternativa por segundos. Deshacer recupera el estado anterior. Quitar un tramo personalizado devuelve ese intervalo al encuadre base, sin introducir capas ocultas.

**Activación:** en esta primera etapa la fila Encuadre y el reparto de cámara/pantalla se muestran exclusivamente en Vertical 9:16. El selector también permite volver al horizontal original existente; allí se ocultan esas opciones y se muestra la pantalla completa. Volver a vertical recupera los tramos y el reparto elegidos. Esto no elimina ni altera la función habitual de zoom del horizontal. Extender los encuadres por tramos al horizontal sería otra decisión posterior.

La fila Video demuestra la selección temporal para distinguir los gestos; no ejecuta recortes reales en la muestra. Guardar borrador y Descargar MP4 también permanecen como referencias visuales. La grabación y los contenidos del ejemplo son simulados. No se implementó esta función en la app real.

**Validación:** se probaron selección normal e inversa, sustitución parcial de intervalos, ajuste de extremos, eliminación, deshacer y edición por segundos, incluida la pérdida de foco sin duplicar cambios. Se comprobaron la vista previa y el paso entre encuadres al reproducir, la separación entre filas, las proporciones, la conservación al cambiar horizontal/vertical y la restauración del estado. Panel y vista previa caben sin superposición en 1024, 736, 680 y 320 píxeles en ambos formatos; el dibujo responde al modo oscuro. No se tomaron capturas ni se tocó el código funcional de la aplicación.

## Propuesta anterior: cambios de encuadre dentro del mismo video

La propuesta visual ampliada conserva la barra superior y el panel Formato aprobados. Dentro de Encuadre de pantalla se añade una sola elección de alcance, antes de los tres modos:

- **Todo el video:** el modo elegido se aplica a la grabación completa. Sustituye los cambios de encuadre existentes y permite recuperarlos con Deshacer.
- **Desde aquí:** el modo elegido empieza en la posición actual y continúa hasta la siguiente marca o el final. La vista previa cambia inmediatamente.

La línea de tiempo conserva un video continuo. Unas marcas pequeñas indican únicamente los cambios de encuadre, no cortes. Debajo aparecen su tiempo y nombre: pulsar una lleva a ese instante; arrastrar su marca mueve el comienzo; × la quita y prolonga el modo anterior. Deshacer revierte esas acciones. El modo inicial no necesita un botón para eliminarlo.

Ejemplo de la muestra de veinte segundos: **00:00 Mostrar todo → 00:08 Fijo → 00:15 Seguir**. La cámara permanece arriba durante toda la explicación. Si el usuario busca 00:12 y elige Desde aquí → Mostrar todo, el nuevo modo se mantiene hasta 00:15, donde vuelve el seguimiento que ya estaba definido. No se divide ni se repite la grabación.

El reparto 30/70 o 35/65 sigue siendo global; las marcas solo cambian el encuadre de pantalla. La muestra incluye transiciones breves al reproducir, sin añadir controles de animación. Su contenido y seguimiento son simulados: no prueban todavía la captura, el rendimiento ni la exportación de la aplicación real. Tampoco incorporan aún un selector manual de la zona fija.

**Comprobación de esta propuesta:** se verificaron las respuestas de la vista previa, el alcance global/local, inserción, eliminación, arrastre y deshacer de marcas, el cambio de modo durante reproducción, la restauración del estado y los límites del final del video. Se revisó mediante geometría del navegador que panel y controles caben sin superponerse en 1024, 736, 680 y 320 píxeles; también se comprobó el dibujo en claro y oscuro. No se tomaron capturas ni se modificó el funcionamiento de la app.

## La idea, expresada con precisión

Grabar una explicación horizontal con normalidad y obtener después una versión vertical. La cámara ocupa, por ejemplo, el 30% superior y la pantalla el 70% inferior. La pantalla muestra de forma legible la zona que se está explicando, acompaña la acción sin sacudidas y puede recuperar una vista general cuando hace falta contexto. El 30/70 describe el reparto de altura, no la proporción ni la calidad del contenido.

Esto combina tres decisiones distintas: formato del video (16:9, 9:16), composición de cámara/pantalla y movimiento del encuadre dentro de la pantalla original. Un selector de porcentajes resuelve solamente la segunda.

## Lo comprobado en el código actual

- `src/services/recorder.ts` crea un `Compositor` con pantalla y cámara y entrega su pista de video a un solo `MediaRecorder`.
- `src/services/compositor.ts` dibuja la pantalla, aplica el zoom y el cursor y después añade la cámara. El archivo principal recibe esa composición ya unida.
- `shared/types.ts` guarda nombre, archivo, duración, tamaño y cortes de la grabación. No define pistas independientes de pantalla/cámara ni un historial temporal del cursor para reconstruir otro formato después.
- El cursor se consulta durante la grabación y se usa en vivo. No encontré persistencia de sus posiciones asociadas a los tiempos del video.
- `src/screens/SourcePicker.tsx` permite seleccionar un área antes de grabar. Ese recorte limita el material conservado: después no se puede desplazar el encuadre hacia contenido que quedó fuera.

Por tanto, podemos producir un recorte vertical de los videos actuales, pero no reconstruir una pantalla limpia detrás de la cámara ni recuperar el rostro rectangular completo a partir de una burbuja circular ya incrustada. Tampoco podemos prometer seguimiento exacto del cursor de un video antiguo sin sus datos temporales. Detectarlo visualmente sería otra función, menos fiable.

No reproduje el antiguo fallo de los formatos 25/75 o 30/70: esa función no está en el estado actual inspeccionado. Las causas siguientes explican el síntoma y guían el diseño; no son una atribución demostrada al código antiguo.

## Por qué aparece solo un trozo

Un ejemplo calculado, sin márgenes: salida 1080×1920, cámara arriba al 30% (576 píxeles de alto) y pantalla abajo al 70% (1344 píxeles).

Una pantalla original 1920×1080 no tiene la forma de ese hueco:

- **Rellenar:** si usamos toda la altura del hueco sin deformar la imagen, solo caben aproximadamente 868 de los 1920 píxeles de ancho originales: el 45%. El resto queda fuera en ese instante. El encuadre puede recorrerlo, pero no mostrarlo todo simultáneamente.
- **Mostrar todo:** al reducir el ancho original a 1080, la pantalla queda de unos 608 píxeles de alto. Sobran unos 736 píxeles dentro del hueco de pantalla. Se conserva todo, aunque el texto puede resultar pequeño en un teléfono.
- **Estirar:** llena el hueco deformando la pantalla. No lo propongo.

Exportar ese recorte a 4K no recrea el detalle ausente del original. Grabar con más resolución da margen real; ampliar una captura pequeña sigue siendo una ampliación.

## Qué encontré fuera

| Referencia | Lo documentado | Qué tomar para Tomixel |
| --- | --- | --- |
| [Screen Studio: Aspect ratio](https://screen.studio/guide/aspect-ratio) | Cambia la proporción tras grabar. La opción Always keep zoomed in recorta al formato elegido y usa el cursor para desplazar la región visible. La página incluye dos ejemplos de una hoja de cálculo en vertical. | Es la referencia más directa para el efecto solicitado. Separar el formato del movimiento de encuadre. |
| [Screen Studio: archivos originales](https://screen.studio/guide/extracting-raw-recording-files) | Permite extraer las grabaciones originales de cámara, micrófono y pantalla del proyecto. | Conservar los originales necesarios para recomponer, en lugar de recortar el video final ya mezclado. |
| [Camtasia: auto zoom y pan](https://www.techsmith.com/camtasia/features/ai-auto-zoom-and-pan/) | SmartFocus utiliza grabaciones .trec con movimientos del cursor, desplazamientos y clics para sugerir acercamientos y desplazamientos; permite revisarlos y ajustarlos. | Usar acciones con sus tiempos y permitir corregir el resultado automático. No asumir que el cursor señala siempre lo importante. |
| [Riverside: Smart layouts](https://support.riverside.com/hc/en-us/articles/5500983027101-Apply-smart-layouts-to-your-video) | Ofrece escenas, distintas distribuciones, frecuencia de cambio y la elección entre Fill (recortar) y Fit (mostrar todo). Sus decisiones automáticas pueden editarse. | Distinguir explícitamente “Mostrar todo” de “Seguir la acción” y mantener corrección manual sencilla. |
| [Riverside: demostración de redimensionado](https://riverside.com/university-videos/freely-resize-your-shared-slides-and-media) | Su demostración de noviembre de 2026 explica mover/redimensionar pantalla o diapositivas dentro de una distribución, usando Fit o Fill. | La vista previa debe mostrar lo que realmente se exportará, antes de aceptar el cambio. |

También encontré una [consulta de Camtasia casi idéntica](https://www.reddit.com/r/CamtasiaStudio/comments/1fsdq8t/how_can_do_smartfocus_to_mouse_cursor/): grabar horizontal y exportar vertical siguiendo el ratón. El autor relata que la automatización no le produce el movimiento esperado. Es una experiencia individual, no una medición del producto. Otra [conversación de creadores](https://www.reddit.com/r/ContentCreators/comments/1xgi4of/pc_recorded_video_aspect_ratio_on_socials/) muestra el conflicto entre conservar toda la imagen y poder leerla en el móvil. Estas opiniones ayudan a definir controles, no demuestran que una opción sirva para todos.

Para ver referencias visuales conviene empezar por los ejemplos de la guía de Screen Studio y la demostración oficial de Riverside. La investigación revisó páginas, explicaciones y transcripciones disponibles; no supone una inspección fotograma por fotograma de cada video enlazado.

## Propuesta de experiencia de uso

### Selector integrado en el editor (refinamiento del 4 de diciembre)

La nueva petición amplía la elección de formatos y distribuciones. Se propone un botón **Formato** en la barra actual, junto a Guardar borrador y Descargar MP4. Abre un único panel anclado al botón; no otra ventana ni un editor separado.

El panel distingue tres decisiones:

1. **Forma del video:** Horizontal 16:9, Vertical 9:16, Cuadrado 1:1 y Vertical 4:5 como opciones iniciales propuestas. La lista podrá ampliarse. 30/70 no es una forma del video, sino un reparto entre cámara y pantalla.
2. **Diseño:** miniaturas sencillas de distribuciones compatibles con la forma elegida. En vertical: cámara arriba, cámara abajo, cámara flotante o solo pantalla. En horizontal: cámara al lado, cámara flotante o solo pantalla como inicio. El reparto aparece solo cuando el diseño divide el espacio; se ajusta mediante la separación en la vista previa y muestra los porcentajes resultantes. No se crea una lista interminable de formatos por cada combinación 20/80, 30/70, 40/60.
3. **Pantalla:** Fijo, Seguir la explicación o Mostrar todo. Este comportamiento es independiente de la forma y del reparto. Permite reutilizar el mismo seguimiento en distintas distribuciones sin mezclar nombres ni obligar a repetir la grabación.

Las opciones se despliegan dentro del mismo panel al elegir la forma; se evita una cadena de submenús que requiera mantener el ratón encima. La vista previa principal muestra inmediatamente el resultado sobre el mismo instante de reproducción. Cambiar estos ajustes no mueve el tiempo del video ni modifica los cortes.

En un reparto dividido, arrastrar la separación permite obtener otros porcentajes sin añadir botones nuevos. El encuadre de cámara y el de pantalla se ajustan por separado para evitar que el rostro quede recortado al cambiar de diseño. Si no existe cámara grabada, no se ofrecen distribuciones que requieran esa fuente.

Guardar borrador conserva las opciones de formato del proyecto. El botón actual Descargar MP4 usa la composición que muestra la vista previa; una indicación de la proporción seleccionada ayuda a confirmar la salida. El original se mantiene disponible. Se guardan las últimas elecciones compatibles por proporción para evitar reconstruir el diseño al volver a ella.

Esto sigue siendo una propuesta pendiente de aprobación e implementación. Las proporciones, las miniaturas y el reparto deben reutilizar el editor y sus controles; no introducir una pantalla de configuración ajena al flujo actual.

### Recorrido base

1. Grabar horizontal como ahora. Para las nuevas grabaciones que deban admitir recomposición, conservar pantalla limpia, cámara completa y datos del cursor sincronizados. El usuario no necesita gestionar esas pistas.
2. En el editor, elegir **Formato → Vertical**. El horizontal original se mantiene disponible.
3. Elegir una composición sencilla: **Cámara arriba + pantalla abajo**, con 30/70 como punto de partida, no como obligación. Ajustar el encuadre de cámara independientemente del de pantalla.
4. Elegir cómo mostrar la pantalla: **Seguir la acción**, **Mostrar todo** o **Fijar encuadre**. Evitar añadir diez porcentajes y controles de animación al primer nivel.
5. Ver el resultado inmediatamente al reproducir o mover la línea de tiempo. Arrastrar el encuadre para corregir un momento; elegir mostrar todo cuando se necesita comparar zonas alejadas.
6. Exportar con el mismo encuadre y los mismos tiempos vistos en el editor. El cambio de formato no altera el original ni obliga a regrabar.

“Seguir la acción” es una propuesta propia, no la afirmación de que esas aplicaciones usan el mismo algoritmo: mantener una zona central de estabilidad; ignorar movimientos mínimos; acompañar un desplazamiento significativo con aceleración y frenado suaves; limitarse a los bordes de la pantalla; conservar un margen alrededor del objetivo. Nunca garantizar que permanecerá todo centrado y visible a la vez cuando los elementos no caben.

Los clics y la posición del cursor darían un punto de partida local sin un servicio de IA. Reconocer selección de texto, menús o el objeto arrastrado con precisión entre cualquier aplicación requiere más información; no queda resuelto solo por saber dónde está el puntero. Primero debe existir una corrección manual clara.

## Ejemplo de uso

Explicas una fórmula a la izquierda y después pulsas Exportar a la derecha. En vertical, tu cámara permanece arriba y no persigue al ratón. Abajo, el encuadre acompaña primero la fórmula y luego se desplaza suavemente al botón. Si necesitas mostrar la fórmula y un gráfico alejados a la vez, cambias ese tramo a vista general: se verá más pequeño, pero conservará la relación entre ambos. Si escribes y apartas el ratón, puedes fijar el encuadre sobre el texto para que la imagen no lo abandone.

## Situaciones que debemos cubrir

| Situación | Riesgo | Respuesta propuesta |
| --- | --- | --- |
| Ratón inquieto mientras hablas | El video parece perseguir cada temblor. | Zona de estabilidad y desplazamientos limitados. |
| Clic en un menú de una esquina | Se corta el menú que abre hacia dentro. | Margen alrededor del punto y corrección del encuadre. Entender automáticamente el menú completo sería una mejora posterior. |
| Escribir y dejar el ratón lejos | Seguimiento sobre una zona equivocada. | Fijar el encuadre durante ese tramo. |
| Arrastrar entre extremos | El objeto sale del recorte o el seguimiento llega tarde. | Seguir el gesto sin salirse de la fuente; permitir vista general en arrastres que abarcan demasiado. |
| Comparar dos columnas separadas | Ningún recorte estrecho muestra ambas con texto grande. | Mostrar todo o seleccionar manualmente una zona que incluya ambas; aceptar el menor tamaño. |
| Cursor sobre menú flotante o fuera de la fuente | El encuadre abandona la explicación. | Ignorar puntos externos y controles propios; conservar el último objetivo válido. |
| Monitor con escalado o coordenadas negativas | Desfase entre cursor y contenido. | Convertir posiciones al espacio de la fuente grabada y comprobar bordes y escalado. |
| Zoom existente más adaptación vertical | Doble recorte o pérdida adicional de detalle. | Calcular un solo encuadre final desde el original limpio, evitando ampliar una imagen ya ampliada. |
| Pausa, reanudación y cortes | Cursor o cámara dejan de coincidir. | Una misma referencia de tiempo y los mismos cortes para todas las fuentes. |
| Pantalla completa de cámara o cambios de marco | Aparece una burbuja duplicada o se hereda un recorte circular. | Guardar la cámara completa y aplicar la composición y el estilo al renderizar. |
| Borrador eliminado o cierre inesperado | Archivos auxiliares abandonados o faltantes. | Proyecto y fuentes con el mismo ciclo de guardado, descarte y recuperación. |
| Equipo modesto | Codificar fuentes extra vuelve a introducir retraso. | Medir primero una captura con pistas nativas y exportación posterior; evitar duplicar lienzos grandes y codificadores sin comprobar su coste. |
| Video antiguo con cámara incrustada | No hay información limpia para reconstruir. | Ofrecer solo las transformaciones posibles y explicar el límite; no simular recuperación inexistente. |

## Orden prudente si se aprueba

Primero demostrar que se pueden conservar las fuentes necesarias sin empeorar audio, sincronía, resolución o FPS. Después hacer la composición vertical con encuadre manual y vista previa fiel. Finalmente añadir seguimiento del cursor y suavizado, probándolo en fórmulas, páginas, menús, arrastres y bordes. La distribución 30/70 por sí sola es sencilla; lograr el resultado que describes requiere ese conjunto.

La elección pendiente para la conversación es qué debe hacer el encuadre por defecto cuando la explicación requiere dos zonas alejadas: mantener detalle y cambiar de zona, o recuperar una vista general. Mi recomendación inicial es seguimiento estable con posibilidad de fijar o mostrar todo por tramo, sin prometer una detección automática infalible.

Se preparó una comparación ilustrativa interactiva de recorte fijo, seguimiento y pantalla completa, con cámara arriba al 30%. Se verificaron los cambios de vista y el ajuste a 736 y 320 píxeles sin errores de JavaScript ni desbordamiento horizontal. Es una explicación geométrica con un documento ficticio, no una grabación real ni la implementación del futuro seguimiento.
