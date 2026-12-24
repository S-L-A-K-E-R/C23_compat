# `<inttypes.h>` in C23

Macros for binary conversions, to print and read the integer types of `<stdint.h>` in base 2.

| Name                                                                    | What it does                                                      |
| ----------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `PRIb8` … `PRIb64`, `PRIbLEAST8` …, `PRIbFAST8` …, `PRIbMAX`, `PRIbPTR` | The `printf` conversion that prints the type in binary.           |
| `PRIB8` … and the same endings                                          | The same with the prefix `0B`, when the conversion has `#`.       |
| `SCNb8` … and the same endings                                          | The `scanf` conversion that reads the type in binary.             |
| `strtoimax`, `strtoumax`, `wcstoimax`, `wcstoumax`                      | Read numbers with the prefix `0b` or `0B`, for base 0 and base 2. |
| `__STDC_VERSION_INTTYPES_H__`                                           | `202311L`: the header has everything from C23.                    |

C23 also has a shorter way to print these types, `%w32d`: see [`<stdio.h>`](stdio.md).

## Example

```c
#include <inttypes.h>
#include <stdio.h>

int main(void) {
  uint16_t flags = 0b1010'0000'0000'0101;
  printf("%016" PRIb16 "\n", flags);
  printf("%#" PRIb16 "\n", flags);
  printf("%jd\n", strtoimax("0b101", nullptr, 0));
}
```

It prints:

```text
1010000000000101
0b1010000000000101
5
```

## More complete programs

- [Print in binary](../labs/library/printf-binary/printf-binary.c)
- [Read binary numbers](../labs/library/scanf-binary/scanf-binary.c)
- [Convert strings with `0b`](../labs/library/strtol-binary/strtol-binary.c)

## Official documentation

- [`<inttypes.h>` on cppreference](https://en.cppreference.com/c/header/inttypes)
- [Draft of the standard, N3220](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3220.pdf), clause 7.8
- The proposal: [Formatted input and output of binary integer numbers (N2630)](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n2630.pdf)
