# Barra de reproducción y fondo de Etiqueta

Alcance: corregir exclusivamente la edición accidental al buscar un tiempo y el fondo anticipado de Etiqueta. Se aplica ub-mode con comprobación del comportamiento anterior y regresión del flujo real. El reconocimiento y los demás diseños aprobados se conservan.

La zona invisible del editor abarcaba toda la franja del subtítulo y tenía prioridad sobre la barra del video. Los controles ahora quedan por delante; el clic para editar se limita a las palabras visibles y requiere que el gesto comience ahí, sin arrastre. Se mantiene la edición con teclado.

Etiqueta usaba las medidas de las líneas completas, incluidas palabras y filas todavía invisibles. Ahora el fondo rodea solo el texto revelado, con márgenes y radios constantes. Las letras conservan sus posiciones; el fondo crece con ellas y no añade otra fila hasta que aparece texto en ella. Se comparte la geometría entre vista previa y MP4 y se envían medidas reales del texto visible al exportar.

La prueba sobre el instalador anterior reprodujo el fondo anticipado: medía lo mismo con dos palabras que con la frase terminada. El conflicto de clic depende de la disposición de los controles; se identificó la zona excesiva y su prioridad en CSS. Se verifica buscar adelante/atrás, pantalla completa, edición deliberada y crecimiento del fondo en vista previa y exportación. No se toman capturas ni se cambia el audio.

## Validación completada

- Compilación y 76 pruebas generales aprobadas. Dryer no encontró candidatos duplicados.
- Prueba local: `test-results/caption-seek-label-1797401329481/results.json`. La anchura de Etiqueta pasó de 134 píxeles con las primeras palabras a 405 con la frase terminada; en el MP4, de 260 a 785, con proporciones equivalentes y altura constante.
- Instalador 1.8.10: `test-results/caption-seek-label-1797401663127/results.json`. Búsqueda adelante/atrás en pausa, arrastre durante la reproducción con reanudación, pantalla completa, edición deliberada y fondo ajustado en vista previa/MP4 aprobados.
- Integridad del instalador, app.asar y 43 archivos nativos verificada: `test-results/installer-1.8.10.json`. SHA-256 del instalador: `bd3c9895b4aae547a4a980ac7ca16ff2ffc102331f088e3a3b81358c5e447d5f`.

La prueba empaquetada usa un perfil aislado y se cierra al terminar; no sustituye automáticamente una instancia anterior que el usuario tenga abierta. Para usar los cambios, instalar y abrir 1.8.10.

Código `f2da738`, subido a `main` y etiquetado `v1.8.10`. [Actualización publicada](https://github.com/yordy-dev/tomixel/releases/tag/v1.8.10). La descarga pública del instalador y de SHA256 se verificó sin autenticación, con tamaños y hashes coincidentes: `test-results/release-1.8.10.json`.
