# Diagnóstico del teleprompter

Fecha: 3 de diciembre de 2026. Revisión sin cambios en el código del producto.

## 1. Recuadro al moverlo

Comprobado en este equipo: Windows 10 19045 y SPI_GETDRAGFULLWINDOWS=0, también registrado como DragFullWindows=0. Windows tiene desactivado mostrar el contenido completo al arrastrar ventanas. El arrastre nativo puede representar el movimiento mediante un contorno del sistema.

La ventana del teleprompter ya solicita setContentProtection(true), incluso antes de empezar la captura. Esa protección corresponde a la ventana; no demuestra que un contorno adicional dibujado por Windows quede excluido. La configuración de arrastre es el principal indicio para el rectángulo descrito, pero esta revisión no reprodujo el artefacto en una grabación nueva y no lo presenta como causa confirmada por video.

Además, el teleprompter combina transparent:true con resizable:true, combinación con limitaciones documentadas por Electron.

Propuesta: controlar el desplazamiento dentro de Tomixel, sin el contorno del arrastre nativo y sin cambiar preferencias globales de Windows. Mantener la exclusión de captura durante toda la vida de la ventana y revisar el redimensionado nativo, conservando los ajustes de ancho existentes. Verificar con un video de movimiento, no solo con isContentProtected().

## 2. Sigue visible al detener

Confirmado por el código: RecorderEngine.stop() detiene MediaRecorder y publica finishing; el estado final oculta la cámara, pero no invoca hideTeleprompter(). La ventana del guion tiene un ciclo de vida independiente y sigue visible.

Propuesta: al finalizar o cancelar una grabación, ocultar el teleprompter y pausar su lectura. Conservar texto y posición de lectura para volver a abrirlo. Evitar que un ready-to-show pendiente lo muestre después de haber detenido la grabación.

## Validación propuesta

- Abrir el teleprompter antes y durante una grabación; moverlo repetidamente y revisar el archivo final buscando contornos o rectángulos.
- Detener desde el menú flotante y comprobar que se oculta inmediatamente y no reaparece por una apertura pendiente.
- Reabrir y comprobar texto y posición de lectura conservados.
- Confirmar que no cambian audio, cámara ni zoom.

Referencias: [Microsoft: SPI_GETDRAGFULLWINDOWS](https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-systemparametersinfoa), [Electron: protección de captura](https://github.com/electron/electron/blob/v34.5.8/docs/api/base-window.md), [Electron: limitaciones de ventanas transparentes](https://www.electronjs.org/docs/latest/tutorial/custom-window-styles#limitations).

## Corrección implementada y comprobada

Tras la aprobación del usuario, se sustituyó exclusivamente el arrastre del encabezado del teleprompter por movimiento controlado mediante el cursor de Windows. Usa captura del puntero y actualizaciones limitadas a un fotograma de la interfaz; no entra en el arrastre nativo ni cambia DragFullWindows. La protección de captura permanece activa. Los ajustes y el redimensionado existentes se conservan.

Al publicar el estado finishing, o cancelar una grabación en preparación, el proceso principal oculta el teleprompter. Su evento de visibilidad pausa la lectura y conserva el punto de desplazamiento. Se añadió estado de apertura solicitada para impedir que ready-to-show vuelva a mostrar una ventana que ya se pidió ocultar.

Secuencia y evidencia:

1. La prueba de apertura seguida inmediatamente por ocultación falló antes del cambio: la ventana reaparecía al terminar de cargar. Pasó después.
2. Se grabó una pantalla con fondo de prueba uniforme. Un arrastre real del mouse desplazó el teleprompter unos 300 × 120 píxeles.
3. Se analizó el video decodificado durante el arrastre, sin tomar capturas ni cambiar configuraciones globales de Windows. La fracción máxima de píxeles distintos del fondo fue 0,000505 (aproximadamente 0,05%, compatible con el cursor); no apareció la ventana ni un contorno rectangular. Se excluyó de esta medición el primer segundo de transición de cuenta regresiva para evaluar específicamente el movimiento solicitado.
4. Detener desde el menú flotante ocultó la ventana y pausó la lectura. Al reabrirla, el desplazamiento seguía conservado.
5. Compilación y TypeScript correctos, 12 pruebas unitarias generales correctas y git diff --check sin errores de espacios. Prueba específica: node tests/teleprompter.mjs.

Los cambios de este trabajo se limitaron al teleprompter, su puente IPC y su cierre al finalizar. Las correcciones de audio anteriores y los motores de cámara/zoom no se modificaron en esta tarea.

## Ampliación tras la prueba del usuario

La primera validación no cubría reabrir el guion durante una grabación ni trabajar en una ventana situada detrás. Se añadieron esos casos después del nuevo reporte.

- La prueba reprodujo que los clics sobre el guion no llegaban a la aplicación del fondo (0 clics recibidos). Ahora la zona del texto deja pasar clics, selección y rueda mediante setIgnoreMouseEvents; el encabezado, botones y bordes de redimensionado permanecen interactivos. El seguimiento del puntero se detiene al ocultar o destruir la ventana.
- El teleprompter se fija encima de las ventanas y se muestra sin quitar el foco a la aplicación que se esté utilizando. Cambiar el foco no lo oculta.
- La prueba más exigente reprodujo una inclusión del rectángulo al ocultar y volver a mostrar el teleprompter durante la captura (aproximadamente 24% de la zona analizada). Windows seguía informando WDA_EXCLUDEFROMCAPTURE=0x11; comprobar solo esa bandera era insuficiente.
- La reapertura refresca la exclusión con la ventana a opacidad cero y espera 180 ms de composición antes de revelar el contenido. No se desactiva la protección mientras el guion está visible. Se elimina también la sombra nativa de esa ventana. Detener cancela cualquier revelado pendiente.

Verificación final: compilación y TypeScript correctos; 12 pruebas generales correctas. La prueba específica comprobó con entrada nativa del mouse: clic y rueda al fondo, selección de texto debajo del guion, botones de lectura utilizables y encabezado aún por encima de la ventana enfocada. Verificó el cierre al detener, lectura conservada y exclusión en el video al reabrir, mover y activar zoom. La fracción máxima de píxeles diferentes del fondo fue 0,001364 (0,136%, compatible con el cursor ampliado); no apareció el rectángulo. No se tomaron capturas de pantalla.

Esta ampliación solo modifica el gestor del teleprompter y su prueba. No altera los motores ni ajustes de audio, cámara o zoom ni las preferencias globales de Windows.

Referencia: [Electron: paso de eventos de mouse y protección de captura](https://www.electronjs.org/docs/latest/api/browser-window). La documentación indica que la protección se aplica en una composición de escritorio posterior; la reproducción concreta y las cifras anteriores son mediciones locales.

## Rueda sobre el encabezado

Se añadió únicamente el desplazamiento manual del guion al girar la rueda sobre el encabezado «Teleprompter». Hacia arriba retrocede y hacia abajo avanza, respetando los límites del texto. Ese movimiento pausa la lectura automática; pulsar Leer continúa desde el punto elegido. La zona central conserva el paso de eventos a la aplicación del fondo. No se añadió ancho, controles, atajos ni cambios en el redimensionado.

La prueba de rueda nativa falló antes del cambio porque la lectura seguía avanzando. Después comprobó ambos sentidos, pausa, posición estable y continuación sin reinicio. También pasaron la selección de texto detrás, los botones, arrastre, reapertura, ocultación al detener y análisis del video sin rectángulo del teleprompter (fracción diferente del fondo: 0,001364). Compilación y 12 pruebas generales correctas. No se tomaron capturas.

El cambio de producto de esta etapa se limita a src/screens/Teleprompter.tsx. Audio, cámara, zoom y protección de captura conservan su código anterior.
