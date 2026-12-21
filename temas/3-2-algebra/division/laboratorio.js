const $ = (id) => document.getElementById(id),
  put = (id, v) => ($(id).innerHTML = v);
const formula = (s) => '<div class="formula">' + s + "</div>",
  math = (s) => '<span class="math">' + s + "</span>",
  wrap = (s) => "(" + s + ")";
const pages = ["lab", "learn", "play", "sheets", "prefs"];
function page(i) {
  pages.forEach((v, j) => {
    $(v).hidden = i !== j;
    $("tabs").children[j].classList.toggle("active", i === j);
  });
}
["Explorar", "Aprender", "Jugar", "Ejercicios", "Ajustes"].forEach((t, i) => {
  let b = document.createElement("button");
  b.textContent = t;
  b.onclick = () => page(i);
  $("tabs").append(b);
});
page(0);
function modal(html) {
  put("content", html);
  $("modal").showModal();
}
$("full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
$("home").onclick = () => {
  let back;
  try {
    if (window.parent !== window)
      back = window.parent.jmbJourney?.navigation(window);
  } catch {}
  if (back) return back();
  if (!window.dispatchEvent(new Event("jmb:volver", { cancelable: true })))
    return;
  if (document.body.dataset.portable)
    modal(
      '<h2>Matemáticas · 3.º ESO</h2><p>3.2 · Álgebra</p><button class="primary" onclick="page(0);document.getElementById(\'modal\').close()">División de polinomios</button>',
    );
  else location.href = "../../../index.html";
};
let prefs = {};
try {
  prefs = JSON.parse(localStorage.getItem("jmb-mate-v1")) || {};
} catch {}
const keys = ["center", "subtitle", "styleSel", "theme"];
function settings() {
  for (let k of keys) if (prefs[k]) $(k).value = prefs[k];
  $("motion").checked = !!prefs.motion;
  $("school").textContent = prefs.center || "Matemáticas · 3.º ESO";
  $("sub").textContent = prefs.subtitle || "3.2　Álgebra";
  $("logo").hidden = !prefs.logo;
  if (prefs.logo) $("logo").src = prefs.logo;
  document.body.className =
    (prefs.styleSel === "Clásico" ? "classic " : "") +
    (prefs.motion ? "still" : "");
  let colors = {
    Océano: ["#14344a", "#135979", "#e0eff5"],
    Ciruela: ["#422044", "#733f6d", "#f2e6f4"],
  }[prefs.theme];
  ["ink", "green", "pale"].forEach((k, i) =>
    document.documentElement.style.setProperty("--" + k, colors?.[i] || ""),
  );
}
settings();
$("file").onchange = () => {
  let f = $("file").files[0];
  if (!f) return;
  if (f.size > 800000 || !["image/png", "image/jpeg"].includes(f.type))
    return put("notice", "Selecciona un PNG o JPG de hasta 800 kB.");
  let r = new FileReader();
  r.onload = () => {
    prefs.logo = r.result;
    put("notice", "Logo listo para guardar.");
  };
  r.readAsDataURL(f);
};
$("remove").onclick = () => {
  prefs.logo = "";
  $("file").value = "";
  $("logo").hidden = true;
};
$("save").onclick = () => {
  keys.forEach((k) => (prefs[k] = $(k).value));
  prefs.motion = $("motion").checked;
  settings();
  try {
    localStorage.setItem("jmb-mate-v1", JSON.stringify(prefs));
    put("notice", "Ajustes guardados en este navegador.");
  } catch {
    put("notice", "Ajustes aplicados solo en esta sesión.");
  }
};
const examples = [
  ["4x³ + 2x² + 5", "2x² − 3x + 2"],
  ["2x³ + 3x² + 5", "x + 2"],
  ["x⁴ − 1", "x − 1"],
  ["6x³ − 9x²", "3x"],
  ["x² + 1", "2x − 1"],
  ["x − 1", "x² + 3"],
];
let current,
  step = 0,
  ruff = false;
function load(P, D, r = false) {
  let v = solve(P, D);
  if (r) synthetic(v);
  current = v;
  ruff = r;
  step = 0;
  $("all").open = false;
  render();
}
function example(i) {
  load(...examples[i].map(parse), i === 1);
}
function edit(msg = "") {
  modal(
    '<h2>Editar división</h2><form id="change"><label>Dividendo<input required id="p"></label><p><label>Divisor<input required id="d"></label></p><p>Usa x^3 o x³, fracciones como 2/3 y decimales con coma. Grado máximo 8. Escribe sin paréntesis.</p><p class="bad" id="warning">' +
      msg +
      '</p><button class="primary">Aplicar</button></form><h3>Ejemplos</h3><div class="row">' +
      examples
        .map(
          ([p, d], i) =>
            '<button data-ex="' +
            i +
            '">' +
            wrap(p) +
            " : " +
            wrap(d) +
            "</button>",
        )
        .join("") +
      "</div>",
  );
  $("p").value = plain(current.P);
  $("d").value = plain(current.D);
  document.querySelectorAll("[data-ex]").forEach(
    (b) =>
      (b.onclick = () => {
        example(+b.dataset.ex);
        $("modal").close();
      }),
  );
  $("change").onsubmit = (e) => {
    e.preventDefault();
    try {
      let p = parse($("p").value),
        d = parse($("d").value);
      load(p, d, ruff && d.length === 2 && eq(d[1], U) && p.length > 1);
      $("modal").close();
    } catch (err) {
      $("warning").textContent = err.message;
    }
  };
}
function finalText({ P, D, Q, R }) {
  return (
    math(
      poly(P) +
        " = " +
        wrap(poly(D)) +
        " · " +
        wrap(poly(Q)) +
        " + " +
        wrap(poly(R)),
    ) +
    "<p>" +
    (!R.at(-1).n
      ? "El resto es cero. La división es exacta."
      : "El grado del resto (" +
        (R.length - 1) +
        ") es menor que el del divisor (" +
        (D.length - 1) +
        "). Terminamos.") +
    "</p>"
  );
}
function solution(v, r = false) {
  let { P, D, Q, R, steps } = v,
    s = "";
  if (r) {
    let { a, top, mid, bottom } = synthetic(v);
    s = "Usa a = " + math(num(a)) + ". Baja " + math(num(top[0])) + ". ";
    s +=
      'Multiplica por a y suma en cada columna.<div style="overflow:auto">' +
      ruffDiagram(v, 2 * P.length) +
      "</div>El último número es el resto. Los anteriores forman el cociente.";
  } else
    s =
      steps
        .map(
          ({ R, B, next, i, a }, j) =>
            "<p><b>" +
            (j + 1) +
            ".</b> Divide " +
            math(
              wrap(term(R.at(-1), R.length - 1)) +
                " : " +
                wrap(term(D.at(-1), D.length - 1)) +
                " = " +
                term(a, i),
            ) +
            ". Multiplica por el divisor y resta " +
            math(wrap(poly(R)) + " − " + wrap(poly(B)) + " = " + poly(next)) +
            ".</p>",
        )
        .join("") ||
      "El dividendo es cero o tiene grado menor que el divisor. El cociente es cero.";
  return (
    s +
    "<p><b>Cociente</b>　" +
    math(poly(Q)) +
    "　<b>Resto</b>　" +
    math(poly(R)) +
    "</p>" +
    finalText(v)
  );
}
function longDiagram(v, t) {
  let { P, D, Q, steps } = v,
    rows = [],
    right = 0;
  function row(p, hot, minus = false) {
    let cells = "";
    for (let i = P.length - 1; i >= 0; i--) {
      let a = p[i],
        show =
          a && (a.n || i === p.length - 1 || ($("zeros").checked && !minus));
      cells +=
        '<td class="' +
        (minus ? "under blue " : "") +
        (hot ? "hot" : "") +
        '">' +
        (show ? term(a, i, i === p.length - 1) : "") +
        "</td>";
    }
    rows.push(cells);
  }
  row(P, t === 0);
  steps.forEach(({ B, next }, j) => {
    if (t >= 3 * j + 1) right++;
    if (t >= 3 * j + 2) row(B.map(neg), t === 3 * j + 2, true);
    if (t >= 3 * j + 3) row(next, t === 3 * j + 3);
  });
  if (rows.length === 1) rows.push('<td colspan="' + P.length + '"></td>');
  let q = right
    ? poly(Q.map((a, i) => (i >= steps[right - 1].i ? a : Z)))
    : steps.length
      ? "…"
      : "0";
  return (
    '<table aria-label="División clásica">' +
    rows
      .map(
        (s, i) =>
          "<tr>" +
          s +
          (i === 0
            ? '<td class="bar under">' + poly(D) + "</td>"
            : i === 1
              ? '<td class="bar ' +
                (t % 3 === 1 ? "hot" : "") +
                '">' +
                q +
                "</td>"
              : "") +
          "</tr>",
      )
      .join("") +
    "</table>"
  );
}
function ruffDiagram(v, t) {
  let { a, top, mid, bottom } = synthetic(v);
  return (
    '<table aria-label="Tabla de Ruffini">' +
    [top, mid, bottom]
      .map(
        (p, j) =>
          '<tr><td class="' +
          (j === 1 ? "under hot" : "") +
          '">' +
          (j === 1 ? num(a) : "") +
          "</td>" +
          p
            .map((c, i) => {
              let at = j === 0 ? 0 : 2 * i + j - 1;
              return (
                '<td class="' +
                (i === 0 ? "bar " : "") +
                (j === 1 ? "under blue " : "") +
                (at === t && j ? "hot " : "") +
                (j === 2 && i === p.length - 1 ? "bar" : "") +
                '">' +
                (at <= t && !(i === 0 && j === 1) ? num(c) : "·") +
                "</td>"
              );
            })
            .join("") +
          "</tr>",
      )
      .join("") +
    "</table>"
  );
}
function render() {
  let v = current,
    { P, D, Q, R, steps } = v,
    t = step,
    n = ruff ? 2 * P.length : steps.length * 3 + 1,
    done = t === n;
  let title = "Ordena los términos",
    desc =
      "Coloca las potencias de mayor a menor. Deja una columna para cada grado que falte.",
    f = wrap(poly(P)) + " : " + wrap(poly(D));
  if (!ruff && !steps.length) {
    title = "Compara los grados";
    desc =
      "El dividendo es cero o tiene grado menor que el divisor. El cociente es cero y el resto es el dividendo.";
  }
  if (ruff) {
    let { a, top, mid, bottom } = synthetic(v),
      i = Math.floor(t / 2);
    title = "Prepara la tabla";
    desc =
      "Escribe los coeficientes, incluidos los ceros. A la izquierda va el valor que anula el divisor.";
    f = poly(D) + " = 0　⇒　x = " + num(a);
    if (t === 1) {
      title = "Baja el primer coeficiente";
      desc = "Será el coeficiente principal del cociente.";
      f = num(top[0]);
    } else if (t && !done) {
      if (t % 2 === 0) {
        title = "Multiplica";
        desc =
          "Multiplica el último número de abajo por el de la izquierda. Escribe el producto en la columna siguiente.";
        f =
          wrap(num(bottom[i - 1])) + " · " + wrap(num(a)) + " = " + num(mid[i]);
      } else {
        title = "Suma la columna";
        desc =
          i === P.length - 1
            ? "Esta última suma da el resto."
            : "El resultado es otro coeficiente del cociente.";
        f = num(top[i]) + " + " + wrap(num(mid[i])) + " = " + num(bottom[i]);
      }
    }
  } else if (t && !done) {
    let { R: B, B: M, next, i, a } = steps[Math.floor((t - 1) / 3)];
    if (t % 3 === 1) {
      title = "Divide los primeros términos";
      desc =
        "Divide los coeficientes y resta los exponentes. Anota el término en el cociente.";
      f =
        wrap(term(B.at(-1), B.length - 1)) +
        " : " +
        wrap(term(D.at(-1), D.length - 1)) +
        " = " +
        term(a, i);
    }
    if (t % 3 === 2) {
      title = "Multiplica y cambia los signos";
      desc =
        "Multiplica por todo el divisor. En azul aparece el opuesto del producto para poder sumarlo.";
      f = wrap(term(a, i)) + " · " + wrap(poly(D)) + " = " + poly(M);
    }
    if (t % 3 === 0) {
      title = "Suma por columnas";
      desc =
        "El término de mayor grado se cancela. Conserva todos los demás, incluidos los que no han cambiado.";
      f = wrap(poly(B)) + " − " + wrap(poly(M)) + " = " + poly(next);
    }
  }
  if (done) {
    title = "Comprueba la división";
    desc =
      "Multiplica el divisor por el cociente y suma el resto. Recuperas el dividendo.";
    f = "D = d · C + R";
  }
  $("operation").hidden = !ruff;
  put("operation", wrap(poly(P)) + " : " + wrap(poly(D)));
  put("diagram", ruff ? ruffDiagram(v, t) : longDiagram(v, t));
  put("caption", ruff ? "Tabla de Ruffini" : "División en caja");
  $("zeros").parentNode.hidden = ruff;
  $("long").className = ruff ? "" : "active";
  $("ruff").className = ruff ? "active" : "";
  put("counter", "Paso " + (t + 1) + " de " + (n + 1));
  put("track", '<div style="width:' + (100 * (t + 1)) / (n + 1) + '%"></div>');
  put(
    "explain",
    "<h2>" +
      title +
      "</h2>" +
      ($("level").selectedIndex ? "" : "<p>" + desc + "</p>") +
      formula(f) +
      (done ? finalText(v) : ""),
  );
  put(
    "results",
    [Q, R]
      .map(
        (p, i) =>
          "<div><b>" +
          ["Cociente", "Resto"][i] +
          '</b><div class="math">' +
          (done ? poly(p) : "…") +
          "</div></div>",
      )
      .join(""),
  );
  $("prev").disabled = !t;
  put("next", done ? "Volver al inicio" : "Paso siguiente →");
  $("next").onclick = () => {
    step = done ? 0 : t + 1;
    render();
  };
  $("end").hidden = done;
  $("end").onclick = () => {
    step = n;
    render();
    $("all").open = true;
  };
  put(
    "detail",
    solution(v, ruff) +
      "<h3>Como suma de un polinomio y una fracción</h3>" +
      formula(
        '<span class="frac"><span>' +
          poly(P) +
          "</span><span>" +
          poly(D) +
          "</span></span> = " +
          poly(Q) +
          (R.at(-1).n
            ? ' + <span class="frac"><span>' +
              poly(R) +
              "</span><span>" +
              poly(D) +
              "</span></span>"
            : ""),
      ) +
      "Válido donde " +
      math(poly(D) + " ≠ 0") +
      ".",
  );
}
$("prev").onclick = () => {
  step--;
  render();
};
$("level").onchange = $("zeros").onchange = render;
$("edit").onclick = () => edit();
$("reset").onclick = () => {
  step = 0;
  $("all").open = false;
  page(0);
  render();
};
$("long").onclick = () => load(current.P, current.D);
$("ruff").onclick = () => {
  try {
    load(current.P, current.D, true);
  } catch {
    modal(
      '<h2>¿Podemos usar Ruffini?</h2><p>En esta tabla el divisor debe tener la forma x − a y el dividendo debe tener grado al menos 1. Puedes cambiar la división o probar un ejemplo.</p><button id="custom">Editar división</button> <button class="primary" id="try">Usar ejemplo con x + 2</button>',
    );
    $("try").onclick = () => {
      $("modal").close();
      example(1);
    };
    $("custom").onclick = () => {
      $("modal").close();
      edit("Escribe un divisor como x − 3 y después pulsa Ruffini.");
    };
  }
};
$("random").onclick = () => {
  let v = generate(ruff ? "Ruffini" : "Clásica", 1, true);
  load(v.P, v.D, ruff);
};
example(0);
const notes =
  "<h3>División en caja</h3>Ordena y completa los huecos con ceros. Divide los términos principales, multiplica por todo el divisor y resta el producto completo. Repite hasta que el resto sea cero o de grado menor que el divisor." +
  formula("D(x) = d(x) · C(x) + R(x)") +
  "<h3>Regla de Ruffini</h3>Para dividir entre x − a, coloca a a la izquierda. Si el divisor es x + 3, usa −3. Baja el primer coeficiente, multiplica por a y suma en la columna siguiente. El último número es R y los anteriores son los coeficientes de C.<h3>Teorema del resto</h3>Al sustituir x por a en la igualdad anterior, el producto se anula. Así, R = D(a). Si R = 0, x − a es factor del dividendo.";
put(
  "notes",
  "<h2>¿Qué significa dividir?</h2>Buscamos cuántas veces cabe un polinomio en otro y qué sobra. El divisor debe ser distinto de cero." +
    notes +
    "<h3>Ejemplo con un término ausente</h3>" +
    formula("(x³ − 1) : (x − 1)") +
    solution(solve(parse("x³-1"), parse("x-1")), true) +
    "<p>Al escribir D(x)/d(x) = C(x) + R(x)/d(x), excluye los valores que anulan d(x).</p>",
);
