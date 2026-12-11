# Posiciones estables de Inicio, controles y cámara

11 de diciembre de 2026. Propuesta para aprobación; sin modificar el código de la aplicación ni las posiciones del perfil. Se inspeccionaron `electron/windows/manager.ts`, el cierre hacia bandeja en `electron/main/index.ts`, `Bubble.tsx` y los estilos actuales.

## Lo comprobado

- Inicio ya tiene un valor inicial arriba a la derecha, pero una posición anterior guardada prevalece sobre ese valor.
- Inicio, Ajustes, selector de pantalla, Biblioteca y editor usan la misma ventana nativa y el mismo grupo de posición `main`, aunque tienen tamaños diferentes. `clampPosition` desplaza la ventana grande para mantenerla dentro del área utilizable.
- `persistPosition`, llamado al cerrar hacia la bandeja, guarda la posición actual incluso si corresponde a la ubicación adaptada de una página grande. Así puede sobrescribir la ubicación de Inicio. La supresión de movimientos automáticos por 140 ms no evita esta ruta y tampoco identifica por sí misma la intención de cada movimiento.
- Los controles de grabación tienen su posición separada, pero si no existe una guardada heredan la ubicación actual de la ventana principal. No tienen un punto inicial propio arriba a la derecha.
- La cámara tiene una posición normalizada entre 0 y 1; en el perfil inspeccionado figura `{x:0,y:1}`, es decir, abajo a la izquierda. La ventana de cámara mide `size + 24` de alto y se coloca con un margen de 24 respecto al área útil de Windows. Ese espacio adicional para controles, más la barra de tareas excluida del área útil, contribuye a que el círculo visible parezca más elevado.
- La ubicación de cámara no guarda el identificador de monitor. Su recuperación elige el monitor según la ventana principal, lo que puede cambiar al abrir una página más grande o usar varios monitores.

Esto es evidencia de código y configuración, no una afirmación de haber reproducido cada salto observado por el usuario. No se movieron sus ventanas para obtener esta evaluación.

## Comportamiento propuesto

1. **Inicio:** arriba a la derecha, con aproximadamente 32 píxeles lógicos de margen visual respecto al área utilizable. Se conserva el tamaño intermedio de 360×480.
2. **Controles durante la grabación:** también arriba a la derecha, con su propia ubicación guardada y un valor inicial definido. No heredan el centro o la posición de otra página.
3. **Cámara:** abajo a la izquierda, con aproximadamente 32 píxeles de separación medidos desde el círculo visible. Se descuenta el espacio transparente/reservado y se comprueba que sus controles sigan dentro del área útil.
4. **Ajustes y selector:** por defecto se alinean al mismo borde superior derecho y crecen hacia la izquierda y abajo. Cuando la pantalla obliga a recolocarlos, el ajuste es temporal y exclusivo de esa vista. Al volver, Inicio o los controles recuperan exactamente su propia ubicación.
5. **Movimiento manual:** el usuario puede poner cada elemento donde quiera; ese movimiento se recuerda entre grabaciones y reinicios. Ajustes, selector y otras vistas grandes no sobrescriben Inicio ni el controlador.
6. **Cambios de tamaño de cámara:** se conserva el anclaje elegido, sin un cambio inicial de esquina ni un salto al volver desde pantalla completa. La navegación no recalcula su posición a partir de la ventana principal.
7. **Monitor y escala:** recordar el monitor; adaptar una ubicación que quede fuera de pantalla sin guardar esa adaptación como una nueva decisión del usuario. Usar coordenadas coherentes con el escalado de Windows y respetar su barra de tareas.
8. **Aplicación inicial de la corrección:** colocar el panel/controlador y la cámara en las posiciones acordadas una vez, restableciendo solo esas ubicaciones antiguas. A partir de ahí prevalecen los movimientos manuales. Conservar grabaciones y demás ajustes.

Los márgenes son una propuesta visual, no un cambio ya implementado. No se propone rediseñar el menú flotante, añadir otra cámara ni modificar el teleprompter, audio, zoom o formatos. La arquitectura actual se conserva: se separan preferencias de ubicación y ajustes temporales dentro de la misma gestión de ventanas.

## Criterios para comprobarlo después de aprobar

- Repetir Inicio → Ajustes → Inicio y selección de pantalla/ventana/área → Inicio, verificando que se recupera exactamente la posición original.
- Cerrar hacia la bandeja desde Ajustes o el selector, reabrir y volver a Inicio: no se debe guardar la posición temporal como posición del panel.
- Arrastrar cada elemento manualmente, grabar varias veces y reiniciar: se conserva su ubicación independiente.
- Probar cámara pequeña/mediana/pantalla completa y regreso; la burbuja y sus controles quedan completos dentro de pantalla.
- Verificar inicio/cancelación/finalización de cuenta regresiva, controlador y retorno desde sus Ajustes, sin cambiar las grabaciones ni el comportamiento del zoom.
- Comprobar monitores con escalas diferentes, desconexión de pantalla y posiciones heredadas de versiones anteriores.
- Verificar geometría y navegación real; una compilación correcta por sí sola no valida esta corrección.

Recomendación: aplicar estas reglas primero. No añadir animaciones de desplazamiento para esconder los saltos; corregir la ubicación antes de mostrar cada vista y conservar sus anclajes.

Same-context review, not independent.
