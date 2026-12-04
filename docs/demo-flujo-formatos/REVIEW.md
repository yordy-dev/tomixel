# Revisión del recorrido completo

Autor: yordy-dev. 4 de diciembre de 2026.

## Intención

Explicar el flujo de principio a fin a una persona que no distingue todavía captura, composición y exportación. Un documento y la cámara ilustrativa se mantienen como el mismo ejemplo durante toda la película. La izquierda muestra las acciones del usuario; la derecha explica qué se conserva y qué cambia por dentro.

La muestra anterior de 14 segundos solo comparaba encuadres y era insuficiente para explicar el proceso. Esta versión dedica 108 segundos a iniciar, grabar, detener, guardar borrador, escoger formato, comparar tres modos, explicar calidad y consumo y descargar el resultado.

## Decisiones de claridad

- La misma sesión tiene fuentes sincronizadas; las barras paralelas de pantalla, cámara, audio y cursor no representan cortes.
- Fijo mantiene la zona escogida. Seguimiento desplaza el encuadre. Mostrar todo reduce la fuente completa. Los tres selectores se ven juntos en el editor ilustrativo.
- El aumento de RAM y disco es posible y no tiene un porcentaje inventado. La propuesta de vista previa ligera y búferes limitados no se presenta como rendimiento medido.
- El límite de nitidez se explica sin afirmar que exportar a más resolución recupera píxeles ausentes.
- El resultado es un nuevo MP4; el borrador conserva las fuentes y permite volver a exportar. Descartar deberá eliminar las fuentes asociadas.
- La interfaz y los controles nuevos están marcados como simulación. No se implementa ninguna función de Tomixel en esta tarea.

## Material y validación visual

Se utilizan un documento ficticio, una silueta y música instrumental ya existente en el proyecto. No se incorporan rostro, voz ni grabaciones personales. No se eligió narrador sin autorización del usuario.

Se revisaron fotogramas de grabación, selección de formato, fijo, seguimiento, RAM, exportación y cierre. Se ajustó la pantalla para conservar su proporción y se añadieron selectores de modo visibles. La comprobación final `check --json` pasó, incluyendo audio, sin errores de ejecución o composición. El texto dibujado en Canvas requiere revisión visual: la auditoría de contraste DOM no certifica su legibilidad.

El sonido es un acompañamiento bajo, sin narración. El archivo final contiene AAC durante los 108 segundos. Se midió un pico de −24,1 dB y media de −42,0 dB: se eligió deliberadamente una música tenue para no distraer de la lectura. El audio fue analizado, no escuchado por esta revisión.

El punto más débil es la lectura en pantallas pequeñas: los textos importantes están al pie y se dejan varios segundos, pero conviene usar pantalla completa o pausar para examinar los controles del editor.

## Entrega

Proyecto editable en esta carpeta. Vista previa: `http://localhost:3037/#project/demo-flujo-formatos`. Puede seguir editándose también con la aplicación de escritorio HyperFrames si se desea.

MP4 terminado: `Tomixel-flujo-completo-formatos.mp4`, H.264/AAC, 1280×720, 24 FPS, 2.592 fotogramas y 108 segundos exactos; 5.157.558 bytes. Se decodificó el archivo completo sin errores. Se inspeccionó también un fotograma del MP4 a 81 segundos para comprobar que el segundo tramo del render conserva la escena de RAM y sus mensajes.

El render local tardó unos 2 min 57 s con dos trabajadores, según el CLI. Ese dato describe únicamente la producción de esta simulación; no mide consumo ni rendimiento de Tomixel. Los cambios de esta entrega se limitan al proyecto de video y su documentación.
