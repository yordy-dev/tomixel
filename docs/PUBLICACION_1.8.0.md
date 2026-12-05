# Tomixel 1.8.0 publicado

5 de diciembre de 2026. Publicación solicitada por el usuario después de aprobar la implementación.

- Código integrado en `main`, rama `codex/catalogo-cuatro-formatos` subida y etiqueta `v1.8.0` en el commit `8067d1be3e8cb0919daed541ad7c7ee941107318`.
- [Release pública](https://github.com/yordy-dev/tomixel/releases/tag/v1.8.0), marcada como la versión más reciente y sin estado de borrador ni prerelease.
- [Instalador Windows x64](https://github.com/yordy-dev/tomixel/releases/download/v1.8.0/Tomixel.Setup.1.8.0.exe): 126.133.063 bytes.
- [Checksum](https://github.com/yordy-dev/tomixel/releases/download/v1.8.0/SHA256.txt).

SHA-256 del instalador:

```text
0D815E16D195716E838D4CDE2DAA81F1291B5CD64CE62FD9F262374B16B7466D
```

## Comprobaciones

- `npm test`: 31 pruebas aprobadas.
- `npm run package:win`: TypeScript, interfaz, Electron y NSIS x64 generados correctamente. Versión de archivo y de producto: 1.8.0.
- Se extrajo el contenido del propio instalador sin modificar la instalación del usuario. El SHA-256 de su `app.asar` coincide con el de la compilación.
- Aplicación extraída del instalador: `app.isPackaged=true`, versión 1.8.0; catálogo, fondos, perfiles independientes, temas claro/oscuro y límites del panel aprobados. Exportaciones de las cuatro proporciones con máscaras, cortes y audio AAC audible. Evidencia local: `test-results/presentation-editor-1796486582008/results.json`.
- Grabación real de pantalla y webcam desde ese paquete: fuentes separadas, pausa/reanudación, sincronía, ocultación de cámara y exportación vertical con audio. Evidencia: `test-results/vertical-recording-1796486648961/results.json`. La entrada de audio de esta prueba es un tono sintético; no se presenta como evaluación auditiva de voz humana.
- Tutorial de primer inicio y migración de un perfil anterior aprobados con el ejecutable extraído (`tests/onboarding.mjs`).
- Los dos archivos se cargaron primero en una Release privada de borrador; GitHub confirmó tamaño y SHA-256 antes de publicarla.
- Descarga pública completa del EXE y de SHA256.txt, sin autenticación: ambos coinciden byte a byte por tamaño y SHA-256 con los archivos locales. Manifest de verificación: `test-results/release-1.8.0.json`.

La prueba de distribución valida el contenido del instalador y la aplicación empaquetada, sin ejecutar el asistente sobre la instalación personal. Se conservaron los respaldos locales; las propuestas sin seguimiento no se añadieron al repositorio.

Se aplicaron los pasos verificables de ub-mode y se mantuvo el alcance en empaquetado/publicación, sin cambiar el comportamiento de grabación.
