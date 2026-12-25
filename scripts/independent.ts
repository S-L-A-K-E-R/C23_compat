/**
 * `pnpm independent`: runs the C23 tests of other projects, glibc's for the
 * library and GCC's for the language (INDEPENDENT.md). They are downloaded at
 * fixed commits (independent/sources.ts), and need Git and Python 3.
 *
 *   pnpm independent                    every group of tests
 *   pnpm independent --group math       one group: math, library, headers or
 *                                       language (can be given several times)
 *   pnpm independent --record           writes the results and INDEPENDENT.md
 *   pnpm independent --toolchain <file> tests another compiler and library,
 *                                       which that module describes
 *                                       (independent/toolchain.ts); --record
 *                                       then writes them as Clover Notebook's
 *
 * Exits with status 1 if a test fails or passes other than independent/known.ts
 * says, or if a count differs from the recorded one.
 */
import { writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { download } from "../independent/download.ts";
import { testHeaders } from "../independent/headers.ts";
import { testLanguage } from "../independent/language.ts";
import { testLibrary } from "../independent/library.ts";
import { testMath } from "../independent/math.ts";
import {
  CLOVER_RECORD,
  PAGE,
  PINNED_RECORD,
  page,
  readRecord,
  summarize,
  surprises,
  writeRecord,
  type TestRecord,
} from "../independent/record.ts";
import { GROUPS, type Group, type Report, type Result } from "../independent/result.ts";
import { otherToolchain, pinnedToolchain, type Implementation } from "../independent/toolchain.ts";

const { values: options } = parseArgs({
  options: {
    group: { type: "string", multiple: true },
    record: { type: "boolean", default: false },
    toolchain: { type: "string" },
  },
});
const unknown = options.group?.find((name) => !(GROUPS as readonly string[]).includes(name));
if (unknown !== undefined) {
  console.error(`No group is named "${unknown}". The groups are ${GROUPS.join(", ")}.`);
  process.exit(1);
}
const groups = GROUPS.filter((group) => options.group?.includes(group) ?? true);

const other = options.toolchain;
const implement = (complete: boolean): Promise<Implementation> =>
  other === undefined ? pinnedToolchain(complete) : otherToolchain(other, complete);
const implementation = await implement(true);
console.log(`Testing ${implementation.name}`);

const run: Record<Group, (report: Report) => Promise<void>> = {
  math: (report) => testMath(download("glibc"), implementation, report),
  library: (report) => testLibrary(download("glibc"), implementation, report),
  headers: async (report) => {
    const before = await implement(false);
    await testHeaders(download("glibc"), implementation, before, report);
  },
  language: (report) => testLanguage(download("gcc"), implementation, report),
};

const path = other === undefined ? PINNED_RECORD : CLOVER_RECORD;
const recorded = readRecord(path);
const now: TestRecord = {
  name: implementation.name,
  date: new Date().toISOString().slice(0, 10),
  groups: {},
};
const measured: Partial<Record<Group, ReturnType<typeof summarize>>> = {};
for (const group of groups) {
  const results: Result[] = [];
  await run[group]((result) => {
    results.push(result);
    const { status, id, checks, detail } = result;
    const extra = [checks === undefined ? "" : `${String(checks)} checked`, detail ?? ""];
    console.log(`${status}  ${id}  ${extra.filter((text) => text !== "").join("  ")}`);
  });
  measured[group] = summarize(results);
}
const problems: string[] = [];
for (const group of groups) {
  const { passed = 0, failed = 0, skipped = 0, checks = 0 } = measured[group] ?? {};
  console.log(
    `${group}: ${String(passed)} passed, ${String(failed)} failed, ${String(skipped)} not run, ${String(checks)} values and conditions checked`,
  );
  const before = recorded?.groups[group];
  if (!options.record && before !== undefined) {
    for (const key of ["passed", "failed", "skipped", "checks", "already"] as const) {
      const value = measured[group]?.[key];
      if (value !== before[key])
        problems.push(`${group}: ${key} is ${String(value)}, recorded ${String(before[key])}`);
    }
  }
}
if (other === undefined) {
  const ran = (id: string): boolean => {
    if (id.startsWith("gcc/")) return groups.includes("language");
    return groups.includes(id.startsWith("glibc/conform/") ? "headers" : "library");
  };
  problems.push(...surprises({ ...now, groups: measured }, ran));
}
if (options.record) {
  writeRecord(path, { ...now, groups: { ...recorded?.groups, ...measured } });
  const pinned = readRecord(PINNED_RECORD);
  if (pinned !== null) writeFileSync(PAGE, page(pinned, readRecord(CLOVER_RECORD)));
}
for (const problem of problems) console.error(`PROBLEM  ${problem}`);
if (problems.length > 0) process.exit(1);
console.log("Every test passes or fails as recorded.");
