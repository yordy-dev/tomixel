# Nombres de los formatos y miniatura vertical

Alcance aprobado: unificar los nombres sin cambiar el funcionamiento. Se aplica ub-mode y ejecución EGM ligera sobre la propuesta aceptada, sin revisión Goldfish ni nuevas opciones de edición.

- **Diseño** sustituye a **Composición** en Retrato y Cuadrado; Horizontal ya usa ese título.
- Vertical muestra **Diseño**, una miniatura de su distribución existente con la misma silueta de los demás formatos y el nombre **Cámara arriba · pantalla abajo**. Es una ilustración, no un botón que prometa nuevas opciones.
- **Reparto** identifica los mismos botones 30/70, 40/60 y 50/50 de Vertical. En los diseños divididos de Retrato y Cuadrado el reparto fijo se identifica en el texto ya existente, sin añadir selectores ni duplicar información.
- **Encuadre** sustituye a **Encuadre de pantalla**; Fijo, Seguir y Mostrar todo conservan su lógica.
- La miniatura vertical utiliza `LayoutMiniature` y `formatLayout` ya existentes; cambia visualmente con el reparto y el fondo elegidos. No muestra una webcam en vivo.

Solo se modifican textos y presentación en `FormatEditor.tsx` y `presentation.css`. Datos guardados, cálculos de formato, exportación, posición, grabación, audio, zoom y teleprompter conservan sus implementaciones.

## Comprobación

- `npm run build`: TypeScript, interfaz y Electron compilados correctamente. Permanece el aviso previo de tamaño del paquete JavaScript; no afecta esta corrección.
- `npm test`: 43/43 pruebas existentes aprobadas.
- Recorrido del editor con grabación sintética y perfil aislado: seis diseños horizontales, fondos independientes, tres repartos verticales, ambos diseños de Retrato/Cuadrado, encuadres independientes y selector dentro de ventanas de 360/736/1024 en claro y oscuro aprobados.
- Verificados los títulos comunes y la geometría real de la miniatura vertical para 30/70, 40/60 y 50/50. Evidencia: `test-results/presentation-editor-1797027656465/results.json`.
- Imagen solicitada del selector real de Vertical: `test-results/presentation-editor-1797027656465/vertical-diseno.png`. Solo muestra interfaz sintética, sin webcam ni escritorio personales.
- Dryer: sin duplicados al umbral 0,8. Crapper: complejidad máxima 7; su ejecución de cobertura no pudo iniciar `npx` en Windows, por lo que el cero de cobertura no se interpreta como una medición válida de CRAP. No se añadieron ramas de funcionamiento ni pruebas unitarias que repliquen estos textos.

La revisión se realizó en el mismo contexto, no Goldfish independiente. Se conserva la versión pública 1.8.1; esta tarea no genera otro instalador ni otra Release.
