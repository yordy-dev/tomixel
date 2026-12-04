# Evaluación de Rust para Tomixel

* **Autor:** yordy-dev
* **Fecha:** 2026-11-27
* **Alcance:** evaluación técnica y de producto; no se modificó la aplicación.

## Conclusión ejecutiva

Sí, Tomixel puede incorporar Rust. No es necesario reescribirla ahora y no recomiendo migrar toda la aplicación a Rust o Tauri solo por la promesa de “más seguridad y menos RAM”.

La decisión con mejor relación entre beneficio y riesgo es:

1. Mantener React y la interfaz actual.
2. Actualizar primero Electron 34.3.0, que ya está fuera de soporte.
3. Medir memoria, CPU, GPU, latencia y fotogramas perdidos en escenarios reales.
4. Crear después un prototipo pequeño de motor nativo en Rust solamente para la captura y, si las mediciones lo justifican, para audio y codificación.
5. Migrar a Tauri únicamente si ese prototipo demuestra una mejora relevante y conserva todas las funciones de grabación.

La distinción importante es esta: **cambiar Electron por Tauri no equivale a crear un grabador nativo**. Si se conserva el motor actual basado en `getDisplayMedia`, Canvas, Web Audio, MediaRecorder y WebCodecs, casi todo el trabajo pesado continuará dentro de un WebView Chromium. El instalador probablemente será menor, pero la fluidez, la calidad de zoom y el consumo de RAM no están garantizados.

## Qué tiene Tomixel hoy

Tomixel 1.7.24 usa:

* Electron 34.3.0 y React 19.
* Captura de pantalla con `getDisplayMedia`.
* Composición de pantalla, cámara, cursor y zoom sobre Canvas.
* Codificación en vivo con `MediaRecorder`; WebCodecs para la vista previa de cámara.
* Web Audio, AudioWorklet, GTCRN y RNNoise para el micrófono.
* MediaPipe/WASM para efectos de cámara.
* FFmpeg como proceso externo para vista previa, forma de onda y exportación MP4.
* APIs de Electron para ventanas, bandeja, atajos, portapapeles, archivos y protección contra captura.
* Un proceso PowerShell persistente para vigilar clics y rueda del ratón.

El código de producción está dividido aproximadamente en 2,124 líneas de interfaz y motor web, y 1,359 líneas de integración Electron. Una migración a Tauri podría reemplazar la segunda parte, pero no eliminaría automáticamente la primera ni sus cargas principales.

### Tamaño y memoria observados

* Instalador publicado: 124,491,904 bytes, cerca de 118.7 MiB.
* Paquete web `dist`: cerca de 40 MiB, de los cuales unos 36.4 MiB son variantes WASM de MediaPipe.
* FFmpeg sin comprimir: cerca de 79 MiB.
* En una ejecución local aislada de la aplicación empaquetada, ocho segundos después de abrirla y preparar dispositivos, Electron informó seis procesos, 486.2 MiB de *working set* sumado y 269 MiB privados.

La medición de memoria es una fotografía de este equipo, no un benchmark universal. El *working set* puede contar páginas compartidas más de una vez; la memoria privada es una referencia más útil. Para tomar una decisión se deben medir también grabación 1080p/4K, cámara, filtros, zoom y aplicación minimizada.

## En qué sí serviría Rust

### 1. Motor nativo de captura — beneficio potencial alto

Rust puede acceder mediante `windows-rs` o FFI a Windows Graphics Capture, DXGI, Direct3D 11 y Media Foundation. Un motor bien construido podría:

* recibir fotogramas directamente de Windows;
* evitar copias repetidas entre video, Canvas y codificador;
* componer cursor, cámara y zoom en GPU;
* usar codificación por hardware con temporización controlada;
* reducir fotogramas perdidos, latencia y desincronización;
* tener control más preciso sobre 1440p, 4K y 60 FPS.

Este es el uso de Rust que podría cambiar materialmente el producto. También es el trabajo más grande y arriesgado: reemplazaría el corazón de la grabación, no solo el contenedor de la interfaz.

### 2. Audio nativo — beneficio potencial medio/alto

Rust puede manejar WASAPI para micrófono y audio del sistema, con relojes y búferes más controlables. Puede mejorar estabilidad, sincronización y latencia. No elimina por sí solo ruido, eco o reverberación: para eso siguen siendo necesarios buenos modelos o algoritmos, calibración y pruebas con dispositivos reales.

### 3. Clics, rueda y atajos — beneficio claro y acotado

El monitor actual de clics/rueda inicia PowerShell desde Electron. Un módulo Rust pequeño puede usar hooks nativos de Windows y entregar eventos tipados sin mantener un intérprete adicional. Es una primera prueba razonable porque el alcance es pequeño, aunque el ahorro global de RAM será limitado.

### 4. Trabajos de fondo y automatización del sistema — beneficio medio

Rust es apropiado para un componente que permanece activo, recibe atajos, vigila eventos, coordina trabajos o ejecuta tareas largas con bajo consumo y sin recolector de basura. Puede servir para:

* grabación y recuperación en segundo plano;
* cola de exportaciones;
* control de procesos y cancelación;
* escritura atómica de archivos;
* autoinicio, bandeja y eventos globales.

Rust no es automáticamente mejor para “automatizaciones” en general. Para scripts modificables, integración rápida o automatización de otras aplicaciones, PowerShell o Python suelen ser más sencillos. Rust conviene cuando la automatización ya es estable, debe distribuirse como binario y necesita baja latencia o alta fiabilidad.

### 5. Límite de privilegios — beneficio medio

Tauri ofrece permisos y capacidades por ventana/WebView. Eso ayuda a limitar qué interfaz puede invocar cada comando nativo. Rust seguro evita varias clases de errores de memoria y carreras de datos. Es una mejora real, pero depende de validar el IPC, reducir permisos y mantener dependencias; el código Rust inseguro, FFmpeg, WebView2 y errores lógicos siguen formando parte de la superficie de ataque.

## En qué no serviría o no bastaría

* **No arregla automáticamente el zoom borroso.** La nitidez depende de la resolución fuente, las copias, el escalado y el codificador.
* **No elimina automáticamente el lag.** Si Tauri conserva Canvas, MediaRecorder y los mismos filtros, conserva gran parte del mismo costo.
* **No garantiza menos RAM.** Tauri usa WebView2 en Windows, que también crea procesos Chromium. Hay mediciones públicas contradictorias; hay que comparar Tomixel contra un prototipo equivalente.
* **No acelera FFmpeg por cambiar el lenguaje que lo inicia.** Si se usa el mismo ejecutable y los mismos parámetros, el trabajo de codificación es el mismo.
* **No mejora por sí solo la supresión de ruido.** El resultado depende del modelo, la captura, el micrófono y la acústica.
* **No hace más rápida la creación de pantallas, tutoriales o editor.** React/TypeScript es más productivo para esa parte y puede conservarse.
* **No elimina vulnerabilidades.** Rust no evita permisos excesivos, validación deficiente, dependencias comprometidas, errores de diseño ni fallos en bibliotecas C/C++.
* **No garantiza compatibilidad idéntica.** Electron controla su versión de Chromium; Tauri usa WebView2 del sistema. Una versión fija de WebView2 mejora la reproducibilidad, pero la documentación de Tauri indica que puede añadir alrededor de 180 MB, perdiendo la principal ventaja de tamaño.

## Seguridad: el problema inmediato no es la ausencia de Rust

La aplicación ya aplica varias defensas correctas:

* `contextIsolation: true`;
* `nodeIntegration: false`;
* `sandbox: true`;
* CSP local;
* navegación y ventanas nuevas bloqueadas;
* permisos de cámara, micrófono y captura limitados al contenido confiable;
* tráfico remoto bloqueado en la aplicación empaquetada;
* validación del emisor y de los argumentos IPC.

Sin embargo, `package.json` fija Electron 34.3.0. Electron mantiene oficialmente solo las tres versiones estables más recientes, y la rama 34 llegó a fin de soporte el 23 de junio de 2025. Al 27 de noviembre de 2026, las ramas estables soportadas son 43, 44 y 45. **Actualizar Electron y repetir todas las pruebas de grabación ofrece más seguridad inmediata que iniciar una reescritura en Rust.**

El análisis local de dependencias de producción no reportó vulnerabilidades conocidas mediante `npm audit --omit=dev`, pero eso no sustituye mantener Chromium/Electron soportado ni revisar FFmpeg y los modelos incluidos.

## Alternativas evaluadas

### A. Mantener Electron y optimizar — recomendada ahora

Ventajas:

* riesgo bajo para funciones ya probadas;
* actualización de seguridad más rápida;
* permite medir y atacar cargas reales;
* conserva la fuente de captura que ya funciona.

Acciones antes de Rust:

* migrar Electron a una rama soportada;
* cargar micrófono, cámara, MediaPipe y modelos solo cuando sean necesarios;
* revisar por qué se preparan dispositivos al abrir la aplicación;
* evitar variantes WASM innecesarias después de comprobar compatibilidad;
* cerrar o reutilizar procesos/ventanas auxiliares;
* perfilar Canvas, WebCodecs, MediaRecorder y filtros durante una grabación real.

### B. Electron + motor Rust separado — recomendada como experimento

La interfaz y gestión de ventanas continúan en Electron; un proceso Rust se encarga de una función concreta. Es la ruta más segura para probar captura nativa sin reescribir la aplicación. El proceso debe usar un protocolo pequeño, versionado, validado y con límites de tamaño.

Primera prueba pequeña: monitor nativo de clics/rueda. Prueba decisiva posterior: grabador nativo de pantalla/audio con 60 segundos de comparación.

### C. Tauri + frontend actual + captura web — no recomendada para resolver rendimiento

Reduciría el tamaño base del contenedor y ofrecería capacidades más explícitas. Requeriría rehacer ventanas, IPC, bandeja, atajos, protocolo de medios, protección de overlays, selección de fuentes y empaquetado. Al mantener el motor web, el beneficio de RAM y grabación es incierto.

### D. Tauri + motor nativo Rust — posible a largo plazo

Puede ofrecer contenedor más pequeño y captura nativa. Es una migración amplia y solo debe hacerse después de que un prototipo confirme que WebView2 soporta sin regresiones la cámara, audio, teleprompter, múltiples ventanas, protección contra captura y todos los flujos del editor.

### E. Interfaz y motor completamente nativos en Rust — no recomendada ahora

Podría reducir más el costo de WebView2, pero exige rehacer toda la interfaz, accesibilidad, editor, tutorial, estilos y pruebas. El costo y el riesgo superan los beneficios actuales de Tomixel.

## Plan de decisión sin romper Tomixel

### Etapa 0 — línea base

Medir la versión actual en el mismo equipo y con el mismo video:

* inicio en frío y tiempo hasta estar lista;
* RAM privada, CPU, GPU y VRAM;
* 1080p30, 1080p60, 1440p y 4K;
* con/sin cámara, filtros, micrófono y audio del sistema;
* fotogramas perdidos, latencia cámara/voz, sincronización y tamaño final;
* aplicación visible y en bandeja.

### Etapa 1 — mantener la base sana

Actualizar Electron, ejecutar las pruebas existentes y repetir la línea base. Aplicar carga diferida y optimizaciones solo donde el perfil muestre costo.

### Etapa 2 — prototipo Rust aislado

Construir un ejecutable de prueba, no una migración, que capture una pantalla y audio durante 60 segundos. Debe probar captura nativa, tiempo de inicio, cancelación, recuperación y codificación por hardware cuando esté disponible.

### Etapa 3 — criterio de aprobación

Avanzar únicamente si el prototipo:

* reduce de forma repetible el consumo privado o la carga de CPU/GPU;
* reduce fotogramas perdidos y latencia;
* mantiene o mejora calidad y sincronización;
* no pierde selección de pantalla/ventana/área, cámara, overlays y audio del sistema;
* puede distribuirse y recuperarse sin empeorar la instalación.

Un objetivo inicial razonable para justificar la complejidad sería una reducción mínima repetible de 30% en memoria privada o CPU durante grabación, junto con una mejora visible en fluidez. Si no alcanza ese umbral, se conserva Electron y se descarta la migración.

## Decisión recomendada

**Rust no es necesario para que Tomixel sea segura o funcional hoy. Sí puede ser útil para convertir el motor de captura en un componente nativo más eficiente.**

Mi recomendación concreta es no migrar toda la aplicación. Primero se debe actualizar Electron y perfilar. Después, si el objetivo comercial es funcionar mejor en equipos de 8 GB, grabar 4K/60 con menos latencia o mantener un servicio de fondo muy ligero, se debe probar un motor Rust independiente. Solo los resultados de ese prototipo deberían decidir si Tomixel continúa como Electron híbrido o avanza hacia Tauri.

## Fuentes principales

* [Electron: recomendaciones de seguridad](https://www.electronjs.org/docs/latest/tutorial/security)
* [Electron: modelo de procesos](https://www.electronjs.org/docs/latest/tutorial/process-model)
* [Electron: calendario y política de soporte](https://www.electronjs.org/docs/latest/tutorial/electron-timelines)
* [Electron: versiones estables](https://releases.electronjs.org/?channel=stable)
* [Tauri: arquitectura](https://v2.tauri.app/concept/architecture/)
* [Tauri: seguridad](https://v2.tauri.app/security/)
* [Tauri: capacidades](https://v2.tauri.app/security/capabilities/)
* [Tauri: tamaño y WebView del sistema](https://v2.tauri.app/start/)
* [Tauri: opciones de WebView2 para Windows](https://v2.tauri.app/reference/config/#webviewinstallmode)
* [Microsoft: Windows.Graphics.Capture](https://learn.microsoft.com/en-us/windows/uwp/audio-video-camera/screen-capture)
* [Microsoft: WebView2 y ScreenCaptureStarting](https://learn.microsoft.com/en-us/microsoft-edge/webview2/reference/win32/icorewebview2screencapturestartingeventargs)
* [Rust: propiedad y seguridad de memoria](https://doc.rust-lang.org/stable/book/ch04-00-understanding-ownership.html)
* [Discusión técnica sobre medición de RAM de Tauri y Electron](https://github.com/tauri-apps/tauri/issues/5889)

