// The planted faults that `pnpm faults` runs: every unit lists some, each one
// changes exactly one place of one file, and a faulty list is refused.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { loadFaults, missedOn, plantFault, unitFile, type Fault } from "../scripts/plant.ts";
import { loadUnits, type Unit } from "../scripts/units.ts";

const units = loadUnits();

describe("the units' faults", () => {
  it("are listed by every unit, with at least one that its checks must catch", () => {
    const without = units.filter((unit) => !loadFaults(unit).some((f) => f.missed === undefined));
    expect(without.map((unit) => unit.id)).toEqual([]);
  });

  it("each change one place of one file of their unit, in memory only", () => {
    const folders = {
      headers: "include",
      extends: "extends",
      sources: "src",
      privateHeaders: "src",
    } as const;
    for (const unit of units) {
      for (const fault of loadFaults(unit)) {
        const label = `${unit.id}: ${fault.fault}`;
        const before = unitFile(unit, fault.file);
        const planted = plantFault(unit, fault);
        const after = unitFile(planted, fault.file);
        expect(after, label).not.toBe(before);
        expect(after, label).toBe(before?.replace(fault.replace, () => fault.with));
        // Every other file is the same, and the unit itself is unchanged.
        for (const [files, folder] of Object.entries(folders) as [keyof typeof folders, string][]) {
          expect([...planted[files].keys()], label).toEqual([...unit[files].keys()]);
          for (const [name, text] of planted[files]) {
            if (`${folder}/${name}` === fault.file) continue;
            expect(text, `${label} changes ${folder}/${name}`).toBe(unit[files].get(name));
          }
        }
        expect(unitFile(unit, fault.file), label).toBe(before);
      }
    }
  });
});

describe("loadFaults", () => {
  const dir = mkdtempSync(join(tmpdir(), "c23-faults-test-"));
  afterAll(() => {
    rmSync(dir, { recursive: true, force: true });
  });
  const unit: Unit = {
    ...(units[0] as Unit),
    id: "example",
    dir,
    headers: new Map(),
    extends: new Map([["math.h", "#define A 1\n#define B 2\n#define C 2\n"]]),
    sources: new Map([["a.c", "int a(void) { return 1; }\n"]]),
    privateHeaders: new Map([["a.h", "#define TWICE 2\n"]]),
  };
  const fault: Fault = { fault: "A is 2", file: "extends/math.h", replace: "A 1", with: "A 2" };
  const load = (faults: unknown): Fault[] => {
    writeFileSync(join(dir, "faults.json"), JSON.stringify({ faults }));
    return loadFaults(unit);
  };

  it("reads faults in sources, private headers and headers", () => {
    const faults = [
      fault,
      { fault: "a returns 0", file: "src/a.c", replace: "return 1", with: "return 0" },
      { fault: "TWICE is 3", file: "src/a.h", replace: "2", with: "3", missed: "Unused." },
    ];
    expect(load(faults)).toEqual(faults);
    const planted = plantFault(unit, faults[2] as Fault);
    expect(planted.privateHeaders.get("a.h")).toBe("#define TWICE 3\n");
    expect(planted.sources).toBe(unit.sources);
  });

  it("reads a fault missed on some targets only, and tells for which", () => {
    const missed = { "wasm32-wasip1": "long and int have the same width there." };
    const [some] = load([{ ...fault, missed }]);
    expect(some).toEqual({ ...fault, missed });
    expect(missedOn(some as Fault, "wasm32-wasip1")).toBe(missed["wasm32-wasip1"]);
    expect(missedOn(some as Fault, "aarch64-linux-musl")).toBeUndefined();
    expect(missedOn({ ...fault, missed: "Unused." }, "aarch64-linux-musl")).toBe("Unused.");
    expect(missedOn(fault, "wasm32-wasip1")).toBeUndefined();
  });

  it("plants text with $ signs as written", () => {
    const [dollar] = load([{ ...fault, with: "A $& $1" }]);
    expect(plantFault(unit, dollar as Fault).extends.get("math.h")).toMatch(/^#define A \$& \$1\n/);
  });

  it("refuses a list that is empty or not a list", () => {
    expect(() => load([])).toThrow(/at least one fault/);
    expect(() => load({})).toThrow(/at least one fault/);
  });

  it("refuses a fault named twice, an unknown key or a missing description", () => {
    expect(() => load([fault, { ...fault, replace: "B 2" }])).toThrow(/listed twice/);
    expect(() => load([{ ...fault, reason: "x" }])).toThrow(/unknown keys reason/);
    expect(() => load([{ ...fault, fault: " " }])).toThrow(/what the mistake is/);
    expect(() => load([{ ...fault, missed: "" }])).toThrow(/why no check catches/);
    expect(() => load([{ ...fault, missed: {} }])).toThrow(/why no check catches/);
    expect(() => load([{ ...fault, missed: ["x"] }])).toThrow(/why no check catches/);
    expect(() => load([{ ...fault, missed: { "wasm32-wasip1": " " } }])).toThrow(
      /why no check catches/,
    );
    expect(() => load([{ ...fault, missed: { "Not a target": "x" } }])).toThrow(
      /why no check catches/,
    );
  });

  it("refuses a file outside the unit's sources and headers, or absent", () => {
    expect(() => load([{ ...fault, file: "test.c" }])).toThrow(/must be src/);
    expect(() => load([{ ...fault, file: "extends/../unit.json" }])).toThrow(/must be src/);
    expect(() => load([{ ...fault, file: "extends/stdio.h" }])).toThrow(/does not exist/);
  });

  it("refuses text that does not occur exactly once, or a change that changes nothing", () => {
    expect(() => load([{ ...fault, replace: "D 4" }])).toThrow(/occurs 0 times/);
    expect(() => load([{ ...fault, replace: " 2\n" }])).toThrow(/occurs 2 times/);
    expect(() => load([{ ...fault, with: "A 1" }])).toThrow(/must differ/);
    expect(() => load([{ ...fault, replace: "" }])).toThrow(/not empty/);
  });
});
