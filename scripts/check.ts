/**
 * `pnpm check`: verifies the module against the pinned toolchain, or with
 * C23_COMPAT_TARGET=native against the machine's compiler and musl
 * (toolchain.ts), with the units that musl needs (units.ts, `unitsFor`).
 *
 * 1. Every unit is well formed and provides only inventory items.
 * 2. The overlay builds, twice, to the same bytes.
 * 3. Without the overlay, every inventory probe gives its recorded `upstream`
 *    status (or its `musl` status, on musl). A change means the C library
 *    moved: the message says what to do.
 * 4. With the overlay, every item a unit provides passes, and nothing else changes.
 *    A unit defines a header's version macro (__STDC_VERSION_MATH_H__) only
 *    when every other item of that header that C23 requires is provided.
 * 5. Every unit's test.c prints test.expected.txt in each C23-or-later standard,
 *    with -Wall -Wextra -Werror -pedantic-errors, every fail-*.c is rejected,
 *    and the -O2 assembly of every asm-*.c matches its expect-asm line.
 * 6. A program that uses none of it links to the same bytes with and without the overlay.
 * 7. A C17 program is unaffected even if the overlay is applied to it.
 * 8. Each header the overlay adds or extends declares exactly the identifiers
 *    its units list, plus reserved ones, and nothing before C23 (names.ts).
 * 9. The overlay's header text uses no identifier a program may define as a macro.
 * 10. Those headers can be included in any order and more than once, with every
 *    other standard header.
 * 11. A unit that replaces C library functions (unit.json "replaces") redirects
 *    each of them in C23 and later, and never before, and the archive defines
 *    every replacement.
 * 12. Each unit's same-*.c programs, which use only what C17 had, print the
 *    same output with and without the overlay: a unit that replaces functions
 *    or changes the C library's own macros changes nothing else.
 *
 * Steps 5 to 7, 11 and 12 are in unit-checks.ts, and steps 8 to 10 in
 * names.ts: `pnpm faults` runs the same checks on each planted fault.
 *
 * `pnpm check --markdown` also prints the inventory as a Markdown table.
 * Exits with status 1 on any failure.
 */
import {
  INVENTORY,
  isOptional,
  isVersionMacro,
  requiredGaps,
  statusWith,
  type InventoryItem,
  type Status,
} from "../inventory.ts";
import { markdownText } from "./markdown.ts";
import { checkHeaderText, checkIncludeOrder, checkNames } from "./names.ts";
import { STANDARDS, buildOverlay, type Overlay } from "./overlay.ts";
import { runProbe } from "./probe.ts";
import {
  checkAsmTests,
  checkFailTests,
  checkNoSideEffects,
  checkReplacements,
  checkSameTests,
  checkUnitTest,
} from "./unit-checks.ts";
import { LIBRARY, NATIVE, TARGET_NAME } from "./toolchain.ts";
import { loadUnits, unitsFor, type Unit } from "./units.ts";

const failures: string[] = [];
const fail = (message: string): void => {
  failures.push(message);
  console.error(`FAIL ${message}`);
};
const started = performance.now();

if (NATIVE && process.argv.includes("--markdown")) {
  console.error(
    "INVENTORY.md describes the pinned toolchain: run --markdown without C23_COMPAT_TARGET.",
  );
  process.exit(2);
}

// 1. Units and inventory agree.
const allUnits = loadUnits();
const items = new Map(INVENTORY.map((item) => [item.id, item]));
if (items.size !== INVENTORY.length) fail("inventory.ts has duplicate item IDs");
const selection = unitsFor(allUnits, LIBRARY);
for (const problem of selection.problems) fail(problem);
for (const { unit, has } of selection.skipped)
  console.error(`skip ${unit.id}: ${LIBRARY} has ${has.map((id) => `"${id}"`).join(", ")}`);
for (const { unit, lacks } of selection.early)
  console.error(`skip ${unit.id}: ${LIBRARY} lacks ${lacks.map((id) => `"${id}"`).join(", ")}`);
const units = selection.units;
const providers = new Map<string, Unit>();
for (const unit of allUnits) {
  for (const id of unit.provides) {
    if (!items.has(id))
      fail(`units/${unit.id}/unit.json provides "${id}", which is not in inventory.ts`);
    const other = providers.get(id);
    if (other !== undefined) fail(`"${id}" is provided by both ${other.id} and ${unit.id}`);
    providers.set(id, unit);
  }
}
// A unit that this C library does not need, or can't have, provides nothing here.
for (const { unit } of [...selection.skipped, ...selection.early])
  for (const id of unit.provides) providers.delete(id);

// 2. The overlay builds reproducibly.
const overlay: Overlay = await buildOverlay(units);
const again = await buildOverlay(units);
if (JSON.stringify(again.manifest.files) !== JSON.stringify(overlay.manifest.files)) {
  fail("two builds of the overlay differ: the build is not reproducible");
}
console.error(
  `Overlay: ${String(overlay.files.size)} files, ${overlay.manifest.clang}, ${overlay.manifest.toolchain}, target ${TARGET_NAME} (${LIBRARY})`,
);

// 3 and 4. Inventory probes without and with the overlay.
interface Row {
  readonly item: InventoryItem;
  readonly upstream: Status;
  readonly overlay: Status;
  readonly unit: Unit | undefined;
}
const rows: Row[] = [];
// The recorded status: `upstream` for wasi-libc, `musl` (or else `upstream`) for musl.
const field = LIBRARY === "wasi-libc" ? "upstream" : LIBRARY;
for (const item of INVENTORY) {
  const unit = providers.get(item.id);
  const upstream = await runProbe(item, { standard: "c23" });
  const recorded = statusWith(item, LIBRARY);
  if (unit !== undefined && upstream.status === "provided") {
    fail(
      LIBRARY === "wasi-libc"
        ? `"${item.id}": the C library now provides it, so units/${unit.id} must not. Remove it from the unit ` +
            `(delete the unit if it provides nothing else) and set upstream to "provided" in inventory.ts. See MAINTAINING.md.`
        : `"${item.id}": ${LIBRARY} now provides it, so units/${unit.id} must not be used with ${LIBRARY}. ` +
            `Record ${field}: { status: "provided" } in inventory.ts. See MAINTAINING.md, "Other C libraries".`,
    );
  } else if (upstream.status !== recorded) {
    fail(
      `inventory.ts "${item.id}": expected ${field} "${recorded}", found "${upstream.status}" ` +
        `(${upstream.detail}). Record the new status in inventory.ts.`,
    );
  }
  const withOverlay = await runProbe(item, { standard: "c23", overlay });
  const expected: Status = unit === undefined ? upstream.status : "provided";
  if (withOverlay.status !== expected) {
    fail(
      unit === undefined
        ? `"${item.id}": the overlay changed it from "${upstream.status}" to "${withOverlay.status}" (${withOverlay.detail})`
        : `"${item.id}": units/${unit.id} does not provide it (${withOverlay.status}: ${withOverlay.detail})`,
    );
  }
  rows.push({ item, upstream: upstream.status, overlay: withOverlay.status, unit });
}
// A header's version macro tells a program that the header has everything
// C23 requires: a unit may define it only when nothing required is missing.
const providedWithOverlay = new Set(
  rows.filter((row) => row.overlay === "provided").map((row) => row.item.id),
);
for (const { item, unit } of rows) {
  if (unit === undefined || !isVersionMacro(item)) continue;
  const gaps = requiredGaps(INVENTORY, item.header, providedWithOverlay);
  if (gaps.length > 0)
    fail(
      `units/${unit.id} defines ${item.id}, but <${item.header}> still lacks ` +
        `${gaps.map((gap) => `"${gap.id}"`).join(", ")}. Define it only once the header has ` +
        `everything C23 requires (MAINTAINING.md).`,
    );
}

// 5. Unit tests.
for (const unit of units) {
  for (const problem of await checkUnitTest(unit, overlay)) fail(problem);
  for (const problem of await checkFailTests(unit, overlay)) fail(problem);
  for (const problem of await checkAsmTests(unit, overlay)) fail(problem);
}

// 6 and 7. Unused additions cost nothing, and older standards see nothing.
for (const problem of await checkNoSideEffects(overlay)) fail(problem);

// 8 and 9. Names.
for (const problem of await checkNames(units, overlay, STANDARDS)) fail(problem);
for (const problem of await checkHeaderText(units, "c23")) fail(problem);

// 10. Include order.
const order = await checkIncludeOrder(units, overlay, STANDARDS);
for (const problem of order.problems) fail(problem);
console.error(
  `Include order: checked with every other standard header${order.skipped.length === 0 ? "" : ` except ${order.skipped.join(", ")}`}.`,
);

// 11. Replaced functions: redirected in C23 and later only, and defined by the
// archive.
for (const unit of units) {
  for (const problem of await checkReplacements(unit, overlay)) fail(problem);
}

// 12. Unchanged behaviour: what C17 already had prints the same with the overlay.
for (const unit of units) {
  for (const problem of await checkSameTests(unit, overlay)) fail(problem);
}

// Report.
const counts = (status: Status, key: "upstream" | "overlay"): number =>
  rows.filter((row) => row[key] === status).length;
console.error(
  `Inventory: ${String(rows.length)} items. ${LIBRARY === "wasi-libc" ? "Pinned C library" : LIBRARY}: ${String(counts("provided", "upstream"))} provided, ` +
    `${String(counts("hidden", "upstream"))} hidden, ${String(counts("missing", "upstream") + counts("unlinked", "upstream"))} missing. ` +
    `With the overlay: ${String(counts("provided", "overlay"))} provided.`,
);
console.error(
  `Units: ${String(units.length)}, each tested in ${STANDARDS.join(" and ")}. ${String((performance.now() - started) / 1000)} s.`,
);

if (process.argv.includes("--markdown")) {
  const lines = [
    "# C23 library inventory",
    "",
    "Generated by `pnpm check --markdown > INVENTORY.md`. Do not edit by hand.",
    "",
    `Toolchain: ${overlay.manifest.toolchain} (${overlay.manifest.clang}), target wasm32-wasip1, \`-std=c23\`.`,
    "",
    "- **Pinned C library**: the probe result without this module. **With overlay**: the result with it.",
    "- **provided**: declared in strict C23 mode and links, defined, or behaves as C23 says. **hidden**: defined, but declared only when the program defines `_GNU_SOURCE`. **missing**: absent, or behaves as before C23.",
    "- **Planned**: the backlog task expected to cover a remaining gap.",
    "",
    "| Header | Item | Pinned C library | With overlay | Unit | Planned |",
    "| --- | --- | --- | --- | --- | --- |",
    ...rows.map(({ item, upstream, overlay: status, unit }) => {
      const planned = item.plan ?? (isOptional(item) ? "optional" : "");
      const unitCell = unit === undefined ? "" : `[${unit.id}](units/${unit.id})`;
      return `| \`<${item.header}>\` | ${markdownText(item.id)} | ${upstream} | ${status} | ${unitCell} | ${planned} |`;
    }),
    ...muslMarkdown(),
  ];
  console.log(lines.join("\n"));
}

/**
 * INVENTORY.md's section for musl: the items whose recorded status differs
 * from wasi-libc's, which the musl job of CI verifies (steps 3 and 4).
 */
function muslMarkdown(): string[] {
  const musl = unitsFor(allUnits, "musl");
  const provider = new Map(musl.units.flatMap((unit) => unit.provides.map((id) => [id, unit])));
  const link = ({ unit }: { readonly unit: Unit }) => `[${unit.id}](units/${unit.id})`;
  const leftOut = musl.skipped.map(link);
  const early = musl.early.map(link);
  return [
    "",
    "## With musl",
    "",
    "The checks also run with a native Clang 21 and musl 1.2.6, on Alpine Linux 3.25 for 64-bit Arm (`aarch64-linux-musl`), as [Other C libraries](MAINTAINING.md#other-c-libraries) says. " +
      "These items have another status there, as recorded in `inventory.ts` (`musl`); every other item has the status above, with and without the overlay. " +
      (leftOut.length === 0
        ? "musl needs every unit."
        : `The overlay for musl leaves out ${leftOut.join(" and ")}, whose items musl provides.`) +
      (early.length === 0
        ? ""
        : ` It also leaves out ${early.join(" and ")}, whose version macros would announce headers that are complete with wasi-libc, but not with musl.`),
    "",
    "| Header | Item | musl | With overlay | Unit | Why |",
    "| --- | --- | --- | --- | --- | --- |",
    ...INVENTORY.filter((item) => item.musl !== undefined).map((item) => {
      const status = statusWith(item, "musl");
      const unit = provider.get(item.id);
      const unitCell =
        unit === undefined ? (item.musl?.plan ?? "") : `[${unit.id}](units/${unit.id})`;
      return `| \`<${item.header}>\` | ${markdownText(item.id)} | ${status} | ${unit === undefined ? status : "provided"} | ${unitCell} | ${markdownText(item.musl?.note ?? "")} |`;
    }),
  ];
}

if (failures.length > 0) {
  console.error(`\n${String(failures.length)} check(s) failed.`);
  process.exit(1);
}
console.error("All checks passed.");
