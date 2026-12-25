/**
 * `pnpm graphs`: draws the pictures of README.md into images/, each for light
 * and for dark pages. Their numbers come from the repository itself: the
 * inventory, the units, the labs, the planted faults, images/accuracy.json,
 * which `pnpm accuracy --record` writes, and independent/results/, which
 * `pnpm independent --record` writes. So a graph cannot say anything else
 * than the checks do: `pnpm test` fails when a picture is out of date.
 */
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { PINNED_RECORD, readRecord } from "../independent/record.ts";
import { GROUPS, type Group } from "../independent/result.ts";
import { INVENTORY } from "../inventory.ts";
import { loadDocs } from "./load-docs.ts";
import { loadLabs } from "./load-labs.ts";
import { loadFaults, missedOn } from "./plant.ts";
import { MONO, escape, svg, type Look } from "./svg.ts";
import { asciiTitle } from "./title.ts";
import { PACKAGE_ROOT, loadUnits } from "./units.ts";

export const IMAGES_DIR = join(PACKAGE_ROOT, "images");
export const ACCURACY_FILE = join(IMAGES_DIR, "accuracy.json");

/** What `pnpm accuracy` measured in all units together. */
export interface AccuracyTotals {
  readonly cases: number;
  /** Results that equal the exact value rounded to nearest. */
  readonly correctlyRounded: number;
  /** In units in the last place, rounded up to two decimals. */
  readonly largestError: number;
}

/** Colours that read well on GitHub's own light and dark pages. */
const LOOKS: Readonly<Record<"light" | "dark", Look>> = {
  light: {
    ink: "#1f2328",
    quiet: "#59636e",
    blue: "#257de0",
    gray: "#7b8590",
    empty: "#dde2e7",
    line: "#d1d9e0",
    shine: "#9dc8f7",
  },
  dark: {
    ink: "#f0f6fc",
    quiet: "#9198a1",
    blue: "#338ced",
    gray: "#8b949e",
    empty: "#2a313c",
    line: "#3d444d",
    shine: "#e6f1fe",
  },
};

/** Wide enough for the text to stay readable when a phone shrinks it. */
const WIDTH = 480;

const number = (value: number): string => value.toLocaleString("en-US");

interface TextStyle {
  readonly size?: number;
  readonly weight?: number;
  readonly anchor?: "start" | "middle" | "end";
  readonly font?: string;
}
const text = (x: number, y: number, value: string, fill: string, style: TextStyle = {}): string =>
  `<text x="${String(x)}" y="${String(y)}" fill="${fill}" font-size="${String(style.size ?? 15)}"` +
  (style.weight === undefined ? "" : ` font-weight="${String(style.weight)}"`) +
  (style.anchor === undefined ? "" : ` text-anchor="${style.anchor}"`) +
  (style.font === undefined ? "" : ` font-family="${style.font}"`) +
  `>${escape(value)}</text>`;

const box = (x: number, y: number, width: number, height: number, fill: string, radius = 3) =>
  `<rect x="${String(x)}" y="${String(y)}" width="${String(width)}" height="${String(height)}" ` +
  `rx="${String(radius)}" fill="${fill}"/>`;

/** Colored squares with their names, one below the other. */
const legend = (y: number, look: Look, entries: readonly (readonly [string, string])[]): string =>
  entries
    .map(
      ([fill, name], index) =>
        box(0, y + index * 24, 13, 13, fill) +
        text(22, y + index * 24 + 12, name, look.quiet, { size: 14 }),
    )
    .join("\n");

const INDEPENDENT_NAMES: Readonly<Record<Group, string>> = {
  math: "Math functions (glibc)",
  library: "Rest of the library (glibc)",
  headers: "What each header declares (glibc)",
  language: "C23 language, in Clang (GCC)",
};

/** Every number that README.md shows or its pictures draw. */
export function readResults() {
  const units = loadUnits();
  const labs = loadLabs();
  const provided = new Set(units.flatMap((unit) => unit.provides));
  const headers = new Map<string, { before: number; added: number; absent: number }>();
  for (const item of INVENTORY) {
    const row = headers.get(item.header) ?? { before: 0, added: 0, absent: 0 };
    if (provided.has(item.id)) row.added++;
    else if (item.upstream === "provided") row.before++;
    else row.absent++;
    headers.set(item.header, row);
  }
  const rows = [...headers.values()];
  const sum = (count: (row: (typeof rows)[number]) => number): number =>
    rows.reduce((total, row) => total + count(row), 0);
  const count = (list: readonly { size: number }[]): number =>
    list.reduce((total, { size }) => total + size, 0);
  const faults = units.flatMap(loadFaults);
  const programs = [
    { name: "Tests of each unit, in C23 and C2y", count: units.length },
    { name: "Short examples of one C23 feature", count: labs.length },
    // The documentation's examples, and the one of example/my_project.
    { name: "Examples of the documentation", count: loadDocs().length + 1 },
    {
      name: "Wrong programs that must be refused",
      count: count(units.map((unit) => unit.failTests)) + count(labs.map((lab) => lab.failTests)),
    },
    {
      name: "Same results as another C library, glibc",
      count: units.filter((unit) => unit.crossCheck !== null).length,
    },
    {
      name: "What must stay as it was, or as fast",
      count: count(units.flatMap((unit) => [unit.sameTests, unit.asmTests])),
    },
  ];
  const pkg = JSON.parse(readFileSync(join(PACKAGE_ROOT, "package.json"), "utf8")) as {
    version: string;
  };
  const record = readRecord(PINNED_RECORD);
  if (record === null) throw new Error("Run pnpm independent --record first.");
  const independent = GROUPS.map((group) => {
    const { passed = 0, failed = 0 } = record.groups[group] ?? {};
    return { name: INDEPENDENT_NAMES[group], passed, total: passed + failed };
  });
  return {
    version: pkg.version,
    items: INVENTORY.length,
    before: sum((row) => row.before),
    added: sum((row) => row.added),
    headers,
    programs,
    programCount: programs.reduce((total, group) => total + group.count, 0),
    faults: faults.length,
    caught: faults.filter((fault) => missedOn(fault, "wasm32-wasip1") === undefined).length,
    accuracy: JSON.parse(readFileSync(ACCURACY_FILE, "utf8")) as AccuracyTotals,
    independent,
  };
}
export type Results = ReturnType<typeof readResults>;

/** One square for each C23 library item, without and with C23_compat. */
function coverage(results: Results, look: Look): string {
  const columns = 25;
  const pitch = WIDTH / columns;
  const { items, before, added } = results;
  const panel = (y: number, name: string, available: number, fill: (index: number) => string) =>
    [
      text(0, y, name, look.ink, { weight: 600 }),
      text(WIDTH, y, `${String(available)} of ${String(items)}`, look.ink, {
        size: 20,
        weight: 700,
        anchor: "end",
      }),
      ...Array.from({ length: items }, (_, index) =>
        box(
          Math.round((index % columns) * pitch * 10) / 10,
          y + 13 + Math.floor(index / columns) * 19,
          16,
          16,
          fill(index),
        ),
      ),
    ].join("\n");
  const height = 13 + Math.ceil(items / columns) * 19;
  const second = 22 + height + 32;
  const end = second + height + 14;
  return svg(
    WIDTH,
    end + 72,
    `C23 library features: ${String(before)} of ${String(items)} with the C library alone, ` +
      `${String(before + added)} of ${String(items)} with C23_compat`,
    [
      panel(22, "The C library alone", before, (i) => (i < before ? look.gray : look.empty)),
      panel(second, "With C23_compat", before + added, (i) =>
        i < before ? look.gray : i < before + added ? look.blue : look.empty,
      ),
      legend(end, look, [
        [look.gray, "Already in the C library"],
        [look.blue, "Added by C23_compat"],
        [look.empty, "Not available"],
      ]),
    ].join("\n"),
  );
}

/** One square for each test program. */
function tests(results: Results, look: Look): string {
  const columns = 40;
  const parts = [
    text(0, 22, `✓ All ${String(results.programCount)} test programs pass`, look.ink, {
      size: 20,
      weight: 700,
    }),
  ];
  let y = 58;
  for (const group of results.programs) {
    parts.push(text(0, y, group.name, look.quiet, { size: 14.5 }));
    parts.push(text(WIDTH, y, String(group.count), look.ink, { weight: 600, anchor: "end" }));
    for (let index = 0; index < group.count; index++) {
      const row = Math.floor(index / columns);
      parts.push(box((index % columns) * 12, y + 9 + row * 12, 10, 10, look.blue, 2));
    }
    y += Math.ceil(group.count / columns) * 12 + 38;
  }
  return svg(
    WIDTH,
    y - 24,
    `All ${String(results.programCount)} test programs pass`,
    parts.join("\n"),
  );
}

/** How good the tests are, and how exact the math is: two parts of a whole each. */
function trust(results: Results, look: Look): string {
  const { accuracy } = results;
  const split = (
    y: number,
    title: string,
    part: number,
    whole: number,
    names: readonly [string, string],
  ): string => {
    const width = Math.round((part / whole) * (WIDTH - 2));
    return [
      text(0, y, title, look.ink, { size: 16, weight: 600 }),
      box(0, y + 12, width, 24, look.blue, 4),
      box(width + 2, y + 12, WIDTH - 2 - width, 24, look.gray, 4),
      legend(y + 50, look, [
        [look.blue, `${number(part)} ${names[0]}`],
        [look.gray, `${number(whole - part)} ${names[1]}`],
      ]),
    ].join("\n");
  };
  return svg(
    WIDTH,
    238,
    `${String(results.caught)} of ${String(results.faults)} planted mistakes are caught, and ` +
      `${number(accuracy.correctlyRounded)} of ${number(accuracy.cases)} math results are the closest possible value`,
    [
      split(
        20,
        `${number(results.faults)} mistakes planted to test the tests`,
        results.caught,
        results.faults,
        ["caught", "not noticed, each with the reason written down"],
      ),
      split(
        148,
        `${number(accuracy.cases)} math results compared with GNU MPFR`,
        accuracy.correctlyRounded,
        accuracy.cases,
        [
          "are the closest value that exists",
          `are off by at most ${accuracy.largestError.toFixed(2)} units in the last place`,
        ],
      ),
    ].join("\n"),
  );
}

/** One bar for each group of tests that other projects wrote. */
function independentTests(results: Results, look: Look): string {
  const passed = results.independent.reduce((sum, group) => sum + group.passed, 0);
  const total = results.independent.reduce((sum, group) => sum + group.total, 0);
  const parts = results.independent.map((group, index) => {
    const y = 58 + index * 58;
    const width = Math.round((group.passed / group.total) * WIDTH);
    const whole = group.passed === group.total;
    return [
      text(0, y, `${whole ? "✓ " : ""}${group.name}`, look.quiet, { size: 14.5 }),
      text(WIDTH, y, `${String(group.passed)} of ${String(group.total)}`, look.ink, {
        weight: 600,
        anchor: "end",
      }),
      box(0, y + 10, whole ? WIDTH : width - 2, 16, look.blue, 4),
      whole ? "" : box(width, y + 10, WIDTH - width, 16, look.gray, 4),
    ].join("\n");
  });
  const end = 58 + results.independent.length * 58 - 8;
  return svg(
    WIDTH,
    end + 40,
    `${String(passed)} of ${String(total)} tests of glibc and GCC pass`,
    [
      text(0, 22, `${String(passed)} of ${String(total)} independent tests pass`, look.ink, {
        size: 20,
        weight: 700,
      }),
      ...parts,
      legend(end, look, [
        [look.blue, "Passes"],
        [look.gray, "Does not pass, each with the reason written down"],
      ]),
    ].join("\n"),
  );
}

/** What each header has, in items of the inventory. */
function byHeader(results: Results, look: Look): string {
  const total = (row: { before: number; added: number; absent: number }): number =>
    row.before + row.added + row.absent;
  const rows = [...results.headers].sort(([, a], [, b]) => total(b) - total(a));
  const start = 124;
  const unit = (WIDTH - start - 76) / Math.max(...rows.map(([, row]) => total(row)));
  const parts: string[] = [];
  rows.forEach(([header, row], index) => {
    const y = 4 + index * 23;
    parts.push(text(0, y + 12, `<${header}>`, look.ink, { size: 14, font: MONO }));
    let x = start;
    for (const [amount, fill] of [
      [row.before, look.gray],
      [row.added, look.blue],
      [row.absent, look.empty],
    ] as const) {
      if (amount === 0) continue;
      const width = Math.round(amount * unit * 10) / 10;
      parts.push(box(Math.round(x * 10) / 10, y, Math.max(width - 2, 3), 14, fill, 3));
      x += width;
    }
    parts.push(
      text(
        WIDTH,
        y + 12,
        `${String(row.before + row.added)} of ${String(total(row))}`,
        look.quiet,
        {
          size: 14,
          anchor: "end",
        },
      ),
    );
  });
  const end = 4 + rows.length * 23 + 14;
  return svg(
    WIDTH,
    end + 72,
    "C23 features of each header: already in the C library, added by C23_compat, or not available",
    [
      ...parts,
      legend(end, look, [
        [look.gray, "Already in the C library"],
        [look.blue, "Added by C23_compat"],
        [look.empty, "Not available"],
      ]),
    ].join("\n"),
  );
}

/** The way of a program through the compiler. */
function howItWorks(look: Look): string {
  const card = (
    x: number,
    y: number,
    width: number,
    height: number,
    lines: readonly [string, ...string[]],
    accent = look.line,
  ): string =>
    [
      `<rect x="${String(x)}" y="${String(y)}" width="${String(width)}" height="${String(height)}" rx="10" ` +
        `fill="${accent}" fill-opacity="0.1" stroke="${accent}" stroke-width="1.5"/>`,
      ...lines.map((line, index) =>
        text(x + width / 2, y + 27 + index * 21, line, index === 0 ? look.ink : look.quiet, {
          size: index === 0 ? 15.5 : 14,
          ...(index === 0 ? { weight: 600 } : {}),
          anchor: "middle",
        }),
      ),
    ].join("\n");
  const arrow = (d: string, x: number, y: number): string =>
    `<path d="${d}" fill="none" stroke="${look.gray}" stroke-width="1.5"/>` +
    `<path d="M${String(x - 5)} ${String(y - 7)}L${String(x)} ${String(y)}L${String(x + 5)} ${String(y - 7)}" ` +
    `fill="none" stroke="${look.gray}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`;
  return svg(
    WIDTH,
    394,
    "Your program goes through Clang, which takes what C23 added from C23_compat and everything else from the C library",
    [
      card(110, 2, 260, 64, ["Your program", "written in C23"]),
      arrow("M240 68V96", 240, 96),
      card(110, 98, 260, 64, ["Clang", "looks in C23_compat first"]),
      arrow("M200 164C200 184 113 172 113 200", 113, 200),
      arrow("M280 164C280 184 367 172 367 200", 367, 200),
      card(1, 202, 224, 86, ["C23_compat", "what C23 added,", "only if you use it"], look.blue),
      card(255, 202, 224, 86, ["Your C library", "everything else,", "never modified"]),
      arrow("M113 290C113 314 200 300 200 326", 200, 326),
      arrow("M367 290C367 314 280 300 280 326", 280, 326),
      card(110, 328, 260, 64, ["Your WebAssembly file", "runs without C23_compat"]),
    ].join("\n"),
  );
}

const button = (label: string, icon: string, look: Look): string => {
  const width = 164;
  return svg(
    width,
    44,
    label,
    [
      `<rect x="1" y="1" width="${String(width - 2)}" height="42" rx="12" fill="${look.blue}" ` +
        `fill-opacity="0.07" stroke="${look.line}" stroke-width="1.5"/>`,
      text(25, 27, icon, look.blue, { size: 13, weight: 700, anchor: "middle", font: MONO }),
      text(46, 27.5, label, look.ink, { size: 14.5, weight: 600 }),
    ].join("\n"),
  );
};

/** A small tag in the style of GitHub's own status badge. */
function badge(name: string, value: string): string {
  const size = (label: string): number => Math.round(label.length * 6.1) + 16;
  const left = size(name);
  const width = left + size(value);
  const label = (x: number, room: number, words: string): string =>
    `<text x="${String(x + room / 2)}" y="14" text-anchor="middle" fill="#fff" font-size="11">${escape(words)}</text>`;
  return svg(
    width,
    20,
    `${name}: ${value}`,
    `<clipPath id="r"><rect width="${String(width)}" height="20" rx="4"/></clipPath>\n` +
      `<g clip-path="url(#r)"><path fill="#4b535d" d="M0 0h${String(left)}v20H0z"/>` +
      `<path fill="#2370cd" d="M${String(left)} 0h${String(width - left)}v20H${String(left)}z"/></g>\n` +
      `${label(0, left, name)}\n${label(left, width - left, value)}`,
  );
}

/** Every picture, by file name in images/. */
export function drawImages(results: Results): Map<string, string> {
  const images = new Map<string, string>();
  for (const mode of ["light", "dark"] as const) {
    const look = LOOKS[mode];
    const add = (name: string, image: string): void => {
      images.set(`${name}-${mode}.svg`, image);
    };
    add("title", asciiTitle(look));
    add("coverage", coverage(results, look));
    add("tests", tests(results, look));
    add("trust", trust(results, look));
    add("independent", independentTests(results, look));
    add("headers", byHeader(results, look));
    add("how-it-works", howItWorks(look));
    add("button-start", button("Get started", ">_", look));
    add("button-docs", button("Documentation", "{ }", look));
    add("button-examples", button("Examples", "#", look));
    add("button-download", button("Download", "↓", look));
  }
  images.set("badge-release.svg", badge("release", results.version));
  images.set("badge-language.svg", badge("C", "C23 and C2y"));
  images.set("badge-target.svg", badge("made for", "WebAssembly"));
  images.set("badge-licence.svg", badge("licence", "MIT-0"));
  return images;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(IMAGES_DIR, { recursive: true });
  const images = drawImages(readResults());
  for (const name of readdirSync(IMAGES_DIR))
    if (name.endsWith(".svg") && !images.has(name)) rmSync(join(IMAGES_DIR, name));
  for (const [name, image] of images) writeFileSync(join(IMAGES_DIR, name), image);
  console.error(`Wrote ${String(images.size)} pictures to images/.`);
}
