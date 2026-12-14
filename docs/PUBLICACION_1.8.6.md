# Tomixel 1.8.6: Esquina con tamaño intermedio

Publicado el 2026-12-14. Código compilado y etiquetado: `a70f3493a0fcf44b3520278ba32ec02a0044f804`.

[Descargar Tomixel 1.8.6 para Windows x64](https://github.com/yordy-dev/tomixel/releases/download/v1.8.6/Tomixel.Setup.1.8.6.exe).

## Cambio

Esquina vuelve a tratar la cámara como parte de su plantilla. Ahora ocupa aproximadamente el 24 % del alto del video: 216 px en 1600×900 y 260 px en 1920×1080. Es un punto intermedio entre el diseño antiguo del 27 % y el tamaño pequeño aplicado en 1.8.5.

Se conservan la esquina elegida, márgenes, distribución de pantalla y miniaturas. Esencial y Ambiente siguen respetando el tamaño inicial de la toma; no se modificaron otros diseños, formatos, grabación original, audio, zoom ni teleprompter. Vista previa y exportación utilizan la misma geometría. Los MP4 anteriores requieren una nueva exportación.

## Verificación

- Compilación y 53 pruebas aprobadas. Nueva regresión en cuatro resoluciones, cuatro esquinas y fuentes antiguas/nuevas con los tres tamaños de cámara; verifica circularidad, anclajes y ausencia de solapamiento con la pantalla.
- Herramientas ub-mode: complejidad 7 en la función modificada, sin cobertura calculada; sin duplicados candidatos. Cambio de producción limitado a dos líneas en la geometría compartida.
- Tres MP4 reales desde el ejecutable extraído: Esencial y Ambiente mantienen 116 px sobre lienzo de 928 px y 240 px sobre MP4 de 1920 px; Esquina pasa a 126 px y 260 px, respectivamente. Comprobados píxeles, máscaras, H.264/AAC, audio sintético audible y cortes. Evidencia: `test-results/presentation-editor-1797230570495/results.json`.
- Miniaturas aprobadas en las cuatro esquinas y con inspector estrecho/ancho: `test-results/design-miniatures-1797230635269/results.json`. Sin capturas personales.
- Instalador y ejecutable identificados como 1.8.6; ASAR extraído idéntico al paquete compilado. Instalador: 126135220 bytes; SHA-256 `56bb2ccb4488b52071ac982122d00f3e5105df2186e995cf2dd7dcec7e6f36c5`.
- Código y etiqueta subidos a GitHub. Instalador y checksum verificados mediante descarga pública completa; `test-results/release-1.8.6.json` contiene `publicVerified: true`.
- App 1.8.6 abierta y visible, conservando el perfil anterior y sin trabajo activo al reemplazar la versión previa: `test-results/open-app-1.8.6.json`. Se abrió el ejecutable extraído; para actualizar la instalación personal se debe ejecutar el instalador descargado.

Se conservaron las propuestas antiguas sin seguimiento y los medios locales fuera del commit.
