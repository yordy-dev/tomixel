# Nitidez de las plantillas horizontales

10 de diciembre de 2026. Evaluación solicitada; no se modificó código de la aplicación ni se publicó una versión nueva. El usuario confirma que el problema aparece en la vista previa y en el MP4 descargado.

## Evidencia del código actual

- `src/components/VerticalPreview.tsx`, método `paint`: el lienzo horizontal se dibuja siempre a 1280×720, aunque la fuente o la pantalla de reproducción tengan más resolución.
- `shared/presentation.ts`, registro `designs`: Estudio reserva un 67% del ancho y alto para la pantalla; Ventanas 73%, Presentación 76%, Esquina 78% y Ambiente 86%. Esencial utiliza el lienzo completo. Se conserva toda la pantalla dentro de ese espacio, por lo que se reducen sus letras y detalles.
- Estudio dispone de unos 858×482 píxeles para la pantalla en la vista previa. En una salida 1920×1080 dispone de 1286×724. Una fuente 1920×1080 pierde detalle al reducirse a ese rectángulo. Es un ejemplo calculado con la geometría del código, no una medición del archivo del usuario.
- `src/services/presentation-render.ts` no configura calidad alta de interpolación. Canvas utiliza por defecto calidad `low`; la mejora efectiva debe medirse en el motor que usa la app.
- El MP4 se recompone desde las fuentes independientes en `electron/main/presentation-export.ts`, no desde el lienzo de vista previa de 720p. Su reducción depende de la resolución de salida y de la plantilla; mejorar solo la vista previa no resuelve las dos rutas.
- `exportPresentationWidth` calcula la salida según resolución global, sin compensar la fracción que ocupa la pantalla en cada diseño. La salida Nativa conserva el tamaño del lienzo, no necesariamente el detalle original dentro de la ventana de pantalla.
- Los escalados del exportador no eligen explícitamente otro algoritmo. FFmpeg documenta bicúbico como valor predeterminado de `sws_flags`, además de alternativas como Lanczos. No hay evidencia de que se esté usando bilineal rápido.

## Solución propuesta

1. Calcular la resolución de vista previa según su tamaño visible, densidad de píxeles y fuentes, con presupuesto de recursos; quitar el límite horizontal fijo de 720p y configurar un remuestreo apropiado para texto.
2. Mejorar el escalado de las fuentes independientes durante la exportación y comparar métodos con texto pequeño. Evitar halos de sobreenfoque y ampliaciones presentadas como detalle recuperado.
3. Informar y ajustar la resolución de salida teniendo en cuenta el espacio real que ocupa la pantalla. No cambiar silenciosamente una exportación solicitada a 1080p por otra a 4K. Una opción de conservar detalle puede aumentar el lienzo cuando sea necesario, indicando el tamaño y el coste. Por ejemplo, conservar aproximadamente 1920 píxeles de pantalla en Estudio requiere un lienzo de unos 2866 píxeles de ancho, ajustado a dimensiones de codificación válidas.
4. Conservar diseños, audio, teleprompter y comportamiento de grabación. Medir legibilidad sobre el mismo texto y la misma toma: Original, seis vistas previas y sus MP4, tanto en reproducción como en pausa. Comprobar también fluidez y consumo.

Una ventana de pantalla más pequeña en un video de 1080p no puede contener el mismo detalle que la pantalla completa de 1080p. Para conservarlo hace falta una salida mayor o mostrar menos contenido mediante recorte/acercamiento. Aumentar bitrate o aplicar enfoque por sí solos no eliminan ese límite.

Las pruebas anteriores comprobaron geometría, color, máscaras, cortes y audio; no midieron legibilidad de texto. El fallo del usuario aún no se ha reproducido con su archivo concreto ni se ha medido una mejora: esta entrega es diagnóstico y propuesta.

Fuentes técnicas: [Canvas: imageSmoothingQuality](https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/imageSmoothingQuality), [FFmpeg Scaler](https://ffmpeg.org/ffmpeg-scaler.html).
