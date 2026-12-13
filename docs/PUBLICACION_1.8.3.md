# Tomixel 1.8.3 publicado

Fecha: 2026-12-13. La 1.8.3 es la Release más reciente; conserva todos los cambios aprobados del editor y añade la igualdad de tamaño solicitada después de publicar 1.8.2.

## Descarga

- [Instalador Windows x64](https://github.com/yordy-dev/tomixel/releases/download/v1.8.3/Tomixel.Setup.1.8.3.exe).
- [Release 1.8.3](https://github.com/yordy-dev/tomixel/releases/tag/v1.8.3).
- [SHA256.txt](https://github.com/yordy-dev/tomixel/releases/download/v1.8.3/SHA256.txt).

Código compilado y etiquetado: `5e5813c7274b705736c7c408761a8cb030743a94`. Los commits posteriores solo documentan la publicación.

## Correcciones

Las miniaturas tenían un radio fijo que no seguía su escala y podían comprimirse verticalmente dentro de las tarjetas. En 1.8.2 se corrigieron la circularidad y la proporción. Tras la aclaración del usuario, 1.8.3 iguala también el diámetro de Esencial, Ambiente y Esquina tomando Esquina como referencia.

El ajuste está limitado a los símbolos del catálogo. Conserva el anclaje en la esquina elegida; no modifica tamaños ni posiciones de la cámara en el video, grabación, audio, zoom ni teleprompter.

Incluye el editor aprobado: inspector de Formato permanente y ajustable, selector visual, mejores tarjetas, distribución sin desplazamiento vertical general en los casos comprobados, línea de edición y Encuadre, acciones superiores y controles de reproducción con desvanecido.

## Verificación

- Compilación de interfaz y Electron, y empaquetado NSIS Windows x64 aprobados.
- 46 pruebas generales aprobadas.
- 24 mediciones de las tres miniaturas en las cuatro esquinas, con el inspector estrecho y ancho: mismo diámetro, circularidad y anclajes conservados. Repetidas sobre el ejecutable extraído del instalador 1.8.3: `test-results/design-miniatures-1797200203424/results.json`.
- En la app abierta, las tres figuras miden exactamente 17.84375 × 17.84375 px CSS al ancho actual del inspector, con radio 50%. Evidencia: `test-results/open-app-1.8.3.json`.
- Instalador y ejecutable extraído identificados como 1.8.3. El `app.asar` extraído coincide con el paquete compilado: `f6d31e0124edeec6bcdf580edfdc7c72ac433cf48a687f99425dbecbc376c1de`.
- Instalador de 126134924 bytes; SHA-256: `777d16789d4dbd40ddcdc66948e0f45b0b37ef71786d781a677bedd5ac73da0b`.
- GitHub confirmó tamaño y digest antes de publicar. Se descargaron instalador y checksum completos sin autenticación; coinciden con los archivos locales. Manifest: `test-results/release-1.8.3.json`, `publicVerified: true`.
- La base 1.8.2 también pasó las 52 comprobaciones de espacio y cuatro exportaciones reales desde su instalador (Estudio, Vertical Seguir, Retrato y Cuadrado), conservando H.264/AAC, audio sintético audible, cortes y geometría. La 1.8.3 no modifica esos motores.

La app 1.8.3 quedó abierta desde el ejecutable extraído, conservando el perfil de prueba del usuario. No se ejecutó el asistente sobre su instalación personal: para actualizar la instalación habitual, cierra Tomixel y ejecuta el instalador descargado. No se afirma actualización automática.

Se conservaron las propuestas sin seguimiento fuera del commit. No se tomaron capturas personales ni se publicaron perfiles, grabaciones, cachés o evidencia local.
