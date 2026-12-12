# Inicio: cámara y micrófono sin barra de desplazamiento

Alcance: solo el desborde transitorio del menú principal al activar o desactivar dispositivos. Se aplica ub-mode; no requiere una nueva decisión de diseño ni una revisión EGM.

## Causa y cambio

Se reprodujo en la ventana nativa de 360×480: durante la preparación aparecía un párrafo adicional y el contenido pasaba de 408 px disponibles a 417 px. Por eso aparecía una barra vertical momentánea.

El mensaje de preparación ocupa ahora el mismo espacio de estado que normalmente muestra «Solo en tu equipo». Conserva el anuncio accesible y vuelve al texto habitual al terminar. No se oculta el desborde mediante CSS ni se agranda o comprime el menú. No se modificaron captura, audio, cámara, ajustes, zoom ni teleprompter.

## Verificación

- `npm run build`: tipos y compilación correctos.
- `tests/home-devices-layout.mjs`: falló antes con el desborde de 9 px; después pasó. Ocho cambios ON/OFF de cámara y micrófono, claro/oscuro y estados de preparación muestreados por fotograma en Electron con dispositivos sintéticos. Sin capturas personales. Resultado: `test-results/home-devices-layout-1797049815188/results.json`.
- `tests/panel-settings.mjs`: inicio sin recortes, ajustes, persistencia y tutorial aprobados.
- Crapper informa complejidad preexistente 27 en el componente completo, sin cobertura medida; no se amplió el alcance para refactorizarlo. Dryer no encontró duplicados. No se atribuyen estas comprobaciones a una nueva prueba humana del sonido o de la cámara física.

Se abre la compilación actualizada manteniendo las preferencias y posiciones del perfil de prueba anterior. No se genera un instalador ni una Release nuevos.

Ventana actualizada visible verificada: proceso 12440, renderer `index-CyGUDhrI.js`; evidencia local `test-results/open-app-home-devices-fixed.json`. La copia anterior se reinició únicamente después de comprobar que estaba en Inicio (360×480); se conservaron perfil y grabaciones.
