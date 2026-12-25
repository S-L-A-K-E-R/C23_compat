/** Puts files from the disk into the compiler's own file system. */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Tree } from "../scripts/toolchain.ts";

/** The headers that stand in for what the tests expect around them. */
export const PORT_DIRECTORY = fileURLToPath(new URL("port", import.meta.url));

export function readTree(directory: string, wanted: (name: string) => boolean = () => true): Tree {
  const tree: Tree = {};
  for (const name of readdirSync(directory)) {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) tree[name] = readTree(path, wanted);
    else if (wanted(name)) tree[name] = readFileSync(path, "utf8");
  }
  return tree;
}

export const readFiles = (directory: string, names: readonly string[]): Tree =>
  Object.fromEntries(names.map((name) => [name, readFileSync(join(directory, name), "utf8")]));

export const PYTHON = "python3";
/** -I: Python takes no module from the current directory or the environment. */
export const ISOLATED = "-I";
