# Corrección aprobada de nitidez horizontal

10 de diciembre de 2026. Base `42ae6e2`; respaldo `codex/respaldo-antes-nitidez-20261210`; trabajo en `codex/nitidez-horizontal`. Se conservan las propuestas previas sin seguimiento.

El usuario aprobó implementar el diagnóstico `DIAGNOSTICO_NITIDEZ_HORIZONTAL.md` y terminar las comprobaciones, conservando plantillas y funcionamiento. Se aplica ub-mode y el diseño acotado de EGM sobre ese alcance ya aprobado, sin solicitar otra aprobación ni ejecutar una revisión Goldfish.

## Contrato y decisiones

- No cambiar las coordenadas, tamaños relativos, fondos ni posiciones de ninguna plantilla; tampoco captura, audio, zoom, teleprompter o cortes.
- Dibujar la vista previa horizontal según su tamaño visible y densidad física, con presupuesto de 2560 píxeles de ancho reproduciendo y 3840 en pausa. Los formatos no horizontales mantienen su resolución de vista previa actual. Observar cambios de tamaño, pantalla completa y salida de reproducción, con liberación de observadores y eventos.
- Mejorar el remuestreo Canvas y evitar pintar dos veces la pantalla cuando Mostrar todo está completo. Restablecer los parámetros de calidad después de cambiar dimensiones del lienzo.
- Mejorar el escalado horizontal de FFmpeg desde las fuentes independientes. Mantener la ruta de audio, máscaras, duración y cortes.
- Ofrecer Conservar detalle como opción explícita y persistente en Formato horizontal. Mostrar las dimensiones antes de exportar. Apagado mantiene la resolución elegida. Encendido calcula el tamaño según la región útil de pantalla y el recorte original, con límite de 4K y aviso si ese límite impide conservar todos los píxeles. No convertir silenciosamente una elección de 1080p en 4K.
- Compartir el cálculo de salida entre interfaz, imágenes de composición y exportador. Los borradores anteriores siguen siendo válidos y no activan la opción automáticamente.

## Verificación prevista

Pruebas de geometría conservada, tamaño adaptativo, límites, persistencia y exportación elegida/Conservar detalle. Comparación de texto pequeño sobre una misma fuente en las seis plantillas: original, vista anterior y nueva, y MP4. Comparar también a igual resolución, medir fluidez y conservar audio/cortes. Validar el reproductor original y los formatos ya aprobados. Dejar la aplicación compilada abierta, sin publicar otra Release en esta tarea.

## Registro

- Inspección de renderizado, geometría y exportación. Confirmado el límite fijo de 1280×720 y el espacio útil de cada plantilla.
- Documentación verificada de Canvas/ResizeObserver y filtros scale de FFmpeg; se usan opciones compatibles con el ejecutable local, no parámetros recientes sin comprobar.
- Prueba inicial de calidad falló antes de existir el cálculo común; se implementa ese cálculo y se verifica primero.

## Resultados

- Compilación de TypeScript, interfaz y Electron aprobada. Permanece el aviso previo sobre el tamaño del paquete principal.
- 35 pruebas unitarias aprobadas. Incluyen 4K, fuente ultrapanorámica y vertical, recorte de área, formatos no horizontales, borradores anteriores y validación de la opción nueva.
- `tests/horizontal-clarity.mjs`: comparación contra el código publicado `42ae6e2`, con una fuente 1920×1080 de texto de 14, 16, 18 y 20 píxeles. Las seis vistas previas nuevas retienen más información que la simulación anterior de 720p ampliada a 1080p. Los trece MP4 comparados conservan geometría, duración editada y AAC.
- A igual salida 1080p, el PSNR de luminancia en la región de texto mejora en las seis plantillas. En Estudio pasa de 20,66 a 20,84 dB; con Conservar detalle y salida 2880×1620 llega a 25,24 dB. Es una medida de error de imagen contra la misma fuente, no un porcentaje de legibilidad ni una evaluación OCR.
- Editor real: pantalla completa 1600×900 sin el límite de 1280×720, calidad alta después del redimensionado, reproducción, opción persistente al reabrir y cambio explícito entre salida 2880×1620 y 1920×1080. El MP4 producido por la interfaz conserva audio audible (pico −5,2 dBFS en la señal de prueba).
- Evidencia: `test-results/horizontal-clarity-1796940321266/results.json`. Los tiempos de envío de comandos Canvas no incluyen la finalización en GPU; no se usan para afirmar FPS reales.
- Regresión del catálogo en Electron aprobada: seis diseños en vista previa y MP4 de Esencial, Estudio, Vertical con seguimiento, Retrato y Cuadrado con cámara circular, con cortes y audio. Evidencia: `test-results/presentation-editor-1796940616986/results.json`.
- Regresión del reproductor original aprobada: clic/doble clic, pantalla completa, controles que se ocultan, arrastre, nombre, borrador y exportación, conservando los cortes. Ejecución: `test-results/preview-layout-1796940720660`.
- Crapper: complejidad máxima 8 en los módulos revisados. Dryer: sin candidatos de duplicación al umbral 0,80. Mutator: los diez mutantes seleccionados del cálculo de tamaño y detalle fueron detectados.
- Revisión React: la resolución es un valor derivado compartido, el cambio no añade otro decodificador y se liberan observadores, eventos y fotogramas programados. No se hicieron capturas de la interfaz ni se usaron subagentes; las imágenes generadas son patrones de texto de prueba.

La prueba gráfica utiliza contenido estático y clips cortos. No se promete rendimiento idéntico en todos los equipos, ni recuperación de detalle que no exista en la fuente. El mayor tamaño del lienzo se activa solo a petición y queda limitado a 4K para aumentos automáticos; una resolución Nativa superior ya elegida no se reduce por esta opción.

## Cómo probar

Abre una grabación nueva con cámara y pantalla, entra en Formato y elige una plantilla horizontal. Compara reproducción normal y pantalla completa. Para el MP4, activa **Conservar detalle de pantalla** y revisa las dimensiones que aparecen antes de descargar. Apagado respeta la resolución actual; encendido permite mantener más píxeles de la pantalla dentro de la misma plantilla.

El trabajo se conserva en la rama `codex/nitidez-horizontal`, con el respaldo previo intacto. No se publicó otra Release durante esta tarea.
