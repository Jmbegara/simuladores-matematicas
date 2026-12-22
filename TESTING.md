# Validación de la entrega 1.0
Desde la raíz, ejecuta con Node moderno `node tests/model.cjs` y `node modo-aula/pruebas/test.js`. Superadas 2500 identidades, 1250 comparaciones con Ruffini, casos de grado menor, cero, fracciones, entradas inválidas y pruebas originales del núcleo de aula, incluidas serialización, exportaciones y duplicados.

Con el servidor local de README activo, Playwright para Python y Chromium en /usr/bin/chromium, ejecuta `python tests/ui.py`. Superada la prueba en Chromium sin interfaz. Se comprobó navegación en jornada, pasos, consulta con conservación de respuesta, activación, ruleta, bloqueo, corrección modal, duplicados, cambio de estilo, pantalla completa y generación de PDF. Se revisaron capturas a 320, 390, 768, 1366 y 1920 píxeles de ancho y los dos PDF de clase de dos páginas A4 cada uno.

Se probó el HTML autónomo servido por HTTP local. La política del navegador de pruebas bloqueó la apertura directa mediante file://. Quedan pendientes impresión física, otros navegadores, dispositivos reales y una jornada con varios laboratorios. Solo se usaron alias ficticios.

El especial se comprueba con `python tests/navidad.py`. En Chromium se completaron las dos duraciones, con un grupo y con seis equipos, incluyendo pistas, selección y rectificación de puntos, rescate y final. Se probó el HTML autocontenido en memoria.
