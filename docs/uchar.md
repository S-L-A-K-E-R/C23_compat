# `<uchar.h>` in C23

A type for UTF-8 text, and conversions between it and the strings of the locale.

| Name                                                                        | What it does                                                                               |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `char8_t`                                                                   | A UTF-8 code unit, the same type as `unsigned char`. Since C23, `u8"…"` is an array of it. |
| `size_t mbrtoc8(char8_t *to, const char *from, size_t n, mbstate_t *state)` | Reads a character of the locale and gives its next code unit.                              |
| `size_t c8rtomb(char *to, char8_t c, mbstate_t *state)`                     | Takes one code unit, and writes the character once it is complete.                         |
| `__STDC_VERSION_UCHAR_H__`                                                  | `202311L`: the header has everything from C23.                                             |

`mbrtoc8` returns the number of bytes it read, 0 for the end of the string, `(size_t)-3` for a further code unit of the same character, `(size_t)-2` for a character that is not complete, and `(size_t)-1` for an error. `c8rtomb` returns the number of bytes it wrote, or `(size_t)-1`.

**Both follow the locale.** A program starts in the `"C"` locale, which only has ASCII. Call `setlocale(LC_CTYPE, "C.UTF-8")` first.

## Example

```c
#include <locale.h>
#include <stdio.h>
#include <uchar.h>
#include <wchar.h>

int main(void) {
  if (setlocale(LC_CTYPE, "C.UTF-8") == nullptr) return 1;
  mbstate_t state = {};
  char8_t unit;
  /* The euro sign has three code units. */
  size_t read = mbrtoc8(&unit, "\u20AC", 3, &state);
  printf("read %zu bytes:", read);
  do printf(" %02X", unit);
  while (mbrtoc8(&unit, "", 0, &state) == (size_t)-3);
  puts("");
}
```

It prints:

```text
read 3 bytes: E2 82 AC
```

## More complete programs

- [UTF-8 and the locale](../labs/library/utf8-characters/utf8-characters.c)

## Official documentation

- [`<uchar.h>` on cppreference](https://en.cppreference.com/c/header/uchar)
- [Draft of the standard, N3220](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3220.pdf), clause 7.30
- The proposal: [char8_t (N2653)](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n2653.htm)
