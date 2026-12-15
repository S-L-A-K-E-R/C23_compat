/**
 * `pnpm crosscheck`: compares each unit with a second, independent
 * implementation of the same C23 functions.
 *
 * Every unit with a crosscheck.c is built twice from the same source: with
 * this module for the target (the pinned toolchain for WebAssembly, run under
 * the IDE's WASI host, or musl with C23_COMPAT_TARGET=native) and natively
 * with the host's C compiler and C library (glibc on the CI runner). Both runs
 * must succeed and print exactly the same text. The programs print only what
 * C23 specifies, so a difference means one of the two implementations is
 * wrong for that input.
 *
 *   pnpm crosscheck                       build both and compare
 *   pnpm crosscheck --save-native <dir>   only run the native programs, and
 *                                         save what they print, <dir>/<unit>.txt
 *   pnpm crosscheck --native-outputs <dir>
 *                                         compare with those saved outputs, on
 *                                         a machine without that C library
 *
 * Needs a native compiler that accepts -std=c23 (Clang 18 or later; set
 * KLISSON_NATIVE_CC to choose another), except with --native-outputs. Exits
 * with status 1 on any failure.
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  checkCrossCheck,
  firstLine,
  nativeCompiler,
  nativeOutput,
  savedNativeOutput,
  savedOutputFile,
} from "./native.ts";
import { buildOverlay } from "./overlay.ts";
import { LIBRARY, NATIVE, TARGET_NAME } from "./toolchain.ts";
import { loadUnits, unitsFor } from "./units.ts";

const failures: string[] = [];
const fail = (message: string): void => {
  failures.push(message);
  console.error(`FAIL ${message}`);
};

const args = process.argv.slice(2);
const folder = (name: string): string | null => {
  if (!args.includes(name)) return null;
  const value = args[args.indexOf(name) + 1];
  if (value === undefined || value.startsWith("--")) {
    console.error(`${name} takes a folder.`);
    process.exit(2);
  }
  return value;
};
const saveTo = folder("--save-native");
const savedFrom = folder("--native-outputs");
if (saveTo !== null && (savedFrom !== null || NATIVE)) {
  console.error(
    "--save-native runs only the native programs, with the host's C library: use it alone, without C23_COMPAT_TARGET.",
  );
  process.exit(2);
}

if (savedFrom === null) {
  const compilerVersion = firstLine(nativeCompiler, ["--version"]);
  if (compilerVersion === "") {
    console.error(
      `No native C compiler "${nativeCompiler}": install Clang or set KLISSON_NATIVE_CC.`,
    );
    process.exit(1);
  }
  const libcVersion = firstLine("getconf", ["GNU_LIBC_VERSION"]) || "unknown C library";
  console.error(`Native reference: ${compilerVersion}, ${libcVersion}`);
} else {
  console.error(`Native reference: the outputs saved in ${savedFrom}`);
}

// Each unit that the target's C library needs (all of them for wasi-libc).
const units = unitsFor(loadUnits(), LIBRARY).units;
const work = mkdtempSync(join(tmpdir(), "c23-crosscheck-"));
try {
  if (saveTo !== null) {
    mkdirSync(saveTo, { recursive: true });
    for (const unit of units) {
      if (unit.crossCheck === null) continue;
      const native = nativeOutput(unit, unit.crossCheck, work);
      if ("problem" in native) fail(native.problem);
      else writeFileSync(savedOutputFile(unit, saveTo), native.stdout);
    }
  } else {
    console.error(`Target: ${TARGET_NAME} (${LIBRARY})`);
    const overlay = await buildOverlay(units);
    for (const unit of units) {
      if (unit.crossCheck === null) {
        console.error(`skip ${unit.id}: ${unit.crossCheckSkipped ?? ""}`);
        continue;
      }
      const native =
        savedFrom === null
          ? nativeOutput(unit, unit.crossCheck, work)
          : savedNativeOutput(unit, savedFrom);
      if ("problem" in native) {
        fail(native.problem);
        continue;
      }
      const { problems, identical } = await checkCrossCheck(
        unit,
        unit.crossCheck,
        overlay,
        native.stdout,
      );
      for (const problem of problems) fail(problem);
      for (const { standard, lines } of identical)
        console.error(`ok ${unit.id} (${standard}): ${String(lines)} identical lines`);
    }
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}

if (failures.length > 0) {
  console.error(`\n${String(failures.length)} cross-check(s) failed.`);
  process.exit(1);
}
console.error(saveTo === null ? "All cross-checks passed." : `Native outputs saved in ${saveTo}.`);
