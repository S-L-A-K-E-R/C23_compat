// The recorded results of the independent tests, INDEPENDENT.md and the list
// of known failures say the same. `pnpm independent` runs the tests themselves.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { KNOWN } from "../independent/known.ts";
import {
  CLOVER_RECORD,
  PAGE,
  PINNED_RECORD,
  page,
  readRecord,
  surprises,
} from "../independent/record.ts";
import { GROUPS } from "../independent/result.ts";

const pinned = readRecord(PINNED_RECORD);
if (pinned === null) throw new Error("independent/results/c23-compat.json is missing");

describe("the independent tests", () => {
  it("have recorded results for every group", () => {
    for (const group of GROUPS) expect(pinned.groups[group]?.passed, group).toBeGreaterThan(20);
  });

  it("fail exactly where known.ts says why", () => {
    expect(surprises(pinned, () => true)).toEqual([]);
  });

  it("are explained once each", () => {
    const ids = KNOWN.flatMap((known) => known.ids);
    expect(ids.length).toBe(new Set(ids).size);
  });

  it("have their results in INDEPENDENT.md (otherwise run pnpm independent --record)", () => {
    expect(readFileSync(PAGE, "utf8") === page(pinned, readRecord(CLOVER_RECORD))).toBe(true);
  });
});
