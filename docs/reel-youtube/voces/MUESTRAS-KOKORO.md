# Muestras de Kokoro instaladas

Instalado kokoro-onnx 0.6.1 en .venv de esta carpeta, con Python 3.11 y ONNX Runtime CPU. Dependencias registradas en requirements-kokoro.txt. Modelo kokoro-v1.0.onnx y voces voices-v1.0.bin descargados de la publicación model-files-v1.1 del repositorio oficial kokoro-onnx. Motor MIT y modelo Apache 2.0; licencias conservadas en esta carpeta.

Se generaron tres muestras en español, con el mismo texto, velocidad 1.0 y volumen normalizado para compararlas:

- Dora (ef_dora), femenina: kokoro-ef_dora.mp3, 8.788 segundos de audio original.
- Alex (em_alex), masculina: kokoro-em_alex.mp3, 9.105 segundos de audio original.
- Santa (em_santa), masculina: kokoro-em_santa.mp3, 9.222 segundos de audio original.

Texto: «Tu próxima idea merece algo mejor que una simple captura. Conoce Tomixel. Graba tu pantalla, tu cámara y tu voz, desde una sola aplicación».

Validación: inferencia local exitosa para las tres voces y decodificación MP3 completa con FFmpeg sin errores. La preferencia de timbre y la pronunciación se someten a la escucha del usuario. No se añadió voz ni se modificó el MP4 del reel.

Reproducir generación desde esta carpeta: .venv\Scripts\python.exe generar-kokoro.py

Fuentes: https://github.com/thewh1teagle/kokoro-onnx y https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md
