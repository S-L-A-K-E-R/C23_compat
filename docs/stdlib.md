# `<stdlib.h>` in C23

Memory that is freed with its size, numbers written into strings, binary numbers in `strtol`, and `call_once` without threads.

| Name                                                              | What it does                                                                                                              |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `void free_sized(void *p, size_t size)`                           | Frees memory from `malloc`, `calloc` or `realloc`, given its size, which can be faster.                                   |
| `void free_aligned_sized(void *p, size_t alignment, size_t size)` | The same for memory from `aligned_alloc`.                                                                                 |
| `size_t memalignment(const void *p)`                              | The largest power of 2 that divides the address, or 0 for a null pointer.                                                 |
| `int strfromd(char *s, size_t n, const char *format, double x)`   | Writes a number into a string, as `snprintf` does. The format is `%`, an optional precision and one of `a e f g A E F G`. |
| `strfromf`, `strfroml`                                            | The same for `float` and `long double`.                                                                                   |
| `strtol`, `strtoll`, `strtoul`, `strtoull`                        | Read numbers with the prefix `0b` or `0B`, for base 0 and base 2.                                                         |
| `call_once(&flag, function)`, `once_flag`, `ONCE_FLAG_INIT`       | Runs a function the first time only. They were in `<threads.h>` alone.                                                    |
| `bsearch`                                                         | Returns a pointer to `const` when the array is `const`.                                                                   |
| `__STDC_VERSION_STDLIB_H__`                                       | `202311L`: the header has everything from C23.                                                                            |

**`bsearch` is now a macro too**, which is how it can keep `const`. Put parentheses around an argument with a comma that has none, such as a compound literal: `bsearch((&(struct item){"x", 1}), …)`.

**On WebAssembly**, `strfroml` and `printf("%Lf")` need the linker option `-lc-printscan-long-double`.

## Example

```c
#include <stdio.h>
#include <stdlib.h>

static void prepare(void) { puts("prepared once"); }

int main(void) {
  static once_flag flag = ONCE_FLAG_INIT;
  call_once(&flag, prepare);
  call_once(&flag, prepare);

  printf("%ld\n", strtol("0b1111", nullptr, 0));

  char text[32];
  int length = strfromd(text, sizeof text, "%.3f", 3.14159);
  printf("%s, %d characters\n", text, length);

  int *numbers = malloc(100 * sizeof *numbers);
  if (numbers == nullptr) return 1;
  printf("aligned for an int: %s\n", memalignment(numbers) >= alignof(int) ? "yes" : "no");
  free_sized(numbers, 100 * sizeof *numbers);
}
```

It prints:

```text
prepared once
15
3.142, 5 characters
aligned for an int: yes
```

## More complete programs

- [Free memory with its size](../labs/library/free-sized/free-sized.c)
- [Alignment of an address](../labs/library/memalignment/memalignment.c)
- [Numbers into strings](../labs/library/strfrom/strfrom.c)
- [Strings with `0b`](../labs/library/strtol-binary/strtol-binary.c)
- [Run something once](../labs/library/call-once/call-once.c)
- [`bsearch` keeps `const`](../labs/library/bsearch-const/bsearch-const.c)

## Official documentation

- [`<stdlib.h>` on cppreference](https://en.cppreference.com/c/header/stdlib)
- [Draft of the standard, N3220](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3220.pdf), clause 7.24
- The proposal: [Sized memory deallocation (N2699)](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n2699.htm)
- The proposal: [Queryable pointer alignment (N2974)](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n2974.pdf)
- The proposal: [Formatted input and output of binary integer numbers (N2630)](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n2630.pdf)
- The proposal: [Qualifier-preserving standard library functions (N3020)](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3020.pdf)
