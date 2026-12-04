# Burbuja de cámara visible en Ajustes

## Causa comprobada

La visibilidad de la burbuja estaba limitada a la página de Inicio. Además, cambiar de página ejecutaba otra vez la preparación de dispositivos, cerrando la cámara y abriéndola de nuevo aunque no hubiera cambiado su configuración.

## Cambio aplicado

En `src/App.tsx` se permite la burbuja tanto en Inicio como en Ajustes. La preparación de dispositivos depende ahora de si la página necesita los dispositivos, en lugar de reiniciarse por cada cambio de página. Así, ir de Inicio a Ajustes y regresar mantiene la misma cámara activa.

Si un cambio de dispositivo, resolución o activación de efectos necesita preparar otro flujo, se conserva la ventana de la burbuja y su último fotograma hasta recibir el nuevo flujo. Desactivar la cámara continúa cerrándola; un fallo definitivo de preparación no deja una burbuja falsa activa.

Esta etapa no modifica el teleprompter, el motor de grabación, el zoom, el audio, los filtros ni la edición. La vista rectangular existente de Ajustes se mantiene.

## Verificación

La prueba nueva `tests/camera-settings.mjs` falló primero porque la ventana de cámara desaparecía al entrar en Ajustes. Después de la corrección comprobó:

- Misma ventana visible, con idéntica posición y tamaño, al abrir Ajustes.
- Ninguna nueva solicitud de cámara por navegar entre Inicio y Ajustes.
- Un cambio de brillo se refleja en los píxeles de la burbuja, que conserva su ventana durante la preparación del efecto.
- Navegación por Cámara y Grabación, y regreso a Inicio, sin reiniciar la cámara.
- Desactivar la cámara sigue cerrando la burbuja.
- Sin errores del renderer en los casos probados.

Se usó una cámara sintética uniforme para medir los cambios de brillo de forma reproducible y se recorrió la interfaz real de Electron con su ventana flotante y su codificador/decodificador de video. No se grabó la cara del usuario ni se guardaron capturas de pantalla.

Compilación y TypeScript correctos; las 13 pruebas generales pasaron. También se ejecutó la regresión de transiciones de cuenta regresiva, controlador y zoom.

## Retirada de la vista duplicada

A petición del usuario se eliminó el recuadro de video de Ajustes → Cámara, incluido su texto de dimensiones y FPS reales. Resolución preferida, Fluidez preferida y las opciones siguientes suben al ocupar ese espacio. Se retiraron también el import y los estilos exclusivos de ese recuadro. La burbuja flotante permanece como vista en vivo; no se modificó su funcionamiento ni la configuración de resolución o FPS.

Se volvió a compilar y a ejecutar la prueba existente de cámara en Ajustes para comprobar la continuidad de la burbuja y los cambios de brillo. Sin capturas de pantalla.

## Retirada del apartado Burbuja de cámara

Se eliminó de Ajustes → Cámara el encabezado «Burbuja de cámara» y sus controles de Tamaño y Posición inicial. «Imagen de cámara» ocupa ahora el espacio siguiente a Fondo, sin un hueco reservado. Este cambio solo retira esos controles del panel; conserva la burbuja flotante, sus opciones y las preferencias existentes.

Compilación y prueba existente de cámara en Ajustes correctas después de retirar el apartado. Sin nuevas pruebas ni capturas de pantalla.
