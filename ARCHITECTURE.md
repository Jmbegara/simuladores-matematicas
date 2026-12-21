# Distribución
El portal registra enlaces dentro de .cards antes de cargar jornada.js. Añade cada nuevo tema con su propia sección. Los módulos son scripts clásicos que funcionan sin peticiones de red. modelo.js implementa la aritmética. laboratorio.js gestiona las representaciones y preferencias. practica.js genera y evalúa retos y fichas. adaptador.js enlaza connectQuiz con el juego. La sesión reside en memoria.

Ejecuta `python tools/build.py` para incorporar CSS, JS y MIT al HTML portátil. Para sincronizar desde una copia revisada del repositorio de Física y Química, ejecuta `python tools/sync.py /ruta/al/repositorio`. Comprueba cambios y pruebas antes de actualizar la referencia en los créditos.
