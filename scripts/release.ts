/**
 * Helpers for `pnpm pack:release` (scripts/pack-release.ts) that need no
 * compiler, so that `pnpm test` can check them: reading the release notes
 * from CHANGELOG.md and reading back the package archive.
 */

/** The text under "## <version>" in CHANGELOG.md, up to the next "## " heading. */
export function changelogSection(changelog: string, version: string): string | null {
  const lines = changelog.split("\n");
  const start = lines.findIndex((line) => line.trim() === `## ${version}`);
  if (start === -1) return null;
  const end = lines.findIndex((line, index) => index > start && line.startsWith("## "));
  const body = lines
    .slice(start + 1, end === -1 ? undefined : end)
    .join("\n")
    .trim();
  return body === "" ? null : body;
}

/**
 * Makes the relative links of Markdown text absolute, from `base`: release
 * notes are shown on the release's page, where a link such as INVENTORY.md
 * would not find the file. Anchors, absolute URLs and mail links are kept.
 */
export function absoluteLinks(markdown: string, base: string): string {
  return markdown.replace(/\]\(([^)\s]+)\)/g, (link, target: string) =>
    /^(?:[a-z][a-z0-9+.-]*:|#|\/)/i.test(target) ? link : `](${base}${target})`,
  );
}

const decoder = new TextDecoder();

/** A NUL-terminated text field of a tar header. */
function field(header: Uint8Array, start: number, length: number): string {
  const raw = header.subarray(start, start + length);
  const end = raw.indexOf(0);
  return decoder.decode(end === -1 ? raw : raw.subarray(0, end));
}

/**
 * The regular files of an uncompressed tar archive (ustar, with pax long
 * names), by path. Directories are skipped; any other kind of entry, such as a
 * link, is refused, since a package must not contain one.
 */
export function readTar(bytes: Uint8Array): Map<string, Uint8Array> {
  const files = new Map<string, Uint8Array>();
  let offset = 0;
  let longPath: string | undefined;
  while (offset + 512 <= bytes.length) {
    const header = bytes.subarray(offset, offset + 512);
    if (header.every((byte) => byte === 0)) break;
    const size = Number.parseInt(field(header, 124, 12).trim() || "0", 8);
    if (!Number.isSafeInteger(size) || offset + 512 + size > bytes.length)
      throw new Error(`tar: entry at byte ${String(offset)} has a bad size`);
    const type = field(header, 156, 1) || "0";
    const prefix = field(header, 345, 155);
    const name = prefix === "" ? field(header, 0, 100) : `${prefix}/${field(header, 0, 100)}`;
    const body = bytes.subarray(offset + 512, offset + 512 + size);
    offset += 512 + Math.ceil(size / 512) * 512;
    if (type === "x") {
      // pax extended header: records "<length> <key>=<value>\n".
      longPath = /(?:^|\n)\d+ path=([^\n]*)\n/.exec(decoder.decode(body))?.[1];
      continue;
    }
    if (type === "g") continue;
    const path = longPath ?? name;
    longPath = undefined;
    if (type === "5") continue;
    if (type !== "0") throw new Error(`tar: ${path} is not a regular file (type ${type})`);
    if (files.has(path)) throw new Error(`tar: ${path} appears twice`);
    files.set(path, body.slice());
  }
  return files;
}
