# Evaluación ocular local

## Ejecución

```sh
npm install
npm run dev
```

Abre `http://localhost:5173/Interface/`. En un servidor remoto, usa HTTPS: los navegadores no permiten acceder a la cámara desde HTTP inseguro. El comando de preparación copia WebGazer 3.5.3 y los archivos MediaPipe/WASM desde `node_modules` a `public/vendor/gaze`; `dev` y `build` lo ejecutan automáticamente. No se necesita un servicio de tracking ni un CDN en tiempo de ejecución. Se actualizó el plugin de React a una versión compatible con el Vite declarado en el proyecto.

## Flujo del evaluador

1. Abre el pequeño botón con un ojo en la zona inferior izquierda, junto al control de cuenta existente.
2. Lee y acepta el consentimiento. Inicia y concede el permiso nativo del navegador.
3. Mira cada uno de los nueve puntos y haz cinco clics espaciados sobre él. No se muestra video de la cámara. Después mira tres puntos de validación sin hacer clic. El motor debe detectar los ojos; no hay datos de sustitución.
4. Si la validación pasa, pulsa **Comenzar sesión**. El panel se cierra. El chat mantiene su diseño y funcionamiento. No hay puntos de mirada, mapa, avisos ni animaciones durante el registro.
5. Para eliminar incluso el botón de la vista del participante, usa **Ocultar controles** o `Alt+Shift+E`. El mismo atajo lo restaura. Esto es una herramienta discreta de evaluación, no un mecanismo de autenticación.
6. El evaluador puede pausar/reanudar, recalibrar, consultar o exportar resultados. Consultar el mapa o descargar un archivo pausa el registro; después de la revisión hay que ocultar el mapa y reanudar explícitamente. Se puede descargar PNG sin visualizarlo previamente.
7. Reiniciar crea un UUID nuevo, limpia muestras y tiempo, mantiene el modelo calibrado y no toca mensajes, entradas, preguntas ni el grafo. Si hay muestras posteriores a la última descarga, aparece una confirmación dentro del panel, sin ventanas emergentes.
8. Finalizar libera todos los tracks de cámara y mantiene los resultados disponibles para descarga. Iniciar después requiere calibración otra vez. Cerrar/recargar elimina los datos de la memoria.

Los permisos, fallos del motor y pérdidas de detección se comunican únicamente dentro del panel. Un cambio de tamaño pausa e invalida la calibración para no seguir recogiendo coordenadas con una geometría distinta. Al volver de otra pestaña no se atribuye el intervalo ausente a una fijación.

## Datos y representación

- Solo se registran predicciones finitas del motor con ojos detectados y dentro de la interfaz. El ratón no produce muestras. Los listeners automáticos de entrenamiento por clic/movimiento de WebGazer se eliminan; únicamente los puntos explícitos de calibración entrenan el modelo.
- Máximo aproximado: 16 muestras por segundo, limitado además por el rendimiento de inferencia. Las muestras se guardan en referencias sin renderizar el chat. Los contadores se actualizan como máximo dos veces por segundo.
- Cada muestra conserva fecha UTC, tiempo desde el inicio, UUID, coordenadas originales en píxeles CSS, viewport, scroll de página y contenedores, transformación del grafo y ancla al elemento con coordenadas relativas.
- La proyección sigue los mensajes y nodos al desplazarse o transformarse. Las zonas recortadas o eliminadas no se dibujan sobre contenido distinto. Las coordenadas relativas permiten aproximar la posición tras cambios de dimensiones; no equivalen a localizar una palabra exacta después de una redistribución del texto.
- La densidad gaussiana se pondera por milisegundos entre observaciones válidas consecutivas. Se excluyen intervalos mayores de 250 ms, pausas, calibración, revisión y pérdida de detección. No se presenta esto como una medición directa de atención cognitiva o un clasificador científico de fijaciones/sacadas.
- La representación usa azul, verde, amarillo, naranja y rojo. Cero observaciones es transparente. La escala es relativa al máximo del mapa visible; los colores entre sesiones no representan una escala temporal absoluta común.
- PNG representa el estado actual de la interfaz y expande los contenedores de chat en una copia separada. No incluye controles ni imágenes de cámara. Mantiene las muestras alineadas a los elementos del contenido actual. No reconstruye pantallas o nodos ya desmontados; para conservar todas las observaciones utiliza CSV/JSON. Las imágenes muy grandes se rechazan antes de superar el límite configurado de memoria.
- CSV contiene UUID, timestamp, tiempo relativo, X/Y, duración, ancla, coordenadas relativas, viewport, scroll y vista. JSON incluye todas las muestras y metadatos de calibración/sesión/eventos.
- Los archivos incluyen fecha/hora UTC, UUID y momento de exportación para distinguir descargas repetidas. Una descarga cuenta como entrega al navegador; una aplicación web no puede comprobar si el usuario guardó finalmente el archivo.

## Privacidad y recursos

El video se usa en buffers temporales del motor de inferencia; no hay MediaRecorder, captura de video persistida, API de subida ni backend de datos oculares. Muestras y calibración viven en la memoria de esta pestaña. WebGazer no guarda entrenamiento entre sesiones. La exportación omite todos los elementos del motor. El indicador nativo de uso de cámara pertenece al navegador y no se intenta ocultar.

El motor se carga solo al iniciar. Los modelos se sirven desde el mismo origen. Las fuentes externas que ya usaba la interfaz siguen siendo parte de su diseño original. WebGazer se distribuye bajo GPL-3.0-or-later; conserva sus avisos al redistribuirlo.

## Validación automatizada y manual

```sh
npm run build
npx playwright install chromium
npx playwright test
```

Las pruebas de integración de sesiones, UI y archivos usan un motor doble aislado únicamente en `tests/`. Esto permite comprobar el flujo de dos sesiones de forma reproducible sin introducir predicciones sintéticas en el producto. Otra prueba utiliza la distribución real de WebGazer con la cámara de prueba del navegador sin rostro: comprueba la carga local, la ausencia de previsualización y el rechazo de calibración sin ojos. Las pruebas de proyección verifican scroll anidado, dimensiones, transformaciones y eliminación de elementos.

Hace falta una validación manual con una persona y una webcam real para medir precisión, estabilidad e iluminación. Completa calibración y validación, conversa mirando zonas conocidas, descarga, reinicia y repite sin perder mensajes. Comprueba que el LED/indicador de cámara se apaga al finalizar. Los tests de navegador no certifican precisión ocular de una persona real.
