# Historial de cambios

## 1.8.13

- El menú flotante conserva su altura y reduce el ancho aproximadamente 1 cm, tanto en la vista normal como en la de zoom.
- Los controles del menú flotante ya no cambian a naranja al pasar el mouse ni al abrir Más opciones.
- Cámara y Micrófono mantienen el color de sus títulos al pasar el mouse. Iniciar grabación muestra un monitor con indicador de grabación en lugar de un punto aislado.

## 1.8.12

- El menú de inicio usa los colores de Ajustes y muestra siempre minimizar y cerrar. El botón de grabación se identifica con un punto sólido.
- Cámara y Micrófono despliegan los dispositivos en su propia fila. El menú adapta su altura a la selección.
- En Seleccionar área puedes ajustar las cuatro esquinas, mover el recorte o borrarlo haciendo clic fuera.
- El editor mantiene el video en su sitio al exportar. Se mejoraron la respuesta al adelantar y cambiar de formato, la búsqueda en Biblioteca y los controles de posición de subtítulos.

## 1.8.11

- Subtítulos automáticos en Horizontal, Vertical, Retrato y Cuadrado, con los cuatro estilos y Personalizar.
- Arrastrar el texto sobre el video pausado cambia su ubicación; un clic sigue permitiendo editar la frase.
- Posiciones independientes por formato, restauración y exportación MP4 con la misma geometría de la vista previa.

## 1.8.10

- La barra de reproducción tiene prioridad sobre la edición del subtítulo. El clic para editar se limita al texto visible y distingue un clic de un arrastre.
- El fondo de Etiqueta acompaña las palabras reveladas, sin sombrear la oración futura ni reservar una segunda fila vacía. Mismos márgenes y geometría en vista previa y MP4.

## 1.8.9

- Reconocimiento local con Whisper large-v3-turbo cuantizado, alineación por palabra sobre el audio original y vocabulario de Tomixel. Requiere un modelo de unos 574 MB y más tiempo de procesamiento.
- Cuatro estilos de subtítulos: Clásico, Acento, Etiqueta y Una palabra. Personalizar permite ajustar tamaño, grosor, colores, aparición, contorno, sombra y fondo con opacidad. Se guardan por toma y se exportan en MP4.
- La edición se realiza directamente en el video pausado; se retiraron Frase completa y los textos informativos solicitados.
- Volver a reconocer rehace una transcripción guardada; un fallo conserva la anterior. Guardar una corrección interrumpe el reconocimiento pendiente para evitar que la sobrescriba.

## 1.8.8 - 2026-12-15

- Subtítulos automáticos locales en español al elegir Presentación horizontal, con corrección de texto, ocultación, guardado por toma y exportación sincronizada con los cortes.
- Voz auxiliar independiente del audio del sistema; pausas y silenciamiento conservados, con limpieza al descartar la grabación.
- Descarga inicial del modelo con progreso y checksum. El reconocimiento se detiene al iniciar una grabación y no bloquea los otros diseños si falla.
- Franja inferior adaptada a la posición de cámara, dos líneas, tipografía proporcional y título original conservado al ocultar subtítulos.

## 1.8.7 - 2026-12-14

- Rectángulo de pantalla de Esquina ligeramente mayor, de 78 % a 80 % en ambos ejes, sin deformar la imagen ni cambiar la cámara aprobada.

## 1.8.6 - 2026-12-14

- Esquina recupera un tamaño propio de plantilla, intermedio: 24 % del alto del video, manteniendo posición y distribución.
- Esencial y Ambiente conservan el tamaño inicial de cámara guardado con cada toma. Miniaturas y otros formatos sin cambios.

## 1.8.5 - 2026-12-14

- Cada toma conserva el tamaño inicial de cámara y su proporción nativa de pantalla, de forma independiente de los ajustes posteriores.
- Esencial, Ambiente y Esquina respetan ese tamaño en la vista previa y el MP4. Las tomas antiguas sin ese dato usan un tamaño pequeño estable.
- La burbuja del video original usa la geometría nativa en lugar de porcentajes fijos para pequeño, mediano y grande.
- Las miniaturas y los otros diseños mantienen su aspecto aprobado. Sin cambios en audio, zoom o teleprompter.

## 1.8.4 - 2026-12-13

- Cámara real de Esencial y Ambiente con el mismo diámetro de Esquina en la vista previa y el MP4, conservando los márgenes de la esquina elegida.
- Las miniaturas mantienen el aspecto aprobado y ahora usan directamente la misma geometría del video.
- No cambia la grabación original, la webcam flotante ni el resto de diseños y formatos.

## 1.8.3 - 2026-12-13

- Miniaturas de Esencial, Ambiente y Esquina con el mismo diámetro de cámara, tomando Esquina como referencia y manteniendo sus anclajes originales.
- La corrección solo afecta al catálogo de diseños; se mantienen la cámara y la composición del video.
- Incluye todos los cambios aprobados del editor publicados en 1.8.2.

## 1.8.2 - 2026-12-13

- Editor final ampliado con inspector de Formato integrado, selector visual y diseños más legibles.
- Video, línea temporal, cortes y Encuadre comparten la altura disponible sin desplazamiento vertical general en los tamaños comprobados. Formato conserva su desplazamiento interno.
- Nombre editable, Guardar borrador, Descargar MP4 y Más opciones ordenados en la cabecera.
- Barra de reproducción integrada entre los controles y pantalla completa; datos en las esquinas y controles con desvanecido suave.
- Nitidez automática en los cuatro formatos; se retiran opciones y textos de salida redundantes, sin cambiar los diseños ni proporciones aprobados.
- Miniaturas de cámara de Esencial y Ambiente circulares como Esquina, sin alterar posiciones, tamaños ni el video final.
- Se conservan audio, grabación, zoom, cámara, teleprompter, cortes, borradores y preferencias existentes.

## 1.8.1 - 2026-12-11

### Mejorado

- Inicio de tamaño intermedio (360×480) con cuatro accesos y controles más cómodos.
- Ajustes reorganizados en Grabación, Cámara, Audio, Teleprompter, Atajos y General; marcos más visibles y detalles técnicos desplegables.
- Vista previa adaptada a la densidad de pantalla en Horizontal, Vertical, Retrato y Cuadrado, también en pantalla completa.
- Escalado de mayor calidad en MP4 y opción Conservar detalle de pantalla, independiente por formato, con dimensiones visibles antes de descargar.

### Corregido

- Inicio y controles de grabación parten de arriba a la derecha; la cámara, abajo a la izquierda, con margen visual.
- Ajustes, selector y otras vistas grandes conservan su propia ubicación y no sobrescriben la de Inicio al cerrarse hacia la bandeja.
- Los arrastres manuales se recuerdan entre grabaciones y reinicios; los reajustes automáticos no alteran esa preferencia.
- La cámara conserva su esquina al cambiar tamaño o volver de pantalla completa, y recuerda su monitor.
- Las ventanas se adaptan al monitor disponible y su escala sin perder la ubicación elegida.

### Compatibilidad

- Se restablecen una sola vez las posiciones antiguas para aplicar las ubicaciones acordadas. Los demás ajustes y grabaciones se conservan.
- Conservar detalle puede aumentar resolución, tiempo de exportación y tamaño del archivo. Apagado respeta la resolución elegida; los borradores existentes siguen válidos.
- Se mantienen los diseños, repartos, audio, cortes, zoom y teleprompter.

## 1.8.0 - 2026-12-05

### Añadido

- Catálogo horizontal 16:9: Esencial, Estudio, Ambiente, Ventanas, Esquina y Presentación.
- Vertical 9:16 con repartos 30/70, 40/60 y 50/50; Retrato 4:5 con 40/60 y Cuadrado 1:1 con 50/50.
- Fondos con doce gradientes y personalización de dos colores y dirección, guardados por diseño.
- Encuadres Fijo, Seguir y Mostrar todo por tramos, con ajustes independientes para cada formato.
- Marcos de cámara, confirmación de salida integrada y controles de reproducción que se ocultan durante la visualización.

### Corregido

- Se recupera el nivel de la voz sin amplificar el silencio ni recortar audio sano.
- El primer fotograma conserva la posición elegida de la cámara.
- El teleprompter mantiene su visibilidad y se cierra al detener; permite recorrer el guion con la rueda.
- Las escrituras rápidas de cortes y formatos se serializan para conservar la última edición.
- El panel Formato permanece dentro de ventanas estrechas y admite temas claro y oscuro.

### Compatibilidad

- Las tomas nuevas iniciadas con cámara conservan pantalla y cámara independientes para recomponer el video. Las antiguas siguen disponibles en Original.
- Original conserva el zoom y los marcos grabados; los diseños nuevos usan las fuentes limpias. Los cortes y el audio se conservan al exportar.

## 1.7.24 - 2026-11-01

### Mejorado

- El editor usa una vista MP4 indexada con los FPS reales y una forma de onda generada sin cargar el video completo en memoria.
- La línea de tiempo admite hasta 100 tramos, guarda cada cambio de inmediato y permite cancelar una exportación con progreso visible.
- La exportación respeta orientación horizontal o vertical, valida espacio disponible y conserva el original si se cancela o falla.
- Los atajos predeterminados evitan combinaciones comunes de navegadores; pueden quedar sin asignar o usar una o dos teclas modificadoras.
- Detener mediante el atajo de grabación exige una segunda pulsación para evitar terminar una toma por accidente.
- La caché del editor se limpia al iniciar y también puede limpiarse manualmente desde Ajustes.
- Ayuda muestra la versión instalada, los textos inferiores son más legibles y “reducir movimiento” de Windows se respeta en toda la interfaz.

### Corregido

- La aplicación deja de quedar bloqueada en “Preparando dispositivos” cuando Windows no responde al abrir una cámara o micrófono.
- Los índices de biblioteca o ajustes dañados conservan una copia de respaldo y se reconstruyen con valores seguros.
- Eliminar desde la biblioteca mueve el video a la Papelera de Windows y restaura el estado si la operación falla.
- La vista del editor recibe correctamente su URL, FPS y forma de onda mediante IPC.
- Los nombres reservados de Windows y los títulos terminados en punto o espacio ya no rompen la exportación.
- Los atajos antiguos sin personalizar se migran; los atajos personalizados del usuario se conservan.
- El mensaje de privacidad aclara que el tiempo depende del equipo y del disco, no de un límite impuesto por Tomixel.
- Una eliminación interrumpida se recupera al iniciar y reemplazar un MP4 existente conserva el archivo anterior hasta completar el nuevo.

### Verificado

- Hardware real, cámara, micrófono, audio del sistema, selección de ventana y de área, zoom, overlays, teleprompter y tutorial.
- Editor, capturas al portapapeles, recuperación, biblioteca, Papelera, exportación MP4, reinicio y persistencia.

## 1.7.23 - 2026-10-28

### Corregido

- Se serializó la transición entre Electron y React para evitar que la cuenta regresiva o el controlador aparezcan primero con dimensiones incorrectas.
- La cuenta regresiva ocupa el monitor desde su primer fotograma, sin bordes vacíos ni saltos visibles.
- El controlador cambia entre su vista normal y la vista de zoom sin mezclar dimensiones.
- Al regresar a 100 %, el controlador recupera exactamente su tamaño y posición anteriores.
- Reiniciar una grabación mantiene ocultos los estados transitorios.
- Los movimientos tardíos generados por `setBounds` ya no se guardan como movimientos del usuario.

### Verificado

- Tutorial inicial con un perfil nuevo.
- Grabación, reproducción y exportación MP4 sin conexión.
- Cámara, overlays, selección de área, editor, teleprompter y recuperación.
- Cierre a la bandeja, atajos, audio y transiciones de ventana.

### Distribución

- Instalador publicado: `Tomixel.Setup.1.7.23.exe`.
- SHA-256: `1CBD5DDAFDED701D4DEBF0FDB16DEBD087317DB74BECDCD4602F4422E1CDF7FA`.
