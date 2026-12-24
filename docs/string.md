# `<string.h>` in C23

Functions that most C libraries already had are now standard, secrets can be wiped for good, and searches keep `const`.

| Name                                                         | What it does                                                                                                      |
| ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| `char *strdup(const char *s)`                                | Copies a string into new memory. Free it with `free`.                                                             |
| `char *strndup(const char *s, size_t n)`                     | The same for its first n characters at most.                                                                      |
| `void *memccpy(void *to, const void *from, int c, size_t n)` | Copies up to and including the first `c`, and n bytes at most. Returns the position after `c`, or a null pointer. |
| `void *memset_explicit(void *s, int c, size_t n)`            | `memset` for passwords and keys: the compiler does not remove it.                                                 |
| `memchr`, `strchr`, `strrchr`, `strpbrk`, `strstr`           | Return a pointer to `const` when the string is `const`.                                                           |
| `__STDC_VERSION_STRING_H__`                                  | `202311L`: the header has everything from C23.                                                                    |

**The searches are macros too**, which is how they keep `const`. `char *p = strchr(text, 'x');` with a `const char *text` was allowed before and is an error now: write `const char *p`. Put parentheses around an argument with a comma that has none, such as a compound literal.

## Example

```c
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(void) {
  const char *path = "src/main.c";
  const char *dot = strrchr(path, '.');
  printf("extension: %s\n", dot);

  char *folder = strndup(path, 3);
  if (folder == nullptr) return 1;
  printf("folder: %s\n", folder);
  free(folder);

  char key[] = "secret";
  memset_explicit(key, 0, sizeof key);
  printf("wiped: %s\n", key[0] == 0 ? "yes" : "no");
}
```

It prints:

```text
extension: .c
folder: src
wiped: yes
```

## More complete programs

- [Copy strings](../labs/library/strdup/strdup.c)
- [Join strings safely](../labs/library/memccpy/memccpy.c)
- [Wipe a secret](../labs/library/memset-explicit/memset-explicit.c)
- [Searches that keep `const`](../labs/library/search-const/search-const.c)

## Official documentation

- [`<string.h>` on cppreference](https://en.cppreference.com/c/header/string)
- [Draft of the standard, N3220](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3220.pdf), clause 7.26
- The proposal: [memset_explicit (N2897)](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n2897.htm)
- The proposal: [Toward more efficient string copying and concatenation (N2349)](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n2349.htm)
- The proposal: [strdup and strndup (N2353)](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n2353.htm)
- The proposal: [Qualifier-preserving standard library functions (N3020)](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3020.pdf)
