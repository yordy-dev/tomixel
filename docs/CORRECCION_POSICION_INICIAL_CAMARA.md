# Posición inicial de la cámara

4 de diciembre de 2026. Rama: `codex/vertical-encuadres-tramos`.

El fallo estaba en el arranque del compositor: dibujaba primero la esquina de `Settings.position`, mientras la ventana flotante recuperaba una posición diferente de `window-positions.json`. El evento posterior de movimiento corregía el video después de haber grabado esos primeros fotogramas.

Ahora la burbuja nativa y el compositor consultan la misma posición guardada. El grabador la obtiene durante la preparación y la entrega al compositor antes de su primer dibujo. Los movimientos posteriores siguen usando el evento existente. Si no hay una posición guardada, se conserva la esquina configurada como alternativa.

El cambio de ejecución se limita a seis archivos y no modifica el formato vertical, los encuadres, el audio, los marcos ni el teleprompter. Base anterior disponible en `0674283`; el respaldo previo al vertical también se conserva.

## Comprobaciones

- Se reprodujo el fallo antes del cambio: cámara arriba a la derecha en tiempo cero y abajo a la izquierda al final.
- `tests/camera-start-position.mjs`: dos grabaciones de más de seis segundos, incluida una reapertura completa, con posiciones guardada y predeterminada deliberadamente distintas. Se revisan todos los fotogramas decodificados a 30 FPS de WebM y MP4 mediante valores de píxeles, sin tomar capturas de pantalla. Cámara sintética de color uniforme para localizarla sin ambigüedad; captura de escritorio real.
- Resultado aprobado: `test-results/camera-start-position-1796419460455/results.json`. La cámara ocupa la misma ubicación en el primer y último fotograma de las cuatro comprobaciones.
- `tests/recording-start.mjs`: arranque normal, repetido, salto del contador, cuenta cero y cancelación aprobados; no aparece la cuenta regresiva en el inicio del archivo.
- `npm test`: 22 pruebas aprobadas. `npm run build`: TypeScript, interfaz y Electron compilados correctamente.

La corrección se aplica a grabaciones nuevas. Los archivos anteriores conservan los fotogramas que ya tenían grabados.
