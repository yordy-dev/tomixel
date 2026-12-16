## Tomixel 1.8.9

- Reconocimiento local con Whisper large-v3-turbo cuantizado y tiempos por palabra sobre el audio original. El vocabulario incluye el nombre Tomixel.
- En **Horizontal → Presentación → Subtítulos** encontrarás **Clásico, Acento, Etiqueta y Una palabra**, más **Personalizar** para ajustar tamaño, grosor, colores, aparición, contorno, sombra y fondo con opacidad. Los cambios se guardan por toma y se incluyen en el MP4.
- Al pausar y pulsar el subtítulo puedes editar directamente la oración. Se retiraron **Frase completa** y los textos informativos solicitados.
- **Volver a reconocer** permite rehacer los subtítulos de una toma anterior. Reemplaza su texto al terminar; si falla, conserva la transcripción previa. Guardar una corrección interrumpe el trabajo pendiente para evitar que la sobrescriba.

El modelo nuevo requiere una descarga inicial de aproximadamente **574 MB**. Trabaja en el equipo, consume más recursos y tarda más que el anterior: la muestra de nueve segundos necesitó aproximadamente un minuto con dos hilos en el equipo de prueba. Puede cometer errores, especialmente con nombres propios o audio difícil. El procesamiento se interrumpe al comenzar otra grabación.

Instalador Windows x64: `Tomixel.Setup.1.8.9.exe`, con `SHA256.txt`.
