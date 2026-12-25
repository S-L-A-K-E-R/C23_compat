/**
 * The C23 tests of other projects that `pnpm independent` runs. They are
 * downloaded at these commits into `.cache/` and never copied into this
 * repository, whose own licence is MIT-0.
 */
export interface Source {
  readonly name: string;
  readonly page: string;
  readonly repository: string;
  readonly commit: string;
  readonly licence: string;
  /** What to download, as `git sparse-checkout` patterns. */
  readonly paths: readonly string[];
}

export const SOURCES = {
  glibc: {
    name: "GNU C Library (glibc)",
    page: "https://sourceware.org/glibc/",
    repository: "https://github.com/bminor/glibc",
    commit: "04e750e75b73957cf1c791535a3f4319534a52fc",
    licence: "LGPL-2.1-or-later",
    paths: [
      "/math/",
      "/stdlib/",
      "/stdio-common/",
      "/wcsmbs/",
      "/time/",
      "/conform/",
      "/support/check.h",
      "/include/array_length.h",
      "/include/libc-diag.h",
      "/sysdeps/generic/",
    ],
  },
  gcc: {
    name: "GNU Compiler Collection (GCC)",
    page: "https://gcc.gnu.org/",
    repository: "https://github.com/gcc-mirror/gcc",
    commit: "eb3a5bc50cff199934305bdd8ae0c0c19c5990c5",
    licence: "GPL-3.0-or-later",
    paths: ["/gcc/testsuite/gcc.dg/c*", "/gcc/testsuite/gcc.dg/binary-constants-1.c"],
  },
} as const satisfies Record<string, Source>;

export type SourceName = keyof typeof SOURCES;
