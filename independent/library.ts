/** glibc's test programs for the functions and macros that C23 added. */
import { join } from "node:path";
import type { Tree } from "../scripts/toolchain.ts";
import { PORT_DIRECTORY, readFiles, readTree } from "./files.ts";
import { firstError, type Report } from "./result.ts";
import { run } from "./run.ts";
import type { Implementation } from "./toolchain.ts";

const each = (directory: string, names: string): string[] =>
  names.split(" ").map((name) => `${directory}/${name}.c`);

const TESTS = [
  ...each(
    "stdlib",
    "tst-stdc_bit_ceil tst-stdc_bit_floor tst-stdc_bit_width tst-stdc_count_ones tst-stdc_count_zeros tst-stdc_first_leading_one tst-stdc_first_leading_zero tst-stdc_first_trailing_one tst-stdc_first_trailing_zero tst-stdc_has_single_bit tst-stdc_leading_ones tst-stdc_leading_zeros tst-stdc_trailing_ones tst-stdc_trailing_zeros tst-stdbit-Wconversion tst-stdbit-builtins",
  ),
  ...each("stdlib", "tst-memalignment tst-strfrom tst-strfrom-locale tst-strtol-binary-c23"),
  ...each("stdio-common", "tst-printf-binary tst-printf-intn tst-scanf-binary-c23 tst-scanf-intn"),
  ...each(
    "wcsmbs",
    "test-char-types test-mbrtoc8 test-c8rtomb tst-wcstol-binary-c23 tst-wprintf-binary tst-wprintf-intn tst-wscanf-binary-c23 tst-wscanf-intn",
  ),
  ...each("time", "tst-gmtime tst-timespec_get tst-timespec_getres"),
  ...each(
    "math",
    "test-femode test-fesetexcept test-fetestexceptflag test-iseqsig-excess-precision test-iszero-excess-precision test-narrow-macros test-tgmath test-tgmath2 test-tgmath-int test-tgmath-ret tst-definitions tst-CMPLX tst-CMPLX2 test-nan-const test-nan-payload test-flt-eval-method",
  ),
];

/** Flags that a test needs, as in glibc's own Makefiles. */
const FLAGS: Record<string, readonly string[]> = {
  "stdlib/tst-stdbit-Wconversion.c": ["-Wconversion", "-Werror"],
  "math/test-tgmath2.c": ["-O0", "-fno-builtin"],
};

/** glibc's exit status for "this test cannot run here". */
const UNSUPPORTED = 77;

export async function testLibrary(
  glibc: string,
  implementation: Implementation,
  report: Report,
): Promise<void> {
  const directories = ["stdlib", "stdio-common", "wcsmbs", "time", "math"];
  const files: Tree = {
    ...Object.fromEntries(
      directories.map((directory) => [
        directory,
        // The headers beside the tests are glibc's own library: only the
        // tests' are wanted.
        readTests(join(glibc, directory)),
      ]),
    ),
    support: readFiles(join(glibc, "support"), ["check.h"]),
    harness: {
      ...readFiles(join(glibc, "include"), ["array_length.h", "libc-diag.h"]),
      ...readFiles(join(glibc, "sysdeps", "generic"), [
        "math-tests.h",
        "math-tests-arch.h",
        "math-tests-snan.h",
        "math-tests-snan-cast.h",
        "math-tests-snan-payload.h",
        "math-tests-trap.h",
        "math-tests-trap-force.h",
      ]),
    },
    port: readTree(PORT_DIRECTORY),
    "test-skeleton.c": "#include <support/test-driver.c>\n",
  };
  for (const test of TESTS) {
    const id = `glibc/${test}`;
    const directory = test.split("/")[0] ?? "";
    const built = await implementation.clang(
      [
        ...implementation.compileFlags,
        ...["-std=gnu23", "-D_GNU_SOURCE", '-DOBJPFX="/data/"', "-O1"],
        ...(FLAGS[test] ?? ["-w"]),
        ...["port", ".", directory, "stdlib", "stdio-common", "harness"].flatMap((d) => ["-I", d]),
        ...["-include", "port/bits/floatn.h"],
        ...implementation.linkFlags,
        ...[test, "port/support/check.c", ...implementation.linkInputs, "-o", "program.wasm"],
      ],
      { ...implementation.tree, ...files },
    );
    const program = built.files["program.wasm"];
    if (!(program instanceof Uint8Array)) {
      report({ group: "library", id, status: "failed", detail: firstError(built.output) });
      continue;
    }
    const { status, output } = await run(program);
    report({
      group: "library",
      id,
      status: status === 0 ? "passed" : status === UNSUPPORTED ? "skipped" : "failed",
      ...(status === 0 ? {} : { detail: firstError(output) || `exit status ${String(status)}` }),
    });
  }
}

/** The tests of a directory. The compiler's file system has no "..". */
function readTests(directory: string): Tree {
  const tree = readTree(directory, (name) => /^(tst|test)-.*\.[ch]$/.test(name));
  for (const [name, text] of Object.entries(tree)) {
    if (typeof text === "string") tree[name] = text.replaceAll('#include "../', '#include "');
  }
  return tree;
}
