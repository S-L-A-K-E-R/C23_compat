# Independent tests

<!-- Written by `pnpm independent --record`. Do not edit it by hand. -->

Tests of C23 that we did not write. They come from the two projects whose C library and compiler most of Linux uses, and they know nothing about C23_compat, so they can find mistakes that our own tests have in common with our code.

**No open source test suite covers all of C23.** These two cover the most: glibc's tests for the library, and GCC's for the language.

## Results

| What is tested | Tests by | C23_compat (Clang 21.1.4) | Clover Notebook (Clang 22.1.8) |
| --- | --- | --- | --- |
| **Math functions**<br>113,418 values compared, one test for each function and type | [glibc](https://sourceware.org/glibc/) | ✅ all 138 pass | ✅ all 138 pass |
| **The rest of the library** | [glibc](https://sourceware.org/glibc/) | 39 of 49 pass | 41 of 49 pass |
| **What each header declares**<br>2,295 names, types and values | [glibc](https://sourceware.org/glibc/) | 24 of 25 pass | 26 of 27 pass |
| **The C23 language** | [GCC](https://gcc.gnu.org/) | 169 of 221 pass | 171 of 221 pass |

Run on 2026-12-25. In the math tests, every result must be the closest value that exists, which is more than C23 asks. Only `acospi`, `asinpi`, `atanpi` and `atan2pi` of `long double` may be the next one.

Of the headers, only what C23_compat changes counts. The C library on its own differs in 805 more places from what glibc's tests expect, such as names from POSIX in a header of C. glibc's lists end with C17, so they show that the older parts of each header stayed as they were.

## What does not pass, and why

### Gaps of the C library

Not something that C23_compat can add.

- wasi-libc has no locales, so no locale has a decimal comma. (`stdlib/tst-strfrom-locale.c`)

### Gaps of the compiler, Clang

C23_compat adds to the library, not to the language, so it cannot change these.

- Clang does not treat two definitions of the same structure, union or enumeration as one type everywhere that C23 does, and stops on some of them. (`c23-tag-1.c`, `c23-tag-2.c`, `c23-tag-5.c`, `c23-tag-8.c`, `c23-tag-alias-6.c`, `c23-tag-composite-2.c`, `c23-tag-composite-3.c`, `c23-tag-composite-4.c`, `c23-tag-composite-6.c`, `c23-tag-composite-7.c`, `c23-tag-composite-8.c`, `c23-tag-composite-9.c`, `c23-tag-enum-5.c`, `c23-tag-enum-7.c`, `c23-tag-incomplete-alias-1.c`)
- Clang does not support `constexpr`, `static` or another storage class in a compound literal, such as `(static int[]){1, 2}`. (`c23-complit-2.c`, `c23-complit-6.c`, `c23-complit-7.c`, `c23-complit-9.c`, `c23-constexpr-1.c`, `c23-constexpr-4.c`)
- Clang reads the further arguments of `va_start`, which C23 says to ignore. (`c23-stdarg-4.c`, `c23-stdarg-6.c`, `c23-stdarg-7.c`, `c23-stdarg-8.c`, `c23-stdarg-10.c`)
- Clang accepts an attribute with a mistake in it, refuses one in a place where C23 allows it, or gives an older date for it. (`c23-attr-deprecated-2.c`, `c23-attr-deprecated-3.c`, `c23-attr-maybe_unused-1.c`, `c23-attr-nodiscard-3.c`, `c23-attr-syntax-1.c`, `c23-attr-syntax-2.c`, `c23-attr-syntax-4.c`, `c23-has-c-attribute-2.c`)
- Clang treats `_Atomic` differently in `typeof`, `auto`, `?:` and an enumeration's type. (`c23-auto-1.c`, `c23-enum-6.c`, `c23-qual-7.c`, `c23-typeof-1.c`)
- Clang accepts declarations that C23 does not: `auto` and `constexpr` with several names or a new type in the initializer, a `thread_local` variable defined twice, an enumerator out of range, or a `constexpr` string that does not fit. (`c23-auto-3.c`, `c23-constexpr-3.c`, `c23-constexpr-7.c`, `c23-enum-7.c`, `c23-thread-local-2.c`)
- Clang refuses `constexpr` characters above 127 with `-funsigned-char`, and stops with an error of its own at `= {}` for an array without a size. (`c23-constexpr-5.c`, `c23-empty-init-2.c`)
- Clang does not say that a `static` function used in a `typeof` is never defined. (`c23-typeof-2.c`)

### Left out, as C23 allows

- C23 lets a library leave these out: `getpayload`, `long_double_t`, and the monotonic and processor clocks. (`math/test-nan-payload.c`, `math/test-flt-eval-method.c`, `time/tst-timespec_get.c`, `time/tst-timespec_getres.c`)
- C23 leaves the meaning of the text in `nan("123")` to the library, and wasi-libc ignores it. (`math/test-nan-const.c`)

### About the test, not about C23

- The test uses something that C23 does not have and only GCC accepts: definitions in the style of 1978, `__extension__` in an attribute, or `__has_cpp_attribute` in C. (`c23-attr-syntax-6.c`, `c23-attr-syntax-7.c`, `c23-attr-syntax-8.c`, `c23-old-style-definition-1.c`, `c23-old-style-definition-3.c`)
- The test turns on warnings for the C library's own headers. Those of C23_compat use `#include_next`, an extension that programs never see otherwise. (`c23-stddef-2.c`)
- The test is written for glibc only: it expects `int_fast16_t` to be as large as `long`, GCC's own functions, or `fmaxmag`, which C23 does not have. (`stdio-common/tst-printf-intn.c`, `wcsmbs/tst-wprintf-intn.c`, `stdlib/tst-stdbit-builtins.c`, `math/test-tgmath.c`)
- The test looks for the macro `static_assert`, which C23 replaced with a keyword. (`conform/<assert.h>`)

### Different in Clover Notebook

- Passes there: `stdio-common/tst-printf-intn.c`, `wcsmbs/tst-wprintf-intn.c`, `c23-empty-init-2.c`, `c23-tag-2.c`

### Not run

- 2: every UTF-8 part passes, then it asks for a locale that wasi-libc does not have.
- 3: the C library's header cannot be used, or has a name that hides the rest.
- 27: about C2y, the standard after C23.
- 18: needs an option or a function that only GCC has.
- 36: depends on something that WebAssembly or this Clang does not have, such as `_Float32`.

## What they found

On their first run, these tests found [seven mistakes in C23_compat](CONFORMANCE.md#found-by-independent-tests) that our own had missed, and two in [Clover Notebook](https://ide.clover-notebook.net), which uses C23_compat with a newer Clang. All of them are corrected, and our own tests now check them too.

## Run them yourself

```sh
pnpm independent
```

It needs Git and Python 3, and takes about ten minutes. The tests are downloaded at a fixed version, and are not part of this repository, because their licences are not ours:

| Project | Version | Licence |
| --- | --- | --- |
| [GNU C Library (glibc)](https://sourceware.org/glibc/) | [`04e750e75b73`](https://github.com/bminor/glibc/tree/04e750e75b73957cf1c791535a3f4319534a52fc) | LGPL-2.1-or-later |
| [GNU Compiler Collection (GCC)](https://gcc.gnu.org/) | [`eb3a5bc50cff`](https://github.com/gcc-mirror/gcc/tree/eb3a5bc50cff199934305bdd8ae0c0c19c5990c5) | GPL-3.0-or-later |

[MAINTAINING.md](MAINTAINING.md#independent-tests) says how it works and how to move to a newer version.

## Other test suites

- [Clang's C23 tests](https://github.com/llvm/llvm-project/tree/main/clang/test/C/C23), one for each paper that changed C. They test Clang itself, and Clang's own releases already run them.
- [Gnulib](https://www.gnu.org/software/gnulib/) tests many C23 functions, most of them with the same authors as glibc's.
- [LLVM's C library](https://libc.llvm.org/) has tests in C++ for its own functions.
- The suites that compiler makers buy, such as [SuperTest](https://solidsands.com/products/supertest), cover more of the standard, but are not open source.
