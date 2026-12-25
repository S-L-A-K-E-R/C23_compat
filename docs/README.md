# The C23 library

What C23 added to the C standard library, header by header, with a program to try for each. Everything here works with the C library of WebAssembly and this repository's [overlay](../README.md), and all of it is checked on every change.

To use it, compile as C23 (`-std=c23`) with the overlay, as [Using it](../README.md#using-it) says, and include the header as usual.

## By header

| Header                          | What C23 added                                                                |
| ------------------------------- | ----------------------------------------------------------------------------- |
| [`<assert.h>`](assert.md)       | Conditions with commas                                                        |
| [`<fenv.h>`](fenv.md)           | Modes and flags of the floating-point environment, separately                 |
| [`<float.h>`](float.md)         | Signaling NaNs, the largest normalized value, a check for IEEE 754            |
| [`<inttypes.h>`](inttypes.md)   | Binary conversions for `printf` and `scanf`                                   |
| [`<limits.h>`](limits.md)       | The width of each type                                                        |
| [`<math.h>`](math.md)           | Angles in half-turns, powers, roots, rounding, minimum and maximum, narrowing |
| [`<stdarg.h>`](stdarg.md)       | `va_start` with one argument                                                  |
| [`<stdatomic.h>`](stdatomic.md) | `atomic_char8_t`                                                              |
| [`<stdbit.h>`](stdbit.md)       | New: count, find and round bits, and the byte order                           |
| [`<stdckdint.h>`](stdckdint.md) | New: arithmetic that reports an overflow                                      |
| [`<stddef.h>`](stddef.md)       | `nullptr_t` and `unreachable`                                                 |
| [`<stdint.h>`](stdint.md)       | The width of each type                                                        |
| [`<stdio.h>`](stdio.md)         | `%b`, `%w32d` and `%wf32d`                                                    |
| [`<stdlib.h>`](stdlib.md)       | `free_sized`, `memalignment`, `strfromd`, `call_once`, `0b` in `strtol`       |
| [`<string.h>`](string.md)       | `strdup`, `strndup`, `memccpy`, `memset_explicit`, searches that keep `const` |
| [`<tgmath.h>`](tgmath.md)       | Type-generic macros for the new functions                                     |
| [`<time.h>`](time.md)           | `gmtime_r`, `localtime_r`, `timegm`, `timespec_getres`                        |
| [`<uchar.h>`](uchar.md)         | `char8_t`, `mbrtoc8` and `c8rtomb`                                            |
| [`<wchar.h>`](wchar.md)         | Binary numbers and searches that keep `const`, for wide strings               |

`<complex.h>` only gained its version macro, `__STDC_VERSION_COMPLEX_H__`. Headers that C23 changed define `__STDC_VERSION_<NAME>_H__`, `202311L` once they have everything that C23 requires:

```c
#include <stdlib.h>
#if __STDC_VERSION_STDLIB_H__ >= 202311L
/* free_sized, memalignment, strfromd and the others are there. */
#endif
```

## Programs to try

- [The whole library in one program](../labs/library/whole-library/whole-library.c) uses something from every header and checks each result.
- [Which headers are complete](../labs/library/header-versions/header-versions.c) prints the version macro of each header.
- [The labs](../labs/README.md) are short, commented programs, one for each addition to the library and to the language. [COVERAGE.md](../labs/COVERAGE.md) lists them all.

## How it is tested

| Our own tests                                                                                                             | Independent tests                                                                                                                                                                       |
| ------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Written for each function here, with the clause of the standard that each one checks: [CONFORMANCE.md](../CONFORMANCE.md) | Written by [glibc](https://sourceware.org/glibc/) and [GCC](https://gcc.gnu.org/), who know nothing about this repository, with the result of each: [INDEPENDENT.md](../INDEPENDENT.md) |

## What is not available

| What                                                                                              | Why                                                                                                                  |
| ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Floating-point exceptions and rounding directions, `#pragma STDC FENV_ACCESS` and `FENV_ROUND`    | WebAssembly has none. The functions of [`<fenv.h>`](fenv.md) exist and say so.                                       |
| `totalorder`, `totalordermag`, `getpayload`, `setpayload`, `setpayloadsig`                        | Optional in C23, for machines that have those exceptions.                                                            |
| `TIME_MONOTONIC`, `TIME_ACTIVE`, `TIME_THREAD_ACTIVE`                                             | Optional in C23. The C library only has `TIME_UTC`.                                                                  |
| Decimal floating types, and types such as `_Float128` with their functions                        | Optional in C23, and Clang does not have them for WebAssembly.                                                       |
| `<setjmp.h>`, with its macro `__STDC_VERSION_SETJMP_H__`                                          | It needs WebAssembly exceptions, which the toolchain of this repository leaves off.                                  |
| Threads: `<threads.h>`                                                                            | The C library is built without them. `call_once` works, for one thread.                                              |
| Some features of the language, such as `[[unsequenced]]` and storage classes in compound literals | The pinned Clang does not have them. [COVERAGE.md](../labs/COVERAGE.md) lists them, and the checks say when it does. |

[Known limits](../USING.md#known-limits) has the details that rarely matter, such as speed and precision.

## Official documentation

- [What is new in C23](https://en.cppreference.com/w/c/23.html), on cppreference
- [N3220](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3220.pdf), a free working draft of the standard, from just after C23. The pages here give its clause numbers.
- [ISO/IEC 9899:2024](https://www.iso.org/standard/82075.html), the published standard, which is sold by ISO
