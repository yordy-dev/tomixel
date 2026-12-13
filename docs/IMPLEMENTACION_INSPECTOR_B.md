# Editor final e inspector B implementados

Fecha: 2026-12-13. Base: `bd65fc4`. Rama de trabajo: `codex/format-inspector-b`.

Se implementó la última propuesta aprobada: una ventana amplia, video protagonista e inspector integrado a la derecha. Las maquetas anteriores eran propuestas; las verificaciones siguientes se hicieron sobre la aplicación Electron real.

## Cambios

- Editor de hasta 1440 × 860, limitado al área útil del monitor. Inicio, Ajustes, cámara y menú de grabación conservan sus tamaños y anclajes. Solo el editor permite redimensionar la ventana.
- Inspector permanente con selector Horizontal, Vertical, Retrato y Cuadrado. No existe botón superior Formato ni X para ocultarlo. Diseño, Fondo, Cámara y Encuadre se muestran cuando corresponden, con un solo apartado abierto.
- Ancho inicial de Formato de 340 px; separador ajustable entre 300 y 440 px, limitado para conservar espacio de video. Guarda la preferencia local. Admite arrastre y teclado; Escape cancela el arrastre. En ventanas estrechas se integra debajo del video.
- Seis diseños horizontales conservados, repartos verticales 30/70, 40/60 y 50/50, y diseños de retrato/cuadrado existentes. Las miniaturas usan la geometría real. Fondo muestra su degradado y Personalizar un círculo de colores. Cámara usa un mapa integrado con las posiciones válidas de cada diseño.
- Cabecera con nombre editable y lápiz, Guardar borrador, Descargar MP4 y Más opciones. Se conservan captura al portapapeles, ubicación, otra grabación, descarte y aviso al salir sin guardar.
- Dentro del video: retroceso/play/avance, tiempo, barra de posición y pantalla completa en la misma franja. Creación queda arriba a la derecha; duración y tamaño arriba a la izquierda. Conservan fondo transparente y desvanecido por movimiento/inactividad.
- Línea de edición normal de 92 px con miniaturas y onda; Eliminar tramo, Deshacer y Rehacer junto a la cabecera. No se agregó Ampliar/Reducir. Permanecen selección por arrastre, edición precisa, restauración y encuadres por tramos.
- El lienzo compuesto se ajusta a la altura real disponible y a pantalla completa, sin modificar las reglas de calidad, fuentes, exportación, audio ni encuadres. El video principal mantiene el mismo nodo DOM al cambiar opciones.

## Verificación

- `npm run build`: correcto. Advertencia habitual de tamaño del bundle; no error de compilación.
- `npm test`: 46 pruebas aprobadas, incluidas geometría en varios monitores, audio, persistencia, cortes y formatos.
- `node tests/format-inspector.mjs`: selector, acordeones, colores, posiciones, cuatro formatos, ancho por arrastre/teclado/Escape, persistencia, nombre, guardado, DOM, reproducción, búsqueda, pantalla completa y cortar/deshacer/rehacer aprobados.
- `node tests/editor-workspace.mjs`: sin superposición, tamaños estrechos, limpieza de textos antiguos y controles con opacidades intermedias; movimiento reducido aprobado.
- `node tests/preview-layout.mjs`: clic/doble clic, barra de progreso, arrastre, ocultación por inactividad, navegación en segundos/fotogramas, pantalla completa, datos, nombre, guardado y exportación aprobados.
- `CATALOG_EXPORTS=estudio,vertical-follow,portrait,square node tests/presentation-editor.mjs`: seis diseños horizontales, repartos verticales, retrato/cuadrado, preferencias independientes, temas claro/oscuro y tamaños 360/736/1024. Cuatro MP4 reales con H.264/AAC, cortes, audio audible, máscaras/geometría coincidentes y seguimiento del cursor aprobados.
- `node tests/vertical-editor.mjs`: selección y selección invertida de tramos, deshacer, ajuste con teclado, persistencia y exportación vertical con audio aprobados.
- Herramientas ub-mode: sin duplicados candidatos al umbral 0.8 en los componentes revisados. Complejidad de InspectorDivider: 8. No se atribuye cobertura a ese dato. Dos mutaciones aritméticas del nuevo límite de ancho fueron detectadas por las pruebas.

Evidencia local: `test-results/format-inspector-1797181243579/results.json`, `test-results/editor-workspace-1797181117983/results.json`, `test-results/presentation-editor-1797181146846/results.json`, `test-results/vertical-editor-1797181338424/results.json`, `test-results/inspector-unit-tests.log` y `test-results/inspector-build.log`. Los perfiles de prueba y la evidencia no se publican.

No se tomaron capturas durante esta implementación. No se modificaron motores de grabación, mezcla de audio, zoom, marcos ni protección/desplazamiento del teleprompter. No se generó instalador ni Release en esta entrega; la comprobación corresponde a la compilación local de Electron.

La copia exacta de los cambios que existían antes de implementar está en `test-results/inspector-b-before-approved.patch`; se conservaron las propuestas ajenas al alcance sin borrarlas ni incluirlas en el commit.
