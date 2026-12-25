# Using C23_compat, in detail

[README.md](README.md) says what C23_compat is and how to start, and [example/my_project](example/my_project) is a project to copy. This page has everything else: other ways to install it, what each unit adds, how it works inside and what its limits are.

- [Which compiler it needs](#which-compiler-it-needs)
- [As a package](#as-a-package)
- [From a plain Clang command line](#from-a-plain-clang-command-line)
- [Building it yourself](#building-it-yourself)
- [With a newer C library](#with-a-newer-c-library)
- [The manifest](#the-manifest)
- [What each unit adds](#what-each-unit-adds)
- [How it works](#how-it-works)
- [Known limits](#known-limits)

## Which compiler it needs

C23_compat is an **overlay**: extra headers and a small static library that sit beside the C library, never a modified copy of it. It is built for one toolchain: the Clang and the wasi-libc of `@yowasp/clang` 21.1.4-3, which each release's manifest names. Use it with a Clang of the same major version, 21, and that C library, and only for programs compiled with `-std=c23` or `-std=c2y`. For older standards, leave it out: it would add nothing.

## As a package

Each [release](MAINTAINING.md#releases) publishes the package as a file that pnpm and npm install from its address, as they install a package from a registry:

```sh
pnpm add --save-dev https://github.com/S-L-A-K-E-R/C23_compat/releases/download/v1.1.0/c23-compat-1.1.0.tgz
```

The lockfile records the file's hash (`integrity` in `pnpm-lock.yaml`), and `pnpm install --frozen-lockfile` refuses a download whose bytes differ, so the project always gets the release it pinned. Moving to another release means changing the address. No account is needed: the package is not on the npm registry.

The package holds no JavaScript. Its `dist/c23-compat/` folder is the overlay, and `dist/manifest.json` describes it ([The manifest](#the-manifest)). A Node.js script finds them through the package's exports:

```js
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const manifest = fileURLToPath(import.meta.resolve("c23-compat/manifest.json"));
const dist = dirname(manifest); // holds c23-compat/, at the paths the manifest lists
```

[example/my_project](example/my_project) is a complete project that does this: it compiles a program with the overlay and runs it.

## From a plain Clang command line

1. Download the release's files, check them, and take the overlay out of the package. This writes `c23-compat/`, the overlay, and its `manifest.json`:

   ```sh
   base=https://github.com/S-L-A-K-E-R/C23_compat/releases/download/v1.1.0
   curl -L -O "$base/c23-compat-1.1.0.tgz" -O "$base/c23-compat-1.1.0.manifest.json" -O "$base/SHA256SUMS"
   sha256sum -c SHA256SUMS      # on macOS: shasum -a 256 -c SHA256SUMS
   tar -xzf c23-compat-1.1.0.tgz --strip-components=2 package/dist
   ```

2. Make a sysroot of the C library that the overlay was checked with. `@yowasp/clang` holds it in `gen/llvm-resources.tar`, and `npm pack @yowasp/clang@21.1.4-3` downloads that package. Keep only the archive's two `wasm32-wasip1` folders: its `include` folder also holds the pinned Clang's own headers, which would hide those of your Clang.

   ```sh
   npm pack @yowasp/clang@21.1.4-3
   tar -xzf yowasp-clang-21.1.4-3.tgz --strip-components=2 package/gen/llvm-resources.tar
   mkdir -p yowasp wasi-sysroot/include wasi-sysroot/lib
   tar -xf llvm-resources.tar -C yowasp
   cp -r yowasp/include/wasm32-wasip1 wasi-sysroot/include/
   cp -r yowasp/lib/wasm32-wasip1 wasi-sysroot/lib/
   ```

3. Compile with the overlay's include directory, and give its library after the program's files, as the manifest's `compileFlags` and `linkInputs` say. Then run the program with a WASI runtime such as [Wasmtime](https://wasmtime.dev/):

   ```sh
   clang --target=wasm32-wasip1 --sysroot=wasi-sysroot -std=c23 -pedantic-errors \
     -isystem c23-compat/include main.c c23-compat/lib/libc23compat.a -o main.wasm
   wasmtime main.wasm
   ```

   The linker takes from the library only what the program calls: a program that uses none of the additions links to the same bytes as without the overlay. A program that formats `long double` values, with `strfroml` or `printf("%Lf")`, also needs `-lc-printscan-long-double`.

Clang also needs its runtime library for WebAssembly, `libclang_rt.builtins`. Debian's and Ubuntu's package for it, `libclang-rt-21-dev-wasm32`, installs it as `lib/wasi/libclang_rt.builtins-wasm32.a` in Clang's resource folder, where Clang 21 does not look for `wasm32-wasip1`. Link it yourself by ending the command with `-nodefaultlibs -lc /usr/lib/llvm-21/lib/clang/21/lib/wasi/libclang_rt.builtins-wasm32.a` (with `-lc-printscan-long-double` before `-lc` when needed).

Done this way with Clang 21.1.8 and Wasmtime 51, a program that uses `<stdbit.h>`, `%b`, `memset_explicit`, `strfromd`, `strfroml`, `sinpi` and `roundeven` prints what C23 says; without the overlay it does not compile (`'stdbit.h' file not found`); and a C17 program, or a C23 program that uses no addition, links to the same bytes with and without it. The [labs](labs/README.md#from-a-plain-command-line) build the same way.

## Building it yourself

```sh
pnpm install --frozen-lockfile
pnpm build        # writes dist/manifest.json and dist/c23-compat/
```

`pnpm build` uses the pinned toolchain, and its output is reproducible: on the commit of a release, it writes the files of that release's package, byte for byte. With `C23_COMPAT_TARGET=native`, it builds the overlay for the computer's musl instead, with the units that musl needs, and the manifest names that target as its `toolchain` ([Other C libraries](MAINTAINING.md#other-c-libraries)).

## With a newer C library

The overlay's library is compiled for one version of wasi-libc, and a newer one can differ in what the library relies on: `int_fast16_t` has 16 bits in the pinned one and 32 in later ones. With another version of Clang or wasi-libc, use the headers of the package as they are, and compile the library again from its sources, which the package has in `units/<unit>/src/`:

```sh
for file in units/*/src/*.c; do
  name=$(echo "$file" | tr / _)
  clang --target=wasm32-wasip1 --sysroot=wasi-sysroot -std=c23 -O2 \
    -isystem dist/c23-compat/include -c "$file" -o "${name%.c}.o"
done
llvm-ar rcs libc23compat.a units_*.o
```

The checks of this repository cover the pinned toolchain only, so run the [labs](labs/README.md) with yours. [Clover Notebook](https://ide.clover-notebook.net) uses the overlay this way: [modern-sysroot.mjs](https://github.com/clover-notebook/website-ide/blob/main/scripts/modern-sysroot.mjs) compiles the library again for Clang 22 and a newer wasi-libc.

## The manifest

`dist/manifest.json` describes the overlay:

| Field                     | What it gives                                                                                                     |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `format`, `formatVersion` | `"klisson-c23-compat"` and `0`: the manifest format, which a runtime must know                                    |
| `toolchain`               | The toolchain the overlay was built and checked with, such as `@yowasp/clang 21.1.4-3`                            |
| `clang`                   | That compiler's `clang --version` line                                                                            |
| `standards`               | The `-std` values that get the overlay: `c23` and `c2y`                                                           |
| `compileFlags`            | Arguments for every compile step: `-isystem c23-compat/include`                                                   |
| `linkInputs`              | Files for the link step, after the program's object files: `c23-compat/lib/libc23compat.a`                        |
| `units`                   | Each unit, with the [inventory](INVENTORY.md) items it provides                                                   |
| `files`                   | The SHA-256 of every overlay file, by path; paths, flags and inputs are relative to the folder above `c23-compat` |

A runtime that uses the overlay:

1. verifies each file against its SHA-256 in `files`, and refuses the overlay if one differs or is missing;
2. checks that `toolchain` is the compiler it runs, and refuses the overlay otherwise;
3. for a program whose standard is in `standards`, places `c23-compat/` in the compiler's working directory, adds `compileFlags` to every compile step and adds `linkInputs` after the program's object files on the link step;
4. for every other standard, adds nothing.

The overlay is 72 files, 292 KB uncompressed (the library is 215 KB).

## What each unit adds

[INVENTORY.md](INVENTORY.md) lists all 149 C23 library items this module tracks, with each one's status in the pinned C library, with the overlay, and the unit that covers it. For `@yowasp/clang` 21.1.4-3 (wasi-libc `93bd1f60`):

| Unit                                                 | Adds                                                                                                                                                             | Kind                         |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| [`stdbit`](units/stdbit)                             | `<stdbit.h>`: all 14 function families for the 5 unsigned types, the type-generic forms (which also accept `unsigned _BitInt(8/16/32/64)`) and the endian macros | New header and functions     |
| [`memset_explicit`](units/memset_explicit)           | `memset_explicit` in `<string.h>`                                                                                                                                | New function                 |
| [`string-posix-names`](units/string-posix-names)     | `memccpy`, `strndup` declared in `<string.h>`                                                                                                                    | Declarations only            |
| [`free_sized`](units/free_sized)                     | `free_sized`, `free_aligned_sized` in `<stdlib.h>`                                                                                                               | New functions                |
| [`memalignment`](units/memalignment)                 | `memalignment` in `<stdlib.h>`                                                                                                                                   | New function                 |
| [`strfrom`](units/strfrom)                           | `strfromd`, `strfromf`, `strfroml` in `<stdlib.h>`                                                                                                               | New functions                |
| [`call_once`](units/call_once)                       | `call_once`, `once_flag`, `ONCE_FLAG_INIT` in `<stdlib.h>`                                                                                                       | New function and definitions |
| [`time-posix-names`](units/time-posix-names)         | `gmtime_r`, `localtime_r`, `timegm` declared in `<time.h>`                                                                                                       | Declarations only            |
| [`timespec_getres`](units/timespec_getres)           | `timespec_getres` in `<time.h>`                                                                                                                                  | New function                 |
| [`stdint-widths`](units/stdint-widths)               | `INT8_WIDTH` … `WINT_WIDTH` in `<stdint.h>`                                                                                                                      | Macros only                  |
| [`strtol-binary`](units/strtol-binary)               | `0b` and `0B` prefixes in `strtol`, `strtoll`, `strtoul`, `strtoull`, `strtoimax`, `strtoumax` and the six `wcsto*` equivalents                                  | Replaced functions           |
| [`printf-c23`](units/printf-c23)                     | `%b`, `%B`, `%wN` and `%wfN` in the 14 `printf` and `wprintf` functions; `_PRINTF_NAN_LEN_MAX` in `<stdio.h>`                                                    | Replaced functions           |
| [`scanf-c23`](units/scanf-c23)                       | `%b`, `0b` for `%i`, `%wN` and `%wfN` in the 12 `scanf` and `wscanf` functions                                                                                   | Replaced functions           |
| [`inttypes-binary`](units/inttypes-binary)           | `PRIb…`, `PRIB…` and `SCNb…` in `<inttypes.h>`                                                                                                                   | Macros only                  |
| [`math-rounding`](units/math-rounding)               | `roundeven`, `fromfp`, `ufromfp`, `fromfpx`, `ufromfpx` and `FP_INT_*` in `<math.h>`                                                                             | New functions                |
| [`math-minmax`](units/math-minmax)                   | `fmaximum`, `fminimum` and their `_mag`, `_num` and `_mag_num` forms in `<math.h>`                                                                               | New functions                |
| [`math-ieee-bits`](units/math-ieee-bits)             | `nextup`, `nextdown`, `llogb`, `canonicalize`, `FP_LLOGB0`, `FP_LLOGBNAN`, `iscanonical`, `issignaling`, `issubnormal`, `iszero` in `<math.h>`                   | New functions and macros     |
| [`float-snan`](units/float-snan)                     | `FLT_SNAN`, `DBL_SNAN`, `LDBL_SNAN` and `*_IS_IEC_60559` in `<float.h>`                                                                                          | Macros only                  |
| [`math-narrowing`](units/math-narrowing)             | `fadd`, `fsub`, `fmul`, `fdiv`, `ffma`, `fsqrt` and their `…l` and `d…l` forms in `<math.h>`: one operation rounded once to a narrower type                      | New functions                |
| [`math-pi`](units/math-pi)                           | `sinpi`, `cospi`, `tanpi`, `asinpi`, `acospi`, `atanpi` and `atan2pi` in `<math.h>`: trigonometric functions that measure angles in half-revolutions             | New functions                |
| [`math-exp-log-pow`](units/math-exp-log-pow)         | `exp2m1`, `exp10m1`, `log2p1`, `log10p1`, `logp1`, `compoundn`, `pown`, `powr`, `rootn` and `rsqrt` in `<math.h>`, and `exp10` declared and correctly rounded    | New and replaced functions   |
| [`math-iseqsig`](units/math-iseqsig)                 | `iseqsig` in `<math.h>`: the equality comparison for which a NaN argument is a domain error                                                                      | New macro                    |
| [`tgmath-c23`](units/tgmath-c23)                     | the type-generic macros of `<tgmath.h>` for the functions C23 adds to `<math.h>`, 46 from `acospi` to `dsqrt`                                                    | Macros only                  |
| [`tgmath-conj-real`](units/tgmath-conj-real)         | `conj` in `<tgmath.h>` with a real argument: the complex conjugate, whose imaginary part is −0, as the `conj` function gives                                     | Changed macros               |
| [`tgmath-bit-precise`](units/tgmath-bit-precise)     | bit-precise integer arguments, `_BitInt(N)`, for the 60 type-generic macros that `<tgmath.h>` had before C23, such as `sin` and `pow`                            | Changed macros               |
| [`math-version`](units/math-version)                 | `__STDC_VERSION_MATH_H__`, which tells a program that `<math.h>` has everything C23 requires                                                                     | Version macro                |
| [`tgmath-version`](units/tgmath-version)             | `__STDC_VERSION_TGMATH_H__`, which tells a program that `<tgmath.h>` has everything C23 requires                                                                 | Version macro                |
| [`search-const`](units/search-const)                 | `memchr`, `strchr`, `strpbrk`, `strrchr`, `strstr`, `bsearch` and the five `wcs…` and `wmemchr` searches return a pointer to `const` when they are given one     | Changed result types         |
| [`uchar-char8`](units/uchar-char8)                   | `char8_t`, `mbrtoc8` and `c8rtomb` in `<uchar.h>`                                                                                                                | New type and functions       |
| [`assert-variadic`](units/assert-variadic)           | `assert(...)` with commas outside parentheses, as in `assert((int[2]){1, 2}[1] == 2)`                                                                            | Changed macro                |
| [`fenv-modes`](units/fenv-modes)                     | `fesetexcept`, `fetestexceptflag`, `fegetmode`, `fesetmode`, `femode_t` and `FE_DFL_MODE` in `<fenv.h>`                                                          | New functions                |
| [`limits-bool-max`](units/limits-bool-max)           | `BOOL_MAX` in `<limits.h>`, the largest value of `bool`                                                                                                          | New macro                    |
| [`header-versions`](units/header-versions)           | `__STDC_VERSION_*_H__` for 11 other headers that C23 changed, from `<assert.h>` to `<wchar.h>`                                                                   | Version macros               |
| [`header-versions-wasi`](units/header-versions-wasi) | The same for `<float.h>`, `<limits.h>`, `<stdarg.h>`, `<stddef.h>` and `<string.h>`, which are complete with wasi-libc but not with musl                         | Version macros               |

"Declarations only" means the C library already contains the function but declares it only for POSIX or GNU programs, so a strict `-std=c23` program cannot call it. "Changed macros" means the unit changes what macros of the C library's own header do, where C23 requires it, and nothing else. A "Version macro" unit defines a header's `__STDC_VERSION_*_H__` macro once the C library and the other units give the header everything C23 requires of it, which `pnpm check` verifies.

With these units, the C library has every C23 item that the standard requires and this target can have. One is still missing: `__STDC_VERSION_SETJMP_H__`, since the pinned toolchain's `<setjmp.h>` only gives an error (`setjmp` needs WebAssembly exceptions, which the toolchain leaves off). `TIME_MONOTONIC` and its relatives are optional in C23 and not planned.

`totalorder`, `totalordermag`, `getpayload`, `setpayload` and `setpayloadsig` are not planned. C23 declares them only for implementations that define `__STDC_IEC_60559_BFP__` and programs that define `__STDC_WANT_IEC_60559_EXT__` (Annex F). This target defines neither, because WebAssembly has no floating-point exceptions or rounding modes. Apart from them, and from the decimal and `_FloatN` functions, which C23 also makes optional, the overlay gives `<math.h>` everything C23 lists.

## How it works

For a program compiled with `-std=c23` or `-std=c2y`, and only then, the compiler gets the overlay:

```text
c23-compat/include/stdbit.h                          a new header, copied from units/stdbit/include
c23-compat/include/string.h                          generated wrapper (below)
c23-compat/include/__klisson_c23compat/<unit>/string.h  one unit's additions to <string.h>
c23-compat/lib/libc23compat.a                        every unit's src/*.c, compiled
```

and two arguments: `-isystem c23-compat/include` on every compile step and `c23-compat/lib/libc23compat.a` on the link step. A generated wrapper looks like this:

```c
#include_next <string.h>          /* the C library's own header, unchanged */
#if defined(__STDC_VERSION__) && __STDC_VERSION__ >= 202311L
#include <__klisson_c23compat/memset_explicit/string.h>
#include <__klisson_c23compat/string-posix-names/string.h>
#endif
```

Properties that `pnpm check` verifies on every run:

- **Nothing changes for older standards.** C17 and earlier programs never get the overlay, and even if they did, the wrappers add nothing below C23: a C17 program that names its own function `memalignment` builds to the same bytes either way.
- **Nothing is added that a program does not use.** A C23 program that calls none of these functions links to exactly the same bytes with and without the overlay. The linker takes a function from the archive only when the program calls it.
- **The build is reproducible.** Two builds produce identical files (SHA-256 in `dist/manifest.json`).
- **Strict C23 is respected.** Every unit's test compiles with `-std=c23` and `-std=c2y`, `-pedantic-errors -Wall -Wextra -Werror`.
- **The headers match C23 exactly.** Each function has its C23 type, each header declares exactly the names C23 lists for it (plus reserved ones), a program may define ordinary names as macros before including it, and it can be included in any order and more than once.

[CONFORMANCE.md](CONFORMANCE.md) maps each C23 requirement to the check that covers it. [Replacing a function the C library already has](MAINTAINING.md#replacing-a-function-the-c-library-already-has) explains how `printf` gets `%b`.

## Known limits

- **`strfroml` formats like `printf("%Lf")`:** in this toolchain both need the program to be linked with `-lc-printscan-long-double`, or the C library stops the program with a message. Whether to link it always is up to your project.
- **Invalid `strfrom*` formats.** C23 leaves anything other than `%[.precision]` followed by one of `a A e E f F g G` undefined. These functions store an empty string, set `errno` to `EINVAL` and return -1.
- **Clang 21 crashes on `fmaximum_numl` and `fminimum_numl`.** It treats them as builtins and cannot lower the long double ones for WebAssembly. Unit `math-minmax` declares them with an assembler name, which makes Clang call the function instead. Remove that once the pinned Clang compiles `__builtin_fmaximum_numl`.
- **No floating-point exceptions.** WebAssembly has none, so the "invalid" and "inexact" exceptions that C23 describes for `fromfp`, `fromfpx` and signaling NaNs cannot be observed. `fromfp` and its relatives raise them where `<fenv.h>` defines them; the `fmaximum` family and `canonicalize` do not, and would need to on a target with exceptions. `iseqsig` with a NaN argument is a domain error, which raises "invalid" too, so here it changes nothing: `errno` stays as it was, since `math_errhandling` has no `MATH_ERRNO` (glibc, whose `math_errhandling` has it, sets `errno` to `EDOM`).
- **`math_errhandling` promises exceptions that do not exist.** The C library sets it to `MATH_ERREXCEPT`, and every C standard since C99 then requires `<fenv.h>` to define `FE_DIVBYZERO`, `FE_INVALID` and `FE_OVERFLOW` (C23 7.12 paragraph 20). This target's `<fenv.h>` cannot, since WebAssembly has no floating-point exceptions, and `MATH_ERRNO` would not be true either: the C library's math functions never set `errno`. So a program that tests `math_errhandling & MATH_ERREXCEPT` and then uses `FE_INVALID` does not compile, in every C standard. Unit `math-version` still defines `__STDC_VERSION_MATH_H__`, because C23 did not change this and the header had the same limit in C17.
- **The C library's `long double` exponentials and logarithms only have `double` precision.** On this target `expl`, `expm1l`, `logl`, `log1pl`, `log2l`, `log10l` and `powl` convert to `double` and back, so their results can be about 2⁶⁰ ulps off, and they overflow at the `double` limits; only `exp2l` of these is a real binary128 function. The hyperbolic functions built on them, `sinhl`, `coshl`, `tanhl`, `asinhl`, `acoshl` and `atanhl`, have the same precision: up to about 2⁶³ ulps off on 200 random arguments each. C23 did not change them, so this module leaves them as they are (fixing them would be a task of its own), but its own `long double` functions do not use them: `exp2m1l`, `log2p1l`, `logp1l` and the others are correctly rounded. `logp1l` and `log1pl` are therefore the same function but not the same results; `logp1` and `logp1f` are `log1p` and `log1pf` exactly, within 0.75 ulp.
- **`long double` exponentials, logarithms and powers are slow.** binary128 arithmetic is done in software in WebAssembly, and the unit's `long double` functions take about 12 to 17 µs a call, and 22 to 24 µs for the powers (3 µs for `rsqrtl`), where the C library's `exp2l` takes 1.5 µs; the `double` and `float` ones take 40 to 100 ns, and 140 to 250 ns for the powers (15 ns for `rsqrt`).
- **`long double` powers are correctly rounded except, in theory, within about 2⁻²⁷ ulp of halfway.** Their error before the last rounding is measured, not proven, and is far too small to be seen otherwise: no such result is known. The `double` and `float` powers check their error bound on every call and compute again in `long double` when it is not small enough (Ziv's strategy). The measurements are in [CONFORMANCE.md](CONFORMANCE.md).
- **`asinpil`, `acospil`, `atanpil` and `atan2pil` are within 2 ulps, not correctly rounded.** They divide the C library's `asinl`, `acosl`, `atanl` and `atan2l` by π, and keep those functions' error: up to 1.75 ulps in the tests. Every other π function, including the `float` and `double` forms of these four, is within 0.501 ulp and correctly rounded in almost every case. Correctly rounded `long double` forms would need their own approximations of the arc functions; they can come later if a course needs them.
- **The C library's `fma` loses the sign of a zero when the product underflows.** `fma(-0x1p-600, 0x1p-600, 0.0)` returns +0, where the exact result is negative and rounds to −0 (glibc gives −0). C23 did not change `fma`, so this module leaves it as it is; the narrowing `ffma`, `ffmal` and `dfmal` do not depend on it. Not reported upstream yet.
- **`call_once` for one thread.** The unit defines `call_once` for `wasm32-wasip1` only, where wasi-libc lacks it and programs have one thread, so it is not safe for threads. With musl, which defines its own, safe for threads, the unit only declares it in `<stdlib.h>`.
- **The searches are macros in C23.** `strchr`, `bsearch` and the other nine keep the `const` of their argument through a macro of the same name, as C23 allows and glibc 2.43 does. So a comma in an argument needs parentheses around it when it has none: `bsearch((&(struct item){"x", 1}), …)`. `&strchr` and `(strchr)(s, c)` reach the function itself.
- **`fegetmode` and `fesetmode` handle the rounding direction only**, the one control mode that musl knows. WebAssembly always rounds to nearest and has no exception flags, so there `FE_ALL_EXCEPT` is 0, and Clang refuses `#pragma STDC FENV_ACCESS` and `#pragma STDC FENV_ROUND`.
- **`mbrtoc8` and `c8rtomb` follow the locale**, as all conversions of multibyte characters do. A program starts in the `"C"` locale, which has only the basic characters: call `setlocale(LC_CTYPE, "C.UTF-8")` first to convert others.
- **Checked under Node.js.** The checks run the programs with Node.js's WebAssembly engine and `@bjorn3/browser_wasi_shim`, a WASI host for browsers (with musl, as native programs). The browser tests of Klisson's IDE build and run a strict C23 `<stdbit.h>` program with the overlay in Chromium, Firefox and WebKit.
- **Not everything can be checked automatically.** [CONFORMANCE.md](CONFORMANCE.md#what-the-checks-cannot-prove) lists what the checks cannot prove, such as `restrict` qualifiers (reviewed by hand) and undefined behaviour.
- **Clang 21 does not know `%wN` and `%wfN` yet.** With `-Wformat` (part of `-Wall`) it warns about every `%w32d`, and `-Werror` turns the warning into an error, although the program is valid C23 and runs correctly. Support is pending upstream (llvm-project pull request 199991); until a Clang with it is pinned, an IDE should explain this warning rather than hide it. `%b`, `%B` and the `PRIb`/`SCNb` macros are already checked correctly.
- **Formats with a C23 conversion are slower.** The replacements format each conversion of such a format through the C library separately, so a `printf` with `%b` costs a few C library calls; formats without one cost a single extra check.
- **Numbered arguments (`%1$d`) stop at 9 in `printf` formats with a C23 conversion**, as in musl (its `NL_ARGMAX`), and must not leave gaps or mix with unnumbered ones, as POSIX requires.
