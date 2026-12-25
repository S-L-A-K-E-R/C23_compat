/**
 * The recorded results, `independent/results/*.json`, and the page that shows
 * them, INDEPENDENT.md. `pnpm test` checks that the two and known.ts agree.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { KNOWN, type Known } from "./known.ts";
import type { Group, Result } from "./result.ts";
import { SOURCES } from "./sources.ts";

export interface GroupRecord {
  readonly passed: number;
  readonly failed: number;
  readonly skipped: number;
  /** Values and conditions compared, where the tests count them. */
  readonly checks: number;
  /** Conditions that the C library fails on its own (headers only). */
  readonly already: number;
  /** Each test that did not pass, with its first message. */
  readonly notPassed: Record<string, string>;
}
export interface TestRecord {
  readonly name: string;
  readonly date: string;
  readonly groups: Readonly<Partial<Record<Group, GroupRecord>>>;
}

const file = (path: string): string => fileURLToPath(new URL(path, import.meta.url));
export const PINNED_RECORD = file("results/c23-compat.json");
export const CLOVER_RECORD = file("results/clover-notebook.json");
export const PAGE = file("../INDEPENDENT.md");

export const readRecord = (path: string): TestRecord | null =>
  existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as TestRecord) : null;

export function writeRecord(path: string, record: TestRecord): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(record, null, 2)}\n`);
}

export function summarize(results: readonly Result[]): GroupRecord {
  const count = (status: Result["status"]): number =>
    results.filter((result) => result.status === status).length;
  const total = (values: readonly (number | undefined)[]): number =>
    values.reduce<number>((sum, value) => sum + (value ?? 0), 0);
  return {
    passed: count("passed"),
    failed: count("failed"),
    skipped: count("skipped"),
    checks: total(results.map((result) => result.checks)),
    already: total(results.map((result) => result.already)),
    notPassed: Object.fromEntries(
      results
        .filter((result) => result.status !== "passed")
        .map(({ id, status, detail }) => [id, `${status}: ${detail ?? ""}`]),
    ),
  };
}

export const failures = (record: TestRecord): string[] =>
  Object.values(record.groups).flatMap((group) =>
    Object.entries(group.notPassed)
      .filter(([, detail]) => detail.startsWith("failed"))
      .map(([id]) => id),
  );

/** Tests that fail or pass other than known.ts says, in the groups that ran. */
export function surprises(record: TestRecord, ran: (id: string) => boolean): string[] {
  const failed = new Set(failures(record));
  const known = new Set(KNOWN.flatMap((entry) => entry.ids));
  return [
    ...[...failed]
      .filter((id) => !known.has(id))
      .map((id) => `fails, and known.ts does not say why: ${id}`),
    ...[...known]
      .filter((id) => ran(id) && !failed.has(id))
      .map((id) => `passes now, remove it from known.ts: ${id}`),
  ];
}

const number = (value: number): string => value.toLocaleString("en-US");

const GROUP_ROWS: Record<Group, { title: string; tests: string; unit: string }> = {
  math: {
    title: "Math functions",
    tests: "[glibc](https://sourceware.org/glibc/)",
    unit: "values compared, one test for each function and type",
  },
  library: {
    title: "The rest of the library",
    tests: "[glibc](https://sourceware.org/glibc/)",
    unit: "",
  },
  headers: {
    title: "What each header declares",
    tests: "[glibc](https://sourceware.org/glibc/)",
    unit: "names, types and values",
  },
  language: {
    title: "The C23 language",
    tests: "[GCC](https://gcc.gnu.org/)",
    unit: "",
  },
};

const ABOUT: Record<Known["about"], { title: string; text: string }> = {
  library: { title: "Gaps of the C library", text: "Not something that C23_compat can add." },
  compiler: {
    title: "Gaps of the compiler, Clang",
    text: "C23_compat adds to the library, not to the language, so it cannot change these.",
  },
  optional: { title: "Left out, as C23 allows", text: "" },
  test: { title: "About the test, not about C23", text: "" },
};

const cell = (group: GroupRecord | undefined): string => {
  if (group === undefined) return "not run";
  const { passed, failed } = group;
  return failed === 0
    ? `✅ all ${number(passed)} pass`
    : `${number(passed)} of ${number(passed + failed)} pass`;
};

const testName = (id: string): string => `\`${id.replace(/^gcc\/gcc\.dg\/|^glibc\//, "")}\``;

export function page(pinned: TestRecord, clover: TestRecord | null): string {
  const records = clover === null ? [pinned] : [pinned, clover];
  const skipped = Object.values(pinned.groups).flatMap((group) =>
    Object.entries(group.notPassed).filter(([, detail]) => detail.startsWith("skipped")),
  );
  const reasons = new Map<string, string[]>();
  for (const [id, detail] of skipped) {
    const reason = detail
      .replace("skipped: ", "")
      .replace(
        /^port.*no locale.*/,
        "every UTF-8 part passes, then it asks for a locale that wasi-libc does not have",
      )
      .replace(
        /^depends on the target: .*/,
        "depends on something that WebAssembly or this Clang does not have, such as `_Float32`",
      )
      .replace(
        /^(needs an option|uses an extension) that only GCC has.*/,
        "needs an option or a function that only GCC has",
      );
    reasons.set(reason, [...(reasons.get(reason) ?? []), id]);
  }
  const lines = [
    "# Independent tests",
    "",
    "<!-- Written by `pnpm independent --record`. Do not edit it by hand. -->",
    "",
    "Tests of C23 that we did not write. They come from the two projects whose C library and compiler most of Linux uses, and they know nothing about C23_compat, so they can find mistakes that our own tests have in common with our code.",
    "",
    "**No open source test suite covers all of C23.** These two cover the most: glibc's tests for the library, and GCC's for the language.",
    "",
    "## Results",
    "",
    `| What is tested | Tests by |${records.map((record) => ` ${record.name} |`).join("")}`,
    `| --- | --- |${records.map(() => " --- |").join("")}`,
    ...(Object.keys(GROUP_ROWS) as Group[]).map((group) => {
      const { title, tests, unit } = GROUP_ROWS[group];
      const checks = pinned.groups[group]?.checks ?? 0;
      const detail = unit === "" ? "" : `<br>${number(checks)} ${unit}`;
      return `| **${title}**${detail} | ${tests} |${records.map((record) => ` ${cell(record.groups[group])} |`).join("")}`;
    }),
    "",
    `Run on ${pinned.date}. In the math tests, every result must be the closest value that exists, which is more than C23 asks. Only \`acospi\`, \`asinpi\`, \`atanpi\` and \`atan2pi\` of \`long double\` may be the next one.`,
    "",
    `Of the headers, only what C23_compat changes counts. The C library on its own differs in ${number(pinned.groups.headers?.already ?? 0)} more places from what glibc's tests expect, such as names from POSIX in a header of C. glibc's lists end with C17, so they show that the older parts of each header stayed as they were.`,
    "",
    "## What does not pass, and why",
  ];
  for (const about of ["library", "compiler", "optional", "test"] as const) {
    const { title, text } = ABOUT[about];
    lines.push("", `### ${title}`, "");
    if (text !== "") lines.push(text, "");
    for (const entry of KNOWN.filter((known) => known.about === about)) {
      lines.push(`- ${entry.why} (${entry.ids.map(testName).join(", ")})`);
    }
  }
  if (clover !== null) {
    const here = new Set(failures(pinned));
    const there = new Set(failures(clover));
    lines.push("", `### Different in Clover Notebook`, "");
    const only = [...there].filter((id) => !here.has(id));
    const fixed = [...here].filter((id) => !there.has(id));
    if (fixed.length > 0) lines.push(`- Passes there: ${fixed.map(testName).join(", ")}`);
    if (only.length > 0) lines.push(`- Does not pass there: ${only.map(testName).join(", ")}`);
    if (only.length + fixed.length === 0) lines.push("Nothing: the same tests pass.");
  }
  lines.push(
    "",
    "### Not run",
    "",
    ...[...reasons].map(([reason, ids]) => `- ${String(ids.length)}: ${reason}.`),
    "",
    "## What they found",
    "",
    "On their first run, these tests found [seven mistakes in C23_compat](CONFORMANCE.md#found-by-independent-tests) that our own had missed, and two in [Clover Notebook](https://ide.clover-notebook.net), which uses C23_compat with a newer Clang. All of them are corrected, and our own tests now check them too.",
    "",
    "## Run them yourself",
    "",
    "```sh",
    "pnpm independent",
    "```",
    "",
    "It needs Git and Python 3, and takes about ten minutes. The tests are downloaded at a fixed version, and are not part of this repository, because their licences are not ours:",
    "",
    "| Project | Version | Licence |",
    "| --- | --- | --- |",
    ...Object.values(SOURCES).map(
      ({ name, page: address, repository, commit, licence }) =>
        `| [${name}](${address}) | [\`${commit.slice(0, 12)}\`](${repository}/tree/${commit}) | ${licence} |`,
    ),
    "",
    "[MAINTAINING.md](MAINTAINING.md#independent-tests) says how it works and how to move to a newer version.",
    "",
    "## Other test suites",
    "",
    "- [Clang's C23 tests](https://github.com/llvm/llvm-project/tree/main/clang/test/C/C23), one for each paper that changed C. They test Clang itself, and Clang's own releases already run them.",
    "- [Gnulib](https://www.gnu.org/software/gnulib/) tests many C23 functions, most of them with the same authors as glibc's.",
    "- [LLVM's C library](https://libc.llvm.org/) has tests in C++ for its own functions.",
    "- The suites that compiler makers buy, such as [SuperTest](https://solidsands.com/products/supertest), cover more of the standard, but are not open source.",
    "",
  );
  return lines.join("\n");
}
