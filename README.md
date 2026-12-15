# Proof Orchard

Choose evidence to rerun before a release when test time is scarce and some protections must be independent.

A release manager has 10 minutes to validate a change. Two fast checks use the same test backend, so passing both provides only one independent line of evidence.

## Check the cost of greedy selection

Added exact subset comparison with independent evidence domains and an exportable test selection. A six-minute budget with tests worth 7, 5 and 5 taking 4, 3 and 3 minutes favors the last two together, saving 3 points of exposure.

The recommended subset now has a requirement-by-requirement exposure ledger alongside the original greedy result.

![Proof Orchard offline decision workspace](preview.png)

## Try it locally

Download and extract the source. Open [index.html](index.html) directly in a modern desktop browser. The example runs immediately. It needs no account, server or package installation.

1. Choose **Set baseline** below the inputs. Change one value in the sample and press **Calculate**. Compare the rows in each result tab.
2. Use **Open JSON** for a whole case, or replace individual tables with **Import CSV**. Choose **Paste cells** for tab-separated rows copied from a spreadsheet. Use the displayed headers or uncheck the header box and keep the exact order. The arrow buttons move rows when sequence or tie-breaking matters. Export CSV headers from the selected input tab. Match the displayed column names and the example’s cell types. Boolean fields use true or false. An imported table replaces the whole active table.
3. If your headers differ, choose **Match columns**. Load a comma, tab or semicolon file. Assign each field once using the preview of the first row. Extra columns are ignored. Press **Replace table** to apply the mapping. Undo and Redo step through up to twelve edits.
4. Save a workspace before closing the page. A results download contains computed tables only. Use JSON for exact values, or filter a table and export matches as CSV. Formula-like text in CSV receives a protective apostrophe. Direct printing includes all result tables up to 10,000 rows, 60,000 cells and four million text characters. Use a file export for larger runs.

## Read the decision

Select `comparison` in Results. Compare the weighted evidence covered at the same time budget. Open recommendation to see the chosen individual checks and their domains. The method indicates whether the optimum was verified.

Compare selectedCoverage and coverage by requirement ID to confirm which evidence domains change before adopting the recommendation.

Exact search is limited to 18 tests and five million estimated coverage operations. Larger suites keep the greedy plan. The objective credits a domain only up to the requirement’s target count. Additional checks may add other operational value.

Click a result header once to sort, again to reverse, and a third time to restore the calculated order. With a baseline set, use the row menu to inspect additions, removals or the previous table. CSV exports follow the selected view and include matches across all pages. **Save HTML report** writes a script-free, printable copy of the complete current results, up to 50,000 rows and 24 million characters of table body markup. Results can contain private values. Check the report before sharing.

## Compare two cases

**The device run takes longer** — Increase the device run from 6 to 7 minutes. API runs alone, leaving login short by one independent domain with 5 points of exposure.

Choose **Compare examples** to load the second case and inspect `coverage`. The [scenario file](scenario.json) includes the changed input and expected rows. **Undo** brings your previous input back. **Start blank** clears all tables and removes the baseline. For a printable handoff choose **Save text report**. The report includes all results and limits. It can contain private information.

Use one domain name for tests sharing a failure source. Extra tests in that domain cannot fill a requirement for independent evidence.

## Input reference

- **`requirements`** · id names a behavior, weight is positive importance, domains is the number of independent environments desired. The id field cannot contain commas or leading or trailing whitespace.
  
  Headers — `id`, `weight`, `domains`
- **`tests`** · id identifies a test, minutes is runtime, domain is its environment and covers lists comma-separated behavior IDs.
  
  Headers — `id`, `minutes`, `domain`, `covers`
- **`plan`** · One row supplies available minutes.
  
  Headers — `minutes`

The shared reader accepts up to 20,000 rows per table and 20,000 characters per text field. Imports and saved workspaces are limited to 8,000,000 bytes in UTF-8. Use a smaller case if a save fails. Results have a separate conservative limit of 64 million UTF-16 code units of indented JSON, with up to eight million per value. Product limits may be tighter. Start from [example.json](example.json). Keep personal data outside this repository.

## Example result

- `sequence` · 2 sample rows
- `coverage` · 2 sample rows
- `comparison` · 1 sample rows
- `selectedCoverage` · 2 sample rows
- `recommendation` · 2 sample rows

First row of `comparison` from the included example

```json
{
  "method": "exact",
  "greedy": 12,
  "greedyMinutes": 10,
  "selectedScore": 12,
  "selectedMinutes": 10,
  "exposureSaved": 0
}
```

Run the selected tests in sequence. Review the uncovered list with the release owner. Increase the time limit to see when a second environment becomes affordable.

## Command line

Node.js 22 or newer is sufficient. There are no package dependencies.

```sh
node cli.mjs example.json
node cli.mjs --scenario --text
node cli.mjs --demo --csv comparison
node cli.mjs --scenario --compare --demo
node cli.mjs --demo --html > results.html
node cli.mjs --example > my-case.json
node cli.mjs my-case.json --replace requirements=records.csv
npm test
```

Use `node cli.mjs revised.json --compare original.json` for row differences between saved cases. The last data command expects your own matching CSV file. Substitute `-` for the workspace path to read JSON from standard input. Use `--scenario --input` for the alternate workspace. Add `--input` to save a type-checked combined input instead of the results. For an optional local command, run `npm install --global .` in a trusted, extracted copy and use `proof-orchard --demo`. Remove it with `npm uninstall --global proof-orchard`.

## Method and limits

Track distinct domains per requirement. Repeatedly choose the affordable test with highest weighted remaining gain per minute, breaking ties in input order. Stop at no gain and record residual weight for every unmet domain.

Greedy ordering may miss a better combination. Domain labels express assumptions about independence. No tests run automatically.

Read the [product report](REPORT.md) for examples, adjacent projects and acceptance cases. This is an early local release. Validate recommendations independently.

## Development

Edit the decision logic in engine.mjs. The workspace module handles types, CSV and result validation. The CLI and standalone page share that calculation. Regenerate index.html and example.json with `npm run build`. The tests check generated artifacts and calculation behavior.

[Contributing](CONTRIBUTING.md) · [Conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md) · [Support](SUPPORT.md) · [MIT license](LICENSE)
