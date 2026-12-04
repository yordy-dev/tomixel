# Recorrido completo de formatos

Autor: yordy-dev. 4 de diciembre de 2026.

Objetivo: entender que se graba una sola sesión y el formato es una presentación posterior de las mismas fuentes.

Salida: 1280×720, 24 FPS, 108 segundos. Interfaz ilustrativa, persistente “SIMULACIÓN DEL DISEÑO PROPUESTO”. Dos zonas: lo que ve el usuario y lo que ocurre por dentro. Un documento ficticio y una silueta de cámara, sin datos personales. Texto de 28–48 px en referencia lógica 1920×1080 (19–32 px en salida). Mensajes inferiores con al menos siete segundos para leerlos. Música existente del proyecto a volumen bajo; sin narración nueva.

## Secuencia

| Tiempo | Lo que ves | Lo que ocurre por dentro |
| --- | --- | --- |
| 0–7 | Preparas pantalla horizontal y cámara. | Se preparan dos fuentes y un reloj compartido. |
| 7–16 | Grabas una explicación continua. | Pantalla, cámara, audio y posiciones del cursor comparten tiempos; no hay cortes automáticos. |
| 16–24 | Detienes y guardas el borrador. | Se conservan las fuentes del proyecto para editar; no se genera cada formato todavía. |
| 24–34 | Editor: Formato → Vertical → Cámara arriba 30/70. | Cambia una distribución de edición, no el contenido original. |
| 34–46 | Fijo: eliges una zona y el ratón puede salir. | El rectángulo de lectura permanece inmóvil sobre la fuente completa. |
| 46–59 | Seguimiento: acompaña la acción hacia ambos bordes. | La trayectoria registrada guía un encuadre suave. La cámara superior no persigue el ratón. |
| 59–68 | Mostrar todo: ves ambas zonas pequeñas. | Se reduce la pantalla completa sin recortarla. |
| 68–77 | Nitidez: un acercamiento muestra menos superficie. | La resolución original limita cuánto puede ampliarse sin perder detalle. |
| 77–88 | Vista previa ligera. | RAM: búferes limitados; disco: fuentes completas. El aumento real debe medirse. Rust no es requisito. |
| 88–99 | Descargar MP4 y resultado vertical. | Se compone y codifica un archivo nuevo desde las mismas fuentes. |
| 99–108 | Puedes volver al horizontal y exportar de nuevo. | Fijo y seguimiento no parten el video. Los cortes solo se hacen si el usuario los solicita. |

Paleta: coral #f2654e, blanco #ffffff, fondo #f5f5f2, texto #20272c. Movimiento de cursor y encuadre con smoothstep, 0,5–1,2 s por recorrido. No flashes, cámara nerviosa, efectos promocionales ni valores inventados de RAM, consumo o velocidad.

La elección de mostrar todo, fijar o seguir se realiza después de grabar en esta propuesta. Una misma elección puede aplicarse al video completo; ajustar tramos sería opcional y no debe parecer un corte de la grabación. Guardar borrador conserva el proyecto; descartarlo deberá eliminar también sus fuentes.

Esto es un prototipo visual de una función futura, no una captura del programa actual. No se cambia Tomixel en esta tarea.
