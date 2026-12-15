/**
 * Planted faults: the small, plausible mistakes that a unit's checks must
 * catch, listed in `units/<id>/faults.json` (README.md, "Planted faults").
 * A fault replaces one exact piece of text in one file of the unit, such as
 * `<=` with `<`. Planting it gives a changed copy of the unit in memory: the
 * files on disk never change.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Unit } from "./units.ts";

export interface Fault {
  /** What the mistake is, for people: "stdc_bit_ceil(0) returns 0". */
  readonly fault: string;
  /** The file, in the unit's folder: src/*.c, src/*.h, include/*.h or extends/*.h. */
  readonly file: string;
  /** Text that occurs exactly once in that file. */
  readonly replace: string;
  /** What replaces it. */
  readonly with: string;
  /**
   * Set when no check catches the fault, with the reason: a difference no
   * program can observe on this target, or one that REL-13 still has to find.
   */
  readonly missed?: string;
}

const FILE = /^(src\/[a-z0-9_]+\.[ch]|include\/[a-z0-9_]+\.h|extends\/[a-z0-9_]+\.h)$/;
const KEYS = new Set(["fault", "file", "replace", "with", "missed"]);

/** The text of one file of the unit, as loadUnits read it. */
export function unitFile(unit: Unit, file: string): string | undefined {
  const [folder = "", name = ""] = file.split("/");
  if (folder === "include") return unit.headers.get(name);
  if (folder === "extends") return unit.extends.get(name);
  if (folder === "src") return unit.sources.get(name) ?? unit.privateHeaders.get(name);
  return undefined;
}

/** The faults that units/<id>/faults.json lists, checked; none if the file is absent. */
export function loadFaults(unit: Unit): Fault[] {
  const path = join(unit.dir, "faults.json");
  if (!existsSync(path)) return [];
  const where = `units/${unit.id}/faults.json`;
  const parsed = JSON.parse(readFileSync(path, "utf8")) as { faults?: unknown };
  if (!Array.isArray(parsed.faults) || parsed.faults.length === 0)
    throw new Error(`${where}: "faults" must list at least one fault`);
  const names = new Set<string>();
  return parsed.faults.map((entry: unknown, index): Fault => {
    const at = `${where}, fault ${String(index + 1)}`;
    if (typeof entry !== "object" || entry === null) throw new Error(`${at}: not an object`);
    const value = entry as Record<string, unknown>;
    const unknown = Object.keys(value).filter((key) => !KEYS.has(key));
    if (unknown.length > 0) throw new Error(`${at}: unknown keys ${unknown.join(", ")}`);
    const { fault, file, replace, with: replacement, missed } = value;
    if (typeof fault !== "string" || fault.trim() === "")
      throw new Error(`${at}: "fault" must say what the mistake is`);
    if (names.has(fault)) throw new Error(`${at}: "${fault}" is listed twice`);
    names.add(fault);
    if (typeof file !== "string" || !FILE.test(file))
      throw new Error(`${at}: "file" must be src/*.c, src/*.h, include/*.h or extends/*.h`);
    if (typeof replace !== "string" || replace === "" || typeof replacement !== "string")
      throw new Error(`${at}: "replace" and "with" must be strings, "replace" not empty`);
    if (replace === replacement) throw new Error(`${at}: "with" must differ from "replace"`);
    if (missed !== undefined && (typeof missed !== "string" || missed.trim() === ""))
      throw new Error(`${at}: "missed" must say why no check catches the fault`);
    const text = unitFile(unit, file);
    if (text === undefined) throw new Error(`${at}: units/${unit.id}/${file} does not exist`);
    const count = text.split(replace).length - 1;
    if (count !== 1) {
      throw new Error(
        `${at}: the text to replace occurs ${String(count)} times in units/${unit.id}/${file}, not once`,
      );
    }
    return {
      fault,
      file,
      replace,
      with: replacement,
      ...(missed === undefined ? {} : { missed }),
    };
  });
}

/** A copy of the unit with the fault planted. */
export function plantFault(unit: Unit, fault: Fault): Unit {
  const [folder = "", name = ""] = fault.file.split("/");
  const text = unitFile(unit, fault.file);
  if (text === undefined) throw new Error(`units/${unit.id}/${fault.file} does not exist`);
  const changed = text.replace(fault.replace, () => fault.with);
  const swap = (files: ReadonlyMap<string, string>): ReadonlyMap<string, string> =>
    files.has(name) ? new Map([...files, [name, changed]]) : files;
  if (folder === "include") return { ...unit, headers: swap(unit.headers) };
  if (folder === "extends") return { ...unit, extends: swap(unit.extends) };
  return { ...unit, sources: swap(unit.sources), privateHeaders: swap(unit.privateHeaders) };
}
