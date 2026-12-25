/**
 * glibc's checks of the standard headers (conform/): that each one declares
 * what the standard lists, with the right type and value, and no other name.
 * Its lists reach C11 and C17, so C23's own additions are not in them: they
 * show that the overlay leaves the rest of each header as it was. Whatever
 * already fails without the overlay is the C library's.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runProgram, type Tree } from "../scripts/toolchain.ts";
import { loadUnits } from "../scripts/units.ts";
import { ISOLATED, PYTHON, readTree } from "./files.ts";
import type { Report } from "./result.ts";
import type { Implementation } from "./toolchain.ts";

interface Part {
  readonly name: string;
  readonly text: string;
  readonly run: boolean;
}
interface Checks {
  readonly namespace: readonly string[];
  readonly tests: readonly { readonly optional: boolean; readonly parts: readonly Part[] }[];
}

const FLAGS = ["-std=c23", "-fno-builtin", "-D_ISOMAC"];
const HEADERS_PY = fileURLToPath(new URL("headers.py", import.meta.url));

/** The programs that do not compile. Together first, as most of them do. */
async function notCompiling(
  programs: readonly string[],
  compiles: (code: string) => Promise<boolean>,
): Promise<Set<string>> {
  if (programs.length === 0 || (await compiles(programs.join("\n")))) return new Set();
  if (programs.length === 1) return new Set(programs);
  const half = Math.ceil(programs.length / 2);
  const first = await notCompiling(programs.slice(0, half), compiles);
  const second = await notCompiling(programs.slice(half), compiles);
  return new Set([...first, ...second]);
}

/** What each header fails, by the name of the check, and how many it passes. */
async function check(
  conform: string,
  { clang, compileFlags, linkFlags, linkInputs, tree }: Implementation,
): Promise<Map<string, { passed: number; failed: Set<string> }>> {
  const work = mkdtempSync(join(tmpdir(), "c23-headers-"));
  try {
    const data: Tree = { data: readTree(join(conform, "data")) };
    const all = readdirSync(join(conform, "data"))
      .filter((name) => name.endsWith(".h-data"))
      .map((name) => name.slice(0, -"-data".length));
    mkdirSync(join(work, "data"));
    mkdirSync(join(work, "namespace"));
    const text = (value: Tree[string] | undefined): string =>
      typeof value === "string" ? value : new TextDecoder().decode(value as Uint8Array);
    const headers: string[] = [];
    for (const header of all) {
      const args = ["-E", "-DISO23", "-std=c99", "-xc", `data/${header}-data`, "-o", "out"];
      const listed = await clang([...compileFlags, ...args], { ...tree, ...data });
      const list = text(listed.files.out);
      writeFileSync(join(work, "data", header), list);
      // A header that is not C's has an empty list.
      if (list.split("\n").some((line) => /^(?!#)\S/.test(line))) headers.push(header);
    }
    const available: string[] = [];
    const result = new Map<string, { passed: number; failed: Set<string> }>();
    for (const header of headers) {
      const namespace = await clang(
        [...compileFlags, ...FLAGS, "-E", "-P", "-dD", "in.c", "-o", "out"],
        { ...tree, "in.c": `#include <${header}>\n` },
      );
      if (!namespace.ok) {
        result.set(header, { passed: 0, failed: new Set(["not available"]) });
        continue;
      }
      writeFileSync(join(work, "namespace", header), text(namespace.files.out));
      available.push(header);
    }
    const listed = spawnSync(PYTHON, [ISOLATED, HEADERS_PY, conform, work, ...available], {
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    });
    if (listed.status !== 0) throw new Error(`headers.py failed:\n${listed.stderr}`);
    const checks = JSON.parse(listed.stdout) as Record<string, Checks>;

    for (const [header, { namespace, tests }] of Object.entries(checks)) {
      const failed = new Set(namespace.map((name) => `declares ${name}`));
      let passed = failed.size === 0 ? 1 : 0;
      // As glibc's own scripts do, attributes are removed, since some change
      // the type that typeof sees.
      const flags = [...compileFlags, ...FLAGS, "-D__attribute__(x)="];
      const compiles = async (code: string): Promise<boolean> => {
        const files = { ...tree, "in.c": `#include <${header}>\n${code}` };
        return (await clang([...flags, "-w", "-fsyntax-only", "in.c"], files)).ok;
      };
      const runs = async (code: string): Promise<boolean> => {
        const built = await clang(
          [...flags, "-w", ...linkFlags, "in.c", ...linkInputs, "-o", "out.wasm"],
          { ...tree, "in.c": `#include <${header}>\n${code}` },
        );
        const program = built.files["out.wasm"];
        return program instanceof Uint8Array && (await runProgram(program)).exitCode === 0;
      };
      const together = tests
        .filter((test) => !test.optional)
        .flatMap((test) => test.parts.filter((part) => !part.run).map((part) => part.text));
      const wrong = await notCompiling(together, compiles);
      for (const { optional, parts } of tests) {
        for (const [index, part] of parts.entries()) {
          const works =
            optional || part.run
              ? await (part.run ? runs : compiles)(part.text)
              : !wrong.has(part.text);
          if (works) {
            passed++;
            continue;
          }
          // An optional name may be missing, but not be wrong.
          if (optional && index === 0) break;
          failed.add(part.name);
          if (!part.run) break; // the other parts need this one
        }
      }
      result.set(header, { passed, failed });
    }
    return result;
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

export async function testHeaders(
  glibc: string,
  implementation: Implementation,
  before: Implementation,
  report: Report,
): Promise<void> {
  const conform = join(glibc, "conform");
  const withOverlay = await check(conform, implementation);
  const without = await check(conform, before);
  const added = new Set(
    loadUnits()
      .flatMap((unit) => unit.identifiers)
      .map((name) => `declares ${name}`),
  );
  for (const [header, { passed, failed }] of withOverlay) {
    const already = without.get(header)?.failed;
    const differing = [...failed].filter((name) => !added.has(name));
    const ours = differing.filter((name) => already?.has(name) !== true);
    if (passed === 0 && ours.length === 0) {
      const detail = "the C library's header cannot be used, or has a name that hides the rest";
      report({ group: "headers", id: `glibc/conform/<${header}>`, status: "skipped", detail });
      continue;
    }
    report({
      group: "headers",
      id: `glibc/conform/<${header}>`,
      checks: passed,
      already: differing.length - ours.length,
      status: ours.length === 0 ? "passed" : "failed",
      ...(ours.length === 0 ? {} : { detail: ours.join("; ") }),
    });
  }
}
