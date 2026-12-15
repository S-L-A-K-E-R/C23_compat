/**
 * `pnpm crosscheck`: compares each unit with a second, independent
 * implementation of the same C23 functions.
 *
 * Every unit with a crosscheck.c is built twice from the same source: with
 * this module for WebAssembly (pinned toolchain, run under the IDE's WASI
 * host) and natively with the host's C compiler and C library (glibc on the
 * CI runner). Both runs must succeed and print exactly the same text. The
 * programs print only what C23 specifies, so a difference means one of the two
 * implementations is wrong for that input.
 *
 * Needs a native compiler that accepts -std=c23 (Clang 18 or later; set
 * KLISSON_NATIVE_CC to choose another). Exits with status 1 on any failure.
 */
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkCrossCheck, firstLine, nativeCompiler, nativeOutput } from "./native.ts";
import { buildOverlay } from "./overlay.ts";
import { loadUnits } from "./units.ts";

const failures: string[] = [];
const fail = (message: string): void => {
  failures.push(message);
  console.error(`FAIL ${message}`);
};

const compilerVersion = firstLine(nativeCompiler, ["--version"]);
if (compilerVersion === "") {
  console.error(
    `No native C compiler "${nativeCompiler}": install Clang or set KLISSON_NATIVE_CC.`,
  );
  process.exit(1);
}
const libcVersion = firstLine("getconf", ["GNU_LIBC_VERSION"]) || "unknown C library";
console.error(`Native reference: ${compilerVersion}, ${libcVersion}`);

const units = loadUnits();
const overlay = await buildOverlay(units);
const work = mkdtempSync(join(tmpdir(), "c23-crosscheck-"));
try {
  for (const unit of units) {
    if (unit.crossCheck === null) {
      console.error(`skip ${unit.id}: ${unit.crossCheckSkipped ?? ""}`);
      continue;
    }
    const native = nativeOutput(unit, unit.crossCheck, work);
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
} finally {
  rmSync(work, { recursive: true, force: true });
}

if (failures.length > 0) {
  console.error(`\n${String(failures.length)} cross-check(s) failed.`);
  process.exit(1);
}
console.error("All cross-checks passed.");
