# c23-compat

C23 library functions that wasi-libc does not have yet, packaged as an overlay of small units, each of which can be removed on its own once the C library provides it.

The overlay sits beside the C library of a Clang toolchain for WebAssembly (`wasm32-wasip1`): extra headers, and a small static library linked before the C library. A program compiled as C23 or C2y then gets `<stdbit.h>`, `printf("%b")`, `memset_explicit`, the new `<math.h>` functions and the other additions that [INVENTORY.md](INVENTORY.md) lists, while a program compiled as C17 or earlier builds to the same bytes as without it. Every unit is tested in C23 and C2y, and 78 [C23 labs](labs/README.md) show, and test, what C23 added.

**Status:** version 1.1.0 ([CHANGELOG.md](CHANGELOG.md)), built and checked for the C library of `@yowasp/clang` 21.1.4-3 (wasi-libc `93bd1f60`). Klisson's browser IDE ([Klisson-net/website_ide](https://github.com/Klisson-net/website_ide)) compiles C23 programs with it. Its checks also run with musl, natively on 64-bit Arm Linux ([Other C libraries](#other-c-libraries)).

**Tasks:** the module was built as REL-01a, REL-01b, REL-01c and REL-01d, its labs as REL-12, and it moved here as REL-11, all in [Klisson's implementation checklist](https://github.com/Klisson-net/project-info/blob/main/TODO.md), which also plans what comes next.

## Why it exists

Clang 21 accepts the whole C23 _language_, but the C library it compiles against, wasi-libc (based on musl), has almost none of the C23 _library_ additions: no `<stdbit.h>`, no `memset_explicit`, no `printf("%b")` (found by Klisson's WEB-01b experiment, see [C standards (C89 to C23)](https://github.com/Klisson-net/website_ide/blob/main/experiments/web-01-clang-wasm/README.md#c-standards-c89-to-c23)). Neither musl 1.2.6 (March 2026) nor the wasi-libc in wasi-sdk 34 (August 2026) adds them. This module fills the gaps for programs compiled as C23 or later, until wasi-libc catches up.

It is an **overlay**: extra headers and a small static library that sit beside the C library, never a modified copy of it. Removing it restores the toolchain exactly as shipped.

## What it provides

[INVENTORY.md](INVENTORY.md) lists all 149 C23 library items this module tracks, with each one's status in the pinned C library, with the overlay, and the unit that covers it. Summary for `@yowasp/clang` 21.1.4-3 (wasi-libc `93bd1f60`):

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
| [`header-versions`](units/header-versions)           | `__STDC_VERSION_*_H__` for 11 other headers that C23 changed, from `<assert.h>` to `<wchar.h>`                                                                   | Version macros               |
| [`header-versions-wasi`](units/header-versions-wasi) | The same for `<float.h>`, `<limits.h>`, `<stdarg.h>`, `<stddef.h>` and `<string.h>`, which are complete with wasi-libc but not with musl                         | Version macros               |

"Declarations only" means the C library already contains the function but declares it only for POSIX or GNU programs, so a strict `-std=c23` program cannot call it. "Changed macros" means the unit changes what macros of the C library's own header do, where C23 requires it, and nothing else. A "Version macro" unit defines a header's `__STDC_VERSION_*_H__` macro once the C library and the other units give the header everything C23 requires of it, which `pnpm check` verifies.

With these units, the C library has every C23 item that the standard requires and this target can have. One is still missing: `__STDC_VERSION_SETJMP_H__`, since the pinned toolchain's `<setjmp.h>` only gives an error (`setjmp` needs WebAssembly exceptions, which the toolchain leaves off). `TIME_MONOTONIC` and its relatives are optional in C23 and not planned.

`totalorder`, `totalordermag`, `getpayload`, `setpayload` and `setpayloadsig` are not planned. C23 declares them only for implementations that define `__STDC_IEC_60559_BFP__` and programs that define `__STDC_WANT_IEC_60559_EXT__` (Annex F). This target defines neither, because WebAssembly has no floating-point exceptions or rounding modes. Apart from them, and from the decimal and `_FloatN` functions, which C23 also makes optional, the overlay gives `<math.h>` everything C23 lists.

## Using it

The overlay is built for one toolchain: the Clang and the wasi-libc of `@yowasp/clang` 21.1.4-3, which each release's manifest names. Use it with a Clang of the same major version, 21, and that C library, and only for programs compiled with `-std=c23` or `-std=c2y`. For older standards, leave it out: it would add nothing.

### As a package

Each [release](#releases) publishes the package as a file that pnpm and npm install from its address, as they install a package from a registry:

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

Klisson's C toolchain bundle does this, and ships the overlay to the browser beside the compiler.

### From a plain Clang command line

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

### Building it yourself

```sh
pnpm install --frozen-lockfile
pnpm build        # writes dist/manifest.json and dist/c23-compat/
```

`pnpm build` uses the pinned toolchain, and its output is reproducible: on the commit of a release, it writes the files of that release's package, byte for byte. With `C23_COMPAT_TARGET=native`, it builds the overlay for the computer's musl instead, with the units that musl needs, and the manifest names that target as its `toolchain` ([Other C libraries](#other-c-libraries)).

### With a newer C library

The overlay's library is compiled for one version of wasi-libc, and a newer one can differ in what the library relies on: `int_fast16_t` has 16 bits in the pinned one and 32 in later ones. With another version of Clang or wasi-libc, use the headers of the package as they are, and compile the library again from its sources, which the package has in `units/<unit>/src/`:

```sh
for file in units/*/src/*.c; do
  name=$(echo "$file" | tr / _)
  clang --target=wasm32-wasip1 --sysroot=wasi-sysroot -std=c23 -O2 \
    -isystem dist/c23-compat/include -c "$file" -o "${name%.c}.o"
done
llvm-ar rcs libc23compat.a units_*.o
```

The checks of this repository cover the pinned toolchain only, so run the [labs](labs/README.md) with yours.

### The manifest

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

## Documentation of the C23 library

[docs/](docs/README.md) describes what C23 added to each header of the standard library: every function, type and macro, an example with its output, links to the official documentation, and what is not available, with the reason. `pnpm labs` builds and runs the examples, and `pnpm test` checks that the pages name every item of the inventory.

## C23 labs

[labs/](labs/README.md) holds short, commented programs that each show one C23 addition, of the language or of the library, with the exact output each prints. They are examples to read and copy (MIT-0), and the C23 test suite: `pnpm labs` builds each one as strict C23 with the overlay and compares its output.

[language.ts](language.ts) lists the features that C23 adds to the language, with the ones the pinned Clang lacks and why, as [inventory.ts](inventory.ts) lists the library additions. [annex-m.ts](annex-m.ts) maps each change of the standard's own list, Annex M.2, to those features and library items. Each feature that the pinned Clang supports and each item that the C library or a unit provides has a lab, which `pnpm test` and `pnpm labs` check; [labs/COVERAGE.md](labs/COVERAGE.md) lists every feature and item with its labs, or the reason that none shows it.

## How it works

For a program compiled with `-std=c23` or `-std=c2y`, and only then, the runtime adds the overlay:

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

### Replacing a function the C library already has

C23 changed some functions that the C library already defines: `printf` gained `%b`, `strtol` reads `0b`. A unit cannot simply define `printf` again, since the C library's archive already does. Instead, its `extends/` header redeclares the function with an assembler name, as glibc does for its own C23 `strtol`:

```c
int printf(const char *restrict, ...) __asm__("__klisson_c23_printf");
```

Because the header does this only under the C23 guard, a C23 program's calls to `printf` link to `__klisson_c23_printf` in `libc23compat.a`, while C17 programs, and the C library's own calls, still reach the C library's `printf`. The prototype is unchanged, so `&printf`, `-Wformat` and the builtin optimisations keep working. The replacement handles only what C23 added and passes everything else to the C library's function, which it reaches by its real name (`__asm__("vfprintf")`). A format without a C23 conversion goes straight to the C library, so its output and speed are exactly the C library's.

The unit lists the functions in `replaces` in `unit.json`. `pnpm check` then verifies (steps 11 and 12) that each is redirected in C23 and C2y and not in C17, that the archive defines every replacement, and that each `same-*.c` program, which uses only what C17 already had, prints the same with and without the overlay.

`pnpm crosscheck` also compares the results with a second implementation, the native glibc. [CONFORMANCE.md](CONFORMANCE.md) maps each C23 requirement to the check that covers it, with the results of planting deliberate faults and the limits of the checks. [UPSTREAM.md](UPSTREAM.md) tracks each unit's upstream patch and holds the quarterly check log.

## Commands

Run them at the root of this repository, after `pnpm install --frozen-lockfile` with the Node.js and pnpm versions that `.nvmrc` and `packageManager` in `package.json` pin.

| Command                                   | What it does                                                                                                                                    |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm check`                              | All checks below, with the pinned toolchain (about two minutes). CI runs it on every pull request.                                              |
| `pnpm crosscheck`                         | Builds each `crosscheck.c` natively and for WebAssembly and compares the output. CI runs it too.                                                |
| `pnpm check --markdown > INVENTORY.md`    | The same, then rewrites [INVENTORY.md](INVENTORY.md). Commit it whenever an item's status changes.                                              |
| `pnpm accuracy`                           | Compares the results of the math functions with GNU MPFR and checks each function's error bound. CI runs it too.                                |
| `pnpm faults`                             | Plants each unit's recorded mistakes, one at a time, and checks that its checks catch them ([Planted faults](#planted-faults)). CI runs it too. |
| `pnpm labs`                               | Builds and runs every [C23 lab](labs/README.md) with the overlay and compares its output. CI runs it too.                                       |
| `pnpm labs --markdown > labs/COVERAGE.md` | The same, then rewrites [labs/COVERAGE.md](labs/COVERAGE.md). Commit it whenever a lab, a feature or an item changes.                           |
| `pnpm build`                              | Writes the overlay and `manifest.json` to `dist/` for the runtime to bundle.                                                                    |
| `pnpm pack:release`                       | Builds and packs the package that a release publishes, in `release/`, and checks it ([Releases](#releases)). CI runs it too.                    |
| `pnpm test`                               | Fast checks without the compiler: units, labs, inventory, generated headers, labs/COVERAGE.md and the units' faults agree.                      |
| `pnpm format:check`                       | Formatting with Prettier, Markdown included (`pnpm format` fixes it).                                                                           |
| `pnpm lint`                               | ESLint with type-aware rules on the scripts and tests; any warning fails.                                                                       |
| `pnpm typecheck`                          | Strict TypeScript on the scripts and tests.                                                                                                     |

`pnpm check`:

1. loads every unit and checks that it only provides items listed in [inventory.ts](inventory.ts), each by one unit;
2. builds the overlay twice and compares the results;
3. probes every inventory item **without** the overlay and compares the result with the `upstream` status recorded in `inventory.ts` (with musl, its `musl` status where it has one);
4. probes every item **with** the overlay: items a unit provides must pass, and nothing else may change;
5. compiles, runs and compares every unit's `test.c` with `test.expected.txt` (or the target's `test.expected.<target>.txt`), in C23 and C2y, checks that each `fail-*.c` is rejected with its expected message, and that the `-O2` assembly of each `asm-*.c` matches its `expect-asm` line;
6. checks that a program using none of it is byte-identical with and without the overlay;
7. checks that a C17 program is byte-identical with and without the overlay, even when it uses the new names for its own functions;
8. checks that each header the overlay adds or extends declares exactly the `identifiers` its units list, plus reserved names, and nothing below C23;
9. checks that the overlay's header text uses no name a program may define as a macro;
10. compiles each of those headers twice, before and after every other standard header;
11. for a unit that `replaces` functions: checks that C23 and C2y programs call the replacements and C17 programs never do, and that the archive defines them;
12. checks that each unit's `same-*.c` prints the same with and without the overlay.

`pnpm crosscheck` compiles each unit's `crosscheck.c` with the native compiler (`clang`, or `KLISSON_NATIVE_CC`) and C library, runs it in UTC, then builds it for WebAssembly with the overlay in C23 and C2y, and requires identical output. CI runs it on Ubuntu 24.04 (Clang 18, glibc 2.39). `--save-native <folder>` only saves the native outputs there, and `--native-outputs <folder>` compares with saved outputs instead of building natively, as the musl run does ([Other C libraries](#other-c-libraries)).

`pnpm accuracy` checks the functions that approximate a mathematical result, such as `fadd` or `sinpi`. Each such unit has an `accuracy.c` that prints one line per case, `function arguments = result`, in C's hexadecimal notation. The script runs it for WebAssembly with the overlay and passes the lines to [`scripts/mpfr-reference.c`](scripts/mpfr-reference.c), a native program built against [GNU MPFR](https://www.mpfr.org/), which computes each exact value and the error of the result in units in the last place (ulps) of its type. Each function's largest error must stay within its bound in `unit.json` (`"accuracy"`); a bound of 0.5 means correctly rounded, so every result must then be the exact value rounded to nearest. NaNs, infinities and signed zeros must match exactly. `pnpm accuracy <unit>` checks only that unit. It needs a native C compiler and MPFR 4.2 or later with its headers (`apt-get install libmpfr-dev` on Debian and Ubuntu, `brew install mpfr` on macOS); CI installs MPFR 4.2.1 on Ubuntu 24.04. MPFR is only a test tool: nothing of it goes into the overlay or into programs.

The probes use the same Clang, LLD and wasi-libc as the browser (`@yowasp/clang`, run by Node.js), and run programs under the IDE's WASI host (`@bjorn3/browser_wasi_shim`).

## Planted faults

A check that passes on code with a known mistake proves nothing. So each unit lists, in `units/<id>/faults.json`, small and plausible mistakes in its own code, such as a wrong constant, `<` for `<=` or a missing case, and `pnpm faults` tests the checks with them. It plants each fault alone, in memory (the files never change), builds the overlay again and runs that unit's checks until one fails: the overlay build itself, then the letters of [CONFORMANCE.md](CONFORMANCE.md#the-checks), A and B (`test.c`), G (`fail-*.c`), H (`asm-*.c`), J (replacements and `same-*.c`), L (the inventory probes of what the unit provides), I (programs that use none of it, and C17 programs), E, D and F (only for a fault in a header, since a fault in `src/` cannot change them), C (`crosscheck.c`) and K (accuracy against MPFR).

```json
{
  "faults": [
    {
      "fault": "stdc_bit_ceil(0) returns 0",
      "file": "src/stdbit.c",
      "replace": "if (value <= 1) return 1;",
      "with": "if (value == 1) return 1;"
    }
  ]
}
```

`fault` says what the mistake is, `file` is one of the unit's `src/*.c`, `src/*.h`, `include/*.h` or `extends/*.h` files, and `replace` must occur in it exactly once. A fault that no check can catch says why in `missed`: a difference that no program can observe on this target, or one that a test still has to be found for ([REL-13](https://github.com/Klisson-net/project-info/blob/main/TODO.md) tracks those of the math units). A fault missed on some targets only gives a note for each of them instead, as in `"missed": {"wasm32-wasip1": "why"}` ([Other C libraries](#other-c-libraries)). `pnpm faults` fails when a fault is not caught, and also when a fault with a `missed` note is caught, so that the note and CONFORMANCE.md are kept true. `pnpm test` checks that every unit lists at least one fault its checks catch, and that each fault's text is still in its file.

`pnpm faults <unit>...` plants only the faults of the units named, `--all` runs every check on each fault to list all that catch it, `--shard 2/4` takes every fourth fault, from the second (CI runs four shards on every pull request), `--no-native` leaves out C and K where no native compiler or MPFR is installed: a fault that only they would catch then shows as unseen instead of failing, and `--native-outputs <folder>` makes C compare with saved outputs, as `pnpm crosscheck` does.

## Other C libraries

The overlay is made for wasi-libc, but its units are portable C, and wasi-libc is built from musl. So the checks also run with musl itself, natively: another compiler build, other headers and other type sizes show where a unit or a test depends on wasm32 by accident. CI does this on every pull request, with Clang 21 and musl 1.2.6 on Alpine Linux 3.25, on GitHub's runner for 64-bit Arm (`aarch64-linux-musl`), in the container that [.github/musl.Dockerfile](.github/musl.Dockerfile) describes. To do the same with Docker:

```sh
pnpm install --frozen-lockfile
docker build --platform linux/arm64 --tag c23-musl - < .github/musl.Dockerfile
docker run --rm --platform linux/arm64 --volume "$PWD:/src" --workdir /src \
  --env C23_COMPAT_TARGET=native --env C23_COMPAT_CC=clang-21 \
  c23-musl node scripts/check.ts
```

On an x86-64 computer, Docker runs the Arm container in an emulator ([QEMU](https://www.qemu.org/); Docker Desktop has it, and on Linux the `qemu-user-static` package installs it), which is much slower: the whole `check`, under a minute on CI's Arm runner, then takes 20 to 30 minutes. The emulator also ignores the memory ceiling that native programs get (512 MiB, so that a test catches a leak as in WebAssembly's 64 MiB), so there `faults` reports the planted fault of `free_sized` as not caught; CI's Arm runner catches it.

`C23_COMPAT_TARGET=native` makes the scripts use the computer's own compiler, `C23_COMPAT_CC` (`clang` by default), with its C library, instead of the pinned toolchain: they build the overlay for it, build every program as a native executable and run it. The container has Node.js but not pnpm, so it runs the scripts in `scripts/` directly: those of `pnpm check`, `pnpm crosscheck`, `pnpm accuracy`, `pnpm faults` and `pnpm build` accept the variable, while `pnpm labs`, `pnpm pack:release` and `pnpm check --markdown` refuse it, because the labs, the releases and INVENTORY.md are for the pinned toolchain. The native C library must be musl, and its `long double` IEEE binary128.

- **Why binary128.** The math units compute their `long double` functions for IEEE binary128, the `long double` of wasm32. 64-bit Arm Linux has the same format. x86-64 Linux has the 80-bit x87 format, for which those units would need other code, so the scripts refuse it.
- **What musl has that wasi-libc lacks, and the reverse.** On a musl target, Clang reads musl's own `<stddef.h>`, `<stdarg.h>`, `<limits.h>`, `<float.h>` and `<tgmath.h>` before its own, so some C23 items differ from wasi-libc, where Clang's headers come first. `inventory.ts` records the status of each such item with musl (`musl`), `pnpm check` verifies it there, and [INVENTORY.md](INVENTORY.md#with-musl) lists them. musl lacks `nullptr_t`, `unreachable`, `va_start` with one argument, the `*_WIDTH` macros of `<limits.h>`, `FLT_NORM_MAX` and its relatives, and `INFINITY` and `NAN` in `<float.h>`, and it declares `strdup` for POSIX and GNU programs only. No unit adds them for musl yet.
- **Units that musl does not need are left out.** musl's own `<tgmath.h>` already accepts bit-precise integers and gives `conj` of a real argument, so the overlay for musl leaves out `tgmath-bit-precise` and `tgmath-conj-real`. It also leaves out `header-versions-wasi`: a header's version macro says that the header has everything C23 requires, which musl's five headers above do not. A unit is left out when the C library provides all its items; a unit that provides some items the C library has and some it lacks would have to be split, and `pnpm check` says so.
- **A test's output can depend on the target.** Where a unit's test prints a size or a limit that differs, such as `size_t: 64 bits`, the unit has a `test.expected.<target>.txt` for that target beside `test.expected.txt`, as [`units/stdint-widths`](units/stdint-widths) has.
- **The cross-check compares with outputs saved from glibc.** Alpine has no glibc, so CI first runs `pnpm crosscheck --save-native glibc-outputs` on its Ubuntu runner, also a 64-bit Arm computer: each `crosscheck.c`, built against glibc, writes its output to that folder. The musl run then compares with those files, `node scripts/crosscheck.ts --native-outputs glibc-outputs`, and so does `pnpm faults` with the same option. `pnpm accuracy` needs MPFR in the container, and the compiler for its reference program in `KLISSON_NATIVE_CC`, as CI's musl job gives them.
- **A planted fault can be missed on one target only.** Its `missed` note then names the targets, as in `"missed": {"aarch64-linux-musl": "why"}`. The fault planted in `call_once` is such a fault: the unit defines `call_once` for wasm32-wasip1 only, since musl defines its own, safe for threads. So is the `math-narrowing` fault that trusts the C library's `fma`, which is the processor's own on 64-bit Arm. The reverse also happens: a `math-ieee-bits` fault is missed on wasm32-wasip1 only, where `long` is as wide as `int`.

The container installs the packages that Alpine Linux 3.25 has on the day, so an update of its musl or Clang can change a result without any change here. `pnpm check` then says what changed, as after a [toolchain upgrade](#when-the-toolchain-is-upgraded): record the new status, or fix the unit, in a pull request of its own. The results with musl are in [CONFORMANCE.md](CONFORMANCE.md#with-musl).

## Layout of a unit

A unit is one folder in `units/`. Nothing else lists the units, so adding or deleting the folder is the whole change.

```text
units/memset_explicit/
  unit.json            title, C23 clause, the inventory items it provides ("provides"),
                       every name C23 adds to the header for them ("identifiers"),
                       and the C library functions it replaces ("replaces", optional)
  extends/string.h     declarations appended to <string.h> (optional)
  include/<name>.h     a header the C library does not have at all (optional)
  src/*.c              definitions compiled into libc23compat.a (optional)
  src/*.h              private headers that only this unit's src/*.c include (optional)
  test.c               a program that exercises everything the unit adds
  test.expected.txt    its exact standard output
  test.expected.<target>.txt
                       its output on a target where it differs (optional), such as
                       test.expected.aarch64-linux-musl.txt (Other C libraries)
  fail-*.c             programs that must not compile (optional); the first line
                       says what the error must contain: // expect-error: ...
  asm-*.c              programs whose -O2 assembly must match a regular expression
                       (optional): // expect-asm: ...
  crosscheck.c         a program whose output must equal a native C library's
  same-*.c             for a unit that replaces functions or changes the C library's
                       own macros: programs using only what C17 had, whose output
                       must not change with the overlay
  accuracy.c           for functions that approximate a result: prints the cases
                       that `pnpm accuracy` compares with MPFR (optional)
  faults.json          mistakes in the unit's code that its checks must catch,
                       which `pnpm faults` plants one at a time (Planted faults)
```

`unit.json` may also give `testLinkFlags` for the unit's test, as `strfrom` does to link the long-double `printf` support, and, with `accuracy.c`, `accuracy`: the largest error `pnpm accuracy` accepts for each function, in ulps, as in `{"fadd{,l}": 0.5}`. `identifiers` may use braces, as in `"stdc_leading_zeros{,_uc,_us}"`, and is empty for a unit that adds reserved names only, such as one that only `replaces` functions or changes the C library's own macros. A unit without `crosscheck.c` must say why in `crossCheckSkipped`, usually because the native C library does not have the function yet.

## Adding a unit

1. Check [INVENTORY.md](INVENTORY.md). If the item is not listed, add it to [inventory.ts](inventory.ts) with a probe and `upstream: "missing"` (or `"hidden"`), and run `pnpm check` to confirm the status.
2. Create `units/<id>/` with `unit.json` (including `identifiers`), the header additions or new header, the sources, `test.c` and `test.expected.txt`, and `crosscheck.c` where the native C library has the function. For a function that approximates a mathematical result, add `accuracy.c` and the `accuracy` bounds. Copy an existing unit of the same kind. In `test.c`, assert each function's exact C23 type, as the other units do.
3. Follow the rules:
   - Declare things only for C23 and later. The wrappers already do this for `extends/`; a new header in `include/` should `#error` below C23, as `stdbit.h` does.
   - Use reserved names (`__klisson_…`, `__KLISSON_…`) for anything that is not part of the standard, and no parameter names in declarations.
   - Do not define a function the C library already defines. Replace it as described in [Replacing a function the C library already has](#replacing-a-function-the-c-library-already-has), list it in `replaces`, keep the C library's behaviour for everything C23 did not change, and add a `same-*.c` that shows it.
   - Change a macro of the C library's own header, as `tgmath-conj-real` does, only where C23 requires it, keep everything else as it was, and add a `same-*.c` that shows it.
   - Define a header's `__STDC_VERSION_*_H__` macro, as `math-version` does, only when every other item of that header in `inventory.ts` is provided, by the C library or a unit, or marked optional (a note that starts with "Optional"). `pnpm check` refuses it otherwise.
   - Where C23 leaves behaviour undefined and the unit chooses something, write it in a comment and test it.
   - Mark every file that ends up in programs `SPDX-License-Identifier: MIT-0` (see [Licence](#licence)).
4. Write a [lab](labs/README.md#adding-a-lab) for what the unit provides, or add its items to the `lab.json` of a lab that already shows them: `pnpm test` fails until every provided item has one.
5. List in `faults.json` plausible mistakes in the unit's code, such as one for each special case, boundary or constant it relies on, and run `pnpm faults <id>`. When a fault is not caught, add the test that catches it; record it as `missed` only when no program can observe it ([Planted faults](#planted-faults)).
6. Run `pnpm check`, `pnpm crosscheck` and, for a unit with `accuracy.c`, `pnpm accuracy`, then `pnpm check --markdown > INVENTORY.md` and `pnpm labs --markdown > labs/COVERAGE.md`, add the unit to [CONFORMANCE.md](CONFORMANCE.md) and its upstream patch to [UPSTREAM.md](UPSTREAM.md), and commit with the task ID. The next [release](#releases) carries the unit.

## Updating a unit

Edit its files and run `pnpm check`. If the output changes on purpose, update `test.expected.txt`, and any `test.expected.<target>.txt`, and explain why in the commit. Then run `pnpm test` and `pnpm faults <id>`: a fault whose text the change removed must be written again for the new code, keeping the same mistake; new code gets faults of its own; and a fault recorded as `missed` that a new test now catches loses its note, and CONFORMANCE.md its line. Any change to a unit changes the overlay, which reaches a project with the next [release](#releases), when the project moves to it. Klisson's browser IDE moves by changing the package's address and hash, then re-pinning its toolchain bundle, as its toolchain README says.

## When the toolchain is upgraded

This module must use the same `@yowasp/clang` version as the compiler it is for: Klisson's browser compiler, today 21.1.4-3, as in Klisson's WEB-01 experiment. The two are upgraded together, here first, with a release, then in Klisson, whose toolchain bundle refuses an overlay built for another compiler. To upgrade here:

1. Change the version of `@yowasp/clang` in `package.json` (`devDependencies`) and run `pnpm install`.
2. Run `pnpm check`. Each difference from the recorded inventory is reported with what to do:

| Message                                                                               | What it means                                   | What to do                                                                                                                                          |
| ------------------------------------------------------------------------------------- | ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `"X": the C library now provides it, so units/U must not.`                            | wasi-libc caught up on X.                       | [Remove](#removing-a-unit) X from unit U (or the whole unit), and set X to `upstream: "provided"` in `inventory.ts`.                                |
| `inventory.ts "X": expected upstream "missing", found "hidden"` (or any other change) | The C library changed X, but no unit covers it. | Record the new status in `inventory.ts`. If X is now provided, the planned task for it may no longer be needed.                                     |
| `units/U/test.c ... does not build cleanly` or a different output                     | The new compiler or library interacts with U.   | Read the diagnostic. A redeclaration conflict usually means the C library now declares the function: check its probe, then remove it from the unit. |
| `units/U defines __STDC_VERSION_X_H__, but <x.h> still lacks "Y"`                     | Y, which C23 requires, is no longer provided.   | Provide Y again (an item was added to the inventory, or a unit was removed), or remove unit U until the header is complete.                         |

3. Run `pnpm labs`. Read a lab that no longer builds cleanly, or prints something else, as a unit's test above. When the new compiler brings a C23 language feature that [language.ts](language.ts) marks unsupported, `pnpm labs` says `language.ts: "X" now compiles with the pinned toolchain`: mark X supported and [write its lab](labs/README.md#adding-a-lab). When only the compiler's message changed (`the probe of "X" is rejected, but not with ...`), check that X is still unsupported and update its `expect`.
4. When `pnpm check` and `pnpm labs` pass, run `pnpm faults` (a new compiler can turn a caught fault into a missed one), regenerate INVENTORY.md and labs/COVERAGE.md, run `pnpm test`, which asks for a lab for any item that the C library now provides, and commit everything together with the toolchain change. The release that follows changes the major version ([Releases](#releases)).

## Removing a unit

When wasi-libc provides what a unit adds, `pnpm check` says so. Then:

1. Delete the unit's folder, `units/<id>/`. If only some of its items are now provided, remove just those declarations, sources, test lines and faults instead, and remove them from `provides`.
2. In `inventory.ts`, set those items to `upstream: "provided"`.
3. Run `pnpm check`, `pnpm check --markdown > INVENTORY.md` and `pnpm labs --markdown > labs/COVERAGE.md`, update the unit table above, remove the unit from [CONFORMANCE.md](CONFORMANCE.md), and note the removal in the [check log](UPSTREAM.md#check-log). The labs stay: they now show what the C library provides.
4. Commit with the task ID of the toolchain upgrade.

Programs need no change: they keep including the standard header and calling the standard function, which now comes from the C library.

## Removing the whole module

When the last unit is gone, because the C library provides everything, or when a project no longer needs any of it, the project stops using the overlay: it no longer adds `compileFlags` and `linkInputs`, and it drops the package. In Klisson's browser IDE, that is the overlay's entry in its toolchain bundle, as its toolchain README says. Programs need no change.

Here, the last row of the [check log](UPSTREAM.md#check-log) then says "module removed", the quarterly check stops, and the repository can be archived. The labs keep showing C23 wherever they are useful.

## Releases

Each release is a Git tag, `v<version>`, and a [GitHub release](https://github.com/S-L-A-K-E-R/C23_compat/releases) with three files:

| File                                 | What it is                                                                                                                                                                                         |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `c23-compat-<version>.tgz`           | The package: the overlay in `dist/c23-compat/`, built with the pinned toolchain, its `dist/manifest.json`, the sources of its library in `units/`, and this README, the licence and the changelog. |
| `c23-compat-<version>.manifest.json` | The package's `dist/manifest.json`: the toolchain it was built with, the standards and flags it is for, its units, and the SHA-256 of every overlay file.                                          |
| `SHA256SUMS`                         | The SHA-256 of the two files above.                                                                                                                                                                |

To check a download, put the files in one folder and run `sha256sum -c SHA256SUMS` (on macOS, `shasum -a 256 -c SHA256SUMS`). A package manager that installs the package from its address records a hash of its own, such as `integrity` in `pnpm-lock.yaml`, and refuses a file that has changed. The package is reproducible: `pnpm pack:release` on the same commit, with the pinned Node.js and pnpm, writes the same bytes, so anyone can build it again and compare. [CHANGELOG.md](CHANGELOG.md) says what each release changed.

**Version numbers** follow [Semantic Versioning](https://semver.org/). The major version changes when a release needs another compiler or C library (a toolchain upgrade) or changes the manifest's format; the minor version when a unit, an item it provides or a lab is added or removed; the patch version for fixes that change no unit's interface. Version 1.0.0 came once the checks ran with the native musl target and planted every recorded fault in CI; before it, the minor version played the major version's role.

### Making a release

1. In a pull request, set `version` in `package.json` and add a `## <version>` section at the top of [CHANGELOG.md](CHANGELOG.md) that says what changed. Merge it once CI passes.
2. In the repository's **Actions** tab, choose **Release**, then **Run workflow** on `main`, and type the version, such as `0.1.0`.
3. The workflow runs every CI check again on that commit, then `pnpm pack:release <version>`, which refuses a version that `package.json` and `CHANGELOG.md` do not both give, builds the overlay, packs it and checks the package against its manifest. Then it creates the tag and the release with its three files, and the changelog section as notes. It refuses a version whose tag already exists.

A published release is never changed: a fix gets a new version. A project that uses the package updates by pinning the new release's address and hash.

## Known limits

- **`strfroml` formats like `printf("%Lf")`:** in this toolchain both need the program to be linked with `-lc-printscan-long-double`, or the C library stops the program with a message. Linking it by default is a profile decision (CORE-02).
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
- **Checked under Node.js.** The checks run the programs with Node.js's WebAssembly engine and `@bjorn3/browser_wasi_shim`, the WASI host of Klisson's browser IDE (with musl, as native programs). Klisson's own browser tests build and run a strict C23 `<stdbit.h>` program with the overlay in Chromium, Firefox and WebKit.
- **Not everything can be checked automatically.** [CONFORMANCE.md](CONFORMANCE.md#what-the-checks-cannot-prove) lists what the checks cannot prove, such as `restrict` qualifiers (reviewed by hand) and undefined behaviour.
- **Clang 21 does not know `%wN` and `%wfN` yet.** With `-Wformat` (part of `-Wall`) it warns about every `%w32d`, and `-Werror` turns the warning into an error, although the program is valid C23 and runs correctly. Support is pending upstream (llvm-project pull request 199991); until a Clang with it is pinned, the IDE should explain this warning rather than hide it. `%b`, `%B` and the `PRIb`/`SCNb` macros are already checked correctly.
- **Formats with a C23 conversion are slower.** The replacements format each conversion of such a format through the C library separately, so a `printf` with `%b` costs a few C library calls; formats without one cost a single extra check.
- **Numbered arguments (`%1$d`) stop at 9 in `printf` formats with a C23 conversion**, as in musl (its `NL_ARGMAX`), and must not leave gaps or mix with unnumbered ones, as POSIX requires.

## Contributing

[CONTRIBUTING.md](CONTRIBUTING.md) says what fits here, how to work and which checks to run. Contributions are licensed under MIT-0, like the rest of the repository. AI assistants also follow [AGENTS.md](AGENTS.md).

## History

Until version 0.1.0, the module lived in `packages/c23-compat` of Klisson's browser IDE ([Klisson-net/website_ide](https://github.com/Klisson-net/website_ide)). It moved here on 2026-12-15 with its history: the first 34 commits of this repository are that folder's commits up to `dd9621f`, split out with `git subtree split`, with their authors, dates and messages. Their task IDs, paths and pull request numbers refer to Klisson's repositories.

## Licence

Everything in this repository is licensed under [MIT-0](LICENSE), the MIT No Attribution licence: the units, whose code ends up inside compiled programs, the [labs](labs/README.md), and the scripts and tests that build and check them. Anyone may use, copy, change and share any of it, in any project, without conditions and without keeping the notice, so programs built with the overlay carry no conditions from it. `units/` and `labs/` hold copies of the same licence, so that a unit or a lab copied on its own keeps it.

GNU MPFR (LGPL-3.0-or-later), which `pnpm accuracy` uses as its reference, is only linked into that native test program and never distributed. The other tools that the scripts use, such as `@yowasp/clang`, are development dependencies: none of them is part of the overlay.

C23 references are to ISO/IEC 9899:2024. The implementation is original; no code was copied from other C libraries.
