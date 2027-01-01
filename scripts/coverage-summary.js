// Test reporter that writes the test counts and code coverage as Markdown, for the GitHub job summary.
import path from "node:path"

const percent = value => `${value.toFixed(1)}%`

const row = (name, c, uncovered) =>
  `| ${name} | ${percent(c.coveredLinePercent)} | ${percent(c.coveredBranchPercent)} | ${percent(c.coveredFunctionPercent)} | ${uncovered} |\n`

export default async function* coverageSummary(source) {
  let totals
  let coverage

  for await (const { type, data } of source) {
    // Without a file this is the summary of the whole run
    if(type === "test:summary" && !data.file)
      totals = data.counts
    else if(type === "test:coverage")
      coverage = data.summary
  }

  yield "## Unit tests\n\n"
  if(totals)
    yield `${totals.passed} of ${totals.tests} tests passed.\n\n`

  if(!coverage) {
    yield "No coverage was collected.\n"
    return
  }

  yield "## Code coverage\n\n"
  yield "| File | Lines | Branches | Functions | Uncovered lines |\n| --- | ---: | ---: | ---: | --- |\n"
  for(const file of coverage.files) {
    const uncovered = file.lines.filter(line => line.count === 0).map(line => line.line)
    const name = path.relative(coverage.workingDirectory, file.path).replaceAll("\\", "/")
    yield row(name, file, uncovered.join(", ") || "-")
  }
  yield row("**Total**", coverage.totals, "")
}
