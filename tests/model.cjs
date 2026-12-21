const assert = require("node:assert/strict");
const {
  parse,
  solve,
  synthetic,
  rat,
  plain,
  same,
  add,
  mul,
  Z,
} = require("../temas/3-2-algebra/division/modelo.js");
for (let [p, d, q, r] of [
  ["4x³+2x²+5", "2x²-3x+2", "2x+4", "8x-3"],
  ["2x³+3x²+5", "x+2", "2x²-x+2", "1"],
  ["0", "x", "0", "0"],
  ["1", "x", "0", "1"],
  ["x+1", "2", "0,5x+1/2", "0"],
  ["x²+1", "2x-1", "1/2x+1/4", "5/4"],
]) {
  let v = solve(parse(p), parse(d));
  assert(same(v.Q, parse(q)));
  assert(same(v.R, parse(r)));
}
assert.throws(() => solve(parse("1"), parse("x-x")));
for (let s of ["1/0", "x^9", "2++3", "x()", "", "1 2"])
  assert.throws(() => parse(s));
assert(same(parse("x+x+0,75"), parse("2x+3/4")));
for (let k = 1; k <= 2500; k++) {
  let make = (n) =>
    Array.from({ length: n }, (_, i) =>
      rat(i === n - 1 ? (k % 5) + 1 : ((k * i + 3 * k) % 11) - 5, (k % 3) + 1),
    );
  let P = make((k % 8) + 2),
    D = k % 2 ? [rat((k % 7) - 3), rat(1)] : make((k % 5) + 1);
  let v = solve(P, D),
    a = v.R.slice();
  v.Q.forEach((q, i) =>
    D.forEach((d, j) => (a[i + j] = add(a[i + j] || Z, mul(q, d)))),
  );
  while (a.length > P.length && !a.at(-1).n) a.pop();
  assert(same(P, a));
  assert(!v.R.at(-1).n || v.R.length < D.length);
  if (k % 2) {
    let b = synthetic(v).bottom;
    assert(same([b.pop()], v.R));
    assert(same(b.reverse(), v.Q));
  }
}
console.log(
  "2500 identidades, 1250 comparaciones con Ruffini y casos límite correctos",
);
