// The pictures of README.md, and the numbers in its text, are those of the
// repository. `pnpm graphs` draws the pictures again.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { IMAGES_DIR, drawImages, readResults } from "../scripts/graphs.ts";
import { loadExampleProject } from "../scripts/load-docs.ts";
import { PACKAGE_ROOT } from "../scripts/units.ts";

const read = (path: string): string => readFileSync(join(PACKAGE_ROOT, path), "utf8");
const readme = read("README.md");
const results = readResults();

/** A heading's anchor, as GitHub makes it. */
const anchor = (heading: string): string =>
  heading
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}_\- ]/gu, "")
    .replace(/ /g, "-");
const anchors = (path: string): string[] =>
  [...read(path).matchAll(/^#+ (.+)$/gm)].map(([, heading = ""]) => anchor(heading));

describe("the pictures of README.md", () => {
  const images = drawImages(results);

  it("are up to date (otherwise run pnpm graphs)", () => {
    const files = readdirSync(IMAGES_DIR).filter((name) => name.endsWith(".svg"));
    expect(files.sort()).toEqual([...images.keys()].sort());
    for (const [name, image] of images) expect(read(`images/${name}`) === image, name).toBe(true);
  });

  it("are all shown, for light and for dark pages", () => {
    for (const name of images.keys()) expect(readme).toContain(`images/${name}`);
  });
});

describe("README.md", () => {
  it("gives the numbers of the repository", () => {
    const number = (value: number): string => value.toLocaleString("en-US");
    const { before, added, items, accuracy, independent } = results;
    for (const words of [
      `from ${String(before)} to ${String(before + added)} of the ${String(items)} library features`,
      `All ${String(results.programCount)} test programs pass`,
      `${String(results.caught)} of ${String(results.faults)} planted mistakes`,
      `${number(accuracy.correctlyRounded)} of ${number(accuracy.cases)} math results`,
      ...independent.map((group) => `${String(group.passed)} of ${String(group.total)} `),
      `Release ${results.version}`,
      `[${String(results.programs[1]?.count)} C23 examples]`,
    ])
      expect(readme).toContain(words);
  });

  it("installs the same packages as example/my_project", () => {
    const { dependencies } = JSON.parse(read("example/my_project/package.json")) as {
      dependencies: Record<string, string>;
    };
    expect(readme).toContain(`npm install ${dependencies["c23-compat"] ?? "?"}\n`);
    expect(readme).toContain(`@yowasp/clang@${dependencies["@yowasp/clang"] ?? "?"}\n`);
  });

  it("shows the program of example/my_project and its output", () => {
    expect(loadExampleProject().expected).toContain("settings: 0b");
  });
});

describe("the documents", () => {
  it("link only to files and headings that exist", () => {
    const documents = readdirSync(PACKAGE_ROOT).filter((name) => name.endsWith(".md"));
    for (const file of [...documents, "docs/README.md", "labs/README.md"]) {
      const folder = file.includes("/") ? file.slice(0, file.indexOf("/")) : "";
      const links = read(file).matchAll(
        /(?:\]\(|(?:href|src|srcset)=")([^)"#\s]*)(?:#([^)"\s]*))?[)"]/g,
      );
      for (const [link, target = "", heading] of links) {
        if (/^[a-z]+:/.test(target)) continue;
        const path = target === "" ? file : join(folder, target);
        expect(existsSync(join(PACKAGE_ROOT, path)), `${file}: ${link}`).toBe(true);
        if (heading !== undefined && path.endsWith(".md"))
          expect(anchors(path), `${file}: ${link}`).toContain(heading);
      }
    }
  });
});
