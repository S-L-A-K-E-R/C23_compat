/** Runs the WebAssembly programs of the tests. */
import { ConsoleStdout, File, OpenFile, PreopenDirectory, WASI } from "@bjorn3/browser_wasi_shim";

/**
 * Runs a program, which may write files in /data. The status is that of its
 * exit, or the reason why it stopped without one.
 */
export async function run(
  program: Uint8Array,
): Promise<{ status: number | string; output: string }> {
  const chunks: Uint8Array[] = [];
  const collect = (): ConsoleStdout => new ConsoleStdout((bytes) => chunks.push(bytes.slice()));
  const wasi = new WASI(
    ["test"],
    [],
    [new OpenFile(new File([])), collect(), collect(), new PreopenDirectory("/data", new Map())],
    { debug: false },
  );
  const output = (): string => Buffer.concat(chunks).toString("utf8");
  try {
    const module = await WebAssembly.compile(new Uint8Array(program));
    const instance = await WebAssembly.instantiate(module, {
      wasi_snapshot_preview1: wasi.wasiImport,
    });
    const status = wasi.start(instance as unknown as Parameters<typeof wasi.start>[0]);
    return { status, output: output() };
  } catch (error) {
    return { status: String(error), output: output() };
  }
}
