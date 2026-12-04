# Reel Tomixel para YouTube Shorts

Encargo aprobado: presentación de 30 segundos, vertical 1080 × 1920, español y música instrumental original sin narración.

## Archivos

- Tomixel-Short-30s.mp4: entrega final, H.264 y AAC, 30 fps.
- index.html: fuente animada; abrir con doble clic. Usa assets/music.wav. El navegador puede requerir un clic para iniciar con audio.
- index.html?debug=1: revisión mediante barra de tiempo. Espacio pausa; R reinicia.
- build-reel.cjs: genera HTML y música original determinista.
- render.cjs: adaptación del flujo de exportación por fotogramas de Bang Motion, utilizando Playwright ya disponible y FFmpeg del proyecto.
- qa/: capturas en 12 tiempos clave, informe de errores y log de exportación.
- PROPUESTA.md: guion aprobado por el usuario.

## Producción

Creado con Bang Motion 1.19.0, https://github.com/bangtutorial/bang-motion (MIT). Se conserva una copia de su starter-opener.html como referencia de arquitectura. La animación adapta su escenario, rig world, timeline GSAP con tiempos absolutos y contrato OPENER para exportación determinista.

Colores e icono originales de Tomixel. Capturas reales de inicio, grabación, teleprompter y editor; los interruptores, contador y selección del editor se representan mediante animación ilustrativa. No es una captura continua de una sesión real. No se incorporó el clip de demostración existente: las capturas y los controles animados permiten componer la presentación vertical con claridad.

Música sintetizada localmente para esta pieza, sin muestras de terceros. Sin narración. Fuente Manrope obtenida de Google Fonts, con su licencia OFL, y GSAP 3.12.5 incrustado desde su distribución oficial. No se ha publicado en YouTube.

## Validación

Revisión visual de capturas en 0, 2.5, 5.7, 7.5, 9.5, 12, 15, 18, 20.8, 22.5, 25 y 28.5 segundos. Sin errores JavaScript. Duración de timeline: 30 segundos. Exportación prevista de 900 fotogramas; validar el MP4 al terminar.

## Resultado final verificado

MP4 generado: Tomixel-Short-30s.mp4, 10 542 477 bytes. Duración exacta: 30.00 s. Video H.264, 1080 × 1920, relación 9:16, 30 fps, 900 fotogramas. Audio AAC estéreo, 44.1 kHz, 191 kb/s. Decodificación completa con FFmpeg finalizó con código 0. Se inspeccionó también el fotograma final extraído del MP4 a los 28.5 segundos. Entrega terminada; sin publicación en YouTube.

## Corrección del marco naranja

Se retiró el marco decorativo independiente y sus esquinas, junto con todos sus cambios de tamaño y posición. Su animación no seguía los límites reales de los paneles y generaba cruces y encuadres ambiguos. Las ventanas conservan sus propios bordes y sombras como referencia visual.

Se mantiene el guion, la música, el formato vertical y la duración de 30 segundos. Se regeneraron y revisaron visualmente las capturas de inicio, grabación, teleprompter, editor y cierre. El HTML no contiene el elemento selection ni sus animaciones. MP4 en proceso de reexportación.

Reexportación corregida terminada. FFmpeg decodificó los 900 fotogramas y la pista de audio con código 0. Se conserva la duración de 30 segundos y 1080 × 1920 a 30 fps. La portada también se regeneró sin el marco.

## Corrección de la silueta del cursor

Se sustituyó la flecha irregular por una silueta convencional: lateral vertical, punta definida y cola proporcionada. Se conservó el color #292d33 y el contorno blanco. El SVG dispone de margen interior, uniones redondeadas y overflow visible para evitar cortes en el contorno y la sombra. Se revisó visualmente el cursor en la captura de 7.5 segundos. Se reexporta el MP4 con el mismo guion, música, duración y formato.

MP4 actualizado y validado: decodificación completa con FFmpeg, código 0, 900 fotogramas, 30 segundos y 1080 × 1920 a 30 fps.

## Narración aprobada: Alberto Rodríguez

Se generó la narración completa en la demo oficial de ElevenLabs usando Alberto, la voz elegida por el usuario. Se conserva el original en voces/alberto-narracion-original.mp3. Texto:

«Tu próxima idea merece verse. Conoce Tomixel. Graba tu pantalla, tu cámara y tu voz desde una sola aplicación. Sigue tu guion con el teleprompter, sin que aparezca en tu video. Recorta lo que sobra y exporta en MP4, listo para compartir. Sin cuentas, sin subir tus grabaciones a la nube. Tomixel: tu espacio, tu grabación».

La narración se divide en pausas de frase y se coloca a los 0.40, 5.35, 11.35, 17.35 y 24.05 segundos para acompañar las cinco partes del reel. Solo el cierre se acelera un 10 %, conservando el tono. La música se reduce 9 dB aproximadamente y la voz se normaliza a -16 LUFS. La mezcla se limita para evitar saturación. Detalles reproducibles: mezclar-narracion.cjs y voces/alberto-sincronizacion.json.

Nueva entrega: Tomixel-Short-30s-Alberto.mp4. El HTML también reproduce la mezcla con narración. La versión anterior sin narración se conserva. No se publicó en YouTube ni se adquirió un plan. El audio procede de una demo gratuita: los permisos de uso comercial no se han verificado.

Validación terminada: el MP4 con Alberto dura 30.00 segundos, conserva H.264 1080 × 1920 a 30 fps y contiene audio AAC estéreo. Se decodificaron los 900 fotogramas y el audio completo sin errores. Se conservó el flujo de video sin recodificar, de modo que mantiene las correcciones del cursor y la eliminación del marco naranja.

## Corrección de narración ausente

La validación anterior de decodificación no detectó que la pista de narración estaba defectuosa; fue insuficiente. Se sustituyó la cadena de mezcla por decodificación independiente de cada frase y colocación de muestras PCM sobre 30 segundos exactos. Se verificaron valores finitos, señal de voz no silenciosa y duración real de la pista. Se extrajo el audio del MP4 corregido y se comparó con la narración para confirmar que contiene la voz, además de música. Se entrega un nombre nuevo para distinguirlo de la versión anterior: Tomixel-Short-30s-Alberto-corregido.mp4. También se actualizó el archivo con el nombre anterior y la mezcla usada por el HTML.
