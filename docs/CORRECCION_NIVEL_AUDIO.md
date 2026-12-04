# Corrección de voz en la grabación, reproducción y exportación

Fecha: 3 de diciembre de 2026.

## Evidencia

El primer ajuste de volumen no resolvió la experiencia del usuario. Su premisa era incompleta: detectar voz en una pista no demuestra que llegue a ambos canales de reproducción.

Se analizaron por separado los canales de dos grabaciones reales. La última tenía voz a −15,98 dB de pico en el izquierdo y prácticamente silencio a −131,47 dB en el derecho. La anterior presentaba el mismo defecto: −11,74 frente a −131,29 dB. La muestra extraída que el usuario sí escuchó estaba convertida a mono.

La prueba del motor reprodujo exactamente el defecto usando como entrada una muestra previa del micrófono real: −13,79 dB en el izquierdo y −130,71 dB en el derecho. Los supresores procesaban un solo canal, pero sus nodos podían negociar dos canales con los nodos siguientes. El canal adicional quedaba sin procesar y vacío.

Windows no tenía silenciado el dispositivo ni la sesión de Tomixel. Los dos canales del dispositivo Realtek estaban al mismo volumen (52%). No se modificó el volumen de Windows.

## Cambio aplicado

- Los nodos de voz (GTCRN, RNNoise de respaldo, expansor y ganancia) mantienen explícitamente un canal mono. La mezcla final coloca esa voz en ambos canales y conserva el estéreo del audio del sistema.
- El editor y la exportación MP4 detectan grabaciones antiguas con exactamente dos canales, uno con señal y otro prácticamente vacío. Duplican el canal con voz en ambos; las pistas con dos canales activos no se colapsan a mono.
- Se mantiene el ajuste de nivel para pistas bajas hasta un margen seguro.
- El aumento se limita a 12 dB. No se amplifican pistas vacías ni señales cuyo pico esté por debajo de −60 dB.
- Se reserva margen para los picos que puede introducir AAC y se limita la señal antes de codificar.
- La misma corrección se aplica al MP4 sin cortes, con un tramo conservado o con varios cortes.
- Los WebM anteriores permanecen intactos. Los nuevos ya se graban con voz centrada. Los perfiles y ajustes de ruido no cambian. No se reintrodujeron capas, formatos, marcos ni otras funciones retiradas.
- Las grabaciones existentes reciben el ajuste al volver a abrirlas en la app actualizada y al exportarlas de nuevo. No se sobrescriben los MP4 exportados anteriormente.

## Verificación

- Compilación de producción y TypeScript correctas.
- 12 pruebas unitarias correctas, incluyendo detección de canal vacío, estéreo válido, mono y silencio.
- La prueba de grabación falló antes del cambio y pasó después: ambos canales a −13,64 dB con la entrada de voz real reproducida mediante el dispositivo de prueba de Chromium.
- Se verificaron dos tomas consecutivas, incluyendo pausa/reanudación y silenciar/reactivar el micrófono; ambas conservaron la voz centrada.
- La integración del editor y MP4 verifica ambos canales, nivel sin saturación, exportación con varios cortes y conservación exacta del original.
- Se generó una copia MP4 del último video del usuario: ambos canales a −4,50 dB de pico y −22,70 dB RMS. El usuario la reprodujo y confirmó: «Sí, ahora se escucha bien».

## Secuencia de trabajo

1. Revisar procesos, archivo reciente, ajustes, sesión de audio y volumen por canal de Windows.
2. Medir canales por separado y reproducir el defecto con una entrada conocida en el motor real.
3. Fijar la negociación mono de la voz y reparar la distribución de archivos anteriores al preparar/exportar.
4. Comprobar el WebM nuevo, el editor y MP4 con y sin cortes. Pedir confirmación auditiva del video real corregido.

La corrección está limitada al fallo reproducido y confirmado. No se atribuye a un fallo físico del micrófono ni se promete resolver desconexiones o averías distintas.

Referencia de API: [negociación de canales de AudioWorkletNode](https://developer.mozilla.org/en-US/docs/Web/API/AudioWorkletNode/AudioWorkletNode). La documentación describe los parámetros de canales; la causa concreta y los resultados anteriores proceden de las mediciones locales.

Las herramientas auxiliares Crapper, Dryer y Mutator no estaban disponibles en PATH ni en el entorno Python activo. Se usaron TypeScript, pruebas unitarias y comprobaciones del audio decodificado de la app real.
