/**
 * glibc's tests of the mathematical functions that C23 added. Its generator,
 * math/gen-libm-test.py, turns math/libm-test-<function>.inc and the values
 * that glibc computed with MPFR (auto-libm-test-out-<function>) into C.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Tree } from "../scripts/toolchain.ts";
import { ISOLATED, PORT_DIRECTORY, PYTHON, readFiles, readTree } from "./files.ts";
import { firstError, type Report } from "./result.ts";
import { run } from "./run.ts";
import type { Implementation } from "./toolchain.ts";

/** Named as glibc's test files. log1p is what C23 calls logp1 as well. */
const FUNCTIONS = [
  ..."acospi asinpi atanpi atan2pi cospi sinpi tanpi".split(" "),
  ..."exp10 exp10m1 exp2m1 log10p1 log2p1 log1p".split(" "),
  ..."compoundn pown powr rootn rsqrt".split(" "),
  ..."roundeven fromfp fromfpx ufromfp ufromfpx".split(" "),
  ..."fmaximum fminimum fmaximum_mag fminimum_mag".split(" "),
  ..."fmaximum_num fminimum_num fmaximum_mag_num fminimum_mag_num".split(" "),
  ..."nextup nextdown llogb canonicalize".split(" "),
  ..."iscanonical issignaling issubnormal iszero iseqsig".split(" "),
  ..."narrow-add narrow-sub narrow-mul narrow-div narrow-fma narrow-sqrt".split(" "),
];
const NAMES_IN_C23: Record<string, string> = { log1p: "logp1" };

type Type = "float" | "double" | "ldouble";
const TYPES: readonly (readonly [Type, Type?])[] = [["float"], ["double"], ["ldouble"]];
/** A narrowing function's result, then its arguments. */
const NARROWINGS: readonly (readonly [Type, Type?])[] = [
  ["float", "double"],
  ["float", "ldouble"],
  ["double", "ldouble"],
];
const TYPE_NAMES = { float: "float", double: "double", ldouble: "long double" };

/**
 * The largest error allowed, in units in the last place: none, which asks
 * more than C23 does, but for four functions of long double, which this
 * library computes to within one.
 */
const allowedErrors = (name: string, type: string): number =>
  type === "ldouble" && ["acospi", "asinpi", "atanpi", "atan2pi"].includes(name) ? 1 : 0;

function generate(glibc: string, args: string[], output: string): string {
  const script = join(glibc, "math", "gen-libm-test.py");
  const result = spawnSync(PYTHON, [ISOLATED, script, ...args], { encoding: "utf8" });
  if (result.status !== 0) {
    throw new Error(`gen-libm-test.py failed:\n${result.stderr || String(result.error)}`);
  }
  return readFileSync(output, "utf8");
}

export async function testMath(
  glibc: string,
  implementation: Implementation,
  report: Report,
): Promise<void> {
  const temporary = mkdtempSync(join(tmpdir(), "c23-independent-"));
  try {
    const harness = {
      ...readFiles(join(glibc, "math"), [
        ...["float", "double", "ldouble"].map((type) => `test-${type}.h`),
        "test-arg-double.h",
        "test-arg-ldouble.h",
        "test-math-scalar.h",
        "test-math-narrow.h",
        "test-math-exceptions.h",
        "libm-test-support.h",
        "libm-test-support.c",
        "libm-test-driver.c",
      ]),
      ...readFiles(join(glibc, "sysdeps", "generic"), [
        "math-tests.h",
        "math-tests-arch.h",
        "math-tests-snan.h",
        "math-tests-snan-cast.h",
        "math-tests-snan-payload.h",
        "math-tests-trap.h",
        "math-tests-trap-force.h",
        "tininess.h",
        "nan-high-order-bit.h",
      ]),
      ...readFiles(join(glibc, "include"), ["array_length.h"]),
    };
    const port = readTree(PORT_DIRECTORY);
    const flags = [
      ...implementation.compileFlags,
      ..."-std=gnu23 -D_GNU_SOURCE -O1 -w -I port -I glibc -include port/bits/floatn.h".split(" "),
    ];
    for (const name of FUNCTIONS) {
      const values = join(glibc, "math", `auto-libm-test-out-${name}`);
      const generated = join(temporary, `${name}.c`);
      const tests = generate(
        glibc,
        [
          ...["-c", join(glibc, "math", `libm-test-${name}.inc`)],
          ...["-a", existsSync(values) ? values : "/dev/null"],
          ...["-C", generated],
        ],
        generated,
      );
      const isNarrow = name.startsWith("narrow-");
      for (const [type, argument] of isNarrow ? NARROWINGS : TYPES) {
        const cName = NAMES_IN_C23[name] ?? name;
        const id = `glibc/math/${cName} (${TYPE_NAMES[type]}${argument === undefined ? "" : ` from ${TYPE_NAMES[argument]}`})`;
        const main = [
          `#include <test-${type}.h>`,
          argument === undefined ? "" : `#include <test-arg-${argument}.h>`,
          "#include <test-math-exceptions.h>",
          "#define TEST_ERRNO 0", // C23 lets an implementation leave errno alone
          `#include <test-math-${isNarrow ? "narrow" : "scalar"}.h>`,
          "#include <glibc-names.h>",
          '#include "tests.inc"',
        ].join("\n");
        const support = [
          `#include <test-${type}.h>`,
          "#include <math.h>",
          "#include <payload.h>",
          "#include <libm-test-support.c>",
        ].join("\n");
        const fixed: Tree = {
          ...implementation.tree,
          port,
          glibc: {
            ...harness,
            "libm-test-ulps.h": ulpsHeader(glibc, temporary, name, allowedErrors(name, type)),
          },
          "main.c": main,
          "support.c": support,
        };
        let checks = 0;
        let errors = 0;
        let detail = "";
        for (const part of parts(tests)) {
          const built = await implementation.clang(
            [
              ...flags,
              ...(cName === name ? [] : ["", "f", "l"].map((s) => `-D${name}${s}=${cName}${s}`)),
              ...implementation.linkFlags,
              ...["main.c", "support.c", ...implementation.linkInputs, "-o", "program.wasm"],
            ],
            { ...fixed, "tests.inc": part },
          );
          const program = built.files["program.wasm"];
          if (!(program instanceof Uint8Array)) {
            detail ||= firstError(built.output);
            continue;
          }
          const { status, output } = await run(program);
          const count = (pattern: RegExp): number => Number(pattern.exec(output)?.[1] ?? 0);
          checks += count(/(\d+) input tests/);
          errors += count(/(\d+) errors occurred/);
          if (status !== 0) detail ||= firstError(output) || `exit status ${String(status)}`;
        }
        report({
          group: "math",
          id,
          checks,
          status: detail === "" && checks > 0 ? "passed" : "failed",
          ...(detail === "" ? {} : { detail: `${String(errors)} errors: ${detail}` }),
        });
      }
    }
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
}

/**
 * A test's tables of values, in parts of at most about a thousand lines: the
 * time that Clang takes grows much faster than a table, up to minutes.
 */
function parts(tests: string): string[] {
  const lines = tests.split("\n");
  const isValue = (line: string): boolean => line.startsWith('    { "');
  const count = Math.ceil(lines.filter(isValue).length / 1000);
  return Array.from({ length: Math.max(count, 1) }, (_, part) => {
    let value = 0;
    return lines.filter((line) => !isValue(line) || value++ % count === part).join("\n");
  });
}

/** glibc's table of allowed errors, here for one function. */
function ulpsHeader(glibc: string, temporary: string, name: string, allowed: number): string {
  const table = join(temporary, "ulps");
  const header = join(temporary, "ulps.h");
  writeFileSync(
    table,
    `Function: "${name}":\n${["double", "float", "ldouble"].map((type) => `${type}: ${String(allowed)}\n`).join("")}\n`,
  );
  return generate(glibc, ["-u", table, "-H", header, "-a", "/dev/null"], header);
}
