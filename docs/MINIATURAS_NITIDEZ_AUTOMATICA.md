# Miniaturas uniformes y nitidez automática

Alcance solicitado: igualar Vertical, Retrato y Cuadrado a un tamaño intermedio y quitar el interruptor de nitidez, aplicando la conservación de detalle automáticamente. Se ejecuta el alcance aprobado con pasos verificables de ub-mode; la revisión es en el mismo contexto, no Goldfish independiente.

- Los tres catálogos usan la misma cuadrícula, tarjetas de 112 px de alto y figuras de 56 px de alto, conservando las proporciones de cada formato. Vertical mantiene sus tres repartos ilustrados y los otros dos formatos sus opciones existentes.
- Se elimina el interruptor y el estado de activación del cálculo de nitidez. Vista previa y MP4 siguen usando sus límites existentes de píxeles; al exportar, se conserva automáticamente el detalle disponible en la fuente sin ampliar de más cuando ya basta la resolución solicitada.
- Se mantiene solo la información de dimensiones de salida. El mismo cálculo se usa en el selector, las capas de la interfaz y el exportador para que coincidan.
- Los valores antiguos guardados de `preserveDetail` se siguen validando por compatibilidad, pero true/false ya no cambian el resultado. Original conserva su ruta de exportación y los demás controles de resolución siguen disponibles.
- No se cambia captura, audio, zoom, teleprompter, anclajes de cámara, plantillas ni encuadres. Una fuente de baja calidad no obtiene detalle inexistente. La salida puede ser mayor cuando la composición exige más píxeles; se mantienen los presupuestos que ya utilizaba Conservar detalle.

## Verificación

- Las nuevas expectativas de calidad fallaron antes del cambio y después pasaron las ocho pruebas de calidad: conservación de píxeles, recortes, Fijo/Seguir/Mostrar todo, límites de resolución, fuentes pequeñas o ausentes, Original y borradores con interruptores antiguos true/false.
- `npm test`: 43/43 aprobadas. `npm run build`: TypeScript, interfaz y Electron compilados correctamente, con el aviso previo de tamaño del paquete JavaScript.
- `tests/presentation-editor.mjs` con `CATALOG_EXPORTS=none`: catálogos, fondos y encuadres independientes aprobados. Medición real de las tres galerías en 360/736/1024 y temas claro/oscuro: tarjetas con igual ancho/alto, altura intermedia de 112 px, figuras de 56 px y sin recortes. No se encontraron interruptores de nitidez. Evidencia: `test-results/presentation-editor-1797028751991/results.json`.
- `tests/compact-clarity.mjs` con `COMPACT_UI_ONLY=1`, reutilizando la carpeta `test-results/compact-clarity-1796959479418`: cuatro MP4 nuevos desde el editor, Horizontal Estudio 2880×1620, Vertical 1926×3424, Retrato 1920×2400 y Cuadrado 2160×2160. Se comprobó AAC, reproducción, nitidez alta del lienzo, pantalla completa y reapertura sin interruptores. Solo se reutilizaron los datos de las 35 comparaciones históricas; no se presentan como comparaciones recalculadas en esta tarea.
- Crapper sin cobertura: complejidad máxima 7; no se atribuye puntuación CRAP ni cobertura. Dryer: sin duplicados al umbral 0,8. Mutator: las dos mutaciones dirigidas a la ruta automática y su presupuesto de resolución fueron detectadas por las pruebas.
- El usuario tenía una grabación abierta en el editor (ventana 980×820). Se conservó esa edición y se abrió una copia actualizada separada desde `node_modules/electron/dist/electron.exe .`, con perfil aislado y la grabación sintética de prueba. Registro en `test-results/open-app-nitidez-automatica.json`. No se publican un instalador o Release nuevos en esta tarea.

Los escenarios utilizaron perfiles aislados y medios sintéticos. No se tomaron capturas personales ni se volvió a evaluar la voz humana o una webcam física.
