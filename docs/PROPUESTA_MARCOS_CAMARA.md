# Propuesta de marcos para Tomixel

Autor: yordy-dev. Estado actual: los ocho diseños, incluidas las correcciones de Water Wave y Bubble, fueron aprobados e integrados en Ajustes → Cámara → Marcos.

## Implementación aprobada

La fila permite desplazarse con las flechas, la barra horizontal o arrastrando. Cada tarjeta muestra una silueta estática con el marco real; no solicita otra cámara ni utiliza el rostro del usuario. La elección se guarda y se aplica a la burbuja y al video final mediante el mismo dibujador Canvas. Pantalla completa conserva la imagen rectangular, sin aro.

| Marco | Comportamiento final |
| --- | --- |
| Normal | Aro blanco fino. Predeterminado también para perfiles anteriores. |
| Fader H | La imagen se desvanece en el borde circular, con transparencia real. |
| Floating | Retrato circular definido con sombra inferior suave. |
| Liquid Glass | Bisel translúcido y dos reflejos que giran en 12 segundos. |
| Trazo | Arcos coral y grafito que recorren el borde en 13 segundos. |
| Pulso | Doble latido suave y dos ondas; ciclo de 7,2 segundos. |
| Bubble | Membrana nacarada, deformación de 11 segundos y reflejo de 22 segundos; retrato extendido bajo el borde para evitar huecos. |
| Water Wave | Banda de agua rellena con bordes ondulados; solape continuo con la imagen interior. |

Se conservaron los diseños aprobados en claro y oscuro. Las muestras animadas solo se actualizan cuando son visibles; Bubble reutiliza texturas en lugar de reconstruir gradientes en cada fotograma. No se modificaron el teleprompter ni el audio en esta integración.

La validación y sus límites se documentan en [IMPLEMENTACION_MARCOS_CAMARA.md](IMPLEMENTACION_MARCOS_CAMARA.md).

## Historial de propuestas (anterior a la aprobación final)

## Decisión más reciente del usuario

Water Wave corregido quedó aprobado. El usuario detectó una separación parecida en Bubble y pidió otra muestra corregida antes de cerrar las aprobaciones e iniciar la integración.

En Bubble la imagen era menor que el hueco interior de la membrana en algunas fases. Se extendió la imagen debajo del borde: su radio pasa de 55,04 a 59,52 unidades en la referencia de 128. La máscara de la membrana utiliza porcentajes equivalentes a sus medidas originales para mantener el solape al cambiar el tamaño. Se conservan los colores, la deformación de 11 segundos y el reflejo de 22 segundos. No se añadió un halo separado ni se movió el retrato.

La nueva vista muestra solo Bubble con Claro/Oscuro. No se modificaron los otros siete diseños ni se inició la integración en la aplicación mientras esta corrección espera el visto bueno solicitado.

Se comprobó un ciclo completo de deformación en tamaños de 128, 176 y 202 px, en ambos temas. El retrato conserva al menos 1,3 px de solape con la zona visible de la membrana y no sale del contorno exterior redondeado. Se verificó también la vista en 736/320 px. Sin errores de JavaScript ni capturas de pantalla.

El usuario aprobó Pulso con su ciclo de 7,2 segundos y Bubble. Water Wave queda pendiente: pidió corregir las aberturas entre la imagen circular y el aro ondulante sin cambiar el diseño del marco.

La causa estaba en el solape: el radio de la imagen era 54,4 unidades y el borde interior del agua podía llegar a 56,6, dejando ver el fondo entre ambos. Se amplió la imagen debajo del marco hasta un radio de 57,6, conservando las curvas, los colores, el espesor y la velocidad del agua. Así queda al menos una unidad de solape con el borde interior durante todo el ciclo; la imagen sigue dentro del contorno exterior, cuyo radio mínimo es 57,7. Las medidas están expresadas en la referencia de 128 unidades y escalan con la muestra.

La vista nueva muestra únicamente Water Wave con Claro/Oscuro para revisar esa corrección. Pulso y Bubble aprobados no se modificaron, y todavía no se integraron los marcos en la app.

Se muestreó la geometría durante 60 segundos de animación: solape mínimo aproximado de 1 unidad en la referencia de 128, sin separación entre imagen y borde. Se comprobó también que la imagen permanece dentro del contorno exterior, que la animación continúa en Claro/Oscuro y que la vista cabe en 736/320 px. Sin errores de JavaScript ni capturas de pantalla.

Prisma y Circuito fueron rechazados. El usuario conserva la forma de doble latido de Pulso, pero pide que sea más lenta. Se propone pasar su ciclo de 4,8 a 7,2 segundos, manteniendo las mismas amplitudes, opacidades y el rostro inmóvil.

Las dos plazas adicionales pasan a estas propuestas, pendientes de aceptación:

- **Bubble:** un único borde de burbuja de jabón, liso e iridiscente, con reflejos nacarados y una deformación mínima de la membrana cada 11 segundos. El reflejo recorre el borde en 22 segundos. No tiene las facetas de Prisma ni las tres partículas orbitales de la propuesta Bubbles descartada.
- **Water Wave:** una banda de agua azul clara con espesor variable, ondulación lenta y reflejo blanco. La banda completa se mueve alrededor del contorno; no consiste solo en las dos líneas del anterior Liquid Ocean. La imagen interior permanece circular y estable.

La muestra nueva mantiene Claro/Oscuro y la silueta estática. Los otros cinco marcos aprobados y la aplicación no se modifican. Las notas siguientes corresponden a las iteraciones anteriores y no constituyen aprobación de los marcos rechazados.

Se verificaron el ciclo de Pulso de 7,2 segundos, el movimiento de Bubble y de la banda Water Wave, la inmovilidad de los retratos, la selección y ambos temas en 736/320 px. También se comprobó la pausa del reflejo de Bubble. Sin capturas de pantalla.

El usuario mantiene los seis aprobados y solicita mejorar Pulso para que se reconozca como un latido, con una intensidad intermedia. También pide dos propuestas adicionales; solo tras aceptarlas se incorporarían al conjunto, que pasaría a tener ocho marcos. La vista nueva permite Claro/Oscuro y conserva los otros cinco diseños aprobados sin modificarlos.

- **Pulso mejorado, en evaluación:** doble latido cada 4,8 segundos. El aro se expande un poco y aumenta de contraste dos veces; salen dos ondas finas sincronizadas que se desvanecen. La imagen permanece inmóvil, con opacidad constante. Sustituye, si se aprueba, al bucle anterior de dos anillos alternos.
- **Prisma, nuevo y pendiente:** borde nacarado estrecho con pequeñas facetas azul hielo, lavanda y champán apagados. Las facetas quedan fijas y un reflejo lento las recorre en 15 segundos. No cambia el color ni la geometría del interior de la cámara.
- **Circuito, nuevo y pendiente:** contorno fino dividido en segmentos grises, cuatro contactos cuadrados pequeños y una señal coral que recorre el perímetro cada 10 segundos. Sin líneas sobre el rostro ni partículas flotantes.

Las dos propuestas nuevas y el ajuste de Pulso se muestran sobre una silueta fija en ambos temas. Esta etapa no modifica la aplicación ni reemplaza las muestras previamente aprobadas.

Se comprobaron los dos picos del latido (opacidad del aro 0,35 → 0,78 → 0,35 → 0,88 → 0,35), las animaciones de Prisma y Circuito, el cambio Claro/Oscuro, la selección y el ajuste a 736/320 px. Sin errores de JavaScript ni capturas de pantalla.

El usuario aprobó también Trazo y Pulso. La selección cerrada es Normal, Fader H (Feather Edge), Floating, Liquid Glass, Trazo y Pulso. Pidió probar los seis en claro y oscuro antes de continuar. Se preparó una vista conjunta con selector Claro/Oscuro y las mismas muestras y animaciones. Cambiar el tema solo afecta a esta vista de propuesta; no cambia la apariencia de la aplicación abierta. Las notas siguientes conservan el historial anterior.

Se comprobó que el selector cambia el fondo entre blanco y gris oscuro, que las seis tarjetas pueden seleccionarse en ambos temas y que las tres animaciones continúan. Sin desbordamiento en 736 y 320 px, sin errores de JavaScript y sin capturas de pantalla. Se conservan los colores de los marcos aprobados para que la comparación permita juzgar su contraste real.

Quedan aprobados Normal, Feather Edge (llamado Fader H por el usuario), Floating y Liquid Glass, manteniendo sus diseños anteriores. Bubbles y Liquid Ocean fueron rechazados y no deben implementarse. La primera tabla de este documento se conserva como historial de la propuesta inicial.

Para las dos plazas pendientes se proponen:

- **Trazo:** dos arcos finos, uno coral y otro grafito, recorren lentamente el contorno en un ciclo de 13 segundos. El centro y la imagen no giran. Se busca una referencia visual a Tomixel, sin un aro grueso ni partículas.
- **Pulso:** dos anillos finos gris perla se expanden suavemente y se desvanecen de forma alternada. Cada ciclo dura 6 segundos, con 3 segundos de separación. No se desvanece ni cambia de tamaño la imagen; únicamente se mueven los anillos exteriores.

Ambos usan la misma silueta estática y tarjetas con nombre. Solo se preparó otra propuesta animada para comparar; los cuatro diseños aprobados y la aplicación se conservan sin cambios.

## Interpretación del pedido

Se proponen seis opciones. «Fater H» se interpreta provisionalmente como Feather Edge, un borde difuminado. Normal, Feather Edge y Floating serían estáticos. Liquid Glass, Bubbles y Liquid Ocean tendrían animación continua y discreta. Este nombre y esta interpretación quedan abiertos a la corrección del usuario.

En Ajustes → Cámara, Marcos aparecería después de Luz y color, antes de Fondo. Seis tarjetas en dos filas de tres, con una misma silueta de usuario y únicamente el nombre debajo, sin textos encima de la imagen. No se solicitaría otra cámara para esas muestras y no se mostraría la cara del usuario dentro del selector. La cámara real seguiría visible en la burbuja flotante, aplicando el marco elegido.

## Diseños propuestos

| Marco | Aspecto y comportamiento |
|---|---|
| Normal | Aro blanco fino de 2 px y sombra mínima. Punto de partida conservador. |
| Feather Edge | La propia imagen circular pierde opacidad gradualmente en su borde. Centro intacto; sin añadir un halo blanco por fuera. |
| Floating | Círculo definido con un borde blanco casi imperceptible y sombra inferior suave que crea elevación. La cámara no se balancea ni se desplaza. |
| Liquid Glass | Aro translúcido estrecho con bisel y dos reflejos que recorren lentamente su perímetro en 12 segundos. El rostro no se deforma ni se desenfoca. Es una interpretación visual propia para Tomixel, no el material nativo de Apple. |
| Bubbles | Un aro fino y tres pequeñas perlas transparentes que recorren el borde con ciclos de 16 a 21 segundos. Sin burbujas dentro de la cara ni partículas grandes por fuera. |
| Liquid Ocean | Dos líneas azul/cian con ondas suaves de poca amplitud que cambian continuamente alrededor del círculo. El interior permanece quieto. |

Los grosores anteriores corresponden a una burbuja pequeña; al cambiar de tamaño deben escalar sin convertir el marco en un aro grueso. Las duraciones y la geometría se muestran en la propuesta animada y serán la referencia de aprobación.

## Investigación y cómo se adapta

- [StreamDPS: marcos de webcam](https://streamdps.com/panels/panels_frames/): catálogo con opciones redondas y animadas. Aporta la idea de separar la decoración del contenido de la cámara; se evita trasladar a Tomixel los marcos grandes de una escena de streaming.
- [HUD Drop: webcam frames](https://huddrop.com/webcam-frames): ofrece marcos transparentes y distingue el marco de la máscara circular. Un aro por sí solo no sustituye el recorte del video. Las propuestas son originales, no reutilizan esos PNG.
- [Discord: Avatar Decorations](https://support.discord.com/hc/en-us/articles/13410113109911-Avatar-Decorations-FAQ): referencias para seleccionar decoraciones alrededor de un avatar con vista previa. Se adopta el catálogo visual compacto, sin tienda ni colecciones.
- [Bubbles Webcam Overlay, de kudos](https://videobolt.net/author/kudos/bubbles-webcam-overlay): referencia de burbujas brillantes y movimiento en bucle. Aquí se reduce a tres perlas pequeñas para no competir con el rostro.
- [Tide Webcam Overlay, de kudos](https://videobolt.net/author/kudos/tide-webcam-overlay): referencia de movimiento en bucle con un contorno discreto. Las dos ondas de Liquid Ocean son una propuesta circular propia, no una característica atribuida a esa plantilla ni una copia de ella.
- [Apple: Materials / Liquid Glass](https://developer.apple.com/design/human-interface-guidelines/materials): referencia de translucidez y reflejos. Apple plantea este material para controles y navegación; usar su apariencia en un marco de webcam es una adaptación conceptual, no un uso nativo ni una afirmación de que Apple ofrece ese marco.

Liquid Blood se valoró como alternativa estética, pero no se propone inicialmente: un borde rojo de aspecto viscoso transmite una estética de videojuego o terror más marcada que el resto de Tomixel. El usuario puede pedirlo en lugar de Bubbles u Ocean.

## Condiciones antes de implementar

1. Aprobación del usuario sobre los seis diseños y su movimiento. El prototipo no cambia ninguna preferencia real.
2. Mantener una sola captura de cámara; los marcos se dibujan sobre el flujo actual. No agregar otra captura ni un video pesado para cada opción.
3. Compartir geometría, colores, máscara y tiempo de animación entre la muestra, la burbuja y el video final. Una animación solo en CSS no basta para que aparezca en el archivo grabado.
4. Feather Edge necesita una máscara con transparencia gradual en la imagen; no resolverlo con una sombra exterior. Aplicar la máscara únicamente al recorte de cámara.
5. El marco se aplica a la vista circular. En pantalla completa no se debe dibujar un aro circular sobre la imagen rectangular.
6. Comprobar grabación y MP4, cámara pequeña/mediana, zoom, pausa/reanudación y cambio de ajustes. La compilación no valida la coincidencia visual ni el rendimiento.
7. No prometer que no habrá coste de rendimiento: medir cadencia y latencia con la cámara real antes de cerrar la implementación. Evitar desenfoques que recalculen el escritorio completo, simulaciones físicas y partículas ilimitadas.

## Artefacto y alcance

Se preparó una propuesta interactiva con siluetas estáticas y los tres marcos animados. Seleccionar una tarjeta solo cambia la selección de esa propuesta. La aplicación, sus archivos fuente y su instancia abierta no se modificaron en esta etapa. No se ejecutó una revisión Goldfish: esta entrega está en la fase de investigación y propuesta previa a aprobación.

Se comprobó la selección de tarjetas, el movimiento del reflejo de Liquid Glass y las ondas de Ocean en el navegador, y la ausencia de desbordamiento de las tarjetas en anchos de 736, 480 y 320 px. No se guardaron capturas de pantalla. Esta comprobación corresponde a la propuesta, no a marcos ya integrados en la grabación.
