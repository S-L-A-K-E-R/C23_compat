// Fast checks of docs/ that need no compiler: every C23 item is described, and
// every link inside the repository works. `pnpm labs` builds the examples.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { INVENTORY, isVersionMacro } from "../inventory.ts";
import { DOCS_DIR, loadDocs, parsePage } from "../scripts/load-docs.ts";
import { loadLabs } from "../scripts/load-labs.ts";

const overview = readFileSync(join(DOCS_DIR, "README.md"), "utf8");
const pages = new Map(loadDocs().map((page) => [page.id, page.text]));

describe("docs", () => {
  it("have a page for every header, listed in the overview", () => {
    // Only the version macro of these two is new, or missing: the overview says so.
    const small = new Set(["complex.h", "setjmp.h"]);
    const headers = [...new Set(INVENTORY.map((item) => item.header))].filter((h) => !small.has(h));
    expect([...pages.keys()]).toEqual(headers.map((header) => header.slice(0, -2)).sort());
    for (const id of pages.keys()) expect(overview).toContain(`[\`<${id}.h>\`](${id}.md)`);
    for (const header of small) expect(overview).toContain(`<${header}>`);
  });

  it("name every function, type and macro of the inventory", () => {
    const missing = INVENTORY.flatMap((item) => {
      const page = pages.get(item.header.slice(0, -2)) ?? overview;
      const probe = item.probe;
      const wanted =
        probe.kind === "macros" || probe.kind === "types"
          ? // PRIb8, PRIbLEAST8 and the others share a line too.
            probe.names.map((name) => name.replace(/^(PRI[bB]|SCNb).+$/, "$1"))
          : probe.kind === "functions"
            ? // The forms for one type, such as sinpif and stdc_bit_ceil_uc, share a line.
              probe.names.map((name) => name.replace(/_(uc|us|ui|ul|ull)$/, ""))
            : [];
      return wanted
        .filter((name) => !page.includes(name) && !page.includes(name.replace(/[fl]$/, "")))
        .map((name) => `<${item.header}> ${name}`);
    });
    expect(missing).toEqual([]);
  });

  it("name every header's version macro", () => {
    for (const item of INVENTORY.filter(isVersionMacro)) {
      const page = pages.get(item.header.slice(0, -2));
      if (page !== undefined) expect(page).toContain(item.id);
    }
  });

  it("link only to files that exist, and to every lab of the library", () => {
    const files = readdirSync(DOCS_DIR).map((name) => join(DOCS_DIR, name));
    const linked = new Set<string>();
    for (const file of files) {
      for (const [, target = ""] of readFileSync(file, "utf8").matchAll(/\]\(([^)#]*)[^)]*\)/g)) {
        if (target === "" || target.startsWith("https://")) continue;
        const path = join(dirname(file), target);
        expect(existsSync(path), `${file}: ${target}`).toBe(true);
        linked.add(path);
      }
    }
    for (const lab of loadLabs().filter(({ kind }) => kind === "library"))
      expect(
        [...linked].some((path) => path.includes(`/library/${lab.id}/`)),
        lab.id,
      ).toBe(true);
  });

  it("must show an example and its output", () => {
    expect(() => parsePage("x", "# `<x.h>` in C23\n")).toThrow(/docs\/x\.md: write "## Example"/);
  });
});
