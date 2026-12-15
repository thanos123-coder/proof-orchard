function check(ok, msg) {
  if (!ok) throw new Error(msg);
}
function unique(rows, k) {
  let m = new Map();
  for (const r of rows) {
    let id = r[k];
    check((typeof id !== "string" || id.trim()) && !m.has(id), "Blank or duplicate " + k + " " + id);
    m.set(id, r);
  }
  return m;
}
function words(s) {
  return [
    ...new Set(
      s
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean),
    ),
  ];
}
function nat(x, min = 0, max = 1e7) {
  check(
    Number.isSafeInteger(x) && x >= min && x <= max,
    "Expected integer between " + min + " and " + max + ", got " + x,
  );
  return x;
}
function single(a) {
  check(a.length === 1, "Supply exactly one settings row");
  return a[0];
}
function sum(a, f) {
  return a.reduce((s, x) => s + f(x), 0);
}
function label(a) {
  return a.join(", ");
}
export const example = {
  requirements: [
    { id: "login", weight: 5, domains: 2 },
    { id: "sync", weight: 2, domains: 1 },
  ],
  tests: [
    { id: "UI", minutes: 3, domain: "prod-like", covers: "login" },
    { id: "API", minutes: 4, domain: "prod-like", covers: "login,sync" },
    { id: "device", minutes: 6, domain: "mobile", covers: "login" },
  ],
  plan: [{ minutes: 10 }],
};
// Work in integer units of the finest input decimal. Only round when returning table values.
function decimalScale(values) {
  function parts(value) {
    const [digits, power = "0"] = String(value).split("e");
    const fraction = digits.split(".")[1] || "";
    return [digits.replace(".", ""), Number(power) - fraction.length];
  }
  let scale = 0;
  for (const v of values) scale = Math.max(scale, -parts(v)[1]);
  return {
    units(value) {
      const [digits, power] = parts(value);
      return BigInt(digits) * 10n ** BigInt(power + scale);
    },
    number(value) {
      const result = Number(String(value) + "e-" + scale);
      check(Number.isFinite(result), "Result too large. Rescale the input units.");
      return result;
    },
  };
}
export function analyze({ requirements, tests, plan }) {
  for (const row of requirements)
    check(
      row.id === row.id.trim() && !row.id.includes(","),
      "Use requirements identifiers without commas or leading and trailing spaces.",
    );
  const time = decimalScale([single(plan).minutes, ...tests.map((r) => r.minutes)]),
    evidenceScale = decimalScale(requirements.map((r) => r.weight));
  requirements = requirements.map((r) => ({ ...r, weight: evidenceScale.units(r.weight) }));
  tests = tests.map((t) => ({ ...t, minutes: time.units(t.minutes) }));
  plan = [{ minutes: time.units(plan[0].minutes) }];
  let req = unique(requirements, "id"),
    clock = single(plan).minutes;
  unique(tests, "id");
  check(clock >= 0, "Negative budget");
  let seen = new Map(
    requirements.map((r) => {
      nat(r.domains, 1);
      check(r.weight > 0, "Expected positive weight");
      return [r.id, new Set()];
    }),
  );
  let pool = tests.map((t) => {
    let ids = words(t.covers);
    check(
      t.domain.trim() && t.minutes > 0 && ids.every((k) => req.has(k)),
      "Check test time, domain and requirements",
    );
    return { ...t, domain: t.domain.trim(), ids };
  });
  check(pool.length * sum(pool, (t) => t.ids.length + 1) <= 4e6, "Too many coverage combinations");
  const all = pool.slice();
  let sequence = [];
  while (pool.length) {
    let gain = 0n,
      best;
    for (let t of pool)
      if (t.minutes <= clock) {
        let g = t.ids.reduce((value, k) => {
          let s = seen.get(k),
            r = req.get(k);
          return value + (s.size < r.domains && !s.has(t.domain) ? r.weight : 0n);
        }, 0n);
        if (g > 0 && (!best || g * best.minutes > gain * t.minutes)) {
          best = t;
          gain = g;
        }
      }
    if (!best) break;
    clock -= best.minutes;
    for (let k of best.ids) seen.get(k).add(best.domain);
    sequence.push({
      test: best.id,
      gain,
      minutes: best.minutes,
      remaining: clock,
    });
    pool.splice(pool.indexOf(best), 1);
  }
  const greedy = sequence.reduce((v, s) => v + s.gain, 0n),
    elapsed = sequence.reduce((v, s) => v + s.minutes, 0n);
  let score = greedy,
    minutes = elapsed,
    chosen = sequence.map((s) => s.test);
  const exact = all.length <= 18 && 2 ** all.length * (sum(all, (t) => t.ids.length) + 1) <= 5000000;
  if (exact) {
    const evidence = new Map(requirements.map((r) => [r.id, new Set()])),
      active = [];
    function visit(i, cost, value) {
      if (
        value > score ||
        (value === score && (cost < minutes || (cost === minutes && active.length < chosen.length)))
      ) {
        score = value;
        minutes = cost;
        chosen = active.slice();
      }
      if (i === all.length) return;
      const t = all[i];
      if (cost + t.minutes <= plan[0].minutes) {
        const used = [];
        let extra = 0n;
        for (const k of t.ids) {
          const s = evidence.get(k),
            r = req.get(k);
          if (s.size < r.domains && !s.has(t.domain)) {
            s.add(t.domain);
            used.push(s);
            extra += r.weight;
          }
        }
        if (extra) {
          active.push(t.id);
          visit(i + 1, cost + t.minutes, value + extra);
          active.pop();
          for (const s of used) s.delete(t.domain);
        }
      }
      visit(i + 1, cost, value);
    }
    visit(0, 0n, 0n);
  }
  const lookup = new Map(all.map((t) => [t.id, t]));
  const selected = new Map(requirements.map((r) => [r.id, new Set()]));
  for (const test of chosen) {
    const t = lookup.get(test);
    for (const id of t.ids) selected.get(id).add(t.domain);
  }
  return {
    sequence: sequence.map((t) => ({
      ...t,
      gain: evidenceScale.number(t.gain),
      minutes: time.number(t.minutes),
      remaining: time.number(t.remaining),
    })),
    coverage: requirements.map((r) => {
      let s = seen.get(r.id),
        missing = Math.max(0, r.domains - s.size);
      return {
        id: r.id,
        domains: label([...s]),
        missing,
        exposure: evidenceScale.number(BigInt(missing) * r.weight),
      };
    }),
    comparison: [
      {
        method: exact ? "exact" : "greedy only • search limit",
        greedy: evidenceScale.number(greedy),
        greedyMinutes: time.number(elapsed),
        selectedScore: evidenceScale.number(score),
        selectedMinutes: time.number(minutes),
        exposureSaved: evidenceScale.number(score - greedy),
      },
    ],
    selectedCoverage: requirements.map((r) => {
      const s = selected.get(r.id),
        missing = Math.max(0, r.domains - s.size);
      return {
        id: r.id,
        domains: label([...s]),
        missing,
        exposure: evidenceScale.number(BigInt(missing) * r.weight),
      };
    }),
    recommendation: chosen.map((test) => {
      const t = lookup.get(test);
      return { test, domain: t.domain, minutes: time.number(t.minutes), covers: t.covers };
    }),
  };
}
