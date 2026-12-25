/** What every picture of README.md shares: colours, fonts and the SVG file itself. */
/** The colours of one kind of page, light or dark. */
export interface Look {
  readonly ink: string;
  readonly quiet: string;
  readonly blue: string;
  readonly gray: string;
  readonly empty: string;
  readonly line: string;
  /** The light that crosses the title. */
  readonly shine: string;
}
const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, sans-serif";
export const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace";

export const escape = (text: string): string =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const svg = (width: number, height: number, title: string, body: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${String(width)} ${String(height)}" ` +
  `width="${String(width)}" height="${String(height)}" role="img" font-family="${SANS}">\n` +
  `<title>${escape(title)}</title>\n${body}\n</svg>\n`;
