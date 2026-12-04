# Aviso de salida de Tomixel

Implementado el 4 de diciembre de 2026 en `codex/vertical-encuadres-tramos`, según la propuesta visual aprobada.

Al salir de una toma sin guardar se abre una ventana dentro del editor, con la marca, colores y tipografía de Tomixel:

- **¿Guardar antes de salir?**
- «Si sales sin guardar, se eliminará.»
- **Guardar y salir** conserva el borrador; **Eliminar y salir** descarta la toma y sus temporales.
- La **×** y **Escape** cancelan la salida y mantienen la toma abierta. El foco del teclado permanece dentro del aviso.

El borrador que ya está guardado sale sin aviso. Si solo cambió su nombre, se usa la misma ventana con «¿Guardar el nuevo nombre?», **Guardar y salir** y **Salir sin cambios**; esta última acción conserva el borrador.

Se reutilizan los estilos claros y oscuros existentes. El aviso se centra, entra con una transición breve y respeta la preferencia de reducir movimiento. En un espacio estrecho los botones se apilan. El fondo del editor queda bloqueado mientras se decide.

Se conserva la limpieza existente de archivos y se exige una decisión válida en IPC antes de guardar o descartar. Descargar un MP4 no lo vincula a la eliminación de la toma: el archivo descargado se conserva. No se cambiaron grabación, audio, cámara, marcos, encuadres ni teleprompter.

## Validación

- `npm run build` y las 22 pruebas de `npm test` aprobadas.
- `tests/drafts.mjs`: cancelación con × y Escape, foco, ausencia del aviso nativo, guardado, descarte, rechazo de decisiones inválidas, conservación de otros borradores y del MP4, cambio de nombre, error al guardar, grabar otra vez, cerrar, minimizar y salir de la app. Evidencia: `test-results/drafts-1796421653416/results.json`.
- Adaptación de CSS probada con viewports emulados de 360 y 1000 píxeles, en claro y oscuro: texto y botones sin superposición ni recortes. No se tomaron capturas de pantalla.
- `tests/preview-layout.mjs`: controles del reproductor, pantalla completa, navegación, guardado y exportación aprobados.
- Revisión de React y herramienta de complejidad: el componente nuevo y su hook tienen complejidad 4 y 5 respectivamente; los eventos y la decisión pendiente se limpian al desmontar.

El cambio queda local en la rama experimental, sin publicación ni mezcla en `main`.
