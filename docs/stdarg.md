# `<stdarg.h>` in C23

A function can take only variable arguments, and `va_start` no longer needs the last named parameter.

| Name                        | What it does                                                                            |
| --------------------------- | --------------------------------------------------------------------------------------- |
| `va_start(arguments)`       | Starts reading the variable arguments. A second argument is still allowed, and ignored. |
| `__STDC_VERSION_STDARG_H__` | `202311L`: the header has everything from C23.                                          |

A function declared as `void f(...)` has no named parameter that could tell how many arguments follow, so it needs another way to know.

## Example

```c
#include <stdarg.h>
#include <stdio.h>

/* Adds integers up to the first 0. */
static int sum(...) {
  va_list numbers;
  va_start(numbers);
  int total = 0;
  for (int number; (number = va_arg(numbers, int)) != 0;) total += number;
  va_end(numbers);
  return total;
}

int main(void) { printf("%d\n", sum(1, 2, 3, 0)); }
```

It prints:

```text
6
```

## Official documentation

- [`<stdarg.h>` on cppreference](https://en.cppreference.com/c/header/stdarg)
- [Draft of the standard, N3220](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3220.pdf), clause 7.16
