# Simulación de uso de Tomixel: 30 segundos

Autor: yordy-dev. Objetivo: seguir una grabación horizontal y preparar una versión vertical con la misma explicación, usando Tomixel. Se elige este recorrido porque el usuario pidió actuar como usuario de la app, no otra comparación abstracta. No se implementa todavía el editor de formatos.

## Material y límites

Interfaz real obtenida de una ejecución de Tomixel con perfil aislado, documento ficticio y cámara sintética de silueta. Ningún rostro ni voz personal. El menú de formato, el reencuadre posterior y el resultado vertical son un prototipo de propuesta; se identifican visualmente como tal. La exportación actual se comprueba aparte, sin presentarla como exportación nativa de una función inexistente.

Video 1920×1080, 30 FPS, 30 segundos exactos. Paleta y controles propios de Tomixel. Textos breves en español. Sin narración añadida. Música existente del proyecto solo si aporta una base discreta y está disponible; no se sustituye la voz del usuario ni se presenta sonido sintético como micrófono real.

## Recorrido

| Tiempo | Acción y vista |
| --- | --- |
| 0–3 | Inicio real de Tomixel: elegir fuente y revisar cámara. |
| 3–5 | Selector real: pantalla completa. |
| 5–8 | Cuenta atrás real antes de grabar. |
| 8–14 | Explicación horizontal, selección de una fórmula, movimiento al otro extremo y controles reales de grabación. |
| 14–17 | Detener y revisar en el editor real. |
| 17–20 | Prototipo sobre el editor: Formato → Vertical → cámara 30/pantalla 70. |
| 20–23 | Seguir la acción: desplazamiento suave hacia una esquina sin mover la cámara. |
| 23–26 | Fijar zona: el texto permanece encuadrado aunque se aparte el ratón. |
| 26–28 | Mostrar todo: comparar dos zonas, aceptando menor tamaño de texto. |
| 28–30 | Revisar y preparar la salida; identificar claramente el resultado vertical como propuesta. |

## Problemas previstos y respuesta de diseño

- Temblores pequeños: mantener una zona de estabilidad y no reaccionar a cada píxel.
- Acción en una esquina: limitar el encuadre a la fuente y conservar margen útil.
- Menú que abre hacia dentro: ampliar o corregir la zona para conservar menú y botón; no centrar ciegamente en el clic.
- Escribir y apartar el ratón: fijar la zona del texto durante el tramo.
- Dos elementos demasiado separados: mostrar todo o corregir manualmente, sin prometer detalle y contexto completos simultáneos.
- Cámara duplicada o deformada: cámara como fuente independiente, zona superior estable y proporción conservada.
- Calidad y retraso: no probarlos con esta animación. Quedan sujetos a implementación y prueba real de las fuentes separadas.

Prohibidos: rostros generados, imitar un producto externo, presentar el prototipo como función terminada, medir FPS o ahorro de RAM a partir del render, alterar el teleprompter o la configuración habitual del usuario.
