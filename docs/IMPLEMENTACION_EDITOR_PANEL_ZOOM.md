# Editor, nitidez y zoom: ejecución aprobada

El usuario aprobó todos los pendientes de `PENDIENTES_EDITOR_FORMATOS.md` y la maqueta del panel lateral. Base `458cad8`; rama `codex/editor-panel-nitidez-zoom`. Se conservan las propuestas sin seguimiento y las grabaciones existentes. Se aplican ub-mode y ejecución EGM ligera sobre el alcance aprobado; no se presenta una revisión Goldfish independiente.

## Comprobaciones de partida

- La copia de prueba abierta tenía atajos vacíos; el perfil personal conserva Alt+A/Alt+S para 150%/200%. Es configuración de la copia, no una orden de cambiar las teclas del usuario.
- Una toma real reciente tiene pantalla de 1600×900 y cámara 1920×1080 con fuentes separadas. No se han tomado capturas personales ni enviado sus medios a servicios externos.
- El lienzo compacto podía reducir primero la pantalla a 720 px y volver a escalarla para mostrarla. Ahora conserva un mínimo según la fuente, manteniendo los presupuestos previos de píxeles en reproducción y pausa.
- El MP4 compacto pasa de CRF 18 a 14 manteniendo H264/yuv420p/AAC y las mismas proporciones. El tamaño de archivo puede aumentar; no se atribuye detalle que la fuente no contiene.
- Context7 consultado para React (documentación actual, sin índice exacto 19.3.0) y FFmpeg. El video debe conservar su nodo DOM y los temporizadores deben limpiarse.

## Alcance y verificaciones

- [x] Panel lateral de 320 px; opciones debajo a menos de 900 px. Sin superposición, sin mover la ventana nativa, sin reiniciar el video o perder cortes al elegir opciones. Cierre con botón/X/Escape y foco accesible.
- [x] Retirar los rótulos indicados y el campo completo Texto opcional. Conservar originales, datos y cálculos internos.
- [x] Desvanecido de 200 ms para controles; 120 ms de opacidad sin desplazamiento con movimiento reducido. Mantener reproducción, atajos del reproductor y ocultación por inactividad.
- [x] Fuente conservada hasta el escalado final de la vista previa compacta y menor pérdida por compresión del MP4. Comparar patrones y la toma real con métricas locales; distinguir legibilidad física de resolución del archivo.
- [x] Comprobar teclado global con las combinaciones personales, indicador y zoom del video guardado: Alt+A para 150% y Alt+S para 200%; otra pulsación vuelve a 100%.
- [x] Compilar, ejecutar pruebas y dejar una copia actualizada abierta, preservando cualquier edición activa.

## Evidencia

- `npm run build`: compilación y tipos correctos. `npm test`: 44 pruebas aprobadas.
- `tests/editor-workspace.mjs`: panel sin superposición a 360/736 px y en ancho grande; mismo nodo de video, reproducción, cortes y posición nativa; Escape devuelve el foco. Opacidades intermedias medidas en entrada y salida y movimiento reducido verificado. Resultado: `test-results/editor-workspace-1797048258009/results.json`.
- `tests/preview-native-detail.mjs`: patrón de texto de 1600×900; conserva más información antes del escalado físico en Vertical, Retrato y Cuadrado. Resultado: `test-results/preview-native-detail-1797047605582/results.json`.
- Una muestra local de pantalla real, sin subir medios: PSNR de luminancia 50.30 → 54.54 al cambiar CRF 18 → 14; archivo 72,318 → 85,512 bytes. Aísla la compresión; no equivale a una valoración visual completa. Resultado: `test-results/real-screen-detail-1797047567490/results.json`.
- `tests/presentation-editor.mjs`: catálogo, preferencias independientes, miniaturas, cortes y exportación real Estudio/Vertical con seguimiento/Retrato/Cuadrado; H264/AAC, geometría y audio comprobados. Resultado: `test-results/presentation-editor-1797048120863/results.json`.
- `tests/zoom-shortcuts.mjs`: pulsaciones Win32 reales, indicador 100/150/100/200/100 y seguimiento lateral; ampliación comprobada al decodificar WebM y MP4. Resultado: `test-results/zoom-shortcuts-1797048058098/results.json`.
- Crapper: complejidad máxima 8 en los archivos examinados; no se midió cobertura. Dryer: sin duplicados sobre 0.8. Mutator: los tres mutantes del guardado de formatos en la nueva función de vista previa fueron detectados por las pruebas.

La nitidez no recupera información ausente en la fuente ni garantiza texto diminuto legible al mostrar toda una pantalla en una tarjeta pequeña. Se mantiene el presupuesto de píxeles; la fluidez perceptiva en el equipo del usuario queda sujeta a su prueba. No se modificaron captura, micrófono, teleprompter ni motor de zoom. No se tomaron capturas personales.

No se publica una Release o un instalador nuevos en esta entrega.

## Copia abierta para probar

Ventana Tomixel visible verificada por título y proceso 3556, con el renderer `index-CPnZemeL.js`. Perfil aislado `test-results/user-editor-actualizado-1797048546656`; se conservaron las preferencias y posiciones de la copia anterior y se restauraron las combinaciones personales porque la copia anterior tenía todas vacías. Se copió la grabación terminada que seguía indexada y disponible; no se cerró ni eliminó la edición anterior. Prueba local de apertura: `test-results/open-app-editor-actualizado.json`.
