# `<stddef.h>` in C23

The type of `nullptr`, and a way to mark code that is never reached.

| Name                        | What it does                                                                                                                     |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `nullptr_t`                 | The type of `nullptr`, for `_Generic` and for parameters that only take a null pointer.                                          |
| `unreachable()`             | Tells the compiler that the program never gets here, so it can leave out checks and warnings. Reaching it is undefined behavior. |
| `__STDC_VERSION_STDDEF_H__` | `202311L`: the header has everything from C23.                                                                                   |

## Example

```c
#include <stddef.h>
#include <stdio.h>

enum side { left, right };

static const char *name(enum side side) {
  switch (side) {
  case left: return "left";
  case right: return "right";
  }
  unreachable();
}

#define IS_NULLPTR(x) _Generic((x), nullptr_t: true, default: false)

int main(void) {
  puts(name(right));
  printf("%d %d\n", IS_NULLPTR(nullptr), IS_NULLPTR("text"));
}
```

It prints:

```text
right
1 0
```

## More complete programs

- [Code that is never reached](../labs/library/unreachable/unreachable.c)

## Official documentation

- [`<stddef.h>` on cppreference](https://en.cppreference.com/c/header/stddef)
- [Draft of the standard, N3220](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3220.pdf), clause 7.21
