/**
 * The C23 implementation that `pnpm independent` tests: the pinned toolchain
 * with this repository's overlay, or another one that a module describes
 * (`--toolchain`), such as an IDE's own compiler and C library.
 */
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { buildOverlay } from "../scripts/overlay.ts";
import {
  LINK_FLAGS,
  NATIVE,
  TARGET_FLAGS,
  clang,
  clangVersion,
  type ToolResult,
  type Tree,
} from "../scripts/toolchain.ts";
import { loadUnits } from "../scripts/units.ts";

export interface Implementation {
  /** The compiler and its version, as the results name it. */
  readonly name: string;
  /** Runs Clang on the files of a tree. */
  readonly clang: (args: string[], files: Tree) => Promise<ToolResult>;
  /** Flags of every command, then of every command that links. */
  readonly compileFlags: readonly string[];
  readonly linkFlags: readonly string[];
  /** What follows the program's own files on the command line. */
  readonly linkInputs: readonly string[];
  /** The files that these flags and inputs name. */
  readonly tree: Tree;
}

/** The pinned toolchain, with the overlay or as it is. */
export async function pinnedToolchain(withOverlay: boolean): Promise<Implementation> {
  if (NATIVE) throw new Error("pnpm independent runs with the pinned WebAssembly toolchain only");
  const overlay = withOverlay ? await buildOverlay(loadUnits()) : null;
  const version = /version [\d.]+/.exec(await clangVersion())?.[0] ?? "of an unknown version";
  return {
    name: `${withOverlay ? "C23_compat" : "wasi-libc"} (Clang ${version.replace("version ", "")})`,
    clang,
    compileFlags: [...TARGET_FLAGS, ...(overlay?.manifest.compileFlags ?? [])],
    linkFlags: LINK_FLAGS,
    linkInputs: [...(overlay?.manifest.linkInputs ?? []), "-lc-printscan-long-double"],
    tree: overlay?.tree ?? {},
  };
}

/** The implementation that a module's default export makes, with what it adds to its C library or without. */
export async function otherToolchain(path: string, complete: boolean): Promise<Implementation> {
  const module = (await import(pathToFileURL(resolve(path)).href)) as {
    default: (complete: boolean) => Promise<Implementation>;
  };
  return module.default(complete);
}
