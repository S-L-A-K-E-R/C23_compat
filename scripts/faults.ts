/**
 * `pnpm faults`: plants each fault that the units list in their faults.json,
 * one at a time, and checks that the checks catch it (MAINTAINING.md, "Planted
 * faults"). A check that passes on code with a known mistake proves nothing:
 * this is how the checks themselves are tested.
 *
 * For each fault, the overlay is built again with the fault planted in its
 * unit, in memory, and that unit's checks run until one fails:
 *
 *   build   the overlay's archive does not compile
 *   A, B    the unit's test.c does not build (types, prototypes) or prints
 *           something else than test.expected.txt
 *   G, H    a fail-*.c compiles, or an asm-*.c's assembly changes
 *   J       a replaced function is no longer redirected, or a same-*.c
 *           prints differently with the overlay
 *   L       an inventory item the unit provides fails its probe
 *   I       a program that uses no addition, or a C17 program, changes
 *   E, D, F the unit's header text, the names its headers declare, or the
 *           include order of those headers (for a fault in a header only:
 *           a fault in src/ cannot change them)
 *   C       crosscheck.c prints differently from the native C library
 *   K       a function leaves its accuracy bound against GNU MPFR
 *
 * (the letters of CONFORMANCE.md, "The checks"). A fault must be caught,
 * unless its "missed" note says why no check can see it on this target; a
 * fault that is caught despite that note fails too, so that the note and
 * CONFORMANCE.md are updated.
 *
 * With C23_COMPAT_TARGET=native, the faults of the units that musl needs run
 * against musl (toolchain.ts, units.ts `unitsFor`).
 *
 *   pnpm faults                   every fault of every unit
 *   pnpm faults stdbit math-pi    the faults of the units named
 *   pnpm faults --shard 2/4       the second of four equal shares (CI)
 *   pnpm faults --all             every check on each fault, to list all
 *                                 that catch it
 *   pnpm faults --no-native       without C and K, where no native compiler
 *                                 or MPFR is installed
 *   pnpm faults --native-outputs <dir>
 *                                 C compares with the outputs that
 *                                 `pnpm crosscheck --save-native <dir>` wrote
 *
 * C and K need a native C compiler (`clang`, or KLISSON_NATIVE_CC) and MPFR,
 * as `pnpm crosscheck` and `pnpm accuracy` do. Exits with status 1 if a fault
 * is caught or missed other than as recorded.
 */
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { measureUnit, tallyProblems, buildReference } from "./mpfr.ts";
import { checkHeaderText, checkIncludeOrder, checkNames } from "./names.ts";
import {
  checkCrossCheck,
  firstLine,
  nativeCompiler,
  nativeOutput,
  savedNativeOutput,
} from "./native.ts";
import { STANDARDS, buildOverlay, type ObjectCache, type Overlay } from "./overlay.ts";
import { loadFaults, missedOn, plantFault, type Fault } from "./plant.ts";
import { LIBRARY, TARGET_NAME } from "./toolchain.ts";
import {
  checkAsmTests,
  checkFailTests,
  checkNoSideEffects,
  checkProvided,
  checkReplacements,
  checkSameTests,
  checkUnitTest,
} from "./unit-checks.ts";
import { loadUnits, unitsFor, type Unit } from "./units.ts";

const started = performance.now();
const args = process.argv.slice(2);
const flag = (name: string): boolean => args.includes(name);
const all = flag("--all");
const native = !flag("--no-native");
const shardArgument = args[args.indexOf("--shard") + 1];
const shard = args.includes("--shard") ? /^(\d+)\/(\d+)$/.exec(shardArgument ?? "") : null;
if (
  args.includes("--shard") &&
  (shard === null || Number(shard[1]) < 1 || Number(shard[1]) > Number(shard[2]))
) {
  console.error("--shard takes <i>/<n>, with 1 <= i <= n, such as --shard 2/4.");
  process.exit(2);
}
const outputsArgument = args[args.indexOf("--native-outputs") + 1];
const savedOutputs = args.includes("--native-outputs") ? (outputsArgument ?? "") : null;
if (savedOutputs === "" || savedOutputs?.startsWith("--") === true) {
  console.error("--native-outputs takes the folder that `pnpm crosscheck --save-native` wrote.");
  process.exit(2);
}
const named = args.filter(
  (argument, index) =>
    !argument.startsWith("--") && !["--shard", "--native-outputs"].includes(args[index - 1] ?? ""),
);

// The units that this target's C library needs: on musl, not those whose
// items musl already has.
const allUnits = loadUnits();
const selection = unitsFor(allUnits, LIBRARY);
const units = selection.units;
for (const id of named) {
  if (!allUnits.some((unit) => unit.id === id)) {
    console.error(`No unit "${id}".`);
    process.exit(2);
  }
  if (!units.some((unit) => unit.id === id)) {
    console.error(`${LIBRARY} does not need unit "${id}": it has what the unit adds.`);
    process.exit(2);
  }
}
const listed = units
  .filter((unit) => named.length === 0 || named.includes(unit.id))
  .flatMap((unit) => loadFaults(unit).map((fault) => ({ unit, fault })));
// Every n-th fault, so that each shard gets faults of every kind of unit.
const mine =
  shard === null
    ? listed
    : listed.filter((_, index) => index % Number(shard[2]) === Number(shard[1]) - 1);

const work = mkdtempSync(join(tmpdir(), "c23-faults-"));
let reference: string | null = null;
if (native) {
  const compiler = firstLine(nativeCompiler, ["--version"]);
  const built = compiler === "" ? null : buildReference(nativeCompiler, work);
  if (built === null || "problem" in built) {
    console.error(
      `${built === null ? `No native C compiler "${nativeCompiler}".` : built.problem}\n` +
        "C and K need a native C compiler and MPFR, as `pnpm crosscheck` and `pnpm accuracy` do; " +
        "`pnpm faults --no-native` runs the other checks only.",
    );
    rmSync(work, { recursive: true, force: true });
    process.exit(2);
  }
  reference = built.reference;
  console.error(
    `Target: ${TARGET_NAME} (${LIBRARY}). Native reference: ${compiler}` +
      (savedOutputs === null ? "" : `, crosscheck outputs from ${savedOutputs}`),
  );
}

/** What each unit's crosscheck.c prints natively: faults do not change it. */
const nativeOutputs = new Map<string, { stdout: string } | { problem: string }>();

interface Check {
  /** The letter of CONFORMANCE.md, "The checks". */
  readonly name: string;
  /**
   * Set for the checks that read only the headers the unit adds or extends:
   * a fault in src/, which only the archive's objects see, cannot change them.
   */
  readonly headersOnly?: true;
  /** The problems found, for the planted unit, with every unit as built with the fault. */
  readonly run: (unit: Unit, overlay: Overlay, faulty: readonly Unit[]) => Promise<string[]>;
}
const headersOf = (unit: Unit): Set<string> =>
  new Set([...unit.headers.keys(), ...unit.extends.keys()]);
const CHECKS: readonly Check[] = [
  {
    name: "A/B",
    run: async (unit, overlay) => {
      const problems = await checkUnitTest(unit, overlay);
      // A: test.c holds the static assertions on prototypes and types.
      return problems.map((problem) =>
        problem.includes("does not build cleanly") ? `A ${problem}` : `B ${problem}`,
      );
    },
  },
  { name: "G", run: checkFailTests },
  { name: "H", run: checkAsmTests },
  {
    name: "J",
    run: async (unit, overlay) => [
      ...(await checkReplacements(unit, overlay)),
      ...(await checkSameTests(unit, overlay)),
    ],
  },
  { name: "L", run: checkProvided },
  { name: "I", run: async (_unit, overlay) => checkNoSideEffects(overlay) },
  {
    name: "E",
    headersOnly: true,
    run: async (unit, _overlay, faulty) => checkHeaderText(faulty, "c23", new Set([unit.id])),
  },
  {
    name: "D",
    headersOnly: true,
    run: async (unit, overlay, faulty) => checkNames(faulty, overlay, STANDARDS, headersOf(unit)),
  },
  {
    name: "F",
    headersOnly: true,
    run: async (unit, overlay, faulty) =>
      (await checkIncludeOrder(faulty, overlay, STANDARDS, headersOf(unit))).problems,
  },
  {
    name: "C",
    run: async (unit, overlay) => {
      if (!native || unit.crossCheck === null) return [];
      let output = nativeOutputs.get(unit.id);
      if (output === undefined) {
        output =
          savedOutputs === null
            ? nativeOutput(unit, unit.crossCheck, work)
            : savedNativeOutput(unit, savedOutputs);
        nativeOutputs.set(unit.id, output);
      }
      if ("problem" in output) return [output.problem];
      return (await checkCrossCheck(unit, unit.crossCheck, overlay, output.stdout)).problems;
    },
  },
  {
    name: "K",
    run: async (unit, overlay) => {
      if (reference === null || unit.accuracyTest === null) return [];
      const measured = await measureUnit(unit, unit.accuracyTest, overlay, reference);
      return [...measured.problems, ...tallyProblems(measured.tallies)];
    },
  },
];

/** The letters of the checks that catch the fault: up to the first one, or all with --all. */
async function catches(unit: Unit, fault: Fault, cache: ObjectCache): Promise<string[]> {
  const planted = plantFault(unit, fault);
  const faulty = units.map((other) => (other.id === unit.id ? planted : other));
  // The other units' objects come from the cache: only what the fault touches is compiled again.
  let overlay: Overlay;
  try {
    overlay = await buildOverlay(faulty, { cache });
  } catch {
    return ["build"];
  }
  const found = new Set<string>();
  for (const check of CHECKS) {
    if (check.headersOnly === true && fault.file.startsWith("src/")) continue;
    const problems = await check.run(planted, overlay, faulty);
    if (problems.length === 0) continue;
    if (check.name === "A/B") for (const problem of problems) found.add(problem.slice(0, 1));
    else found.add(check.name);
    if (!all) break;
  }
  return [...found];
}

const failures: string[] = [];
let caught = 0;
let missedAsRecorded = 0;
let unseen = 0;
const cache: ObjectCache = new Map();
try {
  // A first build fills the cache with every unit's objects.
  await buildOverlay(units, { cache });
  for (const { unit, fault } of mine) {
    const start = performance.now();
    const by = await catches(unit, fault, cache);
    const label = `${unit.id}: ${fault.fault}`;
    const time = `${((performance.now() - start) / 1000).toFixed(0)} s`;
    const missed = missedOn(fault, TARGET_NAME);
    if (by.length > 0 && missed === undefined) {
      caught++;
      console.error(`caught  ${label} (${by.join(", ")}; ${time})`);
    } else if (by.length === 0 && missed !== undefined) {
      missedAsRecorded++;
      console.error(`missed  ${label} (${time}), as recorded: ${missed}`);
    } else if (by.length > 0) {
      failures.push(label);
      console.error(
        `FAIL    ${label} (${time}): caught (${by.join(", ")}), but faults.json says no check sees it on ${TARGET_NAME}. ` +
          `Remove its "missed" note for this target and update CONFORMANCE.md.`,
      );
    } else if (!native) {
      unseen++;
      console.error(`unseen  ${label} (${time}): no check caught it here, and C and K did not run`);
    } else {
      failures.push(label);
      console.error(
        `FAIL    ${label} (${time}): no check catches it on ${TARGET_NAME}. Add a test that does, or say in its ` +
          `"missed" note why no program can observe it.`,
      );
    }
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}

const share = shard === null ? "" : ` (shard ${String(shard[1])} of ${String(shard[2])})`;
console.error(
  `Faults${share}: ${String(mine.length)} planted in ${String(new Set(mine.map(({ unit }) => unit.id)).size)} units, ` +
    `${String(caught)} caught, ${String(missedAsRecorded)} missed as recorded` +
    `${native ? "" : `, ${String(unseen)} unseen without C and K`}. ` +
    `${((performance.now() - started) / 1000).toFixed(0)} s.`,
);
if (failures.length > 0) {
  console.error(`\n${String(failures.length)} fault(s) not as recorded.`);
  process.exit(1);
}
console.error("Every fault is caught, or missed as recorded.");
