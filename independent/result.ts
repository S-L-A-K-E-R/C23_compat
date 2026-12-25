/** What a test of another project showed. */
export interface Result {
  readonly group: Group;
  /** Such as "glibc/stdlib/tst-strfrom.c" or "glibc/math/pown (float)". */
  readonly id: string;
  /**
   * skipped: the test itself says that it needs something this target lacks.
   */
  readonly status: "passed" | "failed" | "skipped";
  /** How many values or conditions it compared, where the test counts them. */
  readonly checks?: number;
  /** How many conditions the C library fails on its own, without the overlay. */
  readonly already?: number;
  /** The first message of a test that did not pass. */
  readonly detail?: string;
}

export const GROUPS = ["math", "library", "headers", "language"] as const;
export type Group = (typeof GROUPS)[number];
export type Report = (result: Result) => void;

/** The first line that says what went wrong. */
export function firstError(output: string): string {
  const lines = output
    .split("\n")
    .filter((line) => line.trim() !== "" && !line.startsWith("wasi:"));
  return (lines.find((line) => /error/.test(line)) ?? lines[0] ?? "").trim().slice(0, 200);
}
