/**
 * `pnpm accuracy`: compares the results of each unit's functions with GNU
 * MPFR, an independent implementation that rounds every result correctly.
 *
 * Every unit with an accuracy.c is built with the overlay for the target: for
 * WebAssembly with the pinned toolchain, run under the IDE's WASI host, or
 * natively against musl with C23_COMPAT_TARGET=native. The program prints one
 * line per case, "function arguments = result", in C's hexadecimal notation.
 * scripts/mpfr-reference.c, built natively against MPFR, computes the exact
 * value of each case and the error of the result in units in the last place
 * (ulps) of its type. Each function's largest error must stay within the bound
 * in the unit's unit.json "accuracy"; a bound of 0.5 ulp means correctly
 * rounded, so every result must then be the exact value rounded to nearest.
 * NaNs, infinities and signed zeros must match exactly (C23 Annex F).
 *
 * `pnpm accuracy --markdown` also prints the results as a Markdown table, and
 * `pnpm accuracy --verbose` every case that is outside its function's bound.
 * `pnpm accuracy <unit>...` checks only the units named. A run of every unit
 * also compares the totals with images/accuracy.json, which README.md shows as
 * a graph; `pnpm accuracy --record` writes that file.
 *
 * Needs a native C compiler (`clang`, or KLISSON_NATIVE_CC) and MPFR 4.2 or
 * later with its headers: `apt-get install libmpfr-dev` on Debian and Ubuntu,
 * `brew install mpfr` on macOS. MPFR is only a test tool: nothing of it is
 * built into the overlay. Exits with status 1 on any failure.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ACCURACY_FILE, type AccuracyTotals } from "./graphs.ts";
import {
  buildReference,
  measureUnit,
  mpfrVersion,
  passes,
  shown,
  tallyProblems,
  type Tally,
} from "./mpfr.ts";
import { firstLine, nativeCompiler } from "./native.ts";
import { buildOverlay } from "./overlay.ts";
import { LIBRARY, TARGET_NAME } from "./toolchain.ts";
import { loadUnits, unitsFor } from "./units.ts";

const verbose = process.argv.includes("--verbose");
const started = performance.now();

const failures: string[] = [];
const fail = (message: string): void => {
  failures.push(message);
  console.error(`FAIL ${message}`);
};

const selected = process.argv.slice(2).filter((argument) => !argument.startsWith("--"));
// The units that the target's C library needs (all of them for wasi-libc).
const needed = unitsFor(loadUnits(), LIBRARY).units;
const units = needed.filter(
  (unit) => unit.accuracyTest !== null && (selected.length === 0 || selected.includes(unit.id)),
);
for (const id of selected) {
  if (!units.some((unit) => unit.id === id)) {
    console.error(`No unit "${id}" with an accuracy.c.`);
    process.exit(1);
  }
}
if (units.length === 0) {
  console.error("No unit has an accuracy.c: nothing to check.");
  process.exit(0);
}

const work = mkdtempSync(join(tmpdir(), "c23-accuracy-"));
try {
  const built = buildReference(nativeCompiler, work);
  if ("problem" in built) {
    console.error(built.problem);
    process.exit(1);
  }
  console.error(
    `Target: ${TARGET_NAME} (${LIBRARY}). Reference: MPFR ${mpfrVersion(nativeCompiler) ?? "unknown"}, built with ${firstLine(nativeCompiler, ["--version"]) || "unknown"}`,
  );

  const overlay = await buildOverlay(needed);
  const tallies: Tally[] = [];
  for (const unit of units) {
    const measured = await measureUnit(
      unit,
      unit.accuracyTest ?? "",
      overlay,
      built.reference,
      (tally, line, error, correct) => {
        const value = error === "inf" ? Infinity : Number(error);
        if (verbose && (value > tally.bound || (tally.bound === 0.5 && !correct)))
          console.error(`  ${line}  (${error} ulp)`);
      },
    );
    for (const problem of measured.problems) fail(problem);
    tallies.push(...measured.tallies);
  }
  for (const problem of tallyProblems(tallies)) fail(problem);
  console.error(
    tallies
      .map(
        (tally) =>
          `${passes(tally) ? "ok" : "FAIL"} ${tally.name}: ${String(tally.cases)} cases, ` +
          `max error ${shown(tally.maxError)} ulp (bound ${String(tally.bound)}), ` +
          `${String(tally.cases - tally.incorrect)} correctly rounded`,
      )
      .join("\n"),
  );
  console.error(
    `${String(tallies.reduce((sum, tally) => sum + tally.cases, 0))} cases in ${String(units.length)} units, ` +
      `${((performance.now() - started) / 1000).toFixed(1)} s.`,
  );
  if (selected.length === 0 && LIBRARY === "wasi-libc") {
    const totals: AccuracyTotals = {
      cases: tallies.reduce((sum, tally) => sum + tally.cases, 0),
      correctlyRounded: tallies.reduce((sum, tally) => sum + tally.cases - tally.incorrect, 0),
      largestError: Math.ceil(Math.max(...tallies.map((tally) => tally.maxError)) * 100) / 100,
    };
    const recorded = `${JSON.stringify(totals, null, 2)}\n`;
    if (process.argv.includes("--record")) writeFileSync(ACCURACY_FILE, recorded);
    else if (readFileSync(ACCURACY_FILE, "utf8") !== recorded)
      fail("images/accuracy.json is out of date: run pnpm accuracy --record, then pnpm graphs.");
  }
  if (process.argv.includes("--markdown")) {
    console.log(
      [
        "| Function | Cases | Largest error (ulp) | Correctly rounded | Bound (ulp) |",
        "| --- | ---: | ---: | ---: | ---: |",
        ...tallies.map(
          (tally) =>
            `| \`${tally.name}\` | ${String(tally.cases)} | ${shown(tally.maxError)} | ` +
            `${(((tally.cases - tally.incorrect) / Math.max(tally.cases, 1)) * 100).toFixed(2)} % | ${String(tally.bound)} |`,
        ),
      ].join("\n"),
    );
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}

if (failures.length > 0) {
  console.error(`\n${String(failures.length)} accuracy check(s) failed.`);
  process.exit(1);
}
console.error("All accuracy checks passed.");
