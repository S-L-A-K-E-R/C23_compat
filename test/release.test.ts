// Fast checks of the release helpers (scripts/release.ts). `pnpm pack:release`
// runs them on the real package.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { absoluteLinks, changelogSection, readTar } from "../scripts/release.ts";

const encoder = new TextEncoder();

/** One 512-byte tar header with the fields readTar reads. */
function header(name: string, size: number, type: string, prefix = ""): Uint8Array {
  const block = new Uint8Array(512);
  block.set(encoder.encode(name), 0);
  block.set(encoder.encode(`${size.toString(8).padStart(11, "0")}\0`), 124);
  block.set(encoder.encode(type), 156);
  block.set(encoder.encode("ustar\0"), 257);
  block.set(encoder.encode(prefix), 345);
  return block;
}

/** One pax record, "<length> <key>=<value>\n", where the length counts the whole record. */
function paxRecord(key: string, value: string): string {
  const rest = ` ${key}=${value}\n`;
  let length = rest.length + 1;
  while (String(length).length + rest.length !== length)
    length = String(length).length + rest.length;
  return `${String(length)}${rest}`;
}

/** A tar archive of the given entries, each padded to 512 bytes, then two empty blocks. */
function tar(entries: readonly [Uint8Array, string][]): Uint8Array {
  const blocks: Uint8Array[] = [];
  for (const [block, body] of entries) {
    blocks.push(block);
    const bytes = encoder.encode(body);
    const padded = new Uint8Array(Math.ceil(bytes.length / 512) * 512);
    padded.set(bytes);
    blocks.push(padded);
  }
  blocks.push(new Uint8Array(1024));
  const archive = new Uint8Array(blocks.reduce((total, block) => total + block.length, 0));
  let offset = 0;
  for (const block of blocks) {
    archive.set(block, offset);
    offset += block.length;
  }
  return archive;
}

describe("changelogSection", () => {
  const changelog = "# Changelog\n\nIntro.\n\n## 0.2.0\n\n- Added.\n\n## 0.1.0\n\n- First.\n";

  it("returns the text of a version's section", () => {
    expect(changelogSection(changelog, "0.2.0")).toBe("- Added.");
    expect(changelogSection(changelog, "0.1.0")).toBe("- First.");
  });

  it("returns null for a missing or empty section, or another version", () => {
    expect(changelogSection(changelog, "0.3.0")).toBeNull();
    expect(changelogSection("## 1.0.0\n\n## 0.9.0\n\n- Old.\n", "1.0.0")).toBeNull();
    expect(changelogSection("## 0.1.0-rc.1\n\n- Candidate.\n", "0.1.0")).toBeNull();
  });

  it("finds the notes of the version in package.json", () => {
    const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as {
      version: string;
    };
    const changelog = readFileSync(new URL("../CHANGELOG.md", import.meta.url), "utf8");
    expect(changelogSection(changelog, pkg.version)).not.toBeNull();
  });
});

describe("absoluteLinks", () => {
  it("makes relative links absolute and keeps the others", () => {
    const base = "https://example.org/blob/v1.0.0/";
    expect(
      absoluteLinks(
        "[a](INVENTORY.md), [b](labs/README.md#x), [c](#here), [d](https://x.org/y), [e](mailto:a@b.c), [f](/root)",
        base,
      ),
    ).toBe(
      "[a](https://example.org/blob/v1.0.0/INVENTORY.md), [b](https://example.org/blob/v1.0.0/labs/README.md#x), [c](#here), [d](https://x.org/y), [e](mailto:a@b.c), [f](/root)",
    );
  });
});

describe("readTar", () => {
  it("reads regular files, long names and prefixes, and skips directories", () => {
    const long = `package/${"d/".repeat(60)}long.txt`;
    const files = readTar(
      tar([
        [header("package/", 0, "5"), ""],
        [header("package/a.txt", 5, "0"), "hello"],
        [header("PaxHeader", paxRecord("path", long).length, "x"), paxRecord("path", long)],
        [header("ignored-name", 3, "0"), "abc"],
        [header("b.txt", 600, "0", "package/dist"), "x".repeat(600)],
      ]),
    );
    expect([...files.keys()]).toEqual(["package/a.txt", long, "package/dist/b.txt"]);
    expect(new TextDecoder().decode(files.get("package/a.txt"))).toBe("hello");
    expect(files.get("package/dist/b.txt")?.length).toBe(600);
  });

  it("refuses links, duplicates and sizes past the end", () => {
    expect(() => readTar(tar([[header("package/link", 0, "2"), ""]]))).toThrow(/not a regular/);
    expect(() =>
      readTar(
        tar([
          [header("package/a.txt", 1, "0"), "a"],
          [header("package/a.txt", 1, "0"), "b"],
        ]),
      ),
    ).toThrow(/twice/);
    expect(() => readTar(header("package/a.txt", 4096, "0"))).toThrow(/bad size/);
  });
});
