// Compiles src/main.c as C23 for WebAssembly, then runs it.
import { Exit, commands } from "@yowasp/clang";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { WASI } from "node:wasi";

/** Reads a folder into the form that this compiler takes files in. */
const readFolder = (folder) =>
  Object.fromEntries(
    readdirSync(folder, { withFileTypes: true }).map((entry) => {
      const path = join(folder, entry.name);
      return [entry.name, entry.isDirectory() ? readFolder(path) : readFileSync(path)];
    }),
  );

// 1. Find C23_compat, and what it asks for.
const manifestPath = fileURLToPath(import.meta.resolve("c23-compat/manifest.json"));
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const files = {
  src: readFolder("src"),
  "c23-compat": readFolder(join(dirname(manifestPath), "c23-compat")),
};

// 2. Compile: its headers go before your files, its library after them.
await commands.clang(undefined, {}, { fetchProgress: () => {} }); // loads it, quietly
const built = await commands
  .clang(
    [
      "--target=wasm32-wasip1",
      "-std=c23",
      ...manifest.compileFlags, // -isystem c23-compat/include
      "src/main.c",
      ...manifest.linkInputs, // c23-compat/lib/libc23compat.a
      "-o",
      "my_project.wasm",
    ],
    files,
  )
  .catch((error) => {
    if (error instanceof Exit) process.exit(1); // the compiler has said what is wrong
    throw error;
  });
writeFileSync("my_project.wasm", built["my_project.wasm"]);

// 3. Run it. A browser or any other WebAssembly runtime works too.
const wasi = new WASI({ version: "preview1" });
const module = await WebAssembly.compile(built["my_project.wasm"]);
wasi.start(await WebAssembly.instantiate(module, wasi.getImportObject()));
