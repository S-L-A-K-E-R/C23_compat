/**
 * GNU MPFR as the exact reference, for `pnpm accuracy` and for `pnpm faults`:
 * builds scripts/mpfr-reference.c natively, runs a unit's accuracy.c for
 * WebAssembly with the overlay, and measures the error of every result.
 *
 * K   every function stays within the bound in unit.json "accuracy", and a
 *     function bounded by 0.5 ulp is correctly rounded on every case
 */
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import type { Overlay } from "./overlay.ts";
import { buildProgram } from "./probe.ts";
import { runProgram } from "./toolchain.ts";
import { STRICT } from "./unit-checks.ts";
import { PACKAGE_ROOT, type Unit } from "./units.ts";

/** The results of one function. */
export interface Tally {
  readonly unit: string;
  readonly name: string;
  readonly bound: number;
  cases: number;
  /** Results that are not the correctly rounded value. */
  incorrect: number;
  maxError: number;
  /** The case with the largest error, as accuracy.c printed it. */
  worst: string;
}

/** Builds the MPFR reference program in `work` with `compiler`, or says why it cannot. */
export function buildReference(
  compiler: string,
  work: string,
): { readonly reference: string } | { readonly problem: string } {
  const reference = join(work, "mpfr-reference");
  const build = spawnSync(
    compiler,
    [
      "-std=c17",
      "-O2",
      "-Wall",
      "-Wextra",
      "-Werror",
      join(PACKAGE_ROOT, "scripts", "mpfr-reference.c"),
      "-o",
      reference,
      "-lmpfr",
      "-lgmp",
    ],
    { encoding: "utf8" },
  );
  if (build.error !== undefined || build.status !== 0) {
    return {
      problem:
        `Cannot build the MPFR reference with "${compiler}": install a C compiler and MPFR 4.2 or later ` +
        `with its headers (Debian and Ubuntu: apt-get install libmpfr-dev; macOS: brew install mpfr).\n` +
        (build.error?.message ?? build.stderr),
    };
  }
  return { reference };
}

/** The MPFR version that `compiler` builds against, if it finds mpfr.h. */
export function mpfrVersion(compiler: string): string | undefined {
  return spawnSync(compiler, ["-E", "-dM", "-include", "mpfr.h", "-x", "c", "/dev/null"], {
    encoding: "utf8",
  }).stdout.match(/#define MPFR_VERSION_STRING "([^"]+)"/)?.[1];
}

/**
 * Runs the unit's accuracy.c with the overlay and has the reference measure
 * every case. `onCase` sees each case with its error in ulps, as a string.
 */
export async function measureUnit(
  unit: Unit,
  source: string,
  overlay: Overlay,
  reference: string,
  onCase?: (tally: Tally, line: string, error: string, correct: boolean) => void,
): Promise<{ readonly tallies: Tally[]; readonly problems: string[] }> {
  const problems: string[] = [];
  const tallies: Tally[] = [];
  const bounds = unit.accuracy ?? {};
  const program = await buildProgram(source, {
    standard: "c23",
    overlay,
    flags: STRICT,
    linkFlags: unit.testLinkFlags ?? [],
  });
  if (program.wasm === null || program.output.trim() !== "") {
    problems.push(`units/${unit.id}/accuracy.c does not build cleanly:\n${program.output}`);
    return { tallies, problems };
  }
  const run = await runProgram(program.wasm);
  if (run.exitCode !== 0) {
    problems.push(
      `units/${unit.id}/accuracy.c fails: exit ${String(run.exitCode)} ${run.trap ?? ""}\n${run.stderr}`,
    );
    return { tallies, problems };
  }
  const lines = run.stdout.split("\n").filter((line) => line !== "");
  const checked = spawnSync(reference, [], {
    input: `${lines.join("\n")}\n`,
    encoding: "utf8",
    maxBuffer: 256 * 1024 * 1024,
  });
  if (checked.status !== 0) {
    problems.push(`units/${unit.id}/accuracy.c: the MPFR reference stopped:\n${checked.stderr}`);
    return { tallies, problems };
  }
  const verdicts = checked.stdout.split("\n").filter((line) => line !== "");
  if (verdicts.length !== lines.length) {
    problems.push(
      `units/${unit.id}: ${String(lines.length)} cases but ${String(verdicts.length)} verdicts`,
    );
    return { tallies, problems };
  }
  const byName = new Map<string, Tally>();
  for (const [name, bound] of Object.entries(bounds)) {
    const tally = { unit: unit.id, name, bound, cases: 0, incorrect: 0, maxError: 0, worst: "" };
    byName.set(name, tally);
    tallies.push(tally);
  }
  const unknown = new Set<string>();
  lines.forEach((line, index) => {
    const name = line.split(" ")[0] ?? "";
    const tally = byName.get(name);
    if (tally === undefined) {
      unknown.add(name);
      return;
    }
    const [error = "inf", correct = "0"] = (verdicts[index] ?? "").split(" ");
    const value = error === "inf" ? Infinity : Number(error);
    tally.cases++;
    if (correct !== "1") tally.incorrect++;
    onCase?.(tally, line, error, correct === "1");
    if (tally.worst === "" || value > tally.maxError) {
      tally.maxError = value;
      tally.worst = line;
    }
  });
  for (const name of unknown)
    problems.push(
      `units/${unit.id}/accuracy.c checks ${name}, which unit.json "accuracy" does not list`,
    );
  return { tallies, problems };
}

export const shown = (error: number): string => (error === Infinity ? "∞" : String(error));

/** Within its bound, and correctly rounded everywhere if the bound is 0.5. */
export const passes = (tally: Tally): boolean =>
  tally.cases > 0 && tally.maxError <= tally.bound && (tally.bound > 0.5 || tally.incorrect === 0);

/** Why each function that does not pass fails. */
export function tallyProblems(tallies: readonly Tally[]): string[] {
  const problems: string[] = [];
  for (const tally of tallies) {
    if (passes(tally)) continue;
    const where = `units/${tally.unit}: ${tally.name}`;
    if (tally.cases === 0) problems.push(`${where} has no case in accuracy.c`);
    else if (tally.maxError <= tally.bound)
      problems.push(
        `${where} must be correctly rounded, but ${String(tally.incorrect)} of ${String(tally.cases)} results are not (${tally.worst})`,
      );
    else
      problems.push(
        `${where}: error ${shown(tally.maxError)} ulp exceeds the bound of ${String(tally.bound)} (${tally.worst})`,
      );
  }
  return problems;
}
