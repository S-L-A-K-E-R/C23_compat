# Changelog

Every release of c23-compat, newest first. [Releases](README.md#releases) explains the version numbers, what each release contains and how to check a download.

## 0.1.0

The first release from this repository. The module and its history come from `packages/c23-compat` of Klisson's browser IDE ([Klisson-net/website_ide](https://github.com/Klisson-net/website_ide) at `dd9621f`), where it was written from 7 to 14 December 2026.

- **27 units** for the C library of `@yowasp/clang` 21.1.4-3 (wasi-libc `93bd1f60`, target `wasm32-wasip1`): `<stdbit.h>`, `memset_explicit`, `memccpy` and `strndup`, `free_sized`, `memalignment`, `strfromd` and its relatives, `call_once`, `timegm` and the `_r` time functions, `timespec_getres`, the `<stdint.h>` widths, `0b` in `strtol` and its relatives, `%b`, `%wN` and `%wfN` in the `printf` and `scanf` families, the `PRIb` and `SCNb` macros, and every C23 addition to `<math.h>`, `<float.h>` and `<tgmath.h>` but the optional ones. With the overlay, 110 of the 145 C23 library items that [INVENTORY.md](INVENTORY.md) tracks are provided, against 11 without it.
- **71 C23 labs**, 37 of the language and 34 of the library, each a commented example and a test.
- **The same overlay** as Klisson's last build of the module: its 42 files and `manifest.json` are byte for byte the same.
- **MIT-0** for the whole repository, scripts and tests included.
- **Checks on every pull request**: the units in C23 and C2y, the inventory and header checks, the C17 check, the labs, the cross-check with glibc, the accuracy check with GNU MPFR, and the checks themselves: 155 planted faults, each of which must be caught or missed as recorded ([Planted faults](README.md#planted-faults)).

Not yet: a native musl target in CI, planned before 1.0.0.
