/**
 * GCC's tests of the C23 language (gcc.dg/c23-*.c), which test the compiler
 * rather than the library. Each one says in comments how to use it: whether to
 * compile or run it, with which options, and on which lines an error must
 * come. A warning there is enough, since C only asks for a message. What a test
 * calls a warning is not compared, since C does not ask for it.
 */
import { join } from "node:path";
import { readTree } from "./files.ts";
import { firstError, type Report } from "./result.ts";
import { run } from "./run.ts";
import type { Implementation } from "./toolchain.ts";

/** Options with a meaning for Clang. The rest are GCC's own. */
const OPTION = /^-(std|pedantic|W|f|O|D)/;
/** Warnings that Clang names differently. */
const OTHER_OPTION = /^-W(no-)?(c11|c23)-c|^-ftrack|^-fdiag/;

/** The lines on which a test expects an error. */
function expectedErrors(lines: readonly string[]): number[] {
  const text = String.raw`"(?:[^"\\]|\\.)*"`;
  const comment = new RegExp(
    String.raw`dg-error\s+${text}(?:\s+(?:${text}|\{[^}]*\})(?:\s+\{[^}]*\}\s*)?(?:\s*(\.[-+]\d+|\d+))?)?`,
    "g",
  );
  return lines.flatMap((line, index) =>
    [...line.matchAll(comment)].map(([, place]) => {
      if (place === undefined) return index + 1;
      return place.startsWith(".") ? index + 1 + Number(place.slice(1)) : Number(place);
    }),
  );
}

/** Why a test does not apply to Clang and C23 on WebAssembly, if so. */
function notForThisTarget(source: string): string | null {
  // A target's feature, or the lack of one ("! inff").
  const needed =
    /dg-require-effective-target\s+"?(\w+)/.exec(source)?.[1] ??
    /\{\s*target\s*\{\s*!\s*(\w+)/.exec(source)?.[1];
  if (needed !== undefined) return `depends on the target: ${needed}`;
  if (/^[^\n]*\bC2[yY]\b/.test(source) || /\bN3(355|356|370)\b/.test(source))
    return "about C2y, the standard after C23";
  const option = /-f(dump-tree-\w+|zero-init-padding-bits|exec-charset=IBM\w+)/.exec(source)?.[0];
  if (option !== undefined) return `needs an option that only GCC has: ${option}`;
  const builtin = /__builtin_(has_attribute|clear_padding)/.exec(source)?.[0];
  if (builtin !== undefined) return `uses an extension that only GCC has: ${builtin}`;
  return null;
}

export async function testLanguage(
  gcc: string,
  implementation: Implementation,
  report: Report,
): Promise<void> {
  const files = readTree(join(gcc, "gcc", "testsuite", "gcc.dg"), (name) =>
    /^(c2x|c23|c11|c99)-.*\.[ch]$|^binary-constants-1\.c$/.test(name),
  );
  const tests = Object.keys(files).filter((name) => /^c23-.*\.c$/.test(name));
  for (const name of tests.sort()) {
    const id = `gcc/gcc.dg/${name}`;
    const source = files[name];
    if (typeof source !== "string") continue;
    const reason = notForThisTarget(source);
    if (reason !== null) {
      report({ group: "language", id, status: "skipped", detail: reason });
      continue;
    }
    const action = /dg-do\s+(\w+)/.exec(source)?.[1] ?? "compile";
    const options = [...source.matchAll(/dg-(?:additional-)?options\s+(?:"([^"]*)"|\{([^}]*)\})/g)]
      .flatMap((match) => (match[1] ?? match[2] ?? "").split(/\s+/))
      .filter((option) => OPTION.test(option) && !OTHER_OPTION.test(option));
    const mode =
      action === "run"
        ? [...implementation.linkFlags, "-o", "out"]
        : [action === "preprocess" ? "-E" : "-c", "-o", "out"];
    const lines = source.split("\n");
    const wanted = expectedErrors(lines);
    let built;
    try {
      built = await implementation.clang(
        [
          ...(options.some((option) => option.startsWith("-std")) ? [] : ["-std=gnu23"]),
          ...options,
          ...implementation.compileFlags,
          ...["-ferror-limit=0", "-Wno-unknown-warning-option", "-Qunused-arguments"],
          ...[...mode, name, ...(action === "run" ? implementation.linkInputs : [])],
        ],
        { ...implementation.tree, ...files },
      );
    } catch {
      report({ group: "language", id, status: "failed", detail: "the compiler crashes" });
      continue;
    }
    if (wanted.length > 0) {
      const place = new RegExp(
        `${name.replaceAll(".", "\\.")}:(\\d+):\\d+: (?:(?:fatal )?error|warning)`,
        "g",
      );
      const found = new Set([...built.output.matchAll(place)].map((match) => Number(match[1])));
      const missed = wanted.filter((line) => !found.has(line));
      report({
        group: "language",
        id,
        checks: wanted.length,
        status: missed.length === 0 ? "passed" : "failed",
        ...(missed.length === 0
          ? {}
          : {
              detail: `no message for the mistake on line ${missed.slice(0, 5).join(", ")}${missed.length > 5 ? "…" : ""}`,
            }),
      });
      continue;
    }
    const program = built.files.out;
    if (!built.ok) {
      report({ group: "language", id, status: "failed", detail: firstError(built.output) });
    } else if (action === "run" && program instanceof Uint8Array) {
      const { status } = await run(program);
      const passed = status === 0;
      report({
        group: "language",
        id,
        status: passed ? "passed" : "failed",
        ...(passed ? {} : { detail: `exit status ${String(status)}` }),
      });
    } else {
      report({ group: "language", id, status: "passed" });
    }
  }
}
