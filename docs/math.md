# `<math.h>` in C23

C23 adds more functions to `<math.h>` than to any other header, almost all of them from IEEE 754. Each exists for `double`, for `float` with the suffix `f` and for `long double` with the suffix `l`. [`<tgmath.h>`](tgmath.md) picks the right one by the type of its arguments.

### Angles in half-turns

1 stands for π, or 180 degrees, so right angles give exact results.

| Function                                               | Result                              |
| ------------------------------------------------------ | ----------------------------------- |
| `sinpi(x)`, `cospi(x)`, `tanpi(x)`                     | sin(πx), cos(πx), tan(πx)           |
| `asinpi(x)`, `acospi(x)`, `atanpi(x)`, `atan2pi(y, x)` | The inverse functions, divided by π |

### Exponentials and logarithms

| Function                              | Result                                                                 |
| ------------------------------------- | ---------------------------------------------------------------------- |
| `exp10(x)`                            | 10ˣ                                                                    |
| `exp2m1(x)`, `exp10m1(x)`             | 2ˣ − 1 and 10ˣ − 1, precise for an x close to 0                        |
| `logp1(x)`, `log2p1(x)`, `log10p1(x)` | The logarithm of 1 + x in base e, 2 or 10, precise for an x close to 0 |

### Powers and roots

| Function          | Result                               |
| ----------------- | ------------------------------------ |
| `pown(x, n)`      | xⁿ for an integer n (`long long`)    |
| `powr(x, y)`      | xʸ for x ≥ 0, defined as e^(y log x) |
| `rootn(x, n)`     | The nth root of x                    |
| `compoundn(x, n)` | (1 + x)ⁿ: compound interest          |
| `rsqrt(x)`        | 1 / √x                               |

### Rounding to an integer

| Function                       | Result                                                                                    |
| ------------------------------ | ----------------------------------------------------------------------------------------- |
| `roundeven(x)`                 | The nearest integer, and the even one for a value halfway between two                     |
| `fromfp(x, direction, width)`  | x rounded in a direction, or a NaN if it does not fit in a signed integer of `width` bits |
| `ufromfp(x, direction, width)` | The same for an unsigned integer                                                          |
| `fromfpx`, `ufromfpx`          | The same, and they raise the "inexact" exception when the result differs from x           |

The directions are `FP_INT_UPWARD`, `FP_INT_DOWNWARD`, `FP_INT_TOWARDZERO`, `FP_INT_TONEARESTFROMZERO` and `FP_INT_TONEAREST`.

### Largest and smallest

| Function                                           | With a NaN                                           |
| -------------------------------------------------- | ---------------------------------------------------- |
| `fmaximum(x, y)`, `fminimum(x, y)`                 | Returns a NaN                                        |
| `fmaximum_num(x, y)`, `fminimum_num(x, y)`         | Returns the number                                   |
| `fmaximum_mag(x, y)`, `fminimum_mag(x, y)`         | Returns a NaN. They compare the absolute values      |
| `fmaximum_mag_num(x, y)`, `fminimum_mag_num(x, y)` | Returns the number. They compare the absolute values |

All of them order −0 below +0, which `fmax` and `fmin` need not do.

### Looking at a value

| Name                                                              | Result                                                                                   |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `nextup(x)`, `nextdown(x)`                                        | The next value that the type can hold, above or below x                                  |
| `llogb(x)`                                                        | The exponent of x in base 2, as a `long`. `FP_LLOGB0` for 0 and `FP_LLOGBNAN` for a NaN  |
| `iszero(x)`, `issubnormal(x)`, `issignaling(x)`, `iscanonical(x)` | Whether x is a zero, a subnormal number, a signaling NaN, or stored in the canonical way |
| `canonicalize(&result, &x)`                                       | Stores x in its canonical encoding, and returns 0 when it did                            |
| `iseqsig(x, y)`                                                   | x == y, but a NaN is a domain error                                                      |

### One rounding to a narrower type

`(float)(x + y)` rounds twice. These round the exact result once.

| Functions                   | Operation |
| --------------------------- | --------- |
| `fadd`, `faddl`, `daddl`    | x + y     |
| `fsub`, `fsubl`, `dsubl`    | x − y     |
| `fmul`, `fmull`, `dmull`    | x × y     |
| `fdiv`, `fdivl`, `ddivl`    | x / y     |
| `ffma`, `ffmal`, `dfmal`    | x × y + z |
| `fsqrt`, `fsqrtl`, `dsqrtl` | √x        |

The first letter is the type of the result, `float` or `double`. A final `l` means `long double` arguments.

`__STDC_VERSION_MATH_H__` is `202311L`: the header has everything that C23 requires.

### Not available

- `totalorder`, `totalordermag`, `getpayload`, `setpayload` and `setpayloadsig` are optional (Annex F). C23 has them only on machines with floating-point exceptions and rounding modes, which WebAssembly lacks.
- The functions for decimal floating types and for types such as `_Float128` are optional too.
- Exceptions such as "invalid" and "inexact" cannot be observed on WebAssembly.

## Example

```c
#include <math.h>
#include <stdio.h>

int main(void) {
  /* 90 degrees is half of a half-turn, and its cosine is exactly 0. */
  printf("cospi(0.5) = %g\n", cospi(0.5));
  printf("1000 at 5%% for 10 years: %.2f\n", 1000 * compoundn(0.05, 10));
  printf("roundeven(2.5) = %g, round(2.5) = %g\n", roundeven(2.5), round(2.5));
  printf("fmaximum_num(NAN, 3) = %g\n", fmaximum_num(NAN, 3));
  printf("rootn(-8, 3) = %g\n", rootn(-8, 3));
}
```

It prints:

```text
cospi(0.5) = 0
1000 at 5% for 10 years: 1628.89
roundeven(2.5) = 2, round(2.5) = 3
fmaximum_num(NAN, 3) = 3
rootn(-8, 3) = -2
```

## More complete programs

- [Angles in half-turns](../labs/library/math-pi/math-pi.c)
- [Exponentials and logarithms](../labs/library/math-exp-log/math-exp-log.c)
- [Powers and roots](../labs/library/math-powers/math-powers.c)
- [Rounding](../labs/library/math-rounding/math-rounding.c)
- [Largest and smallest](../labs/library/math-min-max/math-min-max.c)
- [Neighbouring values](../labs/library/nextup-nextdown/nextup-nextdown.c)
- [Exponents](../labs/library/llogb/llogb.c)
- [Classification](../labs/library/math-classification/math-classification.c)
- [One rounding to a narrower type](../labs/library/math-narrowing/math-narrowing.c)

## Official documentation

- [`<math.h>` on cppreference](https://en.cppreference.com/c/header/math)
- [Draft of the standard, N3220](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3220.pdf), clause 7.12
- The proposal: [Floating-point extensions, part 1 (N2314)](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n2314.pdf)
- The proposal: [Floating-point extensions, part 4 (N2401)](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n2401.pdf)
