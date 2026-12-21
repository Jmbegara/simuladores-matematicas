"use strict";
// Coeficientes en orden creciente. Racionales reducidos con denominador positivo.
function rat(n, d = 1n) {
  n = BigInt(n);
  d = BigInt(d);
  if (!d) throw Error("El denominador no puede ser cero.");
  if (d < 0n) {
    n = -n;
    d = -d;
  }
  let a = n < 0n ? -n : n,
    b = d;
  while (b) [a, b] = [b, a % b];
  return { n: n / a, d: d / a };
}
const Z = rat(0),
  U = rat(1),
  add = (a, b) => rat(a.n * b.d + b.n * a.d, a.d * b.d),
  neg = (a) => rat(-a.n, a.d),
  mul = (a, b) => rat(a.n * b.n, a.d * b.d),
  div = (a, b) => rat(a.n * b.d, a.d * b.n),
  eq = (a, b) => a.n === b.n && a.d === b.d;
function trim(p) {
  while (p.length > 1 && !p.at(-1).n) p.pop();
  return p;
}
function parse(s) {
  s = s
    .toLowerCase()
    .replace(/[−–]/g, "-")
    .replace(/,/g, ".")
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (c) => "^" + "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(c))
    .trim();
  if (/\d\s+\d/.test(s)) throw Error("Separa los términos con + o −.");
  s = s.replace(/\s/g, "");
  if (!s || s.length > 150)
    throw Error("Escribe un polinomio de hasta 150 caracteres.");
  let p = [Z];
  while (s) {
    let m =
      /^([+-]?)(?:(\d{1,12})(?:\.(\d{1,8})|\/(\d{1,12}))?)?(x(?:\^([0-8]))?)?(?=$|[+-])/.exec(
        s,
      );
    if (!m || (!m[2] && !m[5]))
      throw Error("Usa términos como 3x², −x o 1/2 y potencias de 0 a 8.");
    let a = rat(
      BigInt((m[2] || "1") + (m[3] || "")) * (m[1] == "-" ? -1n : 1n),
      m[4] || 10n ** BigInt(m[3]?.length || 0),
    );
    let i = m[5] ? Number(m[6] ?? 1) : 0;
    while (p.length <= i) p.push(Z);
    p[i] = add(p[i], a);
    s = s.slice(m[0].length);
  }
  return trim(p);
}
function solve(P, D) {
  if (!D.at(-1).n) throw Error("El divisor no puede ser cero.");
  let R = P.slice(),
    Q = Array(Math.max(1, P.length - D.length + 1)).fill(Z),
    steps = [];
  while (R.length >= D.length && R.at(-1).n) {
    let i = R.length - D.length,
      a = div(R.at(-1), D.at(-1)),
      B = Array(i)
        .fill(Z)
        .concat(D.map((c) => mul(c, a)));
    Q[i] = a;
    let next = trim(R.map((v, j) => add(v, neg(B[j]))));
    steps.push({ R, B, next, i, a });
    R = next;
  }
  return { P, D, Q, R, steps };
}
const same = (p, q) => p.length === q.length && p.every((a, i) => eq(a, q[i]));
const power = (i) => (i ? "x" + (i === 1 ? "" : "⁰¹²³⁴⁵⁶⁷⁸⁹"[i]) : "");
function num(a, html = true) {
  let n = String(a.n < 0n ? -a.n : a.n);
  return (
    (a.n < 0n ? "−" : "") +
    (a.d === 1n
      ? n
      : html
        ? '<span class="frac"><span>' +
          n +
          "</span><span>" +
          a.d +
          "</span></span>"
        : n + "/" + a.d)
  );
}
function term(a, i, first = true, h = true) {
  let abs = a.n < 0n ? neg(a) : a;
  return (
    (a.n < 0n ? (first ? "−" : " − ") : first ? "" : " + ") +
    (i && eq(abs, U) ? "" : num(abs, h)) +
    power(i)
  );
}
function poly(p, h = true) {
  return (
    p
      .map((a, i) => (a.n ? term(a, i, i === p.length - 1, h) : ""))
      .reverse()
      .join("") || "0"
  );
}
const plain = (p) => poly(p, false);
function synthetic({ P, D }) {
  if (D.length !== 2 || !eq(D[1], U) || P.length < 2)
    throw Error(
      "Ruffini requiere un dividendo de grado ≥ 1 y un divisor de la forma x − a.",
    );
  let a = neg(D[0]),
    top = P.slice().reverse(),
    bottom = [top[0]],
    mid = [Z];
  for (let c of top.slice(1)) {
    mid.push(mul(a, bottom.at(-1)));
    bottom.push(add(c, mid.at(-1)));
  }
  return { a, top, mid, bottom };
}
if (typeof module !== "undefined")
  module.exports = { parse, solve, synthetic, rat, plain, same, add, mul, Z };
