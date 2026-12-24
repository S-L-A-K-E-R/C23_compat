# `<float.h>` in C23

New macros describe the floating-point formats more precisely.

Each macro exists for `float`, `double` and `long double`, with the prefix `FLT`, `DBL` or `LDBL`.

| Name                                                        | What it is                                                                                                        |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `FLT_IS_IEC_60559`, `DBL_IS_IEC_60559`, `LDBL_IS_IEC_60559` | 2 when the type has the format and the operations of IEC 60559 (IEEE 754), 1 for the format alone, 0 for neither. |
| `FLT_NORM_MAX`, `DBL_NORM_MAX`, `LDBL_NORM_MAX`             | The largest normalized value.                                                                                     |
| `FLT_SNAN`, `DBL_SNAN`, `LDBL_SNAN`                         | A signaling NaN, which marks a value that must not be used.                                                       |
| `INFINITY`, `NAN`                                           | Now in this header too, not only in `<math.h>`.                                                                   |
| `__STDC_VERSION_FLOAT_H__`                                  | `202311L`: the header has everything from C23.                                                                    |

## Example

```c
#include <float.h>
#include <stdio.h>

int main(void) {
  printf("double has the format of IEEE 754: %s\n", DBL_IS_IEC_60559 >= 1 ? "yes" : "no");
  printf("largest normalized double: %g\n", DBL_NORM_MAX);

  /* INFINITY no longer needs <math.h>. */
  double smallest = INFINITY;
  const double values[] = {3, 1, 2};
  for (size_t i = 0; i < sizeof values / sizeof values[0]; i++)
    if (values[i] < smallest) smallest = values[i];
  printf("smallest: %g\n", smallest);
}
```

It prints:

```text
double has the format of IEEE 754: yes
largest normalized double: 1.79769e+308
smallest: 1
```

## More complete programs

- [The new characteristics](../labs/library/float-characteristics/float-characteristics.c)

## Official documentation

- [`<float.h>` on cppreference](https://en.cppreference.com/c/header/float)
- [Draft of the standard, N3220](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3220.pdf), clause 5.2.5.3.3 and 7.7
- The proposal: [Floating-point extensions, part 1 (N2314)](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n2314.pdf)
