# Changelog

Every release of c23-compat, newest first. [Releases](MAINTAINING.md#releases) explains the version numbers, what each release contains and how to check a download.

## 1.2.0

C23_compat is now also tested with the C23 tests of other projects: glibc's for the library, and GCC's for the language. [INDEPENDENT.md](INDEPENDENT.md) has the results and the reason for every test that does not pass. They found mistakes that our own checks had missed, all corrected here.

- **Signaling NaNs become quiet**, as C23's Annex F asks, in `roundevenl`, `logp1` and `logp1f`, in `pown` and `compoundn` with the exponent 0, and in `fmaximum_num`, `fminimum_num` and their `float` and `long double` forms, which Clang had replaced with code of its own.
- **`fmaximum_numl` and `fminimum_numl` work with Clang 22**, which made invalid WebAssembly for them.
- **`fromfp` and `fromfpx`** return a NaN for an infinity with every width, also `UINT_MAX`.
- **`scanf` with a size that it does not support**, such as `%w7d`, returns the number of assignments instead of `EOF`, and sets `errno`, as `printf` does.
- **`BOOL_MAX`** in `<limits.h>`, a new unit, `limits-bool-max`. With it, the overlay provides 143 of the 150 items of [INVENTORY.md](INVENTORY.md).
- **`pnpm independent`** runs the tests of glibc and GCC, on every change. They are downloaded at a fixed commit and not part of this repository or the package.
- **34 units** and 225 planted faults, for the same compiler as before, `@yowasp/clang` 21.1.4-3.

## 1.1.0

The C23 library items that were still missing, and documentation for all of them. With the overlay, the C library now has every item that C23 requires and that this toolchain can have: 142 of the 149 that [INVENTORY.md](INVENTORY.md) tracks. Six of the others are optional in C23, and `__STDC_VERSION_SETJMP_H__` needs WebAssembly exceptions, which the pinned toolchain leaves off.

- **UTF-8 characters:** `char8_t`, `mbrtoc8` and `c8rtomb` in `<uchar.h>`.
- **Searches that keep `const`:** `strchr`, `memchr`, `strrchr`, `strpbrk`, `strstr`, `bsearch` and the wide searches return a pointer to `const` when they are given one. They are macros now, as C23 allows, so an argument with a comma that has no parentheses of its own needs some. A program that stored such a result in a pointer that is not `const` no longer compiles, as C23 says.
- **`assert(...)`** takes conditions with commas.
- **Floating-point environment:** `fegetmode`, `fesetmode`, `fesetexcept` and `fetestexceptflag` in `<fenv.h>`.
- **Version macros:** `__STDC_VERSION_*_H__` for 16 more headers, each defined only because the header has everything C23 requires. The overlay for musl leaves out five of them, since musl's own headers are not complete.
- **[Documentation](docs/README.md)** of the C23 library: 19 pages, one for each header, with examples that the checks run and links to the official documentation.
- **7 more labs**, one of which, [whole-library](labs/library/whole-library/whole-library.c), checks something from every header in one program.
- **The package has the sources of its library**, in `units/`, so that a project with a newer C library can compile it for that one ([With a newer C library](USING.md#with-a-newer-c-library)).
- **33 units** and 215 planted faults, for the same compiler as before, `@yowasp/clang` 21.1.4-3. The units of 1.0.0 are unchanged.

## 1.0.0

The checks now also run with musl, natively, on every pull request. With the planted-fault suite of 0.1.0, this is what [Releases](MAINTAINING.md#releases) asked of 1.0.0, and it completes this repository's part of REL-11.

- **musl target.** `C23_COMPAT_TARGET=native` builds and checks the overlay with the computer's Clang and musl. CI runs `check`, `crosscheck`, `accuracy` and `faults` with musl 1.2.6 and Clang 21 on Alpine Linux 3.25 for 64-bit Arm ([Other C libraries](MAINTAINING.md#other-c-libraries)). The overlay for musl leaves out `tgmath-bit-precise` and `tgmath-conj-real`, whose items musl's own `<tgmath.h>` provides, and [INVENTORY.md](INVENTORY.md#with-musl) lists the 9 items whose status differs with musl.
- **Fixes the musl run found.** `stdint-widths` takes the widths of `int_fast16_t` and `int_fast32_t` from the C library's limits, instead of wasm32's 16 and 32 bits. `call_once` is defined for `wasm32-wasip1` only, so that elsewhere the C library's own, safe for threads, is used. `stdbit` no longer needs the C23 macros of `<limits.h>`. Several tests no longer rely on wasm32's headers and sizes.
- **Checks.** A test can have an expected output for one target, a planted fault can be missed on one target only, the cross-check can compare with outputs saved on another computer, and native programs get a 512 MiB memory ceiling, as WebAssembly programs have 64 MiB. The units list 157 planted faults.
- **The same compiler and units as 0.1.0**, for `@yowasp/clang` 21.1.4-3. The overlay's library is byte for byte the same; the `call_once` and `stdint-widths` headers change, but not what they define for `wasm32-wasip1`, so the manifest's hashes of those two files change.

## 0.1.0

The first release from this repository. The module and its history come from `packages/c23-compat` of Klisson's browser IDE ([Klisson-net/website_ide](https://github.com/Klisson-net/website_ide) at `dd9621f`), where it was written from 7 to 14 December 2026.

- **27 units** for the C library of `@yowasp/clang` 21.1.4-3 (wasi-libc `93bd1f60`, target `wasm32-wasip1`): `<stdbit.h>`, `memset_explicit`, `memccpy` and `strndup`, `free_sized`, `memalignment`, `strfromd` and its relatives, `call_once`, `timegm` and the `_r` time functions, `timespec_getres`, the `<stdint.h>` widths, `0b` in `strtol` and its relatives, `%b`, `%wN` and `%wfN` in the `printf` and `scanf` families, the `PRIb` and `SCNb` macros, and every C23 addition to `<math.h>`, `<float.h>` and `<tgmath.h>` but the optional ones. With the overlay, 110 of the 145 C23 library items that [INVENTORY.md](INVENTORY.md) tracks are provided, against 11 without it.
- **71 C23 labs**, 37 of the language and 34 of the library, each a commented example and a test.
- **The same overlay** as Klisson's last build of the module: its 42 files and `manifest.json` are byte for byte the same.
- **MIT-0** for the whole repository, scripts and tests included.
- **Checks on every pull request**: the units in C23 and C2y, the inventory and header checks, the C17 check, the labs, the cross-check with glibc, the accuracy check with GNU MPFR, and the checks themselves: 155 planted faults, each of which must be caught or missed as recorded ([Planted faults](MAINTAINING.md#planted-faults)).

Not yet: a native musl target in CI, planned before 1.0.0.
