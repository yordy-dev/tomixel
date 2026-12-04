# Inicio de grabación sin cuenta regresiva en el archivo

## Problema y causa comprobada

El usuario reportó que el video comenzaba mostrando el último número de la cuenta regresiva. `RecorderEngine.start()` ejecutaba `MediaRecorder.start()` antes de cambiar la ventana al menú flotante. Además, el flujo de captura podía conservar un fotograma del escritorio anterior al cambio.

Se reprodujo con captura real de pantalla, un fondo de prueba sin elementos rojos y una transición nativa deliberadamente ralentizada 350 ms. Para comprobar el orden incluso cuando falla la exclusión de ventanas, se desactivó esa protección solamente en la ventana del perfil de prueba. Antes del cambio se detectó el círculo rojo en los primeros 13 fotogramas del WebM.

## Corrección aplicada

1. Al terminar o saltar la cuenta regresiva, ocultar la ventana y colocarla en las dimensiones del controlador.
2. Esperar dos fotogramas nuevos de la fuente de pantalla posteriores al cambio y actualizar el lienzo de composición.
3. Crear la toma e iniciar el guardado del audio y video después de esa sincronización.
4. Mostrar el controlador y comenzar su temporizador con el comportamiento existente.

La sincronización usa `requestVideoFrameCallback` y los tiempos de captura/presentación; no descarta segundos arbitrarios del archivo ni recorta audio después de grabar. Si no llega un fotograma nuevo en cinco segundos, el inicio se cancela con un aviso en lugar de guardar una imagen antigua. Cancelar durante la preparación invalida el inicio pendiente.

Archivos de producto modificados en esta etapa: `src/services/recorder.ts` y `src/services/compositor.ts`. Se conservaron las correcciones anteriores y no se modificaron el teleprompter, los cortes, los filtros, el zoom, las reglas de guardado ni el procesamiento de audio.

## Verificación

- `npm run build`: TypeScript y compilación correctos.
- `npm test`: 13 pruebas generales correctas.
- `node tests/window-transitions.mjs`: transiciones de cuenta regresiva, controlador y zoom correctas; el controlador conserva sus dimensiones y recupera su posición al salir del zoom.
- `node tests/recording-start.mjs`: analiza directamente el primer segundo de los WebM reales, sin guardar capturas de pantalla. Inicio normal, Empezar ahora y cuenta regresiva desactivada sin el círculo rojo. Cancelar durante el cambio no crea otra toma ni reactiva el grabador.
- El ensayo se repitió para verificar la corrección. Se corrigió una carrera de la prueba, que pulsaba Iniciar antes de que terminara de cargarse la fuente de pantalla; ahora espera esa selección.

Las pruebas usaron un perfil aislado y no eliminaron las grabaciones existentes del usuario. No constituyen una garantía de rendimiento en todos los equipos o controladores de captura.

Referencia consultada: [MDN: requestVideoFrameCallback](https://developer.mozilla.org/en-US/docs/Web/API/HTMLVideoElement/requestVideoFrameCallback), incluidos los tiempos de presentación y captura de cada fotograma.

## Corrección adicional del fotograma de 00:00

El usuario informó que el contador seguía apareciendo solamente al principio. Se examinó su última toma (`456b362f-6a29-4fa6-9777-443f130b221d`) sin modificarla. En el centro del primer fotograma, el círculo rojo ocupaba aproximadamente el 17,3 % del área analizada; en los siguientes fotogramas ya no aparecía. El mismo defecto estaba en el WebM original y en el MP4 temporal del editor: no era únicamente un estado del reproductor.

La corrección previa esperaba nuevos fotogramas de la fuente, pero mantenía la pista de lienzo y el objeto MediaRecorder creados durante la cuenta regresiva. Ahora se descarta esa pista previa, se crea una pista nueva desde el lienzo actualizado y se conecta el grabador después de la sincronización. Solo existe una pista de captura del lienzo a la vez; se conserva el mismo lienzo, resolución, frecuencia de dibujo y mezcla de audio. La vista del zoom recibe la pista nueva.

Se amplió la prueba para examinar también el fotograma que muestra el reproductor exactamente en `currentTime === 0`, sin reproducir ni adelantar. Pasaron inicio normal, otro inicio consecutivo, salto con transición lenta, inicio sin cuenta regresiva y cancelación durante el cambio. Las 13 pruebas generales también pasaron. No se guardaron capturas de pantalla.

La compilación final pasó, al igual que la prueba de transiciones del controlador/zoom y la de audio en vista previa y MP4 con y sin cortes. El original del ensayo de audio conservó su hash.

Las tomas anteriores ya contienen ese primer fotograma: esta modificación corrige grabaciones nuevas y no reescribe los originales existentes.
