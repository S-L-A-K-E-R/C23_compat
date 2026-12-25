/**
 * The title of README.md as ASCII art: C23 in blue, COMPAT in gray, with a
 * soft light that crosses it now and then. Readers who prefer less motion get
 * it still.
 */
import { MONO, svg, type Look } from "./svg.ts";

const LETTERS: Readonly<Record<string, readonly string[]>> = {
  C: [" ####", "##  #", "##   ", "##   ", "##   ", "##  #", " ####"],
  "2": ["#### ", "   ##", "   ##", " ### ", "##   ", "##   ", "#####"],
  "3": ["#### ", "   ##", "   ##", " ### ", "   ##", "   ##", "#### "],
  O: [" ### ", "## ##", "## ##", "## ##", "## ##", "## ##", " ### "],
  M: ["##   ##", "### ###", "#######", "## # ##", "##   ##", "##   ##", "##   ##"],
  P: ["#### ", "## ##", "## ##", "#### ", "##   ", "##   ", "##   "],
  A: [" ### ", "## ##", "## ##", "#####", "## ##", "## ##", "## ##"],
  T: ["######", "  ##  ", "  ##  ", "  ##  ", "  ##  ", "  ##  ", "  ##  "],
};
/** From the light at the top left to the shade at the bottom right. */
const SHADES = ["@", "%", "#", "X", "x", "o", "="];
/** Each point of a letter is two characters wide, as characters are narrow. */
const STRETCH = 2;
const CELL = { width: 7, height: 13 };

/** The word's characters, with a shadow of dots one character to the right and one down. */
function draw(word: string): string[] {
  const rows = Array.from({ length: 7 }, (_, y) =>
    Array.from(word)
      .map((letter) => LETTERS[letter]?.[y] ?? "")
      .join("  ")
      .replace(/./g, (point) => point.repeat(STRETCH)),
  );
  const width = (rows[0]?.length ?? 0) + 1;
  const filled = (x: number, y: number): boolean => rows[y]?.[x] === "#";
  return Array.from({ length: rows.length + 1 }, (_, y) =>
    Array.from({ length: width }, (_, x) => {
      if (filled(x, y)) return SHADES[Math.min(SHADES.length - 1, y + (x % 3 === 2 ? 1 : 0))];
      return filled(x - 1, y - 1) ? "." : " ";
    }).join(""),
  );
}

export function asciiTitle(look: Look): string {
  // Each character gets its own position, so that no font can shift a line.
  const place = (lines: readonly string[], left: number, wanted: (char: string) => boolean) =>
    lines
      .map((line, y) => {
        const shown = Array.from(line).flatMap((char, x) => (wanted(char) ? [{ char, x }] : []));
        if (shown.length === 0) return "";
        const positions = shown.map(({ x }) => String((left + x) * CELL.width)).join(" ");
        return `<text y="${String((y + 1) * CELL.height)}" x="${positions}">${shown.map(({ char }) => char).join("")}</text>`;
      })
      .join("");
  const first = draw("C23");
  const second = draw("COMPAT");
  const gap = (first[0]?.length ?? 0) + 5;
  /** A faint body behind the characters, which keeps the letters clear on a small screen. */
  const body = (lines: readonly string[], left: number): string =>
    lines
      .flatMap((line, y) =>
        [...line.matchAll(/[^ .]+/g)].map(
          (run) =>
            `M${String((left + run.index) * CELL.width)} ${String(y * CELL.height + 3)}h${String(run[0].length * CELL.width)}v${String(CELL.height)}h-${String(run[0].length * CELL.width)}z`,
        ),
      )
      .join("");
  const letters = (char: string): boolean => char !== " " && char !== ".";
  const shadow = (char: string): boolean => char === ".";
  const width = (gap + (second[0]?.length ?? 0)) * CELL.width;
  const height = 8 * CELL.height + 8;
  const words = place(first, 0, letters) + place(second, gap, letters);
  return svg(
    width,
    height,
    "C23 COMPAT",
    [
      "<style>",
      "@keyframes pass { 0%, 55% { transform: translateX(-260px) } 100% { transform: translateX(1000px) } }",
      ".light { animation: pass 9s ease-in-out infinite }",
      "@media (prefers-reduced-motion: reduce) { .light { animation: none; transform: translateX(-260px) } }",
      "</style>",
      `<linearGradient id="glow"><stop offset="0" stop-color="#fff" stop-opacity="0"/>` +
        `<stop offset="0.5" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`,
      `<mask id="shine" maskUnits="userSpaceOnUse" x="0" y="0" width="${String(width)}" height="${String(height)}">` +
        `<rect class="light" x="0" y="-20" width="220" height="${String(height + 40)}" fill="url(#glow)" transform="translate(-260)"/></mask>`,
      `<g font-family="${MONO}" font-size="12.5" font-weight="700">`,
      `<path fill="${look.blue}" fill-opacity="0.3" d="${body(first, 0)}"/>`,
      `<path fill="${look.gray}" fill-opacity="0.3" d="${body(second, gap)}"/>`,
      `<g fill="${look.gray}" opacity="0.6">${place(first, 0, shadow)}${place(second, gap, shadow)}</g>`,
      `<g fill="${look.blue}">${place(first, 0, letters)}</g>`,
      `<g fill="${look.gray}">${place(second, gap, letters)}</g>`,
      `<g fill="${look.shine}" mask="url(#shine)">${words}</g>`,
      "</g>",
    ].join("\n"),
  );
}
