# Pendientes del editor y propuesta de Formato

Autor: yordy-dev. Fecha: 2026-12-11.

Estado: aprobado e implementado. Los puntos siguientes conservan el registro de la conversación previa. La ejecución y los resultados actuales están en [IMPLEMENTACION_EDITOR_PANEL_ZOOM.md](IMPLEMENTACION_EDITOR_PANEL_ZOOM.md). Sin agentes ni capturas personales.

## Requisitos aprobados y atendidos

- [x] Investigar de nuevo la pérdida de nitidez de Vertical, Retrato y Cuadrado. El usuario confirma que continúa tras activar el cálculo automático. Comparar original, vista previa y MP4 con el mismo contenido y fotograma, distinguiendo reducción visual, escalado del lienzo, encuadre y resolución real de las fuentes. Las pruebas sintéticas previas no prueban que su caso real esté resuelto. No reintroducir un interruptor de nitidez.
- [x] Quitar de todos los formatos los textos **Salida MP4** y sus dimensiones, **Usar original** y **El original conserva el zoom y los marcos grabados.** Aclaración del usuario: se retira lo mostrado en la interfaz; no se eliminan el cálculo de calidad, las funciones internas ni la grabación original. No dejar un botón vacío o sin nombre como consecuencia de quitar su texto.
- [x] Quitar **Texto opcional y la caja de entrada situada debajo**, ambos completos. No sustituirlos por otro campo. El usuario lo identifica como Ambiente; en el código inspeccionado el campo está condicionado a Presentación. Cotejar esa identificación al implementar, sin cambiar los nombres o diseños aprobados.
- [x] Hacer suave la entrada y salida de los controles superpuestos del reproductor: opacidad progresiva de aproximadamente 180–220 ms, sin saltos, rebotes ni retrasar su uso. Mantener la ocultación por inactividad/salida del mouse, los controles de teclado y reproducción. Revisar antes la causa: ya existe una transición de 160 ms, y las reglas de movimiento reducido pueden desactivarla; todavía no se ha reproducido el comportamiento que describe el usuario.
- [x] Resolver que el selector Formato cubre la grabación. La distribución final está pendiente de conversación y aprobación.
- [x] Revisar y recuperar el zoom con atajos. Se encontró que la copia de prueba abierta por el asistente tiene todas las combinaciones vacías; el perfil personal conserva **Alt+A para 150%** y **Alt+S para 200%**. No sobrescribir las teclas personalizadas del usuario. Verificar activación con el teclado real durante grabación, indicador/vista ampliada, vuelta a 100%, seguimiento del cursor y resultado final. No dar por resuelto el recorrido entero solo por detectar el error de configuración.

## Evidencia de partida (anterior a la implementación)

- `src/components/FormatEditor.tsx`: selector fijo superpuesto de hasta 440 px; el cierre al pulsar fuera impide seguir interactuando con el reproductor manteniéndolo abierto. Aquí están también la fila de salida, Usar original y el campo Texto opcional.
- `src/presentation.css`: `.format-popover` usa posición fija y z-index 50, por lo que puede ocupar la región del video.
- `src/styles.css`: controles del reproductor con transición de opacidad/visibilidad de 160 ms y excepciones para movimiento reducido.
- `src/components/VerticalPreview.tsx`: la vista previa se adapta al espacio disponible y a un máximo de altura de 560 px fuera de pantalla completa. Se debe distinguir una imagen pequeña en pantalla de un archivo exportado con pérdida de detalle.

Esta evidencia confirma la estructura actual, no la causa completa del problema de nitidez ni de la percepción de animación brusca. No se ha inspeccionado un nuevo video personal ni el estado de movimiento reducido del equipo.

### Revisión añadida: atajos de zoom

En la copia actualmente abierta (proceso 9880), `test-results/user-preview-nitidez-1797028967633/settings.json` contiene `zoom150: ""` y `zoom200: ""`, al igual que los otros atajos. La copia heredó la configuración vacía utilizada para aislar las pruebas automatizadas. Fue un error al preparar el perfil para que el usuario lo probara, no una elección del usuario.

El perfil personal de Windows contiene `zoom150: "Alt+A"` y `zoom200: "Alt+S"`. `registerShortcuts()` omite deliberadamente las teclas vacías, por lo que la copia no registra esos atajos. También se comprobó en `src/App.tsx` que los comandos de zoom se procesan solo cuando la grabación está activa; actualmente no amplían el reproductor del editor final.

Se ha identificado esta causa por inspección de archivos y código. No se han cambiado las preferencias ni el código de producto en esta conversación y todavía no se ha hecho una prueba completa de zoom con el teclado real y el archivo grabado.

## Propuesta aprobada e implementada

Convertir Formato en un panel integrado al costado del reproductor, con el video siempre visible y sin una capa que lo tape. Mantener los mismos formatos, diseños, miniaturas de tamaño uniforme, fondos y encuadres existentes.

- Abrirlo con el botón Formato actual; cerrar con ese botón o su X. El clic en el video no cierra el panel, para permitir reproducción y pausa mientras se comparan opciones.
- Reservar aproximadamente 300–320 px a la derecha en ventanas amplias. Aprovechar el espacio lateral disponible de los formatos estrechos antes de reducir la vista previa. Si es necesario adaptarla, conservarla completa, centrada y con su proporción, sin recortarla o deformarla.
- Mostrar los cambios al elegir cada opción, sin otra acción de aplicar o cerrar. Mantener el tiempo de reproducción y los cortes.
- En ventanas estrechas, colocar las opciones debajo del video con desplazamiento propio. Evitar comprimir el reproductor y las opciones hasta volverlos inutilizables.
- Al cerrar, devolver al reproductor el espacio disponible. Mantener la posición guardada de la ventana del editor; no abrir otra ventana nativa ni modificar sus anclajes para resolver la superposición.
- Animación de apertura/cierre breve, del orden de 180–220 ms. Reservar el espacio durante la transición para evitar saltos; respetar las preferencias de accesibilidad.

Contrapartida: un panel lateral consume ancho; una vista horizontal puede verse más pequeña mientras está abierto. Por eso debe adaptarse al espacio y pasar debajo en ventanas estrechas. No prometer tamaño idéntico en todos los monitores. Hacer transparente o más pequeño el selector actual no garantiza que el video quede libre de superposición.

## Condiciones de aprobación (histórico)

Confirmar con el usuario cómo quiere ver el panel junto al video y, después de cerrar la conversación, fijar el alcance de la implementación. Verificar el caso real de nitidez en los tres formatos; no declarar resuelto el problema solo por compilar o aumentar la resolución del MP4.

## Imagen solicitada

Maqueta local en `test-results/propuesta-panel-formato/panel-formato.png`: editor con video vertical visible a la izquierda, Formato a la derecha y línea de tiempo debajo. Reutiliza las miniaturas y controles actuales en una página aislada; no se ha añadido este panel a la app. Se omiten los rótulos indicados y no hay campo Texto opcional. La silueta y la clase son contenido de muestra, sin webcam ni escritorio personales.
