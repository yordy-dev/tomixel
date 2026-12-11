# Inicio de tamaño intermedio y organización de Ajustes

## Alcance aprobado

El usuario aprobó implementar el inicio B y la propuesta `propuesta-ajustes/PROPUESTA.md`, conservar el funcionamiento actual y dejar Tomixel abierto para probar. Durante el trabajo pidió corregir la densidad porque resultaba demasiado compacto: el tamaño final se ajusta a 360×480, con mayor separación entre controles. Esta corrección reemplaza el objetivo inicial de 340×420. Se aplica ub-mode y la ejecución ligera EGM sobre la propuesta ya aprobada.

Base: `7bdbd592a127e2e8013a3bc847b5052f7d4c3542`, rama `codex/nitidez-horizontal`. Al comenzar no había cambios rastreados; existían las carpetas de propuestas y demostraciones de documentación sin rastrear. Se preservan. No se publicará un instalador ni se subirá a GitHub en esta tarea.

## Lista de ejecución

- [x] Ajustar el inicio a 360×480 según la corrección del usuario: ventana nativa y estilos, cuatro accesos, dispositivos y botón de grabación. Retirar lema y diagnóstico permanente; conservar comprobaciones y advertencias reales.
- [x] Reunir Video/Grabación y Apariencia/Almacenamiento; conservar Cámara, Audio, Teleprompter y Atajos con acceso directo.
- [x] Reordenar los marcos, desplegar controles manuales/técnicos y retirar textos redundantes sin eliminar funciones ni modificar audio, captura, composición o teleprompter.
- [x] Conservar rutas antiguas hacia Ajustes, tutorial, posición de ventanas y cambios durante una toma.
- [x] Verificar la interfaz real con un perfil aislado, las pruebas de navegación/cámara/transiciones y la compilación. Corregir solo regresiones de este cambio.
- [x] Abrir la versión actualizada con el perfil normal y verificar que queda visible para probar.

## Registro

1. Revisados `RecorderPanel`, `Settings`, `App`, tutorial, estilos y geometría nativa. La comprobación de disco y dispositivos ya existe en el inicio real de la captura; se conserva.
2. La limpieza afecta a interfaz: no se eliminan preferencias, marcos, funciones de audio ni archivos del usuario. La validación y guardado explícito de atajos se conservan.
3. La prueba nueva falló inicialmente con 360×660 frente al objetivo compacto; verificó después la primera implementación B. Al recibir la corrección del usuario se actualizó el objetivo a 360×480 y aumentaron filas, encabezado y separaciones. Los estilos se limitan al inicio.
4. Cambiados `Settings`, `App`, geometría nativa y sus estilos. Las rutas antiguas `settings-video`, `settings-storage` y `settings-appearance` se traducen a las nuevas páginas. Se mantienen los destinos directos de audio, cámara, guion y atajos.
5. Actualizados los textos del tutorial y Ayuda para las ubicaciones nuevas. Durante el recorrido, el inicio utiliza temporalmente 360×560 para colocar las explicaciones sin tapar los objetivos; al finalizar u omitir vuelve a 360×480. Ese diseño se añadió también a la lista permitida del IPC. La prueba completa comprueba los cinco pasos y el objetivo correcto del paso 4.
6. Verificada la misma ventana de cámara al navegar, ocho marcos con persistencia, cambios visibles de brillo, tema oscuro, vista de imagen y pantalla completa. Ajustado únicamente el destino inicial esperado en la prueba existente de cámara.
7. Retirados estados/estilos sin uso correspondientes al diagnóstico permanente, lema, antigua tarjeta de almacenamiento y carga vacía del fondo. No se modificaron los servicios de captura, audio, cámara ni teleprompter.
8. Abierta la aplicación compilada con el perfil normal, PID 10328. Enumeración nativa de ventanas confirma Tomixel visible a 360×480 y Tomixel Camera visible a 202×226. Se dejó ejecutándose; no se tomaron capturas de la cámara ni de la pantalla personal.

## Verificación

- `npm run build`: compilación y comprobación TypeScript correctas. Se conserva el aviso de tamaño de paquete ya existente; no impide compilar.
- `npm test`: 35/35 pruebas aprobadas de audio, marcos, formatos, calidad y almacenamiento.
- `node tests/panel-settings.mjs`: inicio 360×480 sin recortes ni desplazamiento en estado normal, seis apartados, persistencia de resolución/guion/atajos/tema, recorrido completo sin superposición, vuelta a la posición inicial y compatibilidad de ruta anterior. Perfil `test-results/panel-settings-1796958297192`.
- `node tests/camera-settings.mjs`: cinco comprobaciones aprobadas; misma burbuja visible, ocho marcos, brillo en vivo y navegación sin recapturar, imagen/tema oscuro/pantalla completa y desactivación.
- `node tests/window-transitions.mjs`: aprobadas primera y segunda cuenta regresiva sin dibujarse en la ventana pequeña, controlador y zoom con dimensiones correctas y restauración de su posición. Evidencia en `test-results/window-transitions-1796958329130`.
- `node tests/onboarding.mjs`: aprobadas primera apertura con tutorial y persistencia de su finalización, además de la migración de un perfil anterior. Perfil `test-results/onboarding-1796958370577`.
- Crapper/Dryer/Mutator no estaban disponibles como comandos en esta sesión. Para esta reorganización de interfaz se usaron las pruebas reales anteriores; no se atribuyen métricas de complejidad o mutaciones no ejecutadas.

Las pruebas usan perfiles aislados. La revisión de este cambio es en el mismo contexto; no se presenta como una revisión Goldfish independiente. Los motores y opciones guardadas se conservaron: estas pruebas no constituyen una nueva evaluación subjetiva de la voz del usuario ni de su cámara física.
