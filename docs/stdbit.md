# `<stdbit.h>` in C23

A new header: count, find and round the bits of unsigned integers, and test the byte order of the machine.

Each function has a type-generic form and one form for each unsigned type: `_uc` (`unsigned char`), `_us` (`unsigned short`), `_ui` (`unsigned int`), `_ul` (`unsigned long`) and `_ull` (`unsigned long long`). For example, `stdc_count_ones(x)` picks the form by the type of x, and `stdc_count_ones_uc(x)` converts x to `unsigned char`.

| Function                                                    | Result                                                                                                   |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `stdc_count_ones(x)`, `stdc_count_zeros(x)`                 | How many bits are 1, or 0                                                                                |
| `stdc_leading_ones(x)`, `stdc_leading_zeros(x)`             | How many 1 or 0 bits in a row start the value, from the most significant bit                             |
| `stdc_trailing_ones(x)`, `stdc_trailing_zeros(x)`           | The same from the least significant bit                                                                  |
| `stdc_first_leading_one(x)`, `stdc_first_leading_zero(x)`   | The position of the first such bit from the most significant bit, counting from 1, or 0 if there is none |
| `stdc_first_trailing_one(x)`, `stdc_first_trailing_zero(x)` | The same from the least significant bit                                                                  |
| `stdc_has_single_bit(x)`                                    | Whether x is a power of 2                                                                                |
| `stdc_bit_width(x)`                                         | How many bits it takes to write x, and 0 for 0                                                           |
| `stdc_bit_floor(x)`                                         | The largest power of 2 not greater than x, or 0 for 0                                                    |
| `stdc_bit_ceil(x)`                                          | The smallest power of 2 not less than x, or 0 if it does not fit                                         |

| Macro                                           | What it is                                    |
| ----------------------------------------------- | --------------------------------------------- |
| `__STDC_ENDIAN_NATIVE__`                        | The byte order of the machine                 |
| `__STDC_ENDIAN_LITTLE__`, `__STDC_ENDIAN_BIG__` | The values to compare it with                 |
| `__STDC_VERSION_STDBIT_H__`                     | `202311L`: the header has everything from C23 |

Every value is valid, 0 included. The type-generic forms refuse signed types, `bool` and `_BitInt(N)` of an unusual width. A constant needs the suffix `u`: `stdc_bit_ceil(100u)`.

## Example

```c
#include <stdbit.h>
#include <stdio.h>

int main(void) {
  unsigned int flags = 0b0010'1100;
  printf("%u bits are set\n", stdc_count_ones(flags));
  printf("the lowest is bit %u\n", stdc_first_trailing_one(flags) - 1);
  printf("room for 100 entries: %u\n", stdc_bit_ceil(100u));
  printf("little-endian: %s\n", __STDC_ENDIAN_NATIVE__ == __STDC_ENDIAN_LITTLE__ ? "yes" : "no");
}
```

It prints:

```text
3 bits are set
the lowest is bit 2
room for 100 entries: 128
little-endian: yes
```

## More complete programs

- [Count bits](../labs/library/stdbit-counting/stdbit-counting.c)
- [Find bits](../labs/library/stdbit-first/stdbit-first.c)
- [Powers of 2](../labs/library/stdbit-powers-of-two/stdbit-powers-of-two.c)
- [Byte order](../labs/library/stdbit-endian/stdbit-endian.c)

## Official documentation

- [`<stdbit.h>` on cppreference](https://en.cppreference.com/c/header/stdbit)
- [Draft of the standard, N3220](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3220.pdf), clause 7.18
- The proposal: [Modern bit utilities (N3022)](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3022.htm)
