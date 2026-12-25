/**
 * `pnpm pack:release [<version>]`: makes the files of a release in release/.
 *
 *   release/c23-compat-<version>.tgz            the package, as `pnpm pack` writes it
 *   release/c23-compat-<version>.manifest.json  its dist/manifest.json: the SHA-256 of
 *                                               every overlay file
 *   release/SHA256SUMS                          SHA-256 of the two files above, in the
 *                                               format that `sha256sum -c` reads
 *   release/NOTES.md                            the release notes: the version's section
 *                                               of CHANGELOG.md and the files
 *
 * It builds the overlay first (scripts/build.ts), so the package holds what this
 * commit gives with the pinned toolchain. Then it reads the archive back and checks
 * that it holds exactly the expected files, and that every overlay file in it has the
 * SHA-256 that the manifest records.
 *
 * With a version, as the release workflow gives it, the version must be the one in
 * package.json, and CHANGELOG.md must have a section for it. CI runs it without one,
 * on every pull request, to check the package.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import type { OverlayManifest } from "./overlay.ts";
import { absoluteLinks, changelogSection, readTar } from "./release.ts";
import { NATIVE } from "./toolchain.ts";
import { PACKAGE_ROOT, loadUnits } from "./units.ts";

const RELEASE_DIR = join(PACKAGE_ROOT, "release");
/** The texts of the package: package.json lists them, or pnpm adds them by itself. */
const DOCUMENTS = ["CHANGELOG.md", "LICENSE", "README.md", "package.json", "units/LICENSE"];
const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(-[0-9A-Za-z.-]+)?$/;

function fail(message: string): never {
  console.error(`pack:release: ${message}`);
  process.exit(1);
}

const sha256 = (bytes: Uint8Array): string => createHash("sha256").update(bytes).digest("hex");

const pkg = JSON.parse(readFileSync(join(PACKAGE_ROOT, "package.json"), "utf8")) as {
  name: string;
  version: string;
  repository: { url: string };
};
/** The repository's web address, from package.json: https://github.com/<owner>/<name>. */
const repository = pkg.repository.url.replace(/^git\+/, "").replace(/\.git$/, "");
if (NATIVE)
  fail("a release holds the overlay for the pinned toolchain: run it without C23_COMPAT_TARGET.");
const args = process.argv.slice(2);
if (args.length > 1 || args.some((arg) => arg.startsWith("-")))
  fail("usage: pnpm pack:release [<version>], for example pnpm pack:release 0.1.0.");
const requested = args[0];
if (requested?.startsWith("v") === true)
  fail(`give the version without its "v", as in ${requested.slice(1)}.`);
if (!SEMVER.test(pkg.version)) fail(`package.json's version "${pkg.version}" is not x.y.z.`);
if (requested !== undefined && requested !== pkg.version) {
  fail(
    `asked to release ${requested}, but package.json has ${pkg.version}. ` +
      "Change the version in package.json and CHANGELOG.md in a pull request first (MAINTAINING.md, Releases).",
  );
}
const notes = changelogSection(
  readFileSync(join(PACKAGE_ROOT, "CHANGELOG.md"), "utf8"),
  pkg.version,
);
if (requested !== undefined && notes === null)
  fail(`CHANGELOG.md has no "## ${pkg.version}" section to use as the release notes.`);

// Build the overlay, then pack it with the documents.
execFileSync(process.execPath, [join(PACKAGE_ROOT, "scripts", "build.ts")], {
  cwd: PACKAGE_ROOT,
  stdio: "inherit",
});
const manifestBytes = readFileSync(join(PACKAGE_ROOT, "dist", "manifest.json"));
const manifest = JSON.parse(manifestBytes.toString("utf8")) as OverlayManifest;
rmSync(RELEASE_DIR, { recursive: true, force: true });
mkdirSync(RELEASE_DIR);
execFileSync("pnpm", ["pack", "--pack-destination", RELEASE_DIR], {
  cwd: PACKAGE_ROOT,
  stdio: ["ignore", "ignore", "inherit"],
  shell: process.platform === "win32",
});

// Read the package back and check what it holds.
const archiveName = `${pkg.name}-${pkg.version}.tgz`;
const archive = readFileSync(join(RELEASE_DIR, archiveName));
const entries = readTar(gunzipSync(archive));
const expected = [
  ...DOCUMENTS,
  "dist/manifest.json",
  ...Object.keys(manifest.files).map((path) => `dist/${path}`),
  // The library's sources, to build it for another version of the C library.
  ...loadUnits().flatMap((unit) =>
    [...unit.sources.keys(), ...unit.privateHeaders.keys()].map(
      (name) => `units/${unit.id}/src/${name}`,
    ),
  ),
].sort();
const found = [...entries.keys()]
  .map((path) => (path.startsWith("package/") ? path.slice("package/".length) : `../${path}`))
  .sort();
const missing = expected.filter((path) => !found.includes(path));
const extra = found.filter((path) => !expected.includes(path));
if (missing.length > 0) fail(`${archiveName} lacks ${missing.join(", ")}.`);
if (extra.length > 0) fail(`${archiveName} has files it should not: ${extra.join(", ")}.`);
for (const [path, digest] of Object.entries(manifest.files)) {
  const bytes = entries.get(`package/dist/${path}`);
  if (bytes === undefined || sha256(bytes) !== digest)
    fail(`${archiveName}: dist/${path} does not match dist/manifest.json.`);
}
const packedManifest = entries.get("package/dist/manifest.json");
if (packedManifest === undefined || Buffer.compare(packedManifest, manifestBytes) !== 0)
  fail(`${archiveName}: dist/manifest.json differs from the one just built.`);

// The manifest, the checksums and the notes.
const manifestName = `${pkg.name}-${pkg.version}.manifest.json`;
writeFileSync(join(RELEASE_DIR, manifestName), manifestBytes);
const sums = [archiveName, manifestName]
  .map((name) => `${sha256(readFileSync(join(RELEASE_DIR, name)))}  ${name}\n`)
  .join("");
writeFileSync(join(RELEASE_DIR, "SHA256SUMS"), sums);
writeFileSync(
  join(RELEASE_DIR, "NOTES.md"),
  [
    absoluteLinks(
      notes ?? "(CHANGELOG.md has no section for this version yet.)",
      `${repository}/blob/v${pkg.version}/`,
    ),
    "",
    "## Files",
    "",
    `- \`${archiveName}\`: the package. Its \`dist/c23-compat/\` folder is the overlay, built with ${manifest.toolchain} (\`${manifest.clang}\`) for the target wasm32-wasip1 and the standards ${manifest.standards.join(" and ")}.`,
    `- \`${manifestName}\`: the package's \`dist/manifest.json\`, with the SHA-256 of each of the ${String(Object.keys(manifest.files).length)} overlay files.`,
    "- `SHA256SUMS`: the SHA-256 of both files. After downloading them, `sha256sum -c SHA256SUMS` checks them.",
    "",
    `[Using it](${repository}#using-it) explains how to install the package or use the overlay from a plain Clang command line.`,
    "",
  ].join("\n"),
);
console.log(
  `Wrote release/ for ${pkg.name} ${pkg.version}:\n${sums}` +
    `${archiveName} holds ${String(found.length)} files; every overlay file matches the manifest.`,
);
