# Revisión de la muestra de formatos

Fecha: 4 de diciembre de 2026. Autor: yordy-dev.

## Qué muestra

Una simulación de 14 segundos compara un documento horizontal con dos composiciones verticales 30/70: recorte fijo y seguimiento suave. El cursor recorre una fórmula a la izquierda y un botón a la derecha. Al final, la propuesta vuelve a una vista general, mostrando de forma honesta que recuperar todo el contexto reduce el tamaño del texto.

Se eligió una silueta para representar la cámara y un documento ficticio. No se utilizaron rostro, voz ni archivos personales. El video no procede de una nueva función ya implementada ni de Screen Studio, Camtasia o Riverside. No es un benchmark de consumo ni prueba del futuro algoritmo de Tomixel.

## Revisión y corrección

Se revisaron los fotogramas de seguimiento a 3,8 s y vista general a 12,8 s, además del cierre. Se corrigió el recorte de la silueta para que su cuerpo no invada el 70% destinado a pantalla cuando esta se reduce a vista general.

La comprobación posterior `hyperframes check --json` pasó sin errores de ejecución, composición o lint. La auditoría de contraste de texto DOM no encontró texto para evaluar porque el ejemplo está dibujado en Canvas; su resultado no se presenta como una certificación de legibilidad. Las imágenes de referencia se inspeccionaron visualmente.

El sonido se omitió intencionadamente: la muestra compara movimiento y encuadre, sin narración ni música. No debe esperarse audio. El punto más débil es la vista general en el teléfono: el texto pequeño es el compromiso geométrico que se quiere enseñar, no la calidad objetivo para un tramo de lectura detallada.

## Reproducibilidad

`SPEC.md`, `index.html` y `compositions/comparison.html` conservan el proyecto editable. Render local con HyperFrames CLI 0.10.15 y herramientas portátiles FFmpeg/FFprobe, sin modificar PATH global ni las dependencias de Tomixel. Telemetría desactivada para los comandos de creación y render.

La vista previa está en `http://localhost:3036/#project/demo-formatos`. El CLI también ofrece la aplicación de escritorio HyperFrames para continuar editando; no es necesaria para reproducir el MP4.

Validación final del MP4: H.264, YUV420p, 1920×1080, 30 FPS constantes informados, 420 fotogramas leídos, 14,000 segundos, 1.164.318 bytes. Se decodificó el archivo completo sin errores y se inspeccionó un fotograma extraído del MP4 a 3,8 s para confirmar que el seguimiento visible coincide con la composición. Evidencia de formato en `video-validation.json`.

El render local tardó aproximadamente 1 min 47 s usando la ruta drawelement y GPU de hardware según el CLI. Ese tiempo pertenece a esta herramienta de demostración, no mide la velocidad de grabación o exportación de Tomixel.
