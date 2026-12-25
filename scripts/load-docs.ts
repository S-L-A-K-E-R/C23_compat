/** The pages of docs/, one for each header, and the example that each has, like README.md. */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { PACKAGE_ROOT } from "./units.ts";

export const DOCS_DIR = join(PACKAGE_ROOT, "docs");

export interface DocPage {
  /** The header's name without ".h", which is also the page's file name. */
  readonly id: string;
  readonly text: string;
  /** The program under "## Example", and the output that the page shows for it. */
  readonly example: { readonly source: string; readonly expected: string };
}

const EXAMPLE =
  /^## Example\n\n```c\n(?<source>[\s\S]*?\n)```\n\nIt prints:\n\n```text\n(?<expected>[\s\S]*?\n)```\n/m;

export function parsePage(id: string, text: string): DocPage {
  const { source, expected } = EXAMPLE.exec(text)?.groups ?? {};
  if (source === undefined || expected === undefined)
    throw new Error(
      `docs/${id}.md: write "## Example", a program in a c block, "It prints:" and its output in a text block`,
    );
  return { id, text, example: { source, expected } };
}

export const loadDocs = (dir: string = DOCS_DIR): DocPage[] =>
  readdirSync(dir)
    .filter((name) => name.endsWith(".md") && name !== "README.md")
    .sort()
    .map((name) => parsePage(name.slice(0, -3), readFileSync(join(dir, name), "utf8")));

/**
 * The project that README.md shows, example/my_project. README.md has its
 * program and, right below, what it prints.
 */
export function loadExampleProject(root: string = PACKAGE_ROOT): DocPage["example"] {
  const source = readFileSync(join(root, "example", "my_project", "src", "main.c"), "utf8");
  const [, after] = readFileSync(join(root, "README.md"), "utf8").split(
    `\`\`\`c\n${source}\`\`\`\n`,
  );
  const expected = /^\n```text\n([\s\S]*?\n)```\n/.exec(after ?? "")?.[1];
  if (expected === undefined)
    throw new Error("README.md: show example/my_project/src/main.c as it is, then its output");
  return { source, expected };
}
