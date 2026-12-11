# Tomixel 1.8.1 publicado

11 de diciembre de 2026. Actualización solicitada por el usuario con las posiciones corregidas y todos los cambios anteriores aprobados de nitidez, Inicio y Ajustes.

- Código integrado en `main` sin sobrescribir cambios remotos; rama de respaldo de trabajo `codex/posiciones-1.8.1` publicada.
- Etiqueta `v1.8.1` sobre el código compilado `e34957155ed44431254a621fe4964b0145b79c7f`. Los commits posteriores solo documentan comprobaciones y publicación.
- [Release estable](https://github.com/yordy-dev/tomixel/releases/tag/v1.8.1), marcada como la más reciente.
- [Instalador Windows x64](https://github.com/yordy-dev/tomixel/releases/download/v1.8.1/Tomixel.Setup.1.8.1.exe): 126.131.936 bytes.
- [SHA256.txt](https://github.com/yordy-dev/tomixel/releases/download/v1.8.1/SHA256.txt).

SHA-256 del instalador:

```text
fd446e9d7677cdeb6c8c8560e3d81a15fa1220a27e58dc46ac357d1cce7eb317
```

## Qué incluye

- Inicio y controles de grabación arriba a la derecha; cámara abajo a la izquierda, con 32 píxeles lógicos de margen visual por defecto.
- Ubicaciones independientes por vista y monitor, persistencia de arrastres manuales, navegación y cierre a bandeja sin sobrescribirlas.
- Anclaje de cámara al cambiar de tamaño y regresar de pantalla completa. Ajustes temporales si una ventana no cabe o falta su monitor.
- Inicio intermedio 360×480 y Ajustes organizados en seis apartados.
- Correcciones previas de nitidez en vista previa y MP4 de los cuatro formatos, con Conservar detalle independiente por formato.

Solo se reinician una vez las ubicaciones antiguas para aplicar las posiciones acordadas. Los demás ajustes y grabaciones se conservan.

## Comprobaciones

- `npm test`: 43/43 aprobadas. Geometría con monitores de origen negativo, escala/área útil simulada y monitor ausente. Mutator: 19 mutaciones dirigidas detectadas por las pruebas; no es una métrica de todo el proyecto.
- Prueba de posiciones desde el ejecutable extraído del instalador: arrastre nativo real, ciclos de Ajustes/selector, cierre a bandeja, ubicación propia de Ajustes, cámara pequeña/mediana/pantalla completa, controlador y zoom durante grabación y persistencia al reiniciar. Evidencia: `test-results/positions-1797014325849/results.json`.
- Cámara estable desde el primer fotograma en WebM y MP4 de más de cinco segundos, también tras reiniciar: `tests/camera-start-position.mjs`.
- Transiciones de cuenta regresiva/controlador/zoom y navegación completa del panel/Ajustes/tutorial aprobadas: `tests/window-transitions.mjs` y `tests/panel-settings.mjs`.
- `npm run package:win` aprobada. Instalador y ejecutable identificados como 1.8.1. Su `app.asar` extraído coincide con el paquete compilado: `462c7b5c35869476e51342904385db3f8c7a59cfd67d53599f6df1efa2a8db77`.
- Tutorial de primer inicio y migración de perfil anterior aprobados con el paquete.
- Editor del instalador: seis vistas horizontales, repartos verticales, Retrato, Cuadrado, fondos, encuadres independientes y temas claro/oscuro aprobados. Cuatro exportaciones reales MP4 (Estudio, Vertical Seguir, Retrato y Cuadrado) conservan geometría, máscaras, cortes, H264/AAC y audio sintético audible. Evidencia: `test-results/presentation-editor-1797014358680/results.json`.
- GitHub confirmó tamaño y digest de los dos archivos antes de publicarlos. Descarga pública completa, sin autenticación: tamaños y SHA-256 coinciden con los locales. Manifest: `test-results/release-1.8.1.json`, con `publicVerified: true`.
- Aplicación 1.8.1 abierta con el perfil normal desde `release/win-unpacked/Tomixel.exe`. Panel nativo confirmado visible en `(1218,24)`, tamaño 360×480; las preferencias de posición ya son versión 2. Evidencia: `test-results/open-app-1.8.1.json`.

Se verificó el contenido del instalador y se ejecutó su aplicación; no se ejecutó el asistente de instalación sobre la instalación personal. Los escenarios usan perfiles aislados y cámara/audio sintéticos: no constituyen una nueva evaluación de voz humana ni de la webcam del usuario. Los cambios físicos de varios monitores no se probaron. No se tomaron capturas personales ni se añadieron las propuestas sin seguimiento al repositorio.

Para actualizar, cierra Tomixel, descarga el instalador y ejecútalo sobre la versión anterior. Esta publicación verifica descarga e instalación manual disponible; no afirma una actualización automática dentro de la app.
