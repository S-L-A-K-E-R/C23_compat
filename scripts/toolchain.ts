/**
 * Runs the toolchain that every check builds with. By default, the pinned
 * browser toolchain from Node.js: Clang, LLD and llvm-ar from @yowasp/clang,
 * the same WebAssembly binaries the browser IDE loads, and compiled programs
 * under @bjorn3/browser_wasi_shim, the IDE's WASI host.
 *
 * With C23_COMPAT_TARGET=native, the machine's own Clang (C23_COMPAT_CC, or
 * `clang`), archiver (`ar`) and C library instead, with programs run as
 * native processes: CI checks the units this way against musl on Alpine
 * Linux (MAINTAINING.md, "Other C libraries").
 */
import { ConsoleStdout, File, OpenFile, WASI } from "@bjorn3/browser_wasi_shim";
import { Exit, commands, type Tree } from "@yowasp/clang";
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export type { Tree };

/** Whether the checks build for the machine's own compiler and C library. */
export const NATIVE = process.env.C23_COMPAT_TARGET === "native";
if (process.env.C23_COMPAT_TARGET !== undefined && !NATIVE) {
  throw new Error(
    `C23_COMPAT_TARGET must be "native" or unset, not "${process.env.C23_COMPAT_TARGET}".`,
  );
}
/** The native compiler, for C23_COMPAT_TARGET=native. */
const NATIVE_CC = process.env.C23_COMPAT_CC ?? "clang";

/**
 * The target, as Clang names it without the vendor: wasm32-wasip1 for the
 * pinned toolchain, or the machine's, such as aarch64-linux-musl on Alpine
 * Linux (Clang's aarch64-alpine-linux-musl).
 */
export const TARGET_NAME = ((): string => {
  if (!NATIVE) return "wasm32-wasip1";
  const result = spawnSync(NATIVE_CC, ["-dumpmachine"], { encoding: "utf8" });
  if (result.status !== 0) {
    throw new Error(`C23_COMPAT_TARGET=native needs a C compiler: "${NATIVE_CC}" did not run.`);
  }
  const parts = result.stdout.trim().split("-");
  return (parts.length === 4 ? [parts[0], parts[2], parts[3]] : parts).join("-");
})();

/** The C library the checks run against (inventory.ts, "Library"). */
export const LIBRARY: "wasi-libc" | "musl" = ((): "wasi-libc" | "musl" => {
  if (!NATIVE) return "wasi-libc";
  if (!TARGET_NAME.endsWith("-musl")) {
    throw new Error(
      `C23_COMPAT_TARGET=native supports musl only, and ${NATIVE_CC} targets ${TARGET_NAME}.`,
    );
  }
  // The math units' long double functions are written for IEEE binary128,
  // wasm32's long double, as on AArch64; x86-64's has 64 bits of precision.
  const macros = spawnSync(NATIVE_CC, ["-dM", "-E", "-x", "c", "-"], {
    encoding: "utf8",
    input: "",
  });
  if (!/^#define __LDBL_MANT_DIG__ 113$/m.test(macros.stdout)) {
    throw new Error(
      `C23_COMPAT_TARGET=native needs a target whose long double is IEEE binary128, such as ` +
        `aarch64-linux-musl: the math units are written for it, and ${TARGET_NAME}'s is not ` +
        `(MAINTAINING.md, "Other C libraries").`,
    );
  }
  return "musl";
})();

/** Directory of the overlay inside a toolchain file tree. */
export const OVERLAY_DIR = "c23-compat";
export const OVERLAY_INCLUDE = `${OVERLAY_DIR}/include`;
export const OVERLAY_ARCHIVE = `${OVERLAY_DIR}/lib/libc23compat.a`;

/** Flags shared by every compile step: explicit target, no colour codes. */
export const TARGET_FLAGS: readonly string[] = NATIVE
  ? ["-fno-color-diagnostics"]
  : ["--target=wasm32-wasip1", "-fno-color-diagnostics"];

/**
 * Same limits as the browser experiment's link step: a 64 MiB memory ceiling
 * and a 1 MiB stack placed first, so a stack overflow traps. A native program
 * gets the machine's stack, and NATIVE_ADDRESS_SPACE_KIB.
 */
export const LINK_FLAGS: readonly string[] = NATIVE
  ? []
  : ["-Wl,--max-memory=67108864", "-Wl,--stack-first,-z,stack-size=1048576"];

/** The file that a link step writes, and how the linker reports a failure. */
export const PROGRAM = NATIVE ? "main" : "main.wasm";
export const LINK_ERROR = NATIVE ? /\bld(\.lld)?: error|undefined reference/ : /wasm-ld: error/;

/**
 * The link flags of a unit's test or a lab, for this target. wasi-libc keeps
 * the long double support of printf and scanf in a library of its own,
 * -lc-printscan-long-double; other C libraries have it built in.
 */
export const targetLinkFlags = (flags: readonly string[]): string[] =>
  NATIVE ? flags.filter((flag) => flag !== "-lc-printscan-long-double") : [...flags];

export interface ToolResult {
  readonly ok: boolean;
  readonly output: string;
  readonly files: Tree;
}

type Tool = "clang" | "ar";

// Load the toolchain once, quietly: without a progress callback, the first
// command prints download progress to the console.
let loaded: Promise<unknown> | null = null;
const load = (): Promise<unknown> =>
  (loaded ??= Promise.resolve(commands.clang(undefined, {}, { fetchProgress: () => undefined })));

async function run(tool: Tool, args: string[], files: Tree): Promise<ToolResult> {
  await load();
  const chunks: Uint8Array[] = [];
  const collect = (bytes: Uint8Array | null): void => {
    if (bytes !== null) chunks.push(bytes.slice());
  };
  const output = (): string => Buffer.concat(chunks).toString("utf8");
  try {
    const result = await commands[tool](args, files, {
      stdout: collect,
      stderr: collect,
      decodeASCII: false,
    });
    return { ok: true, output: output(), files: result ?? files };
  } catch (error) {
    if (!(error instanceof Exit)) throw error;
    return { ok: false, output: output(), files };
  }
}

/** Writes a toolchain tree into a directory. */
function writeTree(dir: string, files: Tree): void {
  for (const [name, entry] of Object.entries(files)) {
    const path = join(dir, name);
    if (typeof entry === "string" || entry instanceof Uint8Array) writeFileSync(path, entry);
    else {
      mkdirSync(path);
      writeTree(path, entry);
    }
  }
}

/** Reads a directory back into a toolchain tree. */
function readTree(dir: string): Tree {
  const tree: Tree = {};
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    tree[name] = statSync(path).isDirectory() ? readTree(path) : new Uint8Array(readFileSync(path));
  }
  return tree;
}

/** Runs a native tool on a copy of the tree, in a directory of its own. */
function runNative(command: string, args: string[], files: Tree): ToolResult {
  const dir = mkdtempSync(join(tmpdir(), "c23-native-"));
  try {
    writeTree(dir, files);
    const result = spawnSync(command, args, {
      cwd: dir,
      encoding: "utf8",
      maxBuffer: 256 * 1024 * 1024,
      stdio: ["ignore", "pipe", "pipe"],
    });
    if (result.error !== undefined) throw result.error;
    // Diagnostics first, as -H's list of headers comes before an AST dump.
    return { ok: result.status === 0, output: result.stderr + result.stdout, files: readTree(dir) };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

export const clang = (args: string[], files: Tree): Promise<ToolResult> =>
  NATIVE ? Promise.resolve(runNative(NATIVE_CC, args, files)) : run("clang", args, files);
export const ar = (args: string[], files: Tree): Promise<ToolResult> =>
  NATIVE ? Promise.resolve(runNative("ar", args, files)) : run("ar", args, files);

/** First line of `clang --version`, which names the LLVM release. */
export async function clangVersion(): Promise<string> {
  const { output } = await clang(["--version"], {});
  return output.split("\n")[0]?.trim() ?? "unknown";
}

export interface RunResult {
  /** Exit status, or null when the program trapped. */
  readonly exitCode: number | null;
  readonly stdout: string;
  readonly stderr: string;
  readonly trap: string | null;
}

/**
 * A native program's address space is limited to 512 MiB (`ulimit -v`), as a
 * WebAssembly program's memory is to 64 MiB (LINK_FLAGS), so that a test
 * which runs out of memory when a function leaks, such as free_sized's, fails
 * natively too. The larger limit leaves room for the code, the C library and
 * the stack, which are outside a WebAssembly program's memory.
 */
const NATIVE_ADDRESS_SPACE_KIB = 512 * 1024;

/**
 * Runs a native program with no arguments, an empty stdin and an environment
 * that holds only TZ=UTC, as the WebAssembly programs have no time zone.
 */
function runNativeProgram(program: Uint8Array): RunResult {
  const dir = mkdtempSync(join(tmpdir(), "c23-run-"));
  try {
    const path = join(dir, "program");
    writeFileSync(path, program);
    chmodSync(path, 0o755);
    // The shell sets the limit, then becomes the program.
    const limited = `ulimit -v ${String(NATIVE_ADDRESS_SPACE_KIB)} && exec "$0"`;
    const result = spawnSync("/bin/sh", ["-c", limited, path], {
      cwd: dir,
      env: { TZ: "UTC" },
      encoding: "utf8",
      input: "",
      maxBuffer: 256 * 1024 * 1024,
      timeout: 600_000,
    });
    if (result.error !== undefined && result.signal === null) throw result.error;
    return {
      exitCode: result.status,
      stdout: result.stdout,
      stderr: result.stderr,
      trap: result.signal === null ? null : `signal ${result.signal}`,
    };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Runs a linked program with no arguments, an empty stdin and no files. */
export async function runProgram(wasm: Uint8Array): Promise<RunResult> {
  if (NATIVE) return runNativeProgram(wasm);
  const stdout: Uint8Array[] = [];
  const stderr: Uint8Array[] = [];
  const wasi = new WASI(
    ["program.wasm"],
    [],
    [
      new OpenFile(new File(new Uint8Array(0), { readonly: true })),
      new ConsoleStdout((bytes) => stdout.push(bytes.slice())),
      new ConsoleStdout((bytes) => stderr.push(bytes.slice())),
    ],
  );
  const text = (chunks: Uint8Array[]): string => Buffer.concat(chunks).toString("utf8");
  try {
    const module = await WebAssembly.compile(new Uint8Array(wasm));
    const instance = await WebAssembly.instantiate(module, {
      wasi_snapshot_preview1: wasi.wasiImport,
    });
    const exitCode = wasi.start(instance as unknown as Parameters<typeof wasi.start>[0]);
    return { exitCode, stdout: text(stdout), stderr: text(stderr), trap: null };
  } catch (error) {
    return { exitCode: null, stdout: text(stdout), stderr: text(stderr), trap: String(error) };
  }
}
