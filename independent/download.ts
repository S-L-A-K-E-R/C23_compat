/** Downloads the tests of other projects, at the commits of sources.ts. */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, renameSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { SOURCES, type SourceName } from "./sources.ts";

const CACHE = fileURLToPath(new URL("../.cache/independent", import.meta.url));

function git(directory: string, args: string[]): void {
  const result = spawnSync("git", ["-C", directory, ...args], { encoding: "utf8" });
  if (result.status !== 0) {
    throw new Error(`git ${args.join(" ")} failed:\n${result.stderr || String(result.error)}`);
  }
}

/** The directory with a source's files. Git checks them against the commit. */
export function download(name: SourceName): string {
  const { repository, commit, paths } = SOURCES[name];
  const directory = join(CACHE, `${name}-${commit.slice(0, 12)}`);
  if (existsSync(directory)) return directory;
  console.error(`Downloading ${repository} at ${commit.slice(0, 12)}`);
  // Under another name until it is complete, so that an interrupted download
  // is not taken for a finished one.
  const partial = `${directory}.partial`;
  rmSync(partial, { recursive: true, force: true });
  mkdirSync(partial, { recursive: true });
  git(partial, ["init", "--quiet"]);
  git(partial, ["remote", "add", "origin", repository]);
  git(partial, ["sparse-checkout", "set", "--no-cone", ...paths]);
  git(partial, ["fetch", "--quiet", "--depth=1", "--filter=blob:none", "origin", commit]);
  git(partial, ["checkout", "--quiet", "FETCH_HEAD"]);
  renameSync(partial, directory);
  return directory;
}
