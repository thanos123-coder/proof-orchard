import test from "node:test";
import assert from "node:assert/strict";
import { example, analyze } from "./engine.mjs";
test("distinct domains", () => {
  const x = structuredClone(example);
  assert.deepEqual(
    analyze(x).sequence.map((t) => t.test),
    ["API", "device"],
  );
});
test("repeated backend", () => {
  const x = structuredClone(example);
  x.tests[2].domain = "prod-like";
  assert.equal(analyze(x).coverage[0].exposure, 5);
});
test("no time available", () => {
  const x = structuredClone(example);
  x.plan[0].minutes = 0;
  assert.equal(analyze(x).sequence.length, 0);
});

test("Space variants of the same domain count once", () => {
  const x = structuredClone(example);
  x.tests[2].domain = " prod-like ";
  const y = analyze(x);
  assert.equal(y.coverage[0].exposure, 5);
  assert.equal(y.coverage[0].domains, "prod-like");
  assert.equal(x.tests[2].domain, " prod-like ");
});

test("a locally best ratio can waste the final minutes", () => {
  const requirements = [7, 5, 5].map((weight, i) => ({ id: String(i), weight, domains: 1 }));
  const tests = [4, 3, 3].map((minutes, i) => ({ id: "T" + i, minutes, domain: "d", covers: String(i) }));
  const y = analyze({ requirements, tests, plan: [{ minutes: 6 }] });
  assert.equal(y.comparison[0].exposureSaved, 3);
  assert.deepEqual(
    y.recommendation.map((t) => t.test),
    ["T1", "T2"],
  );
});
test("a domain repeated under different test IDs can only score once", () => {
  const x = structuredClone(example);
  x.tests[2].domain = "prod-like";
  const y = analyze(x);
  assert.equal(y.comparison[0].selectedScore, 7);
  assert.equal(y.comparison[0].selectedMinutes, 4);
});
test("large or empty input never pretends that a heuristic was proven optimal", () => {
  const x = structuredClone(example);
  x.tests = Array.from({ length: 20 }, (_, i) => ({ ...x.tests[0], id: "t" + i }));
  assert.match(analyze(x).comparison[0].method, /greedy/);
  x.tests = [];
  assert.equal(analyze(x).comparison[0].selectedScore, 0);
});

test("fractional checks exactly use the available time across evidence domains", () => {
  const tests = [0.1, 0.2].map((minutes, i) => ({ id: "T" + i, minutes, domain: "d" + i, covers: "A" }));
  const y = analyze({ tests, requirements: [{ id: "A", weight: 1, domains: 2 }], plan: [{ minutes: 0.3 }] });
  assert.equal(y.comparison[0].selectedScore, 2);
  assert.equal(y.selectedCoverage[0].missing, 0);
  assert.equal(y.sequence.at(-1).remaining, 0);
});
test("recommended domain coverage and improved exposure agree independently", () => {
  const requirements = [7, 5, 5].map((weight, i) => ({ id: String(i), weight, domains: 1 }));
  const tests = [4, 3, 3].map((minutes, i) => ({ id: "T" + i, minutes, domain: "d", covers: String(i) }));
  const y = analyze({ requirements, tests, plan: [{ minutes: 6 }] });
  assert.deepEqual(
    y.selectedCoverage.map((r) => r.exposure),
    [7, 0, 0],
  );
});

test("list references cannot silently select another requirements identifier", () => {
  for (const bad of ["ref ", "ref,part", " ref"]) {
    const x = structuredClone(example);
    x.requirements[0].id = bad;
    assert.throws(() => analyze(x), /commas|spaces/);
  }
});
