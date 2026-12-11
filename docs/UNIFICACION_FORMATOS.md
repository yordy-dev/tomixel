# Nombres de los formatos y miniatura vertical

Alcance aprobado: unificar los nombres sin cambiar el funcionamiento. Se aplica ub-mode y ejecución EGM ligera sobre la propuesta aceptada, sin revisión Goldfish ni nuevas opciones de edición.

- **Diseño** sustituye a **Composición** en Retrato y Cuadrado; Horizontal ya usa ese título.
- Vertical muestra **Diseño** con tres figuras seleccionables: **30/70**, **40/60** y **50/50**. Cada figura ilustra su propio reparto de cámara arriba y pantalla abajo con la misma silueta de los demás formatos.
- El reparto de Vertical se elige directamente en esas tres figuras; no hay una segunda fila de botones ni otro apartado Reparto. En los diseños divididos de Retrato y Cuadrado el reparto fijo se identifica en el texto ya existente, sin añadir selectores.
- **Encuadre** sustituye a **Encuadre de pantalla**; Fijo, Seguir y Mostrar todo conservan su lógica.
- Las figuras verticales utilizan `LayoutMiniature` y `formatLayout` ya existentes; cada una representa su reparto y el fondo elegido. Al pulsarlas se ejecuta la misma modificación de `cameraShare` que antes; no muestran una webcam en vivo.

Solo se modifican textos y presentación en `FormatEditor.tsx` y `presentation.css`. Datos guardados, cálculos de formato, exportación, posición, grabación, audio, zoom y teleprompter conservan sus implementaciones.

## Comprobación

- `npm run build`: TypeScript, interfaz y Electron compilados correctamente. Permanece el aviso previo de tamaño del paquete JavaScript; no afecta esta corrección.
- `npm test`: 43/43 pruebas existentes aprobadas.
- Recorrido del editor con grabación sintética y perfil aislado: seis diseños horizontales, fondos independientes, tres repartos verticales, ambos diseños de Retrato/Cuadrado, encuadres independientes y selector dentro de ventanas de 360/736/1024 en claro y oscuro aprobados.
- Verificación definitiva después de la aclaración del usuario: tres figuras seleccionables de Vertical, sin fila de botones duplicada; cada una conserva su reparto al seleccionarse y representa su geometría. Títulos, temas, tamaños de ventana, diseños y encuadres del recorrido anterior aprobados de nuevo. Evidencia: `test-results/presentation-editor-1797027941492/results.json`.
- Imagen del selector real solicitado: `test-results/presentation-editor-1797027941492/vertical-diseno.png`, sin webcam ni escritorio personales.
- Dryer: sin duplicados al umbral 0,8. Crapper: complejidad máxima 7; su ejecución de cobertura no pudo iniciar `npx` en Windows, por lo que el cero de cobertura no se interpreta como una medición válida de CRAP. No se añadieron ramas de funcionamiento ni pruebas unitarias que repliquen estos textos.

La revisión se realizó en el mismo contexto, no Goldfish independiente. Se conserva la versión pública 1.8.1; esta tarea no genera otro instalador ni otra Release.

La copia de prueba se deja abierta con el perfil normal y la compilación actual desde `node_modules/electron/dist/electron.exe .`; evidencia nativa en `test-results/open-app-nombres-formatos.json`. El instalador público previo no se reemplaza en esta tarea.
