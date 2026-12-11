# Posiciones estables y actualización 1.8.1

11 de diciembre de 2026. El usuario aprobó `PROPUESTA_POSICIONES_ESTABLES.md`, solicitó terminar las correcciones, dejar la app abierta y publicar el código y un instalador actualizado con todo lo aprobado. Se aplican ub-mode y ejecución EGM ligera sobre ese alcance, sin otra aprobación ni revisión Goldfish.

Base `3d8c33e`, rama de trabajo `codex/posiciones-1.8.1`. El árbol rastreado estaba limpio; las propuestas/demostraciones sin seguimiento se preservan. `origin/main` es antecesor y faltan por publicar los tres commits aprobados de nitidez e Inicio/Ajustes. No se incorporarán imágenes o demostraciones sin seguimiento a la publicación.

## Lista

- [ ] Separar ubicaciones de Inicio, controlador y vistas auxiliares. Guardar solo arrastres manuales; no guardar reajustes de tamaño ni al cerrar a bandeja.
- [ ] Anclar arriba/derecha con margen visual, recordar monitor y ajustar temporalmente lo que no cabe. Restaurar la preferencia al regresar.
- [ ] Cámara abajo/izquierda según su círculo visible; conservar la esquina al cambiar tamaño y al volver de pantalla completa. Mantener el contrato normalizado de posición con el compositor.
- [ ] Migrar una vez las ubicaciones antiguas a las posiciones acordadas, conservando el resto del perfil y grabaciones.
- [ ] Verificar geometría, monitores simulados, navegación real, arrastre, bandeja, reinicio, cámara y grabación/zoom. Compilar y ejecutar regresiones de los cambios anteriores.
- [ ] Preparar versión 1.8.1 e instalador Windows x64; comprobar el paquete real y su contenido.
- [ ] Integrar todos los commits aprobados en GitHub, publicar Release e instalador con SHA-256 y verificar la descarga pública.
- [ ] Dejar la aplicación actualizada abierta con el perfil normal.

## Registro

La documentación Electron v34.5.8, la más próxima a 34.3.0 disponible en Context7, confirma que `will-move` indica movimiento manual y no se emite por `setBounds/setPosition`. Se utilizará para el panel. La cámara se arrastra por un IPC explícito existente, que permite distinguirlo de la recolocación automática. Las coordenadas de pantalla/área útil son DIP; no se multiplicarán por la escala de Windows.

El conector GitHub confirma permisos de escritura; sus herramientas disponibles son de consulta. La publicación de Releases se realizará mediante Git y la API autenticada, sin imprimir ni guardar credenciales.

## Verificación y publicación

Pendientes. No se tomaran capturas de la pantalla ni de la cámara personal. Los escenarios automatizados usarán perfiles aislados. La revisión es en el mismo contexto, no Goldfish independiente.

### Comprobaciones antes de empaquetar

- `npm test`: 43/43 pruebas aprobadas, incluidas cuatro de geometría y persistencia de posiciones.
- `node tests/positions.mjs`: migración, arrastre nativo de Windows, tres ciclos de Ajustes/selector y bandeja, ubicación propia de Ajustes, tamaños de cámara, pantalla completa, controlador/zoom durante grabación y reinicio aprobados. Evidencia: `test-results/positions-1797013742233/results.json`.
- `node tests/camera-start-position.mjs`: posición de cámara estable desde 00:00 en WebM y MP4 durante más de cinco segundos, incluyendo reinicio. Cámara sintética; no evalúa la calidad de una webcam personal.
- `node tests/window-transitions.mjs`: cuenta regresiva a pantalla completa, controlador y expansión/restauración del zoom aprobados.
- `node tests/panel-settings.mjs`: Inicio 360×480, seis apartados, preferencias persistentes y recorrido completo del tutorial aprobados.
- Mutator: 19 mutaciones dirigidas a márgenes del panel y anclajes de cámara detectadas por las pruebas. Se añadieron casos de margen cero y las cuatro esquinas en un monitor de origen negativo. No es una puntuación de todo el proyecto.
- Crapper: complejidad máxima 7 en el nuevo módulo puro; cobertura/CRAP no disponibles. Dryer: sin duplicados por encima de 0,8 en el módulo y gestor de ventanas.
- Monitores desconectados y escala se validan con geometría simulada; no se ha conectado/desconectado físicamente otro monitor.
