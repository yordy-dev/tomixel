# Vertical por tramos — implementación aislada

Autor: yordy-dev. Inicio: 4 de diciembre de 2026.

## Respaldo y alcance aprobado

- Base exacta anterior: commit `be8f5e6`, rama `codex/respaldo-antes-vertical-20261204`.
- Copia independiente verificada: `C:\Users\yodrf\Documents\trabajo-code\Tomixel-backups\antes-vertical-20261204-120926\codigo-y-recursos.zip` (275 archivos; SHA256 en `manifest.json`). No incluye dependencias reinstalables, compilaciones ni las grabaciones personales.
- Trabajo nuevo: `codex/vertical-encuadres-tramos`. No publicar ni mezclar en main durante esta prueba.
- Vertical 9:16 con cámara arriba, reparto 30/70 o 50/50, encuadre base y tramos Fijo/Seguir/Mostrar todo. Horizontal usa la composición existente.
- La fila Video mantiene los cortes. La fila Encuadre solo aparece en vertical y permite selección, extremos, eliminación y deshacer. Guardar conserva los ajustes. Exportar respeta encuadres, audio y cortes.

## Arquitectura y límites

Las grabaciones anteriores están mezcladas. Las nuevas, iniciadas con cámara activa, conservan pantalla y cámara independientes junto al video habitual, con datos temporales del cursor. Los auxiliares usan fotogramas nativos, WebCodecs H.264 y el mismo reloj de la grabación principal: las pausas no crean relojes distintos. Mediabunny se carga durante la preparación y escribe MP4 por fragmentos, respetando posiciones de archivo. Las colas están limitadas; no se almacena el video completo en RAM. El audio sigue exclusivamente en la ruta habitual.

El último fotograma se codifica expresamente al detener para que una pantalla estática no termine antes que el audio. Ocultar la cámara produce negro en su fuente independiente, evitando conservar una cara que el usuario decidió esconder. Ante un fallo auxiliar se avisa y se conserva el original con su audio. En captura de ventana se desactiva Seguir, porque no hay coordenadas fiables del cursor respecto de esa ventana.

La vista previa dibuja las fuentes sincronizadas con el audio del original. La geometría y los tiempos se comparten con el exportador. FFmpeg procesa la exportación secuencialmente, conservando la ruta horizontal anterior. El material independiente aumenta el espacio y el trabajo de codificación: las pruebas deben medir cadencia y sincronía; una compilación no demuestra rendimiento real.

Las grabaciones antiguas permanecen editables y exportables en su formato original. No se inventan cámara completa ni pantalla limpia para ellas. Las fuentes independientes están en `.sources/<id>/`, acompañan al borrador y se eliminan al descartar o borrar la toma. Son originales de edición, no caché prescindible.

La cámara vertical es rectangular y usa su fuente completa; los marcos de la burbuja circular y los efectos de zoom en vivo permanecen en la composición original. El vertical recompone desde las fuentes limpias. Los efectos de apariencia aplicados solo al compositor original no se recalculan en este primer vertical.

## Trabajo y comprobaciones

- [x] Crear y verificar respaldo, fijar base y rama.
- [x] Modelo compartido de intervalos, validación y geometría, con pruebas de límites y solapamientos.
- [x] Persistir y limpiar fuentes y ajustes; validar los mensajes IPC y servir medios con búsqueda por rango.
- [x] Capturar fuentes y cursor sincronizados, conservando la ruta de audio, zoom horizontal y teleprompter.
- [x] Integrar Formato, vista previa y selección de encuadres en el editor actual.
- [x] Exportar vertical con la misma geometría, audio y cortes.
- [x] Probar archivos reales, flujo del editor, nuevas grabaciones, regresiones y compilación.
- [x] Dejar la versión experimental abierta y documentar resultado y limitaciones observadas.

La propuesta está aprobada para implementar. No se solicita otro permiso ni se ejecuta una revisión Goldfish en esta etapa. Se aplica ub-mode con cambios verificables y pruebas de comportamiento.

## Cómo probar

1. Grabar una toma nueva con pantalla y cámara activadas. Detener normalmente.
2. En el editor, abrir **Formato → Vertical · 9:16**. Elegir 30/70 o 50/50 y el encuadre base.
3. En **Encuadre**, arrastrar un intervalo y elegir **Fijo**, **Seguir** o **Mostrar todo**. Fijo toma la posición del cursor al comienzo del tramo. Las transiciones duran aproximadamente 0,35 segundos.
4. Seleccionar un tramo existente para modificarlo, ajustar sus extremos o abrir **Precisar tiempos**. **Quitar** devuelve ese tramo al encuadre base; **Deshacer encuadre** revierte la última modificación del encuadre.
5. Los cortes siguen en **Video**, sobre el mismo tiempo original. Guardar borrador conserva ambos tipos de edición. Descargar MP4 aplica los cortes y el formato elegido.
6. Cambiar a **Original** oculta Encuadre sin borrar sus ajustes. Volver a Vertical los recupera.

## Validación terminada

- `npm run build`: TypeScript, interfaz y Electron compilados correctamente. La dependencia de multiplexado queda en un archivo de carga diferida.
- `npm test`: 22 pruebas aprobadas. Incluyen límites, solapamientos, limpieza de fuentes, posiciones de escritura, persistencia y ciclo de vida existente.
- `tests/vertical-export.mjs`: FFmpeg real, geometría, extremos de seguimiento, encuadre fijo, mostrar todo, cámara, cortes y audio. Evidencia: `test-results/vertical-export-1796405398213/results.json`.
- `tests/vertical-editor.mjs`: Electron real; arrastrar en ambos sentidos, deshacer, redimensionar, introducir 2,5 segundos sin perder decimales, alternar Original/Vertical, 35/65, reabrir borrador y exportar 1080×1920 con AAC. Evidencia: `test-results/vertical-editor-1796417228841/results.json`.
- `tests/vertical-recording.mjs`: pantalla real 1600×900 y webcam USB real 1920×1080; pausa/reanudación, privacidad al ocultar cámara, audio y exportación MP4 1080×1920. Duraciones: original 4,45 s, pantalla 4,45 s, cámara 4,48 s. Evidencia: `test-results/vertical-recording-1796417211144/results.json`. El micrófono de esta prueba usa un tono sintético para verificar la ruta de audio; no constituye una evaluación auditiva de voz humana.
- Regresiones aprobadas: `preview-layout` (reproductor, controles y cortes), `recording-start` (cuenta regresiva fuera del archivo, cancelación y arranque repetido), `camera-frame-recording` (marcos animados y MP4) y `teleprompter` (rueda, visibilidad, exclusión de captura y cierre al detener).
- Revisión de React: reproductores con limpieza de eventos/decodificadores, estado transitorio mediante referencias y carga paralela de medios. No se tomaron capturas ni se utilizaron subagentes.
- Herramientas ub-mode en el código nuevo: complejidad máxima observada 9; Dryer no encontró candidatos de duplicación al umbral 0,80. Mutación acotada: 7 mutantes detectados y 2 supervivientes en comparaciones de frontera; no se declara cobertura completa ni una campaña de mutación total.

## Límites de esta prueba

La fuente adicional requiere más disco y recursos que una grabación mezclada. En esta webcam se observaron aproximadamente 25 FPS; el software no inventa detalle ni fotogramas que el dispositivo no entrega. Las métricas de procesos están en el resultado de grabación; no se hizo una comparación controlada con la versión anterior, ni una prueba prolongada, por lo que no se promete menor RAM ni rendimiento idéntico en todos los equipos. Los ensayos cortos aprobados no sustituyen una prueba de uso con tu guion y aplicaciones habituales.

## Volver al respaldo

Cerrar la app y usar la rama `codex/respaldo-antes-vertical-20261204` devuelve el código anterior exacto; después reinstalar dependencias con `npm ci` y compilar con `npm run build`. La rama experimental conserva esta implementación. Como segunda opción, extraer el ZIP verificado en otra carpeta. Ninguna de esas operaciones debe borrar tus grabaciones personales.

El trabajo queda local en la rama experimental. No se publicó instalador, no se subió a GitHub y no se mezcló en `main`.

## Ajuste de proporciones — 4 de diciembre de 2026

Se reemplazó 35/65 por 50/50. Se mantiene 30/70. Los borradores anteriores que tenían 35/65 pasan a 50/50 conservando sus tramos y encuadres. El cambio utiliza la geometría compartida de vista previa y exportación. Validación: compilación, 22 pruebas y flujo real del editor con 50/50 y exportación MP4. Evidencia actualizada: `test-results/vertical-editor-1796420168955/results.json`.
