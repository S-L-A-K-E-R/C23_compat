/**
 * The tests of other projects that do not pass, and why. `pnpm independent`
 * fails when a test that is not here fails, and when one that is here passes,
 * so this list says exactly what the tests find.
 */
export interface Known {
  /** What it concerns: the first two are gaps, the others are not. */
  readonly about: "compiler" | "library" | "optional" | "test";
  readonly why: string;
  readonly ids: readonly string[];
}

const gcc = (names: string): string[] => names.split(" ").map((name) => `gcc/gcc.dg/c23-${name}.c`);

export const KNOWN: readonly Known[] = [
  {
    about: "compiler",
    why: "Clang does not treat two definitions of the same structure, union or enumeration as one type everywhere that C23 does, and stops on some of them.",
    ids: gcc(
      "tag-1 tag-2 tag-5 tag-8 tag-alias-6 tag-composite-2 tag-composite-3 tag-composite-4 tag-composite-6 tag-composite-7 tag-composite-8 tag-composite-9 tag-enum-5 tag-enum-7 tag-incomplete-alias-1",
    ),
  },
  {
    about: "compiler",
    why: "Clang does not support `constexpr`, `static` or another storage class in a compound literal, such as `(static int[]){1, 2}`.",
    ids: gcc("complit-2 complit-6 complit-7 complit-9 constexpr-1 constexpr-4"),
  },
  {
    about: "compiler",
    why: "Clang reads the further arguments of `va_start`, which C23 says to ignore.",
    ids: gcc("stdarg-4 stdarg-6 stdarg-7 stdarg-8 stdarg-10"),
  },
  {
    about: "compiler",
    why: "Clang accepts an attribute with a mistake in it, refuses one in a place where C23 allows it, or gives an older date for it.",
    ids: gcc(
      "attr-deprecated-2 attr-deprecated-3 attr-maybe_unused-1 attr-nodiscard-3 attr-syntax-1 attr-syntax-2 attr-syntax-4 has-c-attribute-2",
    ),
  },
  {
    about: "compiler",
    why: "Clang treats `_Atomic` differently in `typeof`, `auto`, `?:` and an enumeration's type.",
    ids: gcc("auto-1 enum-6 qual-7 typeof-1"),
  },
  {
    about: "compiler",
    why: "Clang accepts declarations that C23 does not: `auto` and `constexpr` with several names or a new type in the initializer, a `thread_local` variable defined twice, an enumerator out of range, or a `constexpr` string that does not fit.",
    ids: gcc("auto-3 constexpr-3 constexpr-7 enum-7 thread-local-2"),
  },
  {
    about: "compiler",
    why: "Clang refuses `constexpr` characters above 127 with `-funsigned-char`, and stops with an error of its own at `= {}` for an array without a size.",
    ids: gcc("constexpr-5 empty-init-2"),
  },
  {
    about: "compiler",
    why: "Clang does not say that a `static` function used in a `typeof` is never defined.",
    ids: gcc("typeof-2"),
  },
  {
    about: "test",
    why: "The test uses something that C23 does not have and only GCC accepts: definitions in the style of 1978, `__extension__` in an attribute, or `__has_cpp_attribute` in C.",
    ids: gcc(
      "attr-syntax-6 attr-syntax-7 attr-syntax-8 old-style-definition-1 old-style-definition-3",
    ),
  },
  {
    about: "test",
    why: "The test turns on warnings for the C library's own headers. Those of C23_compat use `#include_next`, an extension that programs never see otherwise.",
    ids: gcc("stddef-2"),
  },
  {
    about: "library",
    why: "wasi-libc has no locales, so no locale has a decimal comma.",
    ids: ["glibc/stdlib/tst-strfrom-locale.c"],
  },
  {
    about: "optional",
    why: "C23 lets a library leave these out: `getpayload`, `long_double_t`, and the monotonic and processor clocks.",
    ids: [
      "glibc/math/test-nan-payload.c",
      "glibc/math/test-flt-eval-method.c",
      "glibc/time/tst-timespec_get.c",
      "glibc/time/tst-timespec_getres.c",
    ],
  },
  {
    about: "optional",
    why: 'C23 leaves the meaning of the text in `nan("123")` to the library, and wasi-libc ignores it.',
    ids: ["glibc/math/test-nan-const.c"],
  },
  {
    about: "test",
    why: "The test is written for glibc only: it expects `int_fast16_t` to be as large as `long`, GCC's own functions, or `fmaxmag`, which C23 does not have.",
    ids: [
      "glibc/stdio-common/tst-printf-intn.c",
      "glibc/wcsmbs/tst-wprintf-intn.c",
      "glibc/stdlib/tst-stdbit-builtins.c",
      "glibc/math/test-tgmath.c",
    ],
  },
  {
    about: "test",
    why: "The test looks for the macro `static_assert`, which C23 replaced with a keyword.",
    ids: ["glibc/conform/<assert.h>"],
  },
];
