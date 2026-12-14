# Inspector B y editor aprobado

Autor: yordy-dev. Autorización: implementar la imagen del editor amplio y el recorrido desarrollado, incluyendo las acciones superiores, edición de nombre, botones de corte y barra de reproducción integrada. La barra que va entre reproducción y pantalla completa es el control de posición del reproductor; la línea de edición mantiene su ubicación inferior normal.

Base: `bd65fc4`, rama `codex/format-inspector-b`. Existían cambios sin confirmar en `electron/ipc/handlers.ts`, `electron/windows/manager.ts`, `shared/window-positions.ts`, `src/components/FormatEditor.tsx`, `src/components/GradientEditor.tsx`, `src/screens/Preview.tsx`, además de propuestas y `tests/format-inspector.mjs`. Copia exacta del diff previo: `test-results/inspector-b-before-approved.patch`. Se conserva fuera del commit el material de propuestas descartadas y los catálogos ajenos a este alcance.

Se aplica ub-mode y ejecución EGM ligera sobre el diseño ya aprobado, sin agentes ni revisión Goldfish. No se vuelve a pedir aprobación para implementar lo aprobado.

- [x] Reemplazar el inspector temporal por uno permanente, integrado y ajustable, manteniendo selector, acordeones, diseños, fondos y posiciones válidas.
- [x] Retirar botón Formato y X de cierre. Mantener accesos Guardar, Descargar, Más opciones y un campo de nombre editable con indicación visual.
- [x] Usar un editor más amplio limitado al área útil del monitor; eliminar el modo temporal `preview-format` y conservar las demás ventanas y sus anclajes.
- [x] Ordenar el reproductor: avance/play/retroceso, tiempo, barra de posición y pantalla completa en la misma franja; datos de creación/duración/tamaño en esquinas, con las animaciones y reglas de interacción actuales.
- [x] Mantener la línea de edición normal y ubicar Eliminar tramo/Deshacer/Rehacer junto a su cabecera. Conservar selección, precisión, restauración de cortes y encuadres por tramos.
- [x] Adaptar el encaje visible de los cuatro formatos al espacio real, manteniendo proporción, nodo de video, fuentes, audio, cálculo de calidad y exportación.
- [x] Verificar geometría en varios monitores simulados, tamaño y accesibilidad del inspector, reproducción/scrub/fullscreen, cortes/undo/redo, renombrar/guardar, acceso conservado a captura al portapapeles y exportaciones reales de los cuatro formatos.
- [x] Compilar y ejecutar comprobaciones; guardar evidencia y dejar una copia actualizada abierta con preferencias personales y sin instancias de prueba que compitan por cámara o atajos. No cerrar grabaciones o ediciones sin guardar.
- [x] Revisar el diff, registrar resultados y guardar los cambios aprobados en Git. No generar instalador ni Release en esta entrega.

Context7 consultado: Electron v34.5.8, la versión indexada más próxima a 34.3.0; documentación actual de React, sin índice específico 19.3.0. Se comprobarán los recorridos reales en Electron instalado; las maquetas anteriores no son evidencia de funcionamiento.

No se modifican motores de grabación, mezcla de audio, zoom, efectos de cámara, protección del teleprompter ni contenido de grabaciones existentes.

## Corrección aprobada: selector y encaje del editor

Base: `77f187b`. Archivos seguidos sin cambios al iniciar; solo propuestas antiguas sin seguimiento, que se conservan fuera del alcance. Autorización directa del usuario: arreglar desplegable básico, miniatura compacta y desplazamiento general; permitir desplazamiento propio de Formato. Revisión local acotada, sin agentes.

- [x] Selector visual de formatos coherente con Tomixel; teclado, Escape, clic exterior, opciones válidas y selección persistente.
- [x] Eliminar miniatura diminuta del encabezado de Diseño; mejorar tarjetas sin modificar diseños ni proporciones.
- [x] Distribuir video, línea de edición y Encuadre dentro de la altura disponible; conservar selección, deshacer, precisión, lista de cortes y acceso a todos los controles. Permitir scroll interno solo donde el contenido lo necesite.
- [x] Comprobar tamaños de escritorio, cuatro formatos, selecciones y muchos cortes; verificar sin ocultar controles ni cambiar grabación/audio/zoom/teleprompter.
- [x] Compilar, ejecutar pruebas afectadas, documentar evidencia, conservar una copia actualizada abierta y guardar los cambios autorizados.

## Miniaturas y publicación aprobadas

Base: `cf920b1`; archivos seguidos limpios, propuestas sin seguimiento preservadas. El usuario confirmó que el problema está solo en las miniaturas, y autorizó publicar todo lo aprobado con instalador Windows en Releases.

- [x] Corregir el radio de Esencial y Ambiente en las miniaturas, respetando tamaño y posición; conservar la referencia circular de Esquina y las demás geometrías.
- [x] Verificar varios anchos del inspector y las proporciones reales de las figuras; no modificar cámara ni video compuesto.
- [x] Preparar versión 1.8.2 con el editor aprobado, compilar, empaquetar, comprobar el ejecutable y contenido del instalador.
- [x] Subir código y etiqueta a GitHub; crear Release con instalador y SHA-256, verificar descarga pública y dejar la app actualizada abierta.

## Igualar diámetro de miniaturas y actualización 1.8.3

Base: `00e47f1`. La 1.8.2 quedó publicada y verificada. El usuario pidió después que Esencial tenga también el mismo tamaño que Ambiente y Esquina. Solo se ajustan las miniaturas del catálogo, preservando sus anclajes; no las cámaras de los videos.

- [x] Usar el diámetro de referencia de Esquina en las tres miniaturas y conservar la esquina original.
- [x] Comprobar igualdad de tamaño y circularidad con el inspector estrecho y ancho.
- [x] Compilar y publicar 1.8.3 con todos los cambios aprobados; verificar instalador, descarga pública y app abierta.

## Tamaño real de cámara en Esencial y Ambiente

Base: `a505ee0`. Solo había propuestas antiguas sin seguimiento. El usuario aclara que ahora el problema es la cámara del video en Esencial y Ambiente; Esquina está correcta. Se autoriza corregir la composición manteniendo el resto, y se continúa la entrega actualizada en GitHub/Releases.

- [x] Igualar Esencial y Ambiente al diámetro real de Esquina, conservando márgenes y esquinas en la geometría compartida de vista previa y MP4.
- [x] Mantener las miniaturas ya aprobadas, retirando su ajuste redundante si el modelo compartido produce la misma figura.
- [x] Comprobar geometría, anclajes, miniaturas y exportaciones reales de los tres diseños.
- [x] Preparar y publicar 1.8.4, verificar instalador y descarga, y dejar la versión corregida abierta.

## Respetar tamaño inicial de cámara por grabación

Base: `04e0e3e`; archivos seguidos limpios y propuestas sin seguimiento conservadas. El usuario aporta una imagen y pide corregir el círculo grande aun grabando en pequeño. Se confirmó que las plantillas imponen una fracción fija y las fuentes no conservan el tamaño elegido.

- [x] Guardar opcionalmente el tamaño inicial y su proporción respecto del monitor, con validación y compatibilidad con fuentes antiguas.
- [x] Usar la geometría nativa para la burbuja grabada y el mismo dato inicial en Esencial, Ambiente y Esquina, en vista previa y exportación; mantener miniaturas y otros diseños.
- [x] Usar un tamaño pequeño estable en grabaciones antiguas sin ese dato; no adivinarlo a partir de ajustes actuales.
- [x] Verificar captura de metadatos, tamaños pequeño/mediano/grande, persistencia, composiciones y MP4 reales. No alterar audio, zoom ni teleprompter.
- [ ] Preparar una actualización, comprobar instalador y descarga y dejar abierta la app corregida. Los cambios de tamaño durante una toma conservan su comportamiento en el original; estas plantillas usan el tamaño de inicio guardado.
