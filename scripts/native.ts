/**
 * The native C library as a second implementation, for `pnpm crosscheck`
 * and for `pnpm faults`: builds a unit's crosscheck.c natively, without the
 * overlay, and compares what it prints with the same program built with the
 * overlay for the target (toolchain.ts).
 *
 * C   crosscheck.c prints the same with the overlay as with the native C library
 *
 * A target whose machine has no such library, such as musl on Alpine Linux,
 * compares with outputs saved on one that has (`pnpm crosscheck
 * --save-native <dir>`): one file per unit, <dir>/<unit>.txt.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { STANDARDS, type Overlay } from "./overlay.ts";
import { buildProgram } from "./probe.ts";
import { runProgram } from "./toolchain.ts";
import type { Unit } from "./units.ts";

const STRICT = ["-pedantic-errors", "-Wall", "-Wextra", "-Werror"];

/** The native C compiler: $KLISSON_NATIVE_CC, or clang. */
export const nativeCompiler = process.env.KLISSON_NATIVE_CC ?? "clang";

/** The first line a command prints, or "" if it cannot run. */
export function firstLine(command: string, args: string[]): string {
  try {
    return execFileSync(command, args, { encoding: "utf8" }).split("\n")[0]?.trim() ?? "";
  } catch {
    return "";
  }
}

/** First line that differs, for a short failure message. */
function firstDifference(expected: string, actual: string): string {
  const a = expected.split("\n");
  const b = actual.split("\n");
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i] !== b[i])
      return `line ${String(i + 1)}:\n  native:  ${a[i] ?? "(none)"}\n  overlay: ${b[i] ?? "(none)"}`;
  }
  return "(no difference)";
}

/**
 * What the unit's crosscheck.c prints natively, built in `work`, or the
 * problem that stopped it.
 */
export function nativeOutput(
  unit: Unit,
  source: string,
  work: string,
): { readonly stdout: string } | { readonly problem: string } {
  const file = join(work, `${unit.id}.c`);
  const binary = join(work, unit.id);
  writeFileSync(file, source);
  const compile = spawnSync(
    nativeCompiler,
    ["-std=c23", ...STRICT, "-O2", file, "-o", binary, "-lm"],
    { encoding: "utf8" },
  );
  if (compile.status !== 0) {
    return { problem: `units/${unit.id}/crosscheck.c does not build natively:\n${compile.stderr}` };
  }
  // Same environment as the run with the overlay: no arguments, UTC time zone.
  // A large buffer: some units compare thousands of lines (Node's default is 1 MiB).
  const native = spawnSync(binary, [], {
    encoding: "utf8",
    env: { TZ: "UTC" },
    maxBuffer: 64 * 1024 * 1024,
  });
  if (native.status !== 0) {
    return {
      problem: `units/${unit.id}/crosscheck.c fails natively (exit ${String(native.status)}${native.error ? `, ${native.error.message}` : ""}):\n${native.stderr}`,
    };
  }
  return { stdout: native.stdout };
}

/** The file in which `pnpm crosscheck --save-native <dir>` keeps a unit's native output. */
export const savedOutputFile = (unit: Unit, dir: string): string => join(dir, `${unit.id}.txt`);

/** What the unit's crosscheck.c printed natively, as saved in `dir`, or the problem. */
export function savedNativeOutput(
  unit: Unit,
  dir: string,
): { readonly stdout: string } | { readonly problem: string } {
  const file = savedOutputFile(unit, dir);
  return existsSync(file)
    ? { stdout: readFileSync(file, "utf8") }
    : { problem: `units/${unit.id}/crosscheck.c: no saved native output ${file}` };
}

export interface CrossCheck {
  readonly problems: string[];
  /** For each standard whose output is identical: its number of lines. */
  readonly identical: { readonly standard: string; readonly lines: number }[];
}

/** C: in each standard, crosscheck.c with the overlay prints what it prints natively. */
export async function checkCrossCheck(
  unit: Unit,
  source: string,
  overlay: Overlay,
  native: string,
): Promise<CrossCheck> {
  const problems: string[] = [];
  const identical: { standard: string; lines: number }[] = [];
  for (const standard of STANDARDS) {
    const build = await buildProgram(source, {
      standard,
      overlay,
      flags: STRICT.slice(1),
      linkFlags: unit.testLinkFlags ?? [],
    });
    if (build.program === null || build.output.trim() !== "") {
      problems.push(
        `units/${unit.id}/crosscheck.c (${standard}) does not build with the overlay:\n${build.output}`,
      );
      continue;
    }
    const run = await runProgram(build.program);
    if (run.exitCode !== 0) {
      problems.push(
        `units/${unit.id}/crosscheck.c (${standard}) fails: exit ${String(run.exitCode)} ${run.trap ?? ""}\n${run.stderr}`,
      );
    } else if (run.stdout !== native) {
      problems.push(
        `units/${unit.id}/crosscheck.c (${standard}) differs from the native C library, ${firstDifference(native, run.stdout)}`,
      );
    } else {
      identical.push({ standard, lines: run.stdout.split("\n").length - 1 });
    }
  }
  return { problems, identical };
}
