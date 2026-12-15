# Proof Orchard

Engineering and data · Product report · Version 0.2.0 · 15 December 2026

**Choose evidence to rerun before a release when test time is scarce and some protections must be independent.**

## Who would open it

A release manager has 10 minutes to validate a change. Two fast checks use the same test backend, so passing both provides only one independent line of evidence.

## Check the cost of greedy selection

A release owner spends test minutes according to marginal coverage per minute. A short test can occupy the precise minutes needed for two complementary checks. The existing sequence never quantifies that opportunity cost, particularly where two tests share the same evidence domain.

Added exact subset comparison with independent evidence domains and an exportable test selection.

Select `comparison` in **Results**. Compare the weighted evidence covered at the same time budget. Open recommendation to see the chosen individual checks and their domains. The method indicates whether the optimum was verified.

**Worked example** — A six-minute budget with tests worth 7, 5 and 5 taking 4, 3 and 3 minutes favors the last two together, saving 3 points of exposure.

## Research and comparison

* [Google OR-Tools · Knapsack](https://developers.google.com/optimization/pack/knapsack) — A capacity constraint can make the best feasible combination differ from a simple value ranking. Here evidence is shared and the objective must account for overlap.

* [Lin and colleagues · Greedy test suite reduction](https://www.gregorykapfhammer.com/download/research/papers/key/Lin2017-paper.pdf#page=3) — The study evaluates cost-aware and coverage-based greedy methods across different test suites. Choice of scoring method and suite composition can matter, which makes the actual selection worth comparing.

Ordinary knapsack assigns an independent value to each item. A test here adds value only where its domain is new and a requirement has remaining slots. Comparing with an exact answer on a small suite reveals whether the current heuristic left avoidable exposure.

## Design and verification for version 0.2

Provide a bounded exact comparison, a list of recommended checks and the weighted exposure saved. Keep the greedy sequence visible and identify large cases explicitly when only the heuristic is available.

Enumerate small subsets, incrementing per-requirement domain counts and undoing them on backtrack. Prune over-budget choices. Maximize the sum of covered domain slots times requirement weight, then minimize time and count. Limit work using both number of tests and total coverage memberships.

**Check this case** — With six minutes, an indivisible four-minute check worth 7 wins the first greedy step over two three-minute checks worth 5 each. The exact plan chooses both smaller checks for 10. Two tests covering the same requirement in the same domain must never score twice.

Independence is a declared label. Scores say nothing about whether a particular regression is caught. Estimated times are additive and there is no parallel execution or setup sharing.

**Implementation limits** — Exact search is limited to 18 tests and five million estimated coverage operations. Larger suites keep the greedy plan.

## Follow-up review

The recommended subset now has a requirement-by-requirement exposure ledger alongside the original greedy result.

Compare selectedCoverage and coverage by requirement ID to confirm which evidence domains change before adopting the recommendation.

**Regression case** — Two checks lasting 0.1 and 0.2 minutes fit a 0.3-minute budget and satisfy two distinct required domains.

The objective credits a domain only up to the requirement’s target count. Additional checks may add other operational value.

## Alternate example · The device run takes longer

Increase the device run from 6 to 7 minutes. API runs alone, leaving login short by one independent domain with 5 points of exposure.

Choose **Compare examples** in the app. It sets the built-in example as a baseline, loads the alternate inputs and selects the `coverage` result. Review the changed rows. Use Undo to return to the previous input or Restore example to start over.

**Review tip** — Use one domain name for tests sharing a failure source. Extra tests in that domain cannot fill a requirement for independent evidence.

## Why build a separate tool

Allocate test time by independent failure domain across frameworks and show the weight of the uncovered requirements.

Try that task with [pluff/crystalball](https://github.com/pluff/crystalball) or your existing workflow as a benchmark. Include preparation time in the comparison. The specific question is whether the resulting decision is useful enough to repeat.

The GitHub screen used two queries. [`test prioritization stars:>=1000`](https://github.com/search?type=repositories&q=test+prioritization+stars%3A%3E%3D1000) returned 0 of up to 12 leads. [`test selection stars:1..999`](https://github.com/search?type=repositories&q=test+selection+stars%3A1..999) returned 5 of up to 5 leads. The counts include unrelated results and may change. The comparison project was selected separately. Similar work may exist elsewhere.

## What to bring

* **`requirements`** — id names a behavior, weight is positive importance, domains is the number of independent environments desired. The id field cannot contain commas or leading or trailing whitespace.

* **`tests`** — id identifies a test, minutes is runtime, domain is its environment and covers lists comma-separated behavior IDs.

* **`plan`** — One row supplies available minutes.

Start with one small case that you can check by hand. Keep identifiers as text where the example uses text, including leading zeroes. Use consistent units throughout a case. Replace sample tables together so that references stay meaningful. Use aliases for personal records. When possible, work on copies with sensitive columns removed.

## How the decision works

Track distinct domains per requirement. Repeatedly choose the affordable test with highest weighted remaining gain per minute, breaking ties in input order. Stop at no gain and record residual weight for every unmet domain.

## What to do with the result

Run the selected tests in sequence. Review the uncovered list with the release owner. Increase the time limit to see when a second environment becomes affordable.

Keep a baseline before changing assumptions. Compare the rows affected by a single change and retain the original input with the decision. A reviewer should be able to reproduce the conclusion and point to the records behind it.

## Data reference

Input headers and cell types follow the bundled example.

* **`requirements`** — `id` (string), `weight` (number), `domains` (number)

* **`tests`** — `id` (string), `minutes` (number), `domain` (string), `covers` (string)

* **`plan`** — `minutes` (number)

The counts below compare the original example with the alternate case, in that order. Columns are those observed in the two runs. Other inputs can reveal additional diagnostics.

* **`sequence`** · 2 → 1 rows. `test`, `gain`, `minutes`, `remaining`.

* **`coverage`** · 2 → 2 rows. `id`, `domains`, `missing`, `exposure`.

* **`comparison`** · 1 → 1 rows. `method`, `greedy`, `greedyMinutes`, `selectedScore`, `selectedMinutes`, `exposureSaved`.

* **`selectedCoverage`** · 2 → 2 rows. `id`, `domains`, `missing`, `exposure`.

* **`recommendation`** · 2 → 2 rows. `test`, `domain`, `minutes`, `covers`.

## Components and data flow

1. **Workspace.** An offline page opens with editable sample data. The table editor handles adding, duplicating and removing records. Whole-workspace JSON preserves data types and supports a repeatable handoff. Load a table from a matching CSV or paste cells copied from a spreadsheet. Use Match columns to map renamed headers, semicolon exports or tab-delimited data and skip unused columns. When pasting without a header, follow the displayed column order.
2. **Input checks.** The example defines table names, required columns and cell types. A shared validator rejects malformed records before the product rules run. The decision engine applies the domain rules above. Errors must leave the input available for correction.
3. **Calculation.** A standalone JavaScript module consumes the supplied records. It makes no calls to remote services. The same calculation powers the command line and the browser edition so the example can become an automated regression check.
4. **Review.** Output tables retain detail for inspection. Filter the rows to investigate a particular case. Select a result header to sort, reverse or reset its order. Set a baseline and review the added and removed rows before acting. An empty table may mean no matching evidence, so interpret it alongside the other results and the stated limitations.
5. **Handoff.** Save the source workspace separately from the result. JSON preserves the calculated values. A CSV supplies a single result table for a spreadsheet. Direct printing includes all result tables together, up to 10,000 rows, 60,000 cells and four million text characters. Larger cases need a file export. The plain-text and static HTML reports include every current output table with the limitations. HTML export supports up to 50,000 rows and 24 million characters of table body markup. Anyone receiving those files can read their contents.
6. **Recovery.** The browser works in memory. An explicit workspace download provides a checkpoint that survives closing the page. A file must fit within 8 MB in UTF-8. Oversized saves are blocked. Results have a separate conservative budget of 64 million UTF-16 code units for indented JSON, with a limit of eight million per value. Split calculations that exceed it. Store it privately. Edits to the working copy do not change the external source files.

## Boundaries and failure modes

Greedy ordering may miss a better combination. Domain labels express assumptions about independence. No tests run automatically.

## Acceptance cases

Two tests in the same domain do not earn duplicate credit. Zero budget leaves all requirements uncovered. Unknown requirements are rejected.

Also check a malformed import, compare a repeated run with identical data and verify the saved result independently of screen formatting. Treat the cases above as a test specification. The automated test files define the checks actually run.

Product checks in `engine.test.mjs` include the following cases.

* Distinct domains
* Repeated backend
* No time available
* Space variants of the same domain count once
* A locally best ratio can waste the final minutes
* A domain repeated under different test IDs can only score once
* Large or empty input never pretends that a heuristic was proven optimal
* Fractional checks exactly use the available time across evidence domains
* Recommended domain coverage and improved exposure agree independently
* List references cannot silently select another requirements identifier

## Pilot before broader release

Compare weighted independent coverage at equal runtime against the previous fixed smoke suite.

Record setup time as well as time spent interpreting results. Ask a second person to work from the export without coaching. If the incumbent catches the same issues faster or the preparation cost exceeds the benefit, revisit the workflow before promotion. No pilot, adoption figure or future star count is implied.
