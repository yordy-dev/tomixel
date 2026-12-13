# Selector y encaje del editor

Fecha: 2026-12-13. Base: `77f187b`. Corrección solicitada sobre el inspector y el editor aprobados.

## Qué se corrigió

El video tenía una altura calculada aparte de la línea de edición. Cuando se añadían cortes o Encuadre, el conjunto superaba la ventana: la reproducción inicial dejó 875 px de contenido dentro de 786 px disponibles.

- El editor ahora reparte la altura disponible entre video y herramientas. La línea conserva miniaturas, onda y selección, con altura de 66 px; usa 54 px en ventanas de poca altura. Encuadre, los tiempos exactos y los controles de corte se organizan sin apilar bloques grandes.
- No hay desplazamiento vertical general en los tamaños comprobados. Formato mantiene su desplazamiento interno. La lista de cortes ocupa una fila horizontal en vez de crecer hacia abajo con cada corte.
- El selector nativo fue sustituido por un selector integrado con iconos de proporción, nombres, relación de aspecto y selección marcada. Admite mouse, flechas, Enter, Escape, Tab y cierre al pulsar fuera. Las opciones sin fuentes independientes continúan desactivadas.
- Se retiró la miniatura pequeña del encabezado de Diseño. Las tarjetas tienen más espacio y un dibujo más claro; los diseños, proporciones y fondos reales siguen siendo los mismos. Se retiraron los títulos Diseño duplicados dentro de las secciones.
- No se modificaron grabación, audio, zoom, cámara, teleprompter, almacenamiento ni motores de exportación.

## Comprobaciones

- Compilación y 46 pruebas generales aprobadas.
- `tests/editor-fit.mjs`: 52 combinaciones con los cuatro formatos y ventanas de 1440×860, 1280×720, 1024×768 y 760×820. Incluye 12 cortes, selección de corte, selección de Encuadre y tiempos exactos abiertos. Ningún desbordamiento general; video de al menos 180 px de alto en esos casos.
- `tests/format-inspector.mjs`: selector, persistencia, fondos, posiciones, ajuste de ancho, mismo nodo de video, nombre, guardar, reproducción, pantalla completa y cortar/deshacer/rehacer aprobados.
- `tests/editor-workspace.mjs`: sin superposición, ventanas estrechas, controles con desvanecido y movimiento reducido aprobados.
- `tests/preview-layout.mjs`: reproducción, doble clic, avance, arrastre, pantalla completa, datos, guardado y exportación aprobados. El test vuelve a medir la barra antes de arrastrarla después de salir de pantalla completa.
- `tests/presentation-editor.mjs`: diseños y proporciones conservados, tarjetas legibles en claro/oscuro y tamaños estrechos; cuatro MP4 reales con H.264/AAC, audio audible, cortes, máscaras y seguimiento comprobados.
- Se actualizaron los recorridos de prueba que dependían del selector nativo para utilizar el nuevo control visible; no se añadieron dependencias.

Evidencia local: `test-results/editor-fit-1797197348076/results.json`, `test-results/format-inspector-1797197392390/results.json`, `test-results/editor-workspace-1797197405490/results.json`, `test-results/presentation-editor-1797197539356/results.json`, `test-results/editor-fit-build.log` y `test-results/editor-fit-unit-tests.log`.

Calidad: el componente nuevo y el manejo de teclado tienen complejidad 9 y 7 respectivamente; esto no es una medición de cobertura. Sin duplicados candidatos al umbral 0.8. Se inspeccionaron los sitios de mutación; no se atribuye una prueba de mutaciones a esta entrega.

Las propuestas históricas sin seguimiento permanecen intactas y fuera de este cambio. No se tomaron capturas ni se creó una Release.
