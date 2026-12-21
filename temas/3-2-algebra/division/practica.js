const pick = (a) => a[Math.floor(Math.random() * a.length)];
function generate(
  method,
  difficulty,
  negative,
  type = "Enteros",
  exact = false,
) {
  const int = () => 1 + Math.floor(Math.random() * [3, 5, 7][difficulty]);
  const coefficient = (fraction = false) =>
    rat(
      int() * (negative ? pick([-1, 1]) : 1),
      fraction && type !== "Enteros"
        ? type === "Decimales"
          ? 10
          : pick([2, 3, 4])
        : 1,
    );
  let degree = method === "Ruffini" ? 1 : difficulty === 0 ? 1 : pick([1, 2]),
    D = Array.from({ length: degree }, () => coefficient());
  D.push(method === "Ruffini" || difficulty === 0 ? U : rat(pick([1, 2, 3])));
  let Q = Array.from(
    { length: 2 + Math.floor(Math.random() * (difficulty + 1)) },
    (_, i) => coefficient(i === 0),
  );
  let P = Array(Q.length + degree).fill(Z);
  D.forEach((a, i) =>
    Q.forEach((b, j) => (P[i + j] = add(P[i + j], mul(a, b)))),
  );
  if (!exact && Math.random() < 0.65) P[0] = add(P[0], coefficient());
  return { ...solve(P, D), method, type };
}
function select(id, label, opts) {
  return (
    "<label>" +
    label +
    '<select id="' +
    id +
    '">' +
    opts.map((x) => "<option>" + x + "</option>").join("") +
    "</select></label>"
  );
}
function config(id) {
  const sheet = id === "s";
  return (
    "<h2>" +
    (sheet ? "Ficha de ejercicios" : "Prepara tu partida") +
    '</h2><div class="fields">' +
    select(id + "method", "Método", ["Mixto", "Clásica", "Ruffini"]) +
    select(id + "target", "Calcula", [
      "Cociente y resto",
      "Solo el resto",
      "Solo el cociente",
      "¿Es exacta?",
      "Variado",
    ]) +
    select(id + "difficulty", "Dificultad", ["Inicial", "Media", "Avanzada"]) +
    select(id + "number", "Cantidad", [5, 3, 8, 10, 15, 20]) +
    select(id + "type", "Coeficientes", [
      "Enteros",
      "Fracciones",
      "Decimales",
    ]) +
    select(id + "aid", "Ayuda", [
      "Material de consulta",
      "Guiada",
      "Sin ayudas",
    ]) +
    '<label><input id="' +
    id +
    'neg" type="checkbox" checked> Permitir negativos en los datos</label><label><input id="' +
    id +
    'exact" type="checkbox"> Solo divisiones exactas</label>' +
    (sheet
      ? select("space", "Espacio para resolver", ["Medio", "Amplio", "Breve"]) +
        '<label><input id="template" type="checkbox"> Incluir esquema de trabajo</label>'
      : '<label><input id="timer" type="checkbox"> Cronómetro</label>') +
    '</div><button class="primary" id="' +
    id +
    'start">' +
    (sheet ? "Generar ficha" : "Empezar partida →") +
    '</button><p id="' +
    id +
    'error" role="alert"></p>'
  );
}
put("config", config("g"));
put("sheetconfig", config("s"));
function batch(id) {
  let list = [],
    seen = new Set(),
    target = $(id + "target").selectedIndex,
    exact = $(id + "exact").checked;
  if (exact && target === 3) {
    put(
      id + "error",
      "Desmarca «Solo divisiones exactas» para practicar esta pregunta.",
    );
    return null;
  }
  put(id + "error", "");
  for (
    let tries = 0;
    list.length < +$(id + "number").value && tries < 3000;
    tries++
  ) {
    let m = $(id + "method").value;
    let v = generate(
      m === "Mixto" ? pick(["Clásica", "Ruffini"]) : m,
      $(id + "difficulty").selectedIndex,
      $(id + "neg").checked,
      $(id + "type").value,
      exact,
    );
    let key = plain(v.P) + "|" + plain(v.D);
    if (seen.has(key)) continue;
    seen.add(key);
    v.target = target === 4 ? pick(exact ? [0, 2] : [0, 1, 2, 3]) : target;
    v.aid = $(id + "aid").selectedIndex;
    list.push(v);
  }
  return list;
}
function decimal(p) {
  return poly(p).replace(
    /<span class="frac"><span>(\d+)<\/span><span>(\d+)<\/span><\/span>/g,
    (_, n, d) => String(Number(n) / Number(d)).replace(".", ","),
  );
}
function statement(v) {
  let show = v.type === "Decimales" ? decimal : poly;
  return (
    "<b>" +
    v.method +
    " · </b>" +
    [
      "Halla el cociente y el resto.",
      "Halla el resto.",
      "Halla el cociente.",
      "¿Es exacta la división?",
    ][v.target] +
    " " +
    math(wrap(show(v.P)) + " : " + wrap(show(v.D)))
  );
}
const hint = (v) =>
  v.method === "Ruffini"
    ? "Busca el número que anula el divisor y baja el primer coeficiente. Conserva los ceros intermedios."
    : "Divide los términos de mayor grado. Recuerda restar el producto entero, también los términos negativos.";
let set, index, hits, skips, session, timer;
function ask() {
  let v = set[index];
  if (!v) return finish();
  put(
    "score",
    "Reto " + (index + 1) + " de " + set.length + "　·　" + hits + " aciertos",
  );
  put(
    "question",
    '<div class="formula">' +
      statement(v) +
      "</div>" +
      (v.aid === 1 ? "<p>" + hint(v) + "</p>" : ""),
  );
  put(
    "fields",
    v.target === 3
      ? '<label>Respuesta<select required id="yes"><option value="">Elige…</option><option>Sí</option><option>No</option></select></label>'
      : (v.target !== 1
          ? '<label class="grow">Cociente<input required autocomplete="off" id="q" placeholder="Ej. x² − 2x + 1"></label>'
          : "") +
          (v.target !== 2
            ? '<label class="grow">Resto<input required autocomplete="off" id="r" placeholder="Ej. 0"></label>'
            : ""),
  );
  put("fb", "");
  put("err", "");
  $("advance").hidden = true;
  $("response").hidden = false;
  $("help").hidden = v.aid === 2;
  v.id = session + "-" + index;
  quiz.question({
    id: v.id,
    text: $("question").firstChild.textContent,
    topic: v.method,
  });
}
$("gstart").onclick = () => {
  set = batch("g");
  if (!set) return;
  session = Date.now().toString();
  index = hits = skips = 0;
  $("config").hidden = true;
  $("game").hidden = false;
  put("summary", "");
  put("clock", "");
  if ($("timer").checked) {
    let start = Date.now();
    timer = setInterval(
      () => put("clock", Math.floor((Date.now() - start) / 1000) + " s"),
      500,
    );
  }
  ask();
};
function finish() {
  clearInterval(timer);
  $("game").hidden = true;
  $("config").hidden = false;
  put(
    "summary",
    "<h3>Resultado · " +
      hits +
      " aciertos de " +
      index +
      " retos cerrados</h3><p>" +
      (index - hits - skips) +
      " errores · " +
      skips +
      " sin responder · " +
      (set.length - index) +
      " pendientes　" +
      $("clock").textContent +
      "</p>",
  );
}
$("quit").onclick = () => {
  if (!$("advance").hidden) index++;
  else if (quiz.aula.currentTurn()) {
    skips++;
    index++;
  }
  quiz.close();
  finish();
};
$("help").onclick = () => modal("<h2>Material de consulta</h2>" + notes);
$("response").onsubmit = (e) => {
  e.preventDefault();
  if (!quiz.canAnswer()) return;
  let v = set[index],
    q,
    r,
    correct,
    feedback = "";
  try {
    if (v.target === 3) correct = ($("yes").value === "Sí") === !v.R.at(-1).n;
    else {
      if ($("q")) q = parse($("q").value);
      if ($("r")) r = parse($("r").value);
      correct = (!q || same(q, v.Q)) && (!r || same(r, v.R));
      if (r && r.at(-1).n && r.length >= v.D.length)
        feedback =
          "El grado de tu resto debe ser menor que el grado del divisor.";
      else if (q && r && !correct)
        feedback = same(q, v.Q)
          ? "El cociente es correcto. Revisa la resta final."
          : same(r, v.R)
            ? "El resto es correcto. Revisa el cociente."
            : "Revisa el cociente y el resto.";
    }
  } catch (err) {
    $("err").textContent = err.message;
    return;
  }
  let answer =
    v.target === 3
      ? $("yes").value
      : [q, r].filter(Boolean).map(plain).join(" | ");
  if (!quiz.answer(v.id, correct ? "correct" : "incorrect", answer)) return;
  if (correct) hits++;
  $("response").hidden = true;
  put(
    "fb",
    '<h3 class="' +
      (correct ? "ok" : "bad") +
      '">' +
      (correct ? "¡Correcto!" : "Revisa la división") +
      "</h3>" +
      feedback +
      "<p>Tu respuesta　" +
      (v.target === 3
        ? answer
        : [q, r]
            .filter(Boolean)
            .map((x) => math(poly(x)))
            .join("　|　")) +
      "</p>" +
      solution(v, v.method === "Ruffini"),
  );
  $("advance").hidden = false;
  put(
    "advance",
    index + 1 === set.length ? "Ver resultado" : "Siguiente reto →",
  );
};
$("advance").onclick = () => {
  index++;
  ask();
};
let sheet,
  space,
  template,
  answers = false,
  fixed = false;
function preview() {
  let s =
    '<article class="' +
    (fixed ? (answers ? "classKey" : "classSheet") : "") +
    '"><b>JMB　·　Matemáticas 3.º ESO　·　3.2 Álgebra</b><h2>' +
    (answers ? "Solucionario" : "Ficha") +
    " · División de polinomios</h2>";
  if (!answers)
    s +=
      "<p>Nombre y apellidos __________________________　Curso ______　Fecha __________</p><p>Usa el método indicado. Justifica cada respuesta y comprueba la división.</p>" +
      (sheet[0].aid === 0
        ? "<p>Consulta　D = d · C + R. Si d = x − a, entonces R = D(a). El resto es cero o tiene grado inferior al divisor.</p>"
        : "");
  sheet.forEach((v, i) => {
    let frame = v.method === "Ruffini" ? ruffDiagram(v, 0) : longDiagram(v, 0);
    s +=
      '<div class="task"><b>' +
      (i + 1) +
      ". </b>" +
      statement(v) +
      (answers
        ? "<p></p>" + solution(v, v.method === "Ruffini")
        : (v.aid === 1 ? "<p>" + hint(v) + "</p>" : "") +
          (template ? '<div style="overflow:auto">' + frame + "</div>" : "") +
          '<div class="space" style="height:' +
          space +
          'mm"></div>') +
      "</div>";
  });
  put(
    "preview",
    '<p class="row" id="actions"><button id="toggle">' +
      (answers ? "Ver ejercicios" : "Ver soluciones") +
      '</button><button id="printQ">Imprimir ficha / PDF</button><button id="printA">Imprimir soluciones / PDF</button></p>' +
      s +
      "</article>",
  );
  $("toggle").onclick = () => {
    answers = !answers;
    preview();
  };
  function printOne(a) {
    answers = a;
    preview();
    window.print();
  }
  $("printQ").onclick = () => printOne(false);
  $("printA").onclick = () => printOne(true);
}
$("sstart").onclick = () => {
  let data = batch("s");
  if (!data) return;
  fixed = false;
  sheet = data;
  space = [40, 65, 21][$("space").selectedIndex];
  template = $("template").checked;
  answers = false;
  preview();
  $("actions").scrollIntoView();
};
// Selección fija para la primera sesión de aula.
function classroomSheet() {
  fixed = true;
  sheet = [
    ["6x³−9x²+3x", "3x"],
    ["2x³+5x²−4x−3", "x+3"],
    ["2x³−x²+7", "x²−2x+1"],
    ["x³−4x²+x+6", "x−2"],
    ["2x³−5x+4", "x+2"],
    ["x⁴−5x²+4", "x−1"],
  ].map(([p, d], i) => ({
    ...solve(parse(p), parse(d)),
    method: i < 3 ? "Clásica" : "Ruffini",
    aid: 2,
    target: 0,
  }));
  space = 54;
  template = false;
  answers = false;
  preview();
  $("actions").scrollIntoView();
}
$("sheetconfig").insertAdjacentHTML(
  "beforeend",
  '<button id="ready">Ficha de clase · 6 divisiones</button>',
);
$("ready").onclick = classroomSheet;
