// The whole repository is MIT-0 (owner decision, 2026-12-09): one licence
// text, with copies in units/ and labs/ so that a unit or a lab copied on its
// own keeps it, and no source file that names another licence.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const read = (path: string): string => readFileSync(join(ROOT, path), "utf8");

/** Files under a directory, by path from the repository root. */
function walk(dir: string): string[] {
  return readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)],
  );
}

describe("licence", () => {
  const licence = read("LICENSE");

  it("is MIT-0, in LICENSE and in package.json", () => {
    expect(licence.startsWith("MIT No Attribution\n")).toBe(true);
    expect((JSON.parse(read("package.json")) as { license: string }).license).toBe("MIT-0");
  });

  it("has the same text in units/ and labs/", () => {
    expect(read("units/LICENSE")).toBe(licence);
    expect(read("labs/LICENSE")).toBe(licence);
  });

  it("is the only licence that a source file names", () => {
    const sources = ["scripts", "independent", "test", "units", "labs"]
      .flatMap(walk)
      .concat(readdirSync(ROOT).filter((name) => name.endsWith(".ts")))
      .filter((path) => /\.(c|h|ts)$/.test(path));
    expect(sources.length).toBeGreaterThan(100);
    const marker = ["SPDX", "License", "Identifier"].join("-");
    for (const path of sources) {
      const named = [...read(path).matchAll(new RegExp(`${marker}: *([A-Za-z0-9.+-]+)`, "g"))].map(
        (match) => match[1],
      );
      expect(
        named.filter((id) => id !== "MIT-0"),
        path,
      ).toEqual([]);
    }
  });
});
