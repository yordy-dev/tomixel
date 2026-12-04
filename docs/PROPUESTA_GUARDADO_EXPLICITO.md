# Guardado explícito y descarte de grabaciones

Autor: yordy-dev. Evaluación inicial: Codex.

Fecha: 3 de diciembre de 2026. Hipótesis de trabajo para conversar; sin implementación ni revisión Goldfish.

## Problema comprobado

El editor muestra «Sin guardar», pero RecordingStore.finish() registra el video como borrador persistente en .pending. Salir del editor no lo elimina. Además, Preview.exportVideo() guarda el original antes de abrir el diálogo de exportación: cancelar ese diálogo también deja el original guardado. El descarte existente utiliza la Papelera, por lo que no libera inmediatamente todo el espacio.

## Propuesta

- Convertir el indicador superior en «Guardar grabación», con icono de guardar, borde coral y contraste visible. Tras un guardado exitoso, mostrar «Guardada». Evitar que dos botones distintos parezcan dos pasos obligatorios de guardado.
- Mantener el archivo temporal solo mientras se revisa esa toma. Al abandonar la pantalla sin guardarlo, eliminar el original temporal, su entrada de biblioteca y las copias derivadas del editor. El descarte de estos borradores debe ser directo, sin Papelera.
- Mostrar junto al botón una frase breve: «Si sales sin guardar, esta grabación se eliminará». No tratar minimizar como abandonar la revisión.
- Guardar conserva la grabación en la biblioteca. Exportar conserva el MP4 elegido por el usuario; no debe guardar automáticamente otro original si no pulsó Guardar, ni conservar nada adicional al cancelar la exportación.
- Cubrir Volver, Grabar otra vez, navegación y cierre de la revisión. Mientras se guarda o exporta, esperar a que termine o se cancele la operación antes de eliminar su entrada.
- Resolver también los cierres inesperados: los temporales abandonados deben limpiarse al siguiente arranque si se adopta la regla estricta solicitada, en lugar de reaparecer indefinidamente como recuperados.

## Decisiones que faltan cerrar

El guardado automático y la recuperación actual de borradores contradicen «solo se conserva al pulsar Guardar». Habría que ajustar ambos, no solo cambiar el botón. El borrado inmediato evita acumulación, pero salir por accidente también pierde la toma; la frase visible debe informar esa consecuencia.

La propuesta describe el comportamiento futuro. La limpieza de grabaciones antiguas requiere acordar su alcance; no se ha borrado ninguna. Las grabaciones ya guardadas explícitamente se conservarían. El teleprompter queda fuera de este trabajo.

## Evaluación

Recomiendo el botón superior y el descarte de tomas sin guardar, con una regla única y visible. Recomiendo separar claramente guardar en biblioteca de exportar un MP4 para evitar duplicados. No recomiendo limitar el cambio al aspecto del botón: el comportamiento actual seguiría acumulando archivos.

## Propuesta de organización del editor

Reunir las acciones y datos que hoy están al final en una cabecera compacta sobre el video, sin duplicar una barra de acciones debajo de la línea de tiempo.

```text
Así quedó tu grabación

[ Nombre de la grabación · editar ]   [ Guardar ] [ Exportar MP4 ] [ ⋯ ]
Duración · Tamaño · Fecha de creación
Si sales sin guardar, esta grabación se eliminará.

[                           VIDEO                           ]
[               Reproducción y controles del video         ]

LÍNEA DE TIEMPO AVANZADA
[            Miniaturas, audio y selección de tramos         ]
[             Eliminar tramo · Deshacer · Rehacer             ]
```

Guardar y Exportar MP4 quedan visibles. El menú superior de tres puntos reúne Abrir ubicación, Grabar otra vez y Descartar/Eliminar, con textos completos dentro del menú. El nombre se edita en la propia cabecera. Duración, tamaño y fecha ocupan una línea secundaria que puede ajustarse a dos en ventanas estrechas. El aviso de descarte solo aparece mientras la toma esté sin guardar.

La agrupación evita convertir el encabezado en una fila de siete botones. La zona del video conserva su espacio. Al bajar, el usuario encuentra únicamente herramientas de edición y los cortes, sin repetir nombre, estadísticas ni botones de guardado. Para ventanas con poca altura puede fijarse una barra compacta de acciones al desplazarse, cuidando que no tape el video ni la línea de tiempo.

Esta sección es una propuesta para revisar con el usuario. No cambia el producto ni amplía el alcance al teleprompter.

## Boceto ajustado: controles dentro del reproductor

El usuario propone ubicar los datos y el transporte sobre la propia imagen del video. Se mantiene fuera del reproductor únicamente el nombre editable y las acciones de archivo.

```text
[ Nombre editable ]                [ Guardar ] [ Exportar MP4 ] [ ⋯ ]
┌──────────────────────────────────────────────────────────────────┐
│                                           Creado: fecha y hora   │
│                                                                  │
│                              VIDEO                               │
│                                                                  │
│ [|◀] [▶] [▶|] 00:12                    Duración: 02:30 · 45 MB    │
└──────────────────────────────────────────────────────────────────┘
LÍNEA DE TIEMPO AVANZADA
[          tramo seleccionado: botón contextual «Cortar»           ]
```

Las flechas representan un fotograma atrás y adelante. Se recomienda que funcionen también durante reproducción, pausando al pulsarlas para mostrar el fotograma preciso; Play continúa desde ese punto. Un salto de un solo fotograma conservando reproducción es técnicamente posible, pero su efecto apenas se percibe mientras el tiempo sigue corriendo. No prometer exactitud por fotograma sin validar la cadencia y los tiempos reales del material.

Para cortar: arrastrar sobre el tramo, mostrar una sola acción «Cortar» junto a la selección y aplicarla al pulsar. En este flujo Cortar significa quitar la selección del resultado. Mostrar el resultado inmediatamente en la previsualización. El tramo retirado permite «Restaurar» si hubo un error; Deshacer/Rehacer dejan de ocupar una fila permanente y pueden conservarse en un menú de edición. No eliminar al seleccionar, porque el usuario también necesita explorar y posicionarse sin alterar el video.

Pendiente de aprobación: posición final de los controles, pausa al avanzar un fotograma y acción contextual de corte. No se ha implementado esta organización.

## Implementado: solo la distribución superior aprobada

El usuario autorizó aplicar el dibujo del reproductor y pospuso expresamente los cambios de corte a otro chat. Se implementó:

- Nombre editable, botón Guardar con borde coral, Exportar MP4 y menú de opciones encima del reproductor.
- Fecha de creación dentro del reproductor arriba a la derecha.
- Controles de fotograma anterior, reproducción/pausa y fotograma siguiente dentro del reproductor abajo a la izquierda. El avance por fotograma pausa la reproducción y parte del tiempo real del video.
- Duración y tamaño dentro del reproductor abajo a la derecha.
- Menú superior para Capturar, Abrir ubicación, Grabar otra vez y Descartar grabación. Se cierra con Escape o al hacer clic fuera.
- Retirada la sección inferior duplicada de nombre, datos y acciones. Se conservó la sección de edición de cortes exactamente igual.

Esta etapa no implementa el borrado automático ni cambia las reglas de guardado/exportación; esas decisiones anteriores siguen como propuesta. Tampoco modifica el teleprompter ni los motores de audio, cámara o grabación.

Verificación: la prueba de diseño falló antes del cambio por no existir la cabecera única. Después pasó en ventanas de 980 y 760 píxeles: posiciones sin superposición ni desbordamiento, datos dentro del reproductor, avance/retroceso por fotograma incluso durante reproducción, nombre editable, guardado real, menú y exportación real MP4. La biblioteca mantuvo los cortes intactos. Comparación textual confirmó que la sección de cortes coincide con la anterior. Compilación, TypeScript y 12 pruebas generales correctos. No se tomaron capturas.

Archivos del producto modificados en esta etapa: src/screens/Preview.tsx y reglas del editor en src/styles.css. Prueba: node tests/preview-layout.mjs.

## Ajuste posterior: video visible y reproducción continua

Por pedido del usuario se retiraron el fondo y los bordes de los datos y controles dentro del reproductor, incluyendo el fondo al pasar el mouse. La legibilidad se mantiene con sombras limitadas a las letras e iconos, sin panel rectangular.

Las flechas de fotograma ahora conservan el estado previo del video: al avanzar o retroceder mientras reproduce, sigue reproduciendo; si estaba pausado, permanece pausado. Este comportamiento sustituye la recomendación inicial de pausar siempre. La selección de cortes mantiene su comportamiento anterior.

Se actualizó la prueba: falló primero con los fondos oscuros existentes y pasó tras el cambio. Verificó transparencia de los tres grupos, ambas direcciones en reproducción y pausa, progresión del tiempo tras retroceder, distribución a dos anchos, guardado y exportación. Compilación y 12 pruebas generales correctas. Sin cambios en teleprompter, audio, cámara ni motor de grabación; sin capturas de pantalla.

## Controles al pasar el mouse y pantalla completa

- Los datos y controles se ocultan al retirar el mouse del reproductor. Aparecen con una transición breve al entrar. También son accesibles con foco de teclado.
- Se retiró el límite fijo de 360px que comprimía la altura del video mientras mantenía todo el ancho; el reproductor normal sigue ahora la proporción real del archivo. No se recorta ni estira la imagen. En pantalla completa se conserva la imagen entera; una proporción distinta de la del monitor puede requerir espacio libre.
- El botón de pantalla completa amplía el reproductor junto con sus controles. Permite Play/pausa, retroceso, avance y salida mediante el mismo botón o Escape. En pantalla completa los controles desaparecen tras 2,2 segundos sin movimiento del mouse y reaparecen al moverlo.
- Durante reproducción las flechas saltan 5 segundos y mantienen la reproducción. En pausa desplazan un fotograma y mantienen la pausa. Sus iconos y etiquetas indican la acción correspondiente.
- Se autorizó la Fullscreen API únicamente para el contenido local de la ventana principal, conservando los controles de origen existentes. No se modificó el teleprompter ni el motor de grabación.

La prueba específica falló inicialmente porque los controles eran permanentes. Pasó con la corrección y comprobó ocultación al salir, proporción del video en dos anchos, saltos de 5 segundos, fotogramas en pausa, ocupación completa de la pantalla, ocultación por inactividad, reaparición al mover el mouse, controles dentro de pantalla completa y salida por botón/Escape. También guardó, renombró y exportó el archivo. Se confirmó que la sección de cortes continúa idéntica. Compilación y 12 pruebas generales correctas. No se tomaron capturas.

Referencia de API: [Electron: permisos de la sesión](https://github.com/electron/electron/blob/v34.5.8/docs/api/session.md). La validación de pantalla completa se realizó en la app local con Electron 34.3.0.

## En conversación: reducir desplazamientos del mouse

El usuario encuentra incómodo buscar cada botón y llegar a una esquina para pantalla completa. Se investigaron referencias de reproductores; esta sección es una propuesta, sin implementación.

- Un clic en la imagen para Play/pausa, manteniendo los botones existentes como alternativa.
- Doble clic en la imagen para entrar/salir de pantalla completa, conservando el estado de reproducción. La resolución del clic simple y doble debe impedir pausas o reanudaciones intermedias accidentales.
- Una barra de progreso fina en el reproductor para saltar a un momento directamente o arrastrar el indicador. La línea de tiempo avanzada sigue dedicada a edición.
- Ampliar la superficie transparente pulsable de los botones sin agrandar sus iconos ni añadir fondos permanentes.
- Mantener los saltos actuales de 5 segundos en reproducción y un fotograma en pausa. No añadir atajos obligatorios ni zonas invisibles con comportamientos distintos para el clic simple.

Referencias consultadas: [Video.js: acciones de clic y doble clic](https://legacy.videojs.org/guides/options/), [YouTube: navegación precisa por el video](https://support.google.com/youtube/answer/12825599?co=GENIE.Platform%3DDesktop), [QuickTime: controles al pasar el puntero](https://support.apple.com/en-ca/guide/quicktime-player/qtp6cee0761b/mac).

## Integración aprobada: gestos, progreso y controles temporales

El usuario aprobó el boceto y pidió el mismo comportamiento de inactividad en vista normal y pantalla completa. Se integraron:

- Clic sobre la imagen para reproducir/pausar. Un breve reconocimiento del clic evita ejecutar inmediatamente la acción simple durante un doble clic; el botón de Play sigue respondiendo directamente.
- Doble clic sobre la imagen para entrar/salir de pantalla completa, conservando el estado previo de Play/pausa. Los clics en botones y barra no disparan el gesto de la imagen.
- Barra de progreso fina con una zona pulsable mayor que su trazo. Un clic busca una posición; al arrastrar se pausa temporalmente para revisar y se retoma al soltar solo si antes estaba reproduciendo. Se respetan los límites del video y el estado pausado.
- Controles y datos visibles al entrar o mover el mouse; se desvanecen tras 2 segundos de inactividad en ambas vistas o al salir del reproductor. Durante una pulsación o arrastre permanecen visibles. Se conservó el acceso con teclado.
- Superficies transparentes mayores para pulsar los botones, manteniendo el tamaño de los iconos y sin fondos permanentes. El video sigue ocupando su recuadro con su proporción real.

Validación: la prueba falló primero porque la vista normal no ocultaba los controles por inactividad. La prueba ampliada pasó con clic simple, doble clic desde pausa y desde reproducción (sin eventos intermedios de Play/pausa en los casos probados), clic y arrastre de progreso, mantenimiento de controles durante un arrastre superior a 2 segundos y conservación de Play/pausa. También pasó en pantalla completa, con salida mediante botón/Escape, guardado, nombre y exportación. Las 12 pruebas generales y compilación pasaron. Se confirmó nuevamente que la sección de cortes no cambió. No se tomaron capturas.

Esta integración solo cambia el reproductor de Preview.tsx y sus estilos. El teleprompter, audio, cámara, grabación y reglas de guardado/descarte permanecen sin modificaciones en esta etapa.

## Nueva aclaración del usuario: borrador y MP4

El usuario pide confirmar antes de salir con la flecha cuando la toma no se haya guardado. Define Guardar como conservar un borrador editable en Tomixel y Descargar como crear el MP4 en el destino elegido. Esta aclaración sustituye la propuesta anterior de salir descartando sin aviso.

Flujo propuesto para evaluar:

1. Sin guardar: la toma es temporal y está disponible mientras se revisa.
2. Guardar borrador: permanece en Tus grabaciones para reproducirla o continuar editándola. Se conserva hasta que el usuario la elimine.
3. Descargar MP4: crea el archivo final elegido por el usuario. No debe crear además otro borrador automáticamente. Si ya había un borrador guardado voluntariamente, no se borra por descargarlo.

Al salir con una toma sin guardar, mostrar: «Esta grabación no está guardada. Si sales, se eliminará junto con sus archivos temporales». Acciones: Guardar borrador, Salir y eliminar, Seguir editando. Guardar debe completarse con éxito antes de abandonar la revisión; si falla, no eliminar la toma.

Conviene aplicar la misma regla a las demás acciones que abandonan la toma, como Grabar otra vez o cerrar la revisión. Minimizar conserva la revisión. Los borradores guardados no deben recibir el aviso de toma sin guardar, salvo cambios pendientes que realmente requieran una decisión.

Se recomienda nombrar las acciones «Guardar borrador» y «Descargar MP4» para hacer visible la diferencia. Este apartado recoge la opinión y el flujo planteado, todavía sin implementación ni eliminación de archivos existentes. El teleprompter sigue fuera del alcance.

## Implementación aprobada: guardar, descargar y confirmar la salida

Se aplicó el flujo anterior. «Guardar borrador» conserva el original y los cortes en la biblioteca; «Descargar MP4» genera el archivo elegido sin guardar además un borrador. Si ya existe un borrador guardado, descargarlo no lo elimina. El guardado automático al detener dejó de aplicarse y se retiró su interruptor de Ajustes; la preferencia antigua se admite para compatibilidad.

Al abandonar una toma sin guardar mediante la flecha, Grabar otra vez, navegación desde la bandeja o cierre de la revisión, se ofrece Guardar borrador, Salir y eliminar o Seguir editando. Guardar debe completarse antes de salir. Cancelar o un error de guardado mantienen la toma abierta. Minimizar conserva la revisión. El cierre de la ventana mantiene el comportamiento de segundo plano después de resolver la toma; Salir por completo termina la aplicación después de resolverla. Si hay una grabación en curso, la salida ofrece detenerla y revisarla antes de decidir qué conservar.

Salir y eliminar borra el original temporal, su entrada de biblioteca y la caché del editor; no utiliza la Papelera y conserva los MP4 descargados. Un borrador guardado sale sin aviso de toma temporal. Si cambió el nombre, puede guardarlo, conservar el nombre anterior o seguir editando. La biblioteca distingue Borrador de Sin guardar. Las grabaciones anteriores no se eliminaron en bloque y la recuperación tras un cierre inesperado se conserva.

Verificación sin capturas:

- La prueba nueva falló antes del cambio porque la flecha abandonaba la revisión sin confirmar. Después pasó con cancelación, guardado, eliminación, descarga cancelada y completada, conservación de otros borradores y del MP4 descargado, cambios del nombre, reinicio, cierre de ventana, minimización y salida completa desde la revisión. También comprobó que un error al guardar no elimina la toma.
- Prueba de almacenamiento: descarte permanente de temporales, rechazo de descarte temporal de un borrador guardado y ausencia de recuperación de la toma eliminada al reabrir el almacén.
- Compilación y TypeScript correctos; 13 pruebas generales correctas.
- Prueba del reproductor correcta: controles temporales, gestos, progreso, saltos, fotogramas, pantalla completa, disposición, nombre, guardado y MP4.
- Prueba de audio correcta en vista previa y MP4 con y sin cortes; el original conservó su hash. Pico del MP4 sintético de prueba: −4,3 dBFS, con señal en ambos canales.
- Se verificó que el JSX de la sección de cortes sigue idéntico al de HEAD. El teleprompter no se modificó en esta etapa.

Comandos: `npm run build`, `npm test`, `node tests/drafts.mjs`, `node tests/preview-layout.mjs`, `node tests/audio-playback.mjs`. Los diálogos se resolvieron automáticamente en perfiles aislados; las pruebas usaron clips sintéticos y archivos reales. No se grabó de nuevo la voz del usuario ni se publicó un instalador o cambios en GitHub en esta etapa.
