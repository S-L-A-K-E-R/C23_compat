# `<stdint.h>` in C23

The width in bits of every type of this header.

| Name                                                                                                                                 | What it is                                               |
| ------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------- |
| `INT8_WIDTH` … `INT64_WIDTH`, `UINT8_WIDTH` … `UINT64_WIDTH`                                                                         | 8 to 64                                                  |
| `INT_LEAST8_WIDTH`, `INT_LEAST16_WIDTH`, `INT_LEAST32_WIDTH`, `INT_LEAST64_WIDTH`, and the same with `UINT`                          | The width of the smallest type that has as many bits     |
| `INT_FAST8_WIDTH`, `INT_FAST16_WIDTH`, `INT_FAST32_WIDTH`, `INT_FAST64_WIDTH`, and the same with `UINT`, such as `UINT_FAST32_WIDTH` | The width of the type that the C library chose for speed |
| `INTPTR_WIDTH`, `UINTPTR_WIDTH`, `INTMAX_WIDTH`, `UINTMAX_WIDTH`                                                                     | The width of the type                                    |
| `PTRDIFF_WIDTH`, `SIZE_WIDTH`, `SIG_ATOMIC_WIDTH`, `WCHAR_WIDTH`, `WINT_WIDTH`                                                       | The width of types from other headers                    |
| `__STDC_VERSION_STDINT_H__`                                                                                                          | `202311L`: the header has everything from C23            |

[`<limits.h>`](limits.md) has the same macros for `int` and the other basic types.

## Example

```c
#include <stdint.h>
#include <stdio.h>

int main(void) {
  printf("size_t: %d bits, a pointer: %d bits\n", SIZE_WIDTH, UINTPTR_WIDTH);
  static_assert(SIZE_WIDTH <= UINTMAX_WIDTH);
}
```

It prints:

```text
size_t: 32 bits, a pointer: 32 bits
```

## Official documentation

- [`<stdint.h>` on cppreference](https://en.cppreference.com/c/header/stdint)
- [Draft of the standard, N3220](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3220.pdf), clause 7.22
