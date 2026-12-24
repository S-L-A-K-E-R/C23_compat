# `<stdio.h>` in C23

`printf` and `scanf` know binary numbers, and integer types by their width.

| Conversion                        | What it does                                                                     |
| --------------------------------- | -------------------------------------------------------------------------------- |
| `%b`                              | Prints or reads an `unsigned int` in binary. `%#b` adds the prefix `0b`.         |
| `%B`                              | The same for printing, with the prefix `0B`.                                     |
| `%w8d`, `%w16d`, `%w32d`, `%w64d` | The types `int8_t` to `int64_t`, also with `i`, `u`, `o`, `x`, `X`, `b` and `B`. |
| `%wf8d` … `%wf64d`                | The types `int_fast8_t` to `int_fast64_t`.                                       |
| `%i` with `scanf`                 | Also reads numbers with the prefix `0b`.                                         |
| `_PRINTF_NAN_LEN_MAX`             | The longest text that `printf` writes for a NaN.                                 |
| `__STDC_VERSION_STDIO_H__`        | `202311L`: the header has everything from C23.                                   |

They work in all functions of the two families, such as `snprintf`, `vfprintf` and `sscanf`, and in the wide ones of [`<wchar.h>`](wchar.md). `<inttypes.h>` has macros for binary conversions: see [`<inttypes.h>`](inttypes.md).

**A warning you can ignore:** Clang 21 and 22 do not know `%w32d` yet. With `-Wall` they warn about it, although the program is right.

## Example

```c
#include <stdio.h>

int main(void) {
  printf("%b, %#b, %08b\n", 10u, 10u, 10u);

  unsigned int value;
  if (sscanf("1010", "%b", &value) == 1) printf("%u\n", value);

  int number;
  if (sscanf("0b1010", "%i", &number) == 1) printf("%d\n", number);
}
```

It prints:

```text
1010, 0b1010, 00001010
10
10
```

## More complete programs

- [Print in binary](../labs/library/printf-binary/printf-binary.c)
- [Read binary numbers](../labs/library/scanf-binary/scanf-binary.c)
- [Formats for a width](../labs/library/exact-width-formats/exact-width-formats.c)

## Official documentation

- [`<stdio.h>` on cppreference](https://en.cppreference.com/c/header/stdio)
- [Draft of the standard, N3220](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3220.pdf), clause 7.23
- The proposal: [Formatted input and output of binary integer numbers (N2630)](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n2630.pdf)
- The proposal: [Specific width length modifier (N2680)](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n2680.pdf)
