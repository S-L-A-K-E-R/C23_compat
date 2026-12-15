/**
 * The checks that concern one unit, against a built overlay: `pnpm check`
 * runs them for every unit, and `pnpm faults` runs them for the unit whose
 * code holds a planted fault. Each returns its problems, one message each,
 * or an empty list. The letters are those of CONFORMANCE.md, "The checks":
 *
 * A, B test.c builds, with its static assertions on every type, and prints
 *      test.expected.txt (or the target's test.expected.<target>.txt) in each
 *      C23-or-later standard, with -Wall -Wextra -Werror -pedantic-errors
 * G    every fail-*.c is rejected, with the diagnostic its expect-error line gives
 * H    the -O2 assembly of every asm-*.c matches its expect-asm line
 * J    each function the unit replaces is redirected in C23 and later, never
 *      before, and the archive defines the replacement; every same-*.c prints
 *      the same output with and without the overlay
 * L    every inventory item the unit provides is provided with the overlay
 *
 * and one that concerns the overlay as a whole:
 *
 * I    a program that uses no addition, and a C17 program even if the overlay
 *      were applied to it by mistake, link to the same bytes with and without it
 */
import { INVENTORY } from "../inventory.ts";
import { STANDARDS, type Overlay } from "./overlay.ts";
import { buildProgram, runProbe } from "./probe.ts";
import { TARGET_FLAGS, TARGET_NAME, clang, runProgram } from "./toolchain.ts";
import { expectedOutput, type Unit } from "./units.ts";

/** Warnings are errors in every unit's own programs. */
export const STRICT = ["-Wall", "-Wextra", "-Werror"];

/** A, B: test.c in each standard that gets the overlay. */
export async function checkUnitTest(unit: Unit, overlay: Overlay): Promise<string[]> {
  const problems: string[] = [];
  const expected = expectedOutput(unit, TARGET_NAME);
  for (const standard of STANDARDS) {
    const build = await buildProgram(unit.test.source, {
      standard,
      overlay,
      flags: STRICT,
      linkFlags: unit.testLinkFlags ?? [],
    });
    if (build.program === null || build.output.trim() !== "") {
      problems.push(
        `units/${unit.id}/test.c (${standard}) does not build cleanly:\n${build.output}`,
      );
      continue;
    }
    const run = await runProgram(build.program);
    if (run.exitCode !== 0 || run.stdout !== expected) {
      problems.push(
        `units/${unit.id}/test.c (${standard}): exit ${String(run.exitCode)}${run.trap === null ? "" : ` (${run.trap})`}\n` +
          `--- expected\n${expected}--- printed\n${run.stdout}${run.stderr}`,
      );
    }
  }
  return problems;
}

/** G: each fail-*.c must not compile, and must fail with its expected diagnostic. */
export async function checkFailTests(unit: Unit, overlay: Overlay): Promise<string[]> {
  const problems: string[] = [];
  for (const [name, test] of unit.failTests) {
    const build = await buildProgram(test.source, { standard: "c23", overlay, flags: STRICT });
    if (build.compiled || !build.output.includes(test.expect)) {
      problems.push(
        `units/${unit.id}/${name} must fail with "${test.expect}", got:\n${build.output || "(no diagnostic)"}`,
      );
    }
  }
  return problems;
}

/** H: the -O2 assembly of each asm-*.c matches its expect-asm line. */
export async function checkAsmTests(unit: Unit, overlay: Overlay): Promise<string[]> {
  const problems: string[] = [];
  for (const [name, test] of unit.asmTests) {
    const result = await clang(
      [
        ...TARGET_FLAGS,
        "-std=c23",
        "-O2",
        "-S",
        ...overlay.manifest.compileFlags,
        "main.c",
        "-o",
        "main.s",
      ],
      { ...overlay.tree, "main.c": test.source },
    );
    const assembly = result.files["main.s"];
    const text = assembly instanceof Uint8Array ? Buffer.from(assembly).toString("utf8") : "";
    if (!result.ok || !test.expect.test(text)) {
      problems.push(
        `units/${unit.id}/${name}: the -O2 assembly does not match ${String(test.expect)}\n${result.output}`,
      );
    }
  }
  return problems;
}

/**
 * J: a unit that replaces C library functions (unit.json "replaces")
 * redirects each of them in C23 and later, and never before, and the archive
 * defines every replacement.
 */
export async function checkReplacements(unit: Unit, overlay: Overlay): Promise<string[]> {
  const problems: string[] = [];
  if (unit.replaces.length === 0) return problems;
  // _GNU_SOURCE: before C23, the C library declares some of the functions a
  // unit replaces, such as exp10, only for GNU programs.
  const includes = `#define _GNU_SOURCE\n${[...unit.extends.keys()]
    .map((header) => `#include <${header}>\n`)
    .join("")}`;
  const keep = unit.replaces
    .map(
      (name, index) => `static __typeof__(&${name}) volatile keep_${String(index)} = &${name};\n`,
    )
    .join("");
  const uses = `${includes}${keep}int main(void) {${unit.replaces
    .map((_, index) => ` (void)keep_${String(index)};`)
    .join("")} return 0; }\n`;
  const assembly = async (standard: string): Promise<string | null> => {
    const result = await clang(
      [
        ...TARGET_FLAGS,
        `-std=${standard}`,
        "-S",
        ...overlay.manifest.compileFlags,
        "main.c",
        "-o",
        "main.s",
      ],
      { ...overlay.tree, "main.c": uses },
    );
    const text = result.files["main.s"];
    return result.ok && text instanceof Uint8Array ? Buffer.from(text).toString("utf8") : null;
  };
  for (const standard of STANDARDS) {
    const text = await assembly(standard);
    for (const name of unit.replaces) {
      // The C library's own function must not appear at all: on WebAssembly
      // it would be declared (.functype), natively loaded or called.
      if (
        text === null ||
        !text.includes(`__klisson_c23_${name}`) ||
        new RegExp(`\\b${name}\\b`).test(text)
      )
        problems.push(
          `units/${unit.id}: ${name} is not redirected to __klisson_c23_${name} in ${standard}`,
        );
    }
  }
  const older = await assembly("c17");
  if (older === null || older.includes("__klisson_c23_"))
    problems.push(`units/${unit.id}: the replacements must not be used before C23`);
  const linked = await buildProgram(uses, { standard: "c23", overlay, flags: STRICT });
  if (linked.program === null)
    problems.push(`units/${unit.id}: the archive lacks a replacement:\n${linked.output}`);
  return problems;
}

/** J: what C17 already had prints the same with the overlay. */
export async function checkSameTests(unit: Unit, overlay: Overlay): Promise<string[]> {
  const problems: string[] = [];
  for (const [name, source] of unit.sameTests) {
    const outputs: string[] = [];
    for (const withOverlay of [false, true]) {
      const build = await buildProgram(source, {
        standard: "c23",
        ...(withOverlay ? { overlay } : {}),
        flags: STRICT,
        linkFlags: unit.testLinkFlags ?? [],
      });
      const run = build.program === null ? null : await runProgram(build.program);
      if (run === null || run.exitCode !== 0) {
        problems.push(
          `units/${unit.id}/${name} does not build and run cleanly:\n${build.output}${run?.stderr ?? ""}`,
        );
        break;
      }
      outputs.push(run.stdout);
    }
    if (outputs.length === 2 && outputs[0] !== outputs[1])
      problems.push(`units/${unit.id}/${name} prints differently with the overlay`);
  }
  return problems;
}

/** L: with the overlay, every inventory item the unit provides passes its probe. */
export async function checkProvided(unit: Unit, overlay: Overlay): Promise<string[]> {
  const problems: string[] = [];
  for (const item of INVENTORY.filter((candidate) => unit.provides.includes(candidate.id))) {
    const withOverlay = await runProbe(item, { standard: "c23", overlay });
    if (withOverlay.status !== "provided") {
      problems.push(
        `"${item.id}": units/${unit.id} does not provide it (${withOverlay.status}: ${withOverlay.detail})`,
      );
    }
  }
  return problems;
}

/**
 * I: unused additions cost nothing, and older standards see nothing, even if
 * the overlay were applied by mistake: a C17 program may use the new names
 * for its own functions.
 */
export async function checkNoSideEffects(overlay: Overlay): Promise<string[]> {
  const problems: string[] = [];
  const hello =
    '#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n#include <time.h>\nint main(void) { puts("hello"); return EXIT_SUCCESS; }\n';
  const plain = await buildProgram(hello, { standard: "c23", flags: STRICT });
  const overlaid = await buildProgram(hello, { standard: "c23", overlay, flags: STRICT });
  if (
    plain.program === null ||
    overlaid.program === null ||
    Buffer.compare(plain.program, overlaid.program) !== 0
  ) {
    problems.push(
      "a program that uses no addition must link to the same bytes with and without the overlay",
    );
  }
  const older =
    "#include <stdint.h>\n#include <stdlib.h>\n#include <string.h>\n#include <time.h>\n" +
    "static int memalignment(int x) { return x; }\nstatic int timespec_getres(int x) { return x; }\n" +
    "int main(void) { return memalignment(0) + timespec_getres(0); }\n";
  const c17 = await buildProgram(older, { standard: "c17", flags: STRICT });
  const c17Overlaid = await buildProgram(older, { standard: "c17", overlay, flags: STRICT });
  if (
    c17.program === null ||
    c17Overlaid.program === null ||
    Buffer.compare(c17.program, c17Overlaid.program) !== 0
  ) {
    problems.push(`the overlay must not change a C17 program:\n${c17Overlaid.output}`);
  }
  return problems;
}
