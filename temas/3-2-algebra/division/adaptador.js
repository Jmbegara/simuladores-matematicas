const quiz = ModoAula.connectQuiz({
  metadata: { app: "División de polinomios", activity: "Jugar" },
  mount: "#mount",
  feedback: $("fb"),
  next: $("advance"),
  skip: $("skip"),
  status: $("status"),
  lock(blocked, drawing) {
    $("fields")
      .querySelectorAll("input,select")
      .forEach((el) => (el.disabled = blocked));
    $("check").disabled = blocked;
    $("quit").disabled = $("help").disabled = drawing;
  },
  clearDraft() {
    $("response").reset();
    put("err", "");
  },
  advance() {
    skips++;
    index++;
    ask();
  },
  finish() {
    if (!$("game").hidden) finish();
  },
});
