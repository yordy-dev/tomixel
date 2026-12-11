# Nitidez de Vertical, Retrato y Cuadrado

10 de diciembre de 2026. Alcance autorizado: corregir nitidez en los formatos compactos sin cambiar sus diseños, repartos, seguimiento, posiciones, cortes ni sonido. Base `bf16c58`, rama `codex/nitidez-horizontal`; el árbol rastreado estaba limpio. Se preservan las propuestas previas sin seguimiento. Se aplican ub-mode y la ejecución EGM ligera sobre el alcance aprobado, sin revisión Goldfish.

## Evidencia inicial

`VerticalPreview` y `previewRenderWidth` devuelven 720 para cualquier salida no horizontal. `presentationGraph` aplica Lanczos solo en horizontal y el exportador vertical anterior conserva escalado básico. Conservar detalle solo existe para Horizontal.

## Cambios y verificaciones

- [x] Ajustar el lienzo al tamaño visible y a la densidad física en todos los formatos, también en pantalla completa. Limitar reproducción y pausa por píxeles y lado largo para evitar que un ancho horizontal se convierta en un lienzo vertical excesivo.
- [x] Aplicar el escalado de alta calidad a pantalla y cámara en las dos rutas de exportación, manteniendo geometría y audio.
- [x] Extender el control existente Conservar detalle a cada formato, de forma independiente y persistente; mostrar dimensiones y límite antes de exportar. Apagado conserva la resolución elegida y los borradores existentes no se activan solos.
- [x] Calcular la resolución según Mostrar todo o recorte Fijo/Seguir y cualquier tramo que muestre todo. Límite automático equivalente al presupuesto de un cuadro 4K (8.294.400 píxeles y lado máximo 3840). Nunca reducir una resolución superior elegida explícitamente.
- [x] Comparar texto pequeño antes/después en vista previa y MP4, cubriendo los repartos 30/70, 40/60 y 50/50 de Vertical, y las dos composiciones de Retrato y Cuadrado. Verificar Fijo, Seguir, Mostrar todo, audio, duración, interfaz real y persistencia.
- [x] Compilar, ejecutar regresiones y dejar abierta la versión actualizada.

## Registro y resultados

1. Las cuatro pruebas nuevas fallaron antes de implementar: el lienzo seguía fijo en 720 y no existía conservación de detalle para estos formatos. Se extendió el cálculo común, sin cambiar las coordenadas de las plantillas.
2. La vista previa ahora utiliza la proporción de cada salida. Mantiene el límite de área del horizontal: 2560×1440 píxeles durante reproducción y 3840×2160 en pausa, además del lado máximo correspondiente. El lienzo pequeño conserva un mínimo de 720 en formatos compactos. Se reutilizan los mismos decodificadores, observadores y eventos existentes.
3. Lanczos, redondeo preciso y remuestreo de croma se aplican en pantalla y cámara de las rutas moderna y vertical anterior. Las cadenas de cortes y audio permanecen intactas.
4. Conservar detalle se guarda en `verticalPreserveDetail` para Vertical y en `portrait.preserveDetail` / `square.preserveDetail` para los otros formatos. Son campos opcionales y validados; los borradores previos siguen válidos. Los ajustes horizontales conservan su campo anterior y su comportamiento.
5. El tamaño de salida se comparte entre información de Formato, generación de máscaras y exportador. Fijo/Seguir consideran el recorte visible; Mostrar todo considera la pantalla completa. Cualquier tramo Mostrar todo mantiene un cálculo conservador que lo incluya.
6. Se verificaron Crapper, Dryer y Mutator desde su instalación local. La complejidad ciclomática máxima de los componentes/módulos revisados es 8; no se atribuye una puntuación CRAP porque no se produjo cobertura LCOV. Dryer no encontró candidatos al umbral 0,80. Las pruebas detectaron los 11 mutantes seleccionados; un superviviente inicial reveló la falta de una comprobación de Original con opciones retenidas de otros formatos, que se añadió.
7. Revisión React en el mismo contexto: la nitidez se deriva de formato/tamaño/fuentes, no añade estado duplicado ni un nuevo decodificador; se conservan liberación de eventos, observadores y fotogramas. El interruptor mantiene nombre accesible y la opción nueva queda dentro de las restricciones existentes al exportar.
8. Se comprobó que la sesión normal estaba en Inicio (360×480), oculta en bandeja, sin interrumpir una grabación ni revisión. Se abrió la compilación actualizada con el perfil normal, PID 3896, proceso respondiendo y cámara visible. El primer intento inmediato de relanzamiento no quedó activo; se verificó que los procesos anteriores habían terminado y se abrió de nuevo. El registro de error del inicio correcto está vacío.

## Resultados

- `npm run build`: interfaz, TypeScript y Electron compilados. Permanece el aviso previo de tamaño del paquete principal.
- `npm test`: 39/39 pruebas aprobadas, incluidas límites de píxeles, recortes, Fijo/Seguir/Mostrar todo, intervalos, validación/persistencia, formatos anteriores, horizontal y audio.
- `tests/compact-clarity.mjs`: siete variantes comparadas con una fuente 1920×1080 de texto de 14/16/18/20 px. Todas mejoran frente al lienzo anterior de 720 ampliado.
- Se comprobaron 35 MP4: anterior, nuevo a igual resolución, conservar detalle, Fijo y Seguir en cada variante. Conservan las dimensiones esperadas, 15 FPS de la fuente, AAC audible y los dos segmentos de edición (0,80 segundos conservados). Se verificó además la ejecución del exportador vertical anterior.
- A igual resolución, el error de luminancia del texto disminuye en las siete variantes. Ejemplo Vertical 30/70: PSNR 19,95 → 20,10 dB a 1080×1920; con detalle a 1926×3424 llega a 25,47 dB. Retrato con detalle exporta 1920×2400 y Cuadrado dividido 2160×2160. Son mediciones contra el mismo patrón, no porcentajes de legibilidad.
- Editor real con DPR 2 simulado: Vertical dibuja 1026×1824 sobre 506×900 CSS; Retrato 1440×1800 sobre 720×900 CSS; Cuadrado 1800×1800 sobre 900×900 CSS. Mantienen proporción, reproducción y presupuesto de píxeles en pantalla completa. Una vista vertical estrecha a DPR 1 puede seguir usando 720 porque ya supera sus píxeles visibles; se corrigió esa suposición en la prueba, no se forzó un aumento inútil del lienzo.
- Desde la interfaz se exportaron los tres MP4 con detalle: 1926×3424, 1920×2400 y 2160×2160, con audio. Se cerró/reabrió la grabación y se confirmó que cada formato conservó su propio interruptor activado.
- Evidencia: `test-results/compact-clarity-1796959479418/results.json`, con `passed: true`. La fase visual inicial reutiliza los 35 MP4 comparados al ejecutar `COMPACT_UI_ONLY=1` con `COMPACT_REUSE` apuntando a esa carpeta; la fase de interfaz utiliza un perfil nuevo para evitar contaminar la biblioteca anterior de pruebas.

Las pruebas se ejecutaron con patrones sintéticos y perfiles aislados. No se tomaron capturas de la cámara ni de la pantalla personal. No se modificó el capturador, el audio ni el teleprompter. El aumento de resolución no crea detalle ausente en la fuente y puede hacer más costosa la exportación; esa información y las dimensiones se muestran antes de descargar. No se publicó Release en esta tarea.

## Cómo probar

Abre una grabación con fuentes independientes y cambia entre Vertical, Retrato y Cuadrado. La vista previa se adapta automáticamente. Para conservar más píxeles en el MP4, activa **Formato → Conservar detalle de pantalla**, revisa las dimensiones y descarga. Se guarda por separado para cada formato. Apagado conserva la resolución elegida en Ajustes.
