# `<limits.h>` in C23

The width of every integer type, in bits, without computing it from a maximum.

| Name                                                                                                                                                                         | What it is                                                                    |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `BOOL_WIDTH`, `CHAR_WIDTH`, `SCHAR_WIDTH`, `UCHAR_WIDTH`, `SHRT_WIDTH`, `USHRT_WIDTH`, `INT_WIDTH`, `UINT_WIDTH`, `LONG_WIDTH`, `ULONG_WIDTH`, `LLONG_WIDTH`, `ULLONG_WIDTH` | The width of the type.                                                        |
| `BOOL_MAX`                                                                                                                                                                   | The largest value of `bool`: 1.                                               |
| `BITINT_MAXWIDTH`                                                                                                                                                            | The largest `N` for `_BitInt(N)`. It depends on the compiler and the machine. |
| `__STDC_VERSION_LIMITS_H__`                                                                                                                                                  | `202311L`: the header has everything from C23.                                |

[`<stdint.h>`](stdint.md) has the same macros for its own types.

## Example

```c
#include <limits.h>
#include <stdio.h>

int main(void) {
  printf("bool: %d bit, int: %d bits, long long: %d bits\n", BOOL_WIDTH, INT_WIDTH, LLONG_WIDTH);

  /* The highest bit of an unsigned int, whatever its size. */
  unsigned int highest = 1u << (UINT_WIDTH - 1);
  printf("%u\n", highest);
}
```

It prints:

```text
bool: 1 bit, int: 32 bits, long long: 64 bits
2147483648
```

## Official documentation

- [`<limits.h>` on cppreference](https://en.cppreference.com/c/header/limits)
- [Draft of the standard, N3220](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3220.pdf), clause 5.2.5.3.2 and 7.10
