# `<stdckdint.h>` in C23

A new header: integer arithmetic that tells you when the result does not fit.

| Name                           | What it does                                                |
| ------------------------------ | ----------------------------------------------------------- |
| `bool ckd_add(&result, a, b)`  | Stores a + b in `result`. Returns `true` if it did not fit. |
| `bool ckd_sub(&result, a, b)`  | The same for a − b.                                         |
| `bool ckd_mul(&result, a, b)`  | The same for a × b.                                         |
| `__STDC_VERSION_STDCKDINT_H__` | `202311L`: the header has everything from C23.              |

The calculation is exact, whatever the types of a, b and `result`, which may all differ. When the result does not fit, `result` gets the value wrapped around to its width. The types can be any integer type except plain `char`, `bool`, `_BitInt(N)` and enumerations.

## Example

```c
#include <limits.h>
#include <stdckdint.h>
#include <stdio.h>

int main(void) {
  int sum;
  if (ckd_add(&sum, INT_MAX, 1)) puts("INT_MAX + 1 does not fit in an int");
  if (!ckd_add(&sum, 40, 2)) printf("40 + 2 = %d\n", sum);
}
```

It prints:

```text
INT_MAX + 1 does not fit in an int
40 + 2 = 42
```

## More complete programs

- [Safe sizes and sums](../labs/library/checked-arithmetic/checked-arithmetic.c)

## Official documentation

- [`<stdckdint.h>` on cppreference](https://en.cppreference.com/c/header/stdckdint)
- [Draft of the standard, N3220](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3220.pdf), clause 7.20
- The proposal: [Towards integer safety (N2683)](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n2683.pdf)
