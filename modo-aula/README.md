# Modo aula 1.3.1

La fuente compartida es [modo-aula.js](modo-aula.js), basada en la versión 1.1.1 incluida en las fuentes de Enlaces 2.6. Se conserva la [licencia MIT del componente](LICENSE). Las licencias de los simuladores permanecen intactas.

## Una jornada para varios grupos

Desde el portal pulsa **Iniciar jornada de aula**, activa Modo aula y entra en **Gestionar aula → Excel maestro**. Usa la [plantilla vacía](Plantilla_alumnado.xlsx). La primera hoja contiene **Nombre**, **Apellidos**, **Alias**, **Curso** y **Participa**. Cada alias es el nombre habitual proyectado durante el sorteo. Si queda vacío se usa Nombre. Debe ser único dentro del curso. Los grupos se detectan en el archivo y pueden ser distintos de los propuestos en el desplegable.

- **Participa = No** excluye de la selección aleatoria y directa. En **Alumnado** puedes habilitar una excepción para esa sesión. Las ausencias se controlan por separado. Crear otra sesión del curso vuelve a aplicar las exclusiones del archivo.
- Selecciona el curso en la barra y entra por una tarjeta. **Volver al índice** permite cambiar de laboratorio sin recargar la página. Los resultados y la ronda continúan en el grupo activo. Al cambiar de grupo se cierra la partida y se recupera la sesión de ese grupo. Un turno asignado que se abandona cuenta como sin responder.
- El Excel maestro se lee una vez. Los grupos permanecen en la memoria de esta pestaña. Guardar JSON y exportar CSV o Excel incluyen solo el curso activo. El detalle identifica la aplicación y las elecciones directas. **Finalizar sesión** cierra únicamente el curso activo. **Cerrar jornada** elimina todos los grupos. Guarda cada curso antes de salir. No se modifica el Excel de origen.
- La navegación directa, una pestaña independiente y los HTML portátiles funcionan de forma autónoma. Para compartir la jornada, usa el portal servido por HTTP o HTTPS, en una misma pestaña.

## Proyección en clase

La ruleta adapta el tamaño del nombre al espacio disponible. Al responder con Modo aula activo, el laboratorio muestra la corrección ampliada. Usa **Cerrar** o **Esc** para revisar el enunciado y la explicación en la página, o avanza directamente desde la ventana. Las explicaciones largas se pueden desplazar. La ventana permanece abierta hasta que el docente decida continuar.

Los adaptadores pasan a `connectQuiz` dos elementos opcionales, `feedback` (corrección del laboratorio) y `next` (botón de avance). El laboratorio debe completar ambos al procesar la respuesta de forma síncrona. El módulo presenta la misma corrección después de registrarla. Omitir una pregunta o jugar con Modo aula desactivado no abre la ventana.

## Controles de la ruleta

Por defecto, cada pregunta aparece sin iniciar la ruleta. Pulsa **Sortear** cuando la clase haya leído el enunciado. Las respuestas se habilitan al finalizar el sorteo. Si prefieres que la ruleta arranque al presentar cada pregunta, activa **Sorteo automático** en **Gestionar aula**. Al recuperar una sesión se conserva su configuración. **Parada** permite elegir entre parar automáticamente o esperar a **Parar ruleta**. La selección aleatoria se fija al empezar. La parada inicia la frenada y no altera el resultado. Puedes seleccionar velocidad lenta, normal o rápida.

Para escoger una persona concreta, abre **Gestionar aula → Elección directa → Asignar sin sorteo**. Debe estar presente y habilitada. La elección queda marcada en el historial y en el detalle exportado. Si la persona estaba pendiente en la ronda, se descuenta su turno. Para evitar consumir antes otro turno aleatorio, desactiva el inicio automático.

## Uso en clase

1. Abre **Jugar** en Atómico o **Ponte a prueba** en Enlaces. Modo aula empieza desactivado.
2. En **Gestionar aula → Alumnado** añade identificadores o importa un TXT (una línea por participante), CSV o XLSX (columna Nombre o primera columna). Usa identificadores distintos, ya que las entradas duplicadas se omiten. Desmarca a los ausentes.
3. Elige sorteo por rondas o aleatorio puro. Activa Modo aula e inicia la partida. Con sorteo automático se elige entre los presentes al mostrar la pregunta. En manual, o si no había presentes, pulsa **Sortear**. Puedes repetir el sorteo antes de responder. Cada sorteo consume un lugar de la ronda.
4. Mientras gira la ruleta las respuestas están bloqueadas. Al repetir el sorteo se descarta la respuesta en preparación. **Sin responder** registra el turno y avanza. Abandonar la partida con un turno asignado también lo registra como sin responder. Sin alumno válido no se atribuye resultado.
5. En gestión puedes mostrar estadísticas, rectificar o anular registros, marcar participaciones no evaluables y exportar CSV o Excel. Las partidas acumulan resultados dentro de una misma sesión. **Finalizar sesión** cierra la evaluación y permite exportar. **Nueva sesión** vacía los resultados y conserva el listado.
6. **Guardar sesión JSON** descarga los datos a petición del docente. **Recuperar sesión** sustituye la sesión actual. El JSON recupera el registro de aula, no el estado del juego. En una pregunta en curso se requiere un turno nuevo. Recupera las sesiones independientes en su laboratorio de origen. Si hay un listado maestro, selecciona el curso correspondiente antes de recuperar el JSON.

Los datos de aula viven en la memoria de la pestaña. Al cerrarla o recargarla se pierden los cambios sin guardar. No hay envío al servidor ni almacenamiento automático del alumnado. Los archivos descargados contienen datos en claro. Custódialos localmente y nunca los añadas al repositorio.

## Contrato de integración

El HTML carga una vez `../modo-aula/modo-aula.js` y después su adaptador. La API base conserva `ModoAula.create`, `mount`, `nuevaPregunta`, `sortear`, `currentTurn` y `registrarResultado`. La extensión local `ModoAula.connectQuiz` coordina los turnos para las dos aplicaciones. Recibe metadatos, contenedor, controles de salto y estado, y funciones del anfitrión para bloquear, avanzar, terminar y, opcionalmente, descartar borradores.

- `question({id,text,topic})` inicia una pregunta. El identificador distingue partidas.
- `canAnswer()` indica si se puede corregir. `answer(id,resultado,respuesta)` acepta una sola corrección de la pregunta pendiente y valida el turno vigente. El anfitrión decide entre `correct` e `incorrect`.
- `close()` cierra la pregunta pendiente sin borrar los resultados de la sesión.
- [Adaptador de Enlaces](../laboratorio-enlaces/adaptador-enlaces.js) escucha los eventos del cuestionario. [Adaptador de Atómico](../laboratorio-atomico/js/adaptador-atomico.js) comunica los retos de Jugar. Las preguntas, soluciones, puntuaciones y representaciones científicas siguen en cada laboratorio.

## Actualización y pruebas

Modifica solo la fuente común para cambios compatibles, conservando el contrato de integración y la licencia. Las entradas web usan directamente ese archivo. Para renovar las copias de distribución ejecuta desde la raíz:

```sh
python3 tools/build_portables.py
python3 tools/build_portables.py --check
node modo-aula/pruebas/test.js
node laboratorio-atomico/tests/model.test.cjs
node laboratorio-atomico/tests/position.test.cjs
python3 -m http.server 8000 --bind 127.0.0.1 --directory ..
```

En otra terminal, desde la raíz, con Playwright para Python y Chromium instalados, ejecuta:

```sh
python3 modo-aula/pruebas/integracion.py http://127.0.0.1:8000/simuladores-fisica-quimica/
python3 laboratorio-atomico/tests/ui.py http://127.0.0.1:8000/simuladores-fisica-quimica/laboratorio-atomico/
```

El generador toma la versión del título y empaqueta los recursos locales, la licencia MIT, el módulo y el adaptador. Incluye los portátiles regenerados en la misma revisión. No los edites a mano. La prueba de integración sirve sus bytes a Chromium sin acceso a la red. Tras la publicación se puede repetir la prueba con la URL del portal en Pages como argumento.

La prueba de jornada requiere también openpyxl para rellenar la plantilla en memoria con datos ficticios. Desde la raíz ejecuta `python3 modo-aula/pruebas/jornada.py http://127.0.0.1:8000/simuladores-fisica-quimica/`.
