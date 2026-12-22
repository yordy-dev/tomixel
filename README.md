<div align="center">
  <img src="public/icon.png" alt="Icono de Tomixel" width="96" />

  # Tomixel

  **Graba tu pantalla, presenta con cámara y edita el video en Windows.**

  [![Versión](https://img.shields.io/github/v/release/yordy-dev/tomixel?display_name=tag&style=flat-square&color=ff5a49)](https://github.com/yordy-dev/tomixel/releases/latest)
  ![Windows](https://img.shields.io/badge/Windows-10%20%7C%2011-1676d2?style=flat-square)
  [![Licencia MIT](https://img.shields.io/badge/licencia-MIT-238636?style=flat-square)](LICENSE)

  [**Descargar para Windows**](https://github.com/yordy-dev/tomixel/releases/latest) · [Cambios](CHANGELOG.md) · [Reportar un problema](https://github.com/yordy-dev/tomixel/issues/new)
</div>

![Recorrido por Tomixel](docs/media/tomixel-demo.gif)

[Ver el recorrido en MP4](docs/media/tomixel-demo.mp4)

Tomixel funciona en tu equipo y no requiere una cuenta. Sirve para clases, tutoriales, presentaciones, demostraciones y reportes de errores: puedes mostrar una pantalla, una ventana o un área, acompañarla con tu cámara y preparar el resultado para compartirlo.

## De la captura al MP4

1. **Prepara la toma.** Elige la fuente y activa cámara, micrófono o audio del sistema según necesites.
2. **Graba.** Usa el menú flotante para pausar, detener, aplicar zoom o abrir el teleprompter. Los atajos se configuran en Ajustes.
3. **Edita.** Revisa el video, recorta fragmentos y elige un formato. Si grabaste con cámara, puedes cambiar el diseño, el encuadre y los subtítulos.
4. **Decide qué conservar.** Guarda un borrador para volver desde Biblioteca o descarga un MP4. Al salir de una toma sin guardar, Tomixel te pide confirmar si quieres descartarla.

## La aplicación

Las capturas muestran la interfaz actual con contenido de demostración; no incluyen grabaciones personales.

| Inicio | Elección de fuente |
| --- | --- |
| ![Panel de inicio con cámara, micrófono y grabación](docs/images/01-inicio.png) | ![Selección de pantalla, ventana o área](docs/images/02-fuentes.png) |
| **Durante la grabación** | **Teleprompter** |
| ![Menú flotante de grabación](docs/images/03-grabacion.png) | ![Teleprompter de Tomixel](docs/images/04-teleprompter.png) |

![Editor con reproducción, línea de tiempo y panel de formatos](docs/images/05-editor.png)

## Qué puedes hacer

| Función | Uso |
| --- | --- |
| Captura | Pantalla completa, ventana o área. Cuenta regresiva, menú flotante, zoom y atajos configurables. |
| Cámara y audio | Cámara circular con ocho marcos, posición y tamaño ajustables; micrófono, audio del sistema y reducción de ruido. |
| Teleprompter | Guion flotante con velocidad y tamaño ajustables. Se oculta del video grabado. |
| Edición | Reproducción, avance por fotogramas al pausar, cortes en la línea de tiempo y captura de un área al portapapeles. |
| Biblioteca | Borradores guardados, búsqueda, cambio de nombre y recuperación tras un cierre inesperado. |

### Formatos y diseños

En el editor, el panel **Formato** mantiene el video a la vista mientras cambias el resultado:

| Salida | Opciones disponibles |
| --- | --- |
| Horizontal 16:9 | Esencial, Estudio, Ambiente, Ventanas, Esquina y Presentación. Fondos y posición de cámara según el diseño. |
| Vertical 9:16 | Cámara/pantalla 30/70, 40/60 o 50/50. |
| Retrato 4:5 | Cámara y pantalla 40/60 o pantalla protagonista con cámara circular. |
| Cuadrado 1:1 | Cámara y pantalla 50/50 o pantalla protagonista con cámara circular. |

| Diseños horizontales | Repartos verticales |
| --- | --- |
| ![Diseños del formato horizontal en el editor](docs/images/06-formatos.png) | ![Opciones 30/70, 40/60 y 50/50 del formato vertical](docs/images/07-vertical.png) |

En Vertical, Retrato y Cuadrado puedes elegir encuadre **Fijo**, **Seguir** o **Mostrar todo** y aplicarlo por tramos. Los formatos compuestos necesitan una grabación nueva iniciada con la cámara activada para conservar la pantalla y la cámara como fuentes separadas. Las tomas anteriores se pueden reproducir y exportar en su formato original.

La nitidez se ajusta automáticamente al componer y exportar. Una salida de mayor resolución puede tardar más y ocupar más espacio.

### Subtítulos

En los cuatro formatos, Tomixel puede reconocer la voz en español y mostrar las palabras a medida que se pronuncian. Pausa el video y haz clic en el texto para corregirlo; puedes mover el bloque de subtítulos en la vista previa. Su posición se guarda por formato y se refleja en el MP4.

Elige entre **Clásico**, **Acento**, **Etiqueta**, **Una palabra** o **Personalizar** para ajustar su apariencia. También puedes ocultar los subtítulos o volver a reconocer la toma. El reconocimiento se realiza en el equipo; la primera vez necesita descargar un modelo de aproximadamente 574 MB. Revisa el texto antes de exportar, porque la transcripción puede contener errores.

## Instalar

1. Descarga el instalador desde la [última versión publicada](https://github.com/yordy-dev/tomixel/releases/latest).
2. Instala y abre Tomixel en Windows 10 u 11 de 64 bits.
3. Sigue el tutorial inicial y elige tu primera fuente de grabación.

La cámara y el micrófono son opcionales. Necesitas espacio libre para las tomas temporales, los borradores y los videos exportados. El instalador no tiene firma digital, por lo que Windows puede mostrar una advertencia de editor desconocido.

## Privacidad

Las grabaciones y la transcripción se procesan localmente. La aplicación no exige cuenta ni subida a la nube. La descarga inicial del modelo de subtítulos sí necesita conexión. Consulta [SECURITY.md](SECURITY.md) para informar de un problema de seguridad.

<details>
<summary><strong>Desarrollo local</strong></summary>

Se requieren Node.js y npm.

```bash
npm install
npm run dev
```

```bash
npm run typecheck
npm test
npm run build
npm run package:win
```

Las capturas del README se actualizan con `npm run media:readme` usando un escenario de demostración.

</details>

Tomixel se distribuye bajo la [licencia MIT](LICENSE). Para reportar un fallo, [abre una incidencia](https://github.com/yordy-dev/tomixel/issues/new) con tu versión de Windows y Tomixel, los pasos para reproducirlo y el resultado observado.
