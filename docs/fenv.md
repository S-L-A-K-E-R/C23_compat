# `<fenv.h>` in C23

New functions change the floating-point environment one part at a time: the control modes, such as the rounding direction, or the exception flags.

| Name                                                        | What it does                                                             |
| ----------------------------------------------------------- | ------------------------------------------------------------------------ |
| `int fegetmode(femode_t *modes)`                            | Saves the control modes. Returns 0 when it did.                          |
| `int fesetmode(const femode_t *modes)`                      | Restores them, without changing the exception flags.                     |
| `femode_t`, `FE_DFL_MODE`                                   | The type that holds the modes, and the modes that a program starts with. |
| `int fesetexcept(int excepts)`                              | Sets exception flags without raising the exceptions.                     |
| `int fetestexceptflag(const fexcept_t *flags, int excepts)` | Tests flags that `fegetexceptflag` saved earlier.                        |
| `__STDC_VERSION_FENV_H__`                                   | `202311L`: the header has everything from C23.                           |

**On WebAssembly**, there are no exception flags, and rounding is always to nearest. `FE_ALL_EXCEPT` is 0, macros such as `FE_UPWARD` and `FE_DIVBYZERO` do not exist, and Clang refuses `#pragma STDC FENV_ACCESS` and `FENV_ROUND`. The functions exist and do what C23 says about such a machine. Test each macro with `#ifdef` before you use it.

## Example

```c
#include <fenv.h>
#include <stdio.h>

int main(void) {
  femode_t modes;
  if (fegetmode(&modes) != 0) return 1;
#ifdef FE_UPWARD
  fesetround(FE_UPWARD);
#endif
  /* ... a calculation that needs its own rounding direction ... */
  if (fesetmode(&modes) != 0) return 1;
  printf("back to nearest: %s\n", fegetround() == FE_TONEAREST ? "yes" : "no");
}
```

It prints:

```text
back to nearest: yes
```

## More complete programs

- [The environment in parts](../labs/library/floating-modes/floating-modes.c)

## Official documentation

- [`<fenv.h>` on cppreference](https://en.cppreference.com/c/header/fenv)
- [Draft of the standard, N3220](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3220.pdf), clause 7.6
- The proposal: [Floating-point extensions, part 1 (N2314)](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n2314.pdf)
