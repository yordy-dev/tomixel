# Qué está mostrando esta simulación

Es un recorrido de diseño, no una grabación de la nueva función funcionando. Tomixel no se modifica en esta entrega.

## La idea principal

Grabas una sesión continua, como ahora. Después eliges cómo presentar ese material. Fijo, seguimiento y mostrar todo son opciones de encuadre: no parten la grabación ni crean nuevas tomas.

## Tus acciones

1. Elegir pantalla horizontal, cámara y micrófono.
2. Grabar toda la explicación y pulsar Detener.
3. Guardar el borrador si deseas conservar el proyecto para continuar editando.
4. En el editor propuesto, elegir Formato → Vertical → Cámara arriba. El 30/70 se usa como ejemplo de reparto de altura.
5. Elegir cómo se presenta la pantalla: Fijo, Seguir la explicación o Mostrar todo. Puede ser una elección para todo el video; variar por tramos sería opcional.
6. Reproducir para revisar el resultado y descargar un MP4 nuevo. El mismo proyecto también permite obtener una salida horizontal.

## Qué hace cada modo

- **Fijo:** escoges una región y permanece inmóvil. Sirve para leer o explicar algo que no cambia de sitio. El cursor puede salir de esa región. No es un modo incorrecto ni obligatorio.
- **Seguir la explicación:** el recorte acompaña la acción con movimiento suave. La cámara superior no persigue al ratón. Esta sería mi opción inicial para demostraciones que van de una zona a otra.
- **Mostrar todo:** reduce la pantalla original para que se vea completa. Sirve para comparar lugares alejados; el texto es más pequeño.

## Qué se conserva por dentro

Pantalla original limpia, cámara completa, audio y posiciones del cursor con sus tiempos. Son fuentes sincronizadas de una misma sesión, no trozos de tu exposición. Guardar esas fuentes permite reorganizar la imagen después sin intentar rescatar lo que había detrás de una cámara incrustada.

El encuadre y la distribución se guardan como instrucciones del proyecto. La exportación aplica esas instrucciones para generar un MP4. Los cortes siguen siendo una edición aparte que solo ocurre si tú la eliges. Si descartas el borrador, la futura implementación deberá eliminar sus fuentes asociadas para evitar archivos abandonados.

## Consumo y calidad

**RAM y CPU:** pueden aumentar al conservar y procesar más fuentes. Se propone limitar los fotogramas en memoria y usar una vista previa reducida, pero aún debe medirse el incremento real en el equipo. No se promete que el consumo quede igual ni se inventan porcentajes. Rust no es requisito para la función; un módulo nativo se consideraría solamente si las mediciones justifican su beneficio.

**Disco:** conservar pantalla y cámara por separado requiere espacio. Ese material se conserva con el borrador hasta que se descarta o elimina el proyecto según la política que se implemente.

**Nitidez:** se conservará el material original como base de edición. Reducir toda la pantalla a un vertical hace pequeño el texto; ampliar demasiado un recorte pierde detalle. Una vista previa ligera no implica necesariamente menor resolución del MP4: la exportación debe partir del original. No se puede recuperar detalle que no se capturó.

**Sincronía:** todas las fuentes y datos deben compartir el mismo tiempo, incluyendo pausa, reanudación y cortes. Esto deberá comprobarse con grabaciones reales antes de dar por terminada una implementación.

La música de la simulación es solo acompañamiento; no representa una prueba del micrófono. No hay narración ni rostro real. El texto del video explica cada acción y puede pausarse.
