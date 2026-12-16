# Tomixel 1.8.11

Incluye todos los cambios funcionales aprobados hasta los subtítulos adaptados a Horizontal, Vertical, Retrato y Cuadrado y el movimiento del bloque sobre el video. El código de esa función estaba publicado en `4339538`; esta actualización incorpora la versión y el instalador correspondiente.

## Paquete Windows verificado

- Versión del instalador: 1.8.11; ejecutable: 1.8.11.0.
- Tamaño: 133.746.576 bytes.
- SHA-256 del instalador: `9b835784745925b9fed72cfaca02b4e4588af9d4d65d49091b268b406aeb65e0`.
- El app.asar extraído coincide con el paquete compilado y los 43 archivos nativos del motor coinciden con los originales. Evidencia: `test-results/installer-1.8.11.json`.

## Pruebas

- Compilación aprobada; la función mantiene las 79 pruebas del dominio aprobadas.
- Desde el ejecutable extraído del instalador: subtítulos en los cuatro formatos, arrastre, edición por clic, cancelación, guardado independiente, reapertura, restauración y cuatro MP4 con posición coincidente: `test-results/caption-formats-drag-1797430510772/results.json`.
- También desde el paquete: navegación en pausa y reproducción, pantalla completa, edición del texto y fondo Etiqueta ajustado en vista previa y MP4: `test-results/caption-seek-label-1797430579269/results.json`.

Las pruebas usan perfiles aislados y fuentes sintéticas; no modifican las grabaciones personales ni toman capturas de pantalla. La instalación personal abierta no se sustituye automáticamente al publicar un instalador.

## Descarga

- [Tomixel 1.8.11 para Windows x64](https://github.com/yordy-dev/tomixel/releases/download/v1.8.11/Tomixel.Setup.1.8.11.exe).
- [SHA256.txt](https://github.com/yordy-dev/tomixel/releases/download/v1.8.11/SHA256.txt).

Publicada como versión más reciente en GitHub Releases. El instalador y SHA256.txt se descargaron sin autenticación y coincidieron en tamaño y SHA-256 con los archivos probados. Evidencia: `test-results/release-1.8.11.json`. Código de la versión y etiqueta `v1.8.11`: `68a2b3c`.
