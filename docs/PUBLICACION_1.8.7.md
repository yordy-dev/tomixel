# Tomixel 1.8.7: pantalla de Esquina ligeramente mayor

Publicado el 2026-12-14. Código compilado y etiquetado: `f2d9cf21231486d346caa6f385cd1b2fdde409f5`.

[Descargar Tomixel 1.8.7](https://github.com/yordy-dev/tomixel/releases/download/v1.8.7/Tomixel.Setup.1.8.7.exe).

El rectángulo de pantalla de Esquina pasa de 78 % a 80 % en ambos ejes: en un video de 1600×900, de 1248×702 a 1280×720. Conserva su proporción y anclaje, sin cambiar la cámara aprobada del 24 %, los fondos ni los demás diseños y formatos. Cambio de producción limitado a una entrada de geometría compartida entre vista previa y MP4.

- Compilación y las 53 pruebas existentes aprobadas, incluyendo cuatro esquinas, resoluciones, proporciones y ausencia de solapamientos.
- App empaquetada: revisión de los seis diseños y formatos, más exportación real de Esquina con H.264/AAC, máscaras, cortes y audio sintético audible. La cámara conserva 126 px sobre vista previa de 928 px y 260 px en MP4 de 1920 px. Evidencia: `test-results/presentation-editor-1797230979200/results.json`.
- Medición de píxeles del MP4: pantalla de 1535 px coloreados frente a 1536 px geométricos esperados, dentro de la tolerancia de compresión/borde. Evidencia: `test-results/screen-width-1.8.7.json`.
- Miniaturas circulares sin cambios, verificadas con cuatro esquinas e inspector estrecho/ancho: `test-results/design-miniatures-1797231025433/results.json`.
- Instalador y ejecutable extraído identificados como 1.8.7; el ASAR extraído coincide con el paquete usado en las pruebas. Código/etiqueta subidos a GitHub, instalador y checksum comprobados mediante descarga pública completa: `test-results/release-1.8.7.json`, `publicVerified: true`.
- App 1.8.7 abierta y visible desde el ejecutable extraído, conservando el perfil anterior: `test-results/open-app-1.8.7.json`. Para actualizar la instalación personal hay que ejecutar el instalador descargado.

No se tomaron capturas ni se grabaron medios personales. Los MP4 anteriores necesitan una nueva exportación para aplicar la ampliación. Propuestas históricas y evidencia local conservadas fuera del commit.
