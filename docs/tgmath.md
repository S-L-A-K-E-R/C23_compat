# `<tgmath.h>` in C23

Type-generic macros for the new functions of [`<math.h>`](math.md), and for more types of arguments.

| What                                                    | Example                                                                                                                        |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| A macro for each new function of `<math.h>`             | `sinpi(0.5f)` calls `sinpif`, `sinpi(0.5L)` calls `sinpil`                                                                     |
| Macros that choose by their name the type of the result | `fadd`, `fsub`, `fmul`, `fdiv`, `ffma`, `fsqrt` give a `float`, and `dadd`, `dsub`, `dmul`, `ddiv`, `dfma`, `dsqrt` a `double` |
| Integers of any width as arguments                      | `sqrt((_BitInt(40))2)` calls `sqrt`                                                                                            |
| `conj` of a real number                                 | A complex number with −0 as its imaginary part                                                                                 |
| `__STDC_VERSION_TGMATH_H__`                             | `202311L`: the header has everything from C23                                                                                  |

The new macros have the names of the functions: `sinpi`, `cospi`, `tanpi`, `asinpi`, `acospi`, `atanpi`, `atan2pi`, `exp10`, `exp2m1`, `exp10m1`, `logp1`, `log2p1`, `log10p1`, `pown`, `powr`, `rootn`, `compoundn`, `rsqrt`, `roundeven`, `fromfp`, `ufromfp`, `fromfpx`, `ufromfpx`, `fmaximum`, `fminimum`, `fmaximum_mag`, `fminimum_mag`, `fmaximum_num`, `fminimum_num`, `fmaximum_mag_num`, `fminimum_mag_num`, `nextup`, `nextdown` and `llogb`.

Classification macros such as `iszero` are type-generic in `<math.h>` itself.

## Example

```c
#include <stdio.h>
#include <tgmath.h>

#define TYPE(x) _Generic((x), float: "float", double: "double", long double: "long double")

int main(void) {
  printf("sinpi(0.5f) is a %s\n", TYPE(sinpi(0.5f)));
  printf("sinpi(0.5) is a %s\n", TYPE(sinpi(0.5)));
  printf("fadd(1.0L, 2.0L) is a %s\n", TYPE(fadd(1.0L, 2.0L)));
}
```

It prints:

```text
sinpi(0.5f) is a float
sinpi(0.5) is a double
fadd(1.0L, 2.0L) is a float
```

## More complete programs

- [The new macros](../labs/library/tgmath/tgmath.c)

## Official documentation

- [`<tgmath.h>` on cppreference](https://en.cppreference.com/c/header/tgmath)
- [Draft of the standard, N3220](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3220.pdf), clause 7.27
- The proposal: [Floating-point extensions, part 1 (N2314)](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n2314.pdf)
- The proposal: [Floating-point extensions, part 4 (N2401)](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n2401.pdf)
