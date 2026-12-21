// Jornada opcional en una sola pestaña. Publicar los datos en el DOM o en una URL
// permitiría que sobrevivieran al cierre de un laboratorio.
(() => {
  const button = document.querySelector('#journey');
  const panel = document.querySelector('#classroom');
  const dialog = document.querySelector('#laboratory');
  const frame = dialog.querySelector('iframe');
  if (location.protocol === "file:") {
    button.hidden = true;
    const tip = document.createElement("p");
    tip.textContent = "Modo local · Cada laboratorio tiene su propia sesión. Para compartir la jornada, abre el portal por HTTP o HTTPS.";
    button.after(tip);
    return;
  }
  let session, current;

  function transfer(from, to) {
    const {groups, state} = structuredClone({groups:from.groups, state:from.state});
    to.groups = groups;
    to.state = state;
    for (const session of [...groups.values(), state]) {
      session.shared = true;
      session.metadata.app = 'Jornada JMB';
    }
    to.state.question = to.state.currentStudentId = null;
  }

  window.jmbJourney = {
    navigation(source) {
      if (!session || source !== frame.contentWindow || !dialog.open) return;
      dialog.querySelector('button').hidden = true;
      return back;
    },
    attach(source, aula, close) {
      if (!session || source !== frame.contentWindow || !dialog.open) return;
      transfer(session, aula);
      current = {aula, close};
    }
  };

  button.onclick = () => {
    if (session) {
      if (!confirm('¿Cerrar la jornada y borrar todos los cursos y resultados sin guardar?')) return;
      session.unmount();
      session = null;
      panel.hidden = true;
      button.textContent = 'Iniciar jornada de aula';
      return;
    }
    session = ModoAula.create({
      metadata:{app:'Jornada JMB'}, compact:true, autoDraw:false,
      hostEvaluation:true, canDraw:()=>false
    });
    panel.hidden = false;
    session.mount('#portalAula');
    button.textContent = 'Cerrar jornada';
  };

  document.querySelectorAll('.cards a').forEach(link => link.addEventListener('click', event => {
    if (!session || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    dialog.querySelector('button').hidden = false;
    dialog.showModal();
    frame.src = link.href;
  }));

  function back() {
    if (current) {
      if (current.aula.isDrawing()) return alert('Termina el sorteo antes de volver al portal.');
      current.close();
      transfer(current.aula, session);
      current = null;
      session.render();
    }
    frame.src = 'about:blank';
    dialog.close();
  }
  dialog.querySelector('button').onclick = back;
  dialog.oncancel = e => { e.preventDefault(); back(); };
})();
