# `<assert.h>` in C23

`assert` accepts any expression, also one with commas in it, such as a compound literal or a type with two parameters.

| Name                        | What it does                                                                                                                                                                                                                         |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `assert(condition)`         | Stops the program with a message when the condition is false. Since C23 it is declared as `assert(...)`, so the condition may contain commas outside parentheses. It takes one expression only: `assert(ok, "message")` is an error. |
| `static_assert`             | A keyword since C23, no longer a macro of this header.                                                                                                                                                                               |
| `__STDC_VERSION_ASSERT_H__` | `202311L`: the header has everything from C23.                                                                                                                                                                                       |

As before, `#define NDEBUG` before the header turns `assert` off, and including the header again turns it on or off again.

## Example

```c
#include <assert.h>
#include <stdio.h>

struct point {
  int x, y;
};

int main(void) {
  /* Before C23, the comma between 1 and 2 split this in two arguments. */
  assert((struct point){1, 2}.y == 2);
  puts("the condition is true");
}
```

It prints:

```text
the condition is true
```

## More complete programs

- [Conditions with commas](../labs/library/assert-commas/assert-commas.c)

## Official documentation

- [`<assert.h>` on cppreference](https://en.cppreference.com/c/header/assert)
- [Draft of the standard, N3220](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3220.pdf), clause 7.2
- The proposal: [Make assert() user friendly (N2829)](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n2829.htm)
