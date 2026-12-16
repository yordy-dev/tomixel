# Tomixel 1.8.9: reconocimiento y estilos de subtítulos

Código `fd7f0d5`, subido a `main` y etiquetado `v1.8.9`. [Release pública](https://github.com/yordy-dev/tomixel/releases/tag/v1.8.9).

Se incorporaron Clásico, Acento, Etiqueta y Una palabra, con Personalizar dentro del inspector. Los cambios se ven en la vista previa, se guardan por toma y se incluyen en el MP4. El texto se edita directamente sobre el video pausado, sin Frase completa ni los tres mensajes retirados por solicitud del usuario.

El reconocimiento usa Whisper large-v3-turbo q5_0, con detector de voz separado y alineación por palabra sobre el audio original. La muestra de prueba reconoció correctamente la oración de referencia donde el modelo anterior confundía Tomixel. Esto no garantiza exactitud con cualquier voz. El modelo requiere aproximadamente 574 MB y más memoria y tiempo de procesamiento: unos 61 segundos para la muestra de nueve segundos en este equipo con dos hilos. La inferencia se interrumpe al comenzar a grabar.

Para tomas anteriores, Volver a reconocer reemplaza el texto cuando termina. Un fallo conserva el resultado previo. Guardar una corrección cancela el reconocimiento pendiente para impedir que la sobrescriba.

## Validación y entrega

- Compilación y 75 pruebas generales aprobadas. Dryer no encontró duplicados en los cambios.
- Prueba integrada en el instalador: `test-results/captions-editor-1797399573123/results.json`, con versión 1.8.9 y `packaged=true`: reconocimiento real, silencio inicial, edición/cancelación, guardado, posiciones y MP4 con cortes.
- Estilos en el instalador: `test-results/caption-styles-editor-1797399705243/results.json`, aprobados los cuatro estilos y Personalizar, con color de acento, banda semitransparente, texto personalizado, tres pesos de fuente, persistencia y exportación. No se tomaron capturas.
- Instalador verificado: 133.743.891 bytes, SHA-256 `c8cbb0a9c9be14f1b1ff0eb8cbb6e4bbbb08eb21ffed16e7c90950f94e78a526`. App.asar y 43 archivos del motor coinciden con la compilación: `test-results/installer-1.8.9.json`.
- Descarga pública del instalador y SHA256 comprobada sin autenticación, con tamaños y hashes coincidentes: `test-results/release-1.8.9.json`.
- App 1.8.9 abierta y visible mediante arranque normal del ejecutable, sin depuración ni perfil de pruebas: `test-results/open-app-1.8.9.json`. La sesión anterior se cerró con la API normal de la aplicación desde Inicio/Biblioteca inactivos. El control automático bloqueó el arranque preparado con depuración; se completó el trabajo mediante el arranque normal. No se sobrescribió la instalación personal.

[Implementación y decisiones](IMPLEMENTACION_ESTILOS_RECONOCIMIENTO.md).
