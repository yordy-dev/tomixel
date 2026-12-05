# Implementación del catálogo aprobado

4 de diciembre de 2026. Alcance aprobado por el usuario después de las simulaciones `PROPUESTA_FINAL_CATALOGO.md` y `SIMULACION_CUATRO_FORMATOS.md`. Se aplica ub-mode y la ejecución de EGM sobre el alcance aprobado; no se abre otra ronda de propuestas ni se solicita de nuevo autorización. No se ejecuta una revisión Goldfish.

## Base y respaldo

Base: `6bdb797`. Respaldo Git: `codex/respaldo-antes-catalogo-20261204`. Rama de trabajo: `codex/catalogo-cuatro-formatos`. `main` no se modifica ni se publica. Antes de comenzar no había cambios versionados; estaban sin seguimiento `docs/PROPUESTA_HORIZONTAL.md` y `docs/demo-catalogo-horizontal/`, con las propuestas y simulaciones. Se conserva ese material, incluida documentación que se esté evaluando por separado.

## Checklist de ejecución

- [x] Ampliar el modelo de edición y su validación: 9:16 con 30/70, 40/60 y 50/50; 4:5 con 40/60; 1:1 con 50/50. Mantener los borradores previos y los ajustes de cada formato.
- [x] Compartir proporciones, geometría y fondos entre vista previa y exportación. Conservar las fuentes independientes, el original y su audio.
- [x] Integrar Esencial, Estudio, Ambiente, Ventanas, Esquina y Presentación en Horizontal; cuatro esquinas donde se aprobaron y dos lados en los otros diseños.
- [x] Integrar los doce gradientes, las tres colecciones y el editor de dos colores/dirección con el acabado aprobado.
- [x] Integrar Retrato y Cuadrado con composición separada o pantalla protagonista y cámara circular. Conservar encuadres y tramos, con la selección independiente del formato.
- [x] Persistir el formato elegido y exportar MP4 con la misma geometría, fuentes de video, cortes y audio original.
- [x] Probar dominio, límites, fuentes reales del editor, guardado/reapertura, vista previa, exportaciones, audio, controles, estados claro/oscuro y regresiones apropiadas.
- [x] Compilar, revisar el código con las herramientas pertinentes, documentar las comprobaciones y dejar la app preparada para probar.

## Decisiones de implementación

La composición existente se conserva como Original. Los diseños nuevos se reconstruyen a partir de pantalla y cámara independientes; las tomas antiguas sin esas fuentes siguen disponibles en Original y no simulan separación inexistente. Se reutilizan la selección de encuadres y la exportación FFmpeg; no se introduce otro motor de grabación ni se cambia el procesamiento del micrófono o el teleprompter.

El modelo mantiene los campos verticales anteriores y agrega perfiles separados para los formatos nuevos. La geometría es común a ambos renderizadores; las medidas se ajustan a píxeles pares para exportación. El renderizado adicional ocurre en edición/exportación, no durante la captura. No se promete mejorar resolución real ni inventar detalle al ampliar.

## Registro

- Inspección inicial: modelo, selección por tramos, fuentes independientes, reproductor Canvas, almacenamiento y exportación FFmpeg. La versión actual solo recompone Vertical; los controles nuevos del prototipo aún no estaban en la app.
- Respaldo y rama creados antes de la primera modificación de código.

Se corrigió una colisión real entre cambios rápidos de formato y cortes: varias escrituras compartían el mismo archivo temporal del índice. El almacén ahora serializa sus escrituras con una instantánea por operación y evita que un fallo antiguo revierta una edición más reciente. La prueba concurrente falló antes del arreglo y pasa con él. También se limitó la posición del panel Formato para que no salga por el lateral de ventanas estrechas.

## Cómo utilizarlo

1. Graba una toma nueva con cámara y pantalla. Detén normalmente.
2. Abre **Formato** en el editor. Selecciona Horizontal, Vertical, Retrato o Cuadrado.
3. Horizontal permite elegir seis diseños, colocar la cámara y cambiar el fondo. En Esencial el fondo no se muestra porque la pantalla ocupa todo el lienzo. Estudio, Ventanas y Presentación permiten dos lados; Esencial, Ambiente y Esquina permiten las cuatro esquinas.
4. Vertical ofrece 30/70, 40/60 y 50/50. Retrato ofrece 40/60 y Cuadrado 50/50; estos dos también permiten Pantalla protagonista con cámara circular.
5. En los formatos no horizontales, elige Fijo, Seguir o Mostrar todo; arrastra en Encuadre para aplicar un modo solo a ese tramo. Los cortes siguen en Video.
6. Cada formato recuerda sus encuadres y fondo. Cada diseño horizontal recuerda su gradiente. Personalizar permite ajustar dos colores y su dirección sin abrir ventanas del sistema.
7. Guarda el borrador para conservarlo y descarga el MP4 para entregar el resultado. Usar original recupera la composición grabada sin borrar los ajustes del catálogo.

## Comprobaciones

- Compilación de TypeScript, interfaz y Electron aprobada. Vite conserva el aviso de un paquete principal mayor de 500 kB; no impide compilar.
- 31 pruebas unitarias aprobadas: formatos, proporciones, migración de borradores, perfiles independientes, geometría de las 24 combinaciones horizontales, validación, cortes y escrituras concurrentes.
- Editor vertical real en Electron: selección en ambos sentidos, deshacer, extremos por teclado, precisión de 2,5 segundos, alternar Original/Vertical, reapertura y MP4 1080×1920 con AAC. Evidencia: `test-results/vertical-editor-1796441552746/results.json`.
- Catálogo en Electron: seis miniaturas/distribuciones, personalización HEX, Escape, fondos por diseño, cambio entre las cuatro salidas, posiciones y panel dentro del área visible a 360/736/1024 px en claro y oscuro. Las exportaciones comparan píxeles del Canvas con MP4 H.264/AAC y comprueban proporción, máscaras, corte de 0,5 segundos y audio audible.
- Recorrido completo aprobado con trece MP4: seis horizontales, tres repartos verticales, Retrato/Cuadrado separados y sus dos variantes circulares. Evidencia: `test-results/presentation-editor-1796442167871/results.json`.
- Comprobación adicional con la compilación final: restablecimiento de colores, recorrido del panel y MP4 de Seguir alcanzando ambos extremos después del corte. Evidencia: `test-results/presentation-editor-1796442415917/results.json`.
- Reproductor original: clic/doble clic, avance, pantalla completa, ocultación de controles, nombre, borrador, exportación y protección de grabaciones antiguas sin fuentes independientes. Ejecución aprobada: `test-results/preview-layout-1796442050789`.
- Grabación nueva con pantalla y webcam reales: fuentes independientes, pausa/reanudación, alineación, ocultación de cámara y MP4 vertical con audio. Evidencia: `test-results/vertical-recording-1796442091489/results.json`. La señal de micrófono en esta prueba es sintética; no es una evaluación de voz humana.
- Crapper: complejidad máxima 9 en los seis módulos nuevos revisados. Dryer: sin candidatos de duplicación al umbral 0,80. Mutator: los cinco mutantes seleccionados en el reparto fueron detectados; no se declara cobertura completa de mutaciones.
- Revisión React: un reloj de audio, dos fuentes auxiliares silenciadas, limpieza de eventos y videos, capas gráficas reutilizadas, repintado limitado a 30 FPS y guardado con espera breve para evitar escribir en cada movimiento del selector de color.
- No se tomaron capturas ni se utilizaron subagentes.

## Límites conservados

El original mantiene los efectos de zoom y marcos ya grabados. El catálogo recompone desde pantalla y cámara limpias, igual que el vertical anterior; no reconstruye esos efectos ni los filtros de apariencia aplicados solo al compositor original. El panel lo indica. No se inventan fuentes separadas para tomas antiguas.

Las pruebas de exportación usan salida 1080p y archivos cortos; no certifican rendimiento prolongado ni 4K en todos los equipos. La edición y exportación añaden trabajo de decodificación y composición. No se afirma menor RAM ni mejora de detalle real. La captura, el procesamiento del micrófono, el zoom en vivo y el teleprompter no fueron modificados.

## Respaldo

El código anterior exacto está en `codex/respaldo-antes-catalogo-20261204`. Para volver, cierra la app, cambia a esa rama y compila con `npm run build`. Esta implementación queda en `codex/catalogo-cuatro-formatos`; no se publica ni se mezcla en main.

## Publicación posterior — 5 de diciembre de 2026

Tras la autorización posterior del usuario, esta implementación se integró en `main` y se publicó en Tomixel 1.8.0. La restricción anterior describe el estado de la prueba del día 4. Resultado y verificación de la descarga: [PUBLICACION_1.8.0.md](PUBLICACION_1.8.0.md).
