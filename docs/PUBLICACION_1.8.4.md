# Tomixel 1.8.4 publicado

Fecha de publicación: 2026-12-14. Código compilado y etiquetado: `e0eb8b7e32ab9acd9d649d9d9b0e7e93d7796290`.

- [Descargar instalador Windows x64](https://github.com/yordy-dev/tomixel/releases/download/v1.8.4/Tomixel.Setup.1.8.4.exe).
- [Release más reciente](https://github.com/yordy-dev/tomixel/releases/tag/v1.8.4).
- [Checksum SHA-256](https://github.com/yordy-dev/tomixel/releases/download/v1.8.4/SHA256.txt).

## Corrección del video

Esencial y Ambiente tenían tamaños fijos de cámara mayores que Esquina. La 1.8.3 solo había igualado sus símbolos en las miniaturas. La 1.8.4 iguala el diámetro real en la geometría compartida por vista previa y MP4, manteniendo los márgenes y la esquina elegida. Esquina conserva sus dimensiones.

Se retiró el ajuste exclusivo de las miniaturas: ahora obtienen directamente la misma geometría compartida, conservando el aspecto ya aprobado. No se modifican grabaciones originales, webcam flotante, audio, zoom, teleprompter, fondos ni los otros diseños y formatos. Los MP4 ya exportados conservan sus píxeles; hay que volver a exportar para aplicar la corrección.

## Comprobaciones

- 47 pruebas generales aprobadas. La regresión nueva compara los tres diseños en 720, 1920 y 3840 px, en las cuatro esquinas; verifica circularidad y márgenes originales.
- Prueba de miniaturas aprobada en las cuatro esquinas y con inspector estrecho/ancho: `test-results/design-miniatures-1797200794459/results.json`.
- Tres exportaciones reales desde el ejecutable extraído del instalador 1.8.4: Esencial, Ambiente y Esquina. Medición de la imagen de cámara sintética, no solo del modelo: 140 px de ancho en un lienzo de vista previa de 928 px y 292 px en cada MP4 de 1920 px. Los tres resultados coinciden, conservando H.264/AAC, audio sintético audible, cortes y máscaras.
- Evidencia de exportaciones: `test-results/presentation-editor-1797201032906/results.json`; incluye `cameraWidths`.
- Instalador y aplicación extraída identificados como 1.8.4. El `app.asar` extraído coincide con el paquete compilado: `bd4a5c6b3ea19d3879180dd673077ff13e16d38914e0ab434a39d9733b9f6980`.
- Instalador: 126134732 bytes; SHA-256 `849a9023673f2d4f0622a930ce131eac1607a9a5ebd86d12a5f95ae268309d84`. Se verificaron tamaño y digest en GitHub, y después ambos archivos completos mediante descarga pública sin autenticación. Manifest: `test-results/release-1.8.4.json`, `publicVerified: true`.
- La app 1.8.4 quedó abierta y visible desde el ejecutable extraído, preservando el perfil anterior: `test-results/open-app-1.8.4.json`. No se ejecutó el asistente sobre la instalación personal; para actualizarla, hay que cerrar Tomixel y ejecutar el instalador descargado.

No se tomaron capturas personales. Las propuestas históricas sin seguimiento se conservan fuera del commit. Los perfiles, grabaciones y evidencia local no se publican.
