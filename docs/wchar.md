# `<wchar.h>` in C23

What C23 adds to strings, `printf` and `strtol`, also for wide characters.

| Name                                                      | What it does                                                                                                |
| --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `wcschr`, `wcsrchr`, `wcspbrk`, `wcsstr`, `wmemchr`       | Return a pointer to `const` when the string is `const`. They are macros too: see [`<string.h>`](string.md). |
| `wprintf`, `swprintf`, `wscanf`, `swscanf` and the others | Know `%b`, `%B`, `%w32d` and `%wf32d`: see [`<stdio.h>`](stdio.md).                                         |
| `wcstol`, `wcstoll`, `wcstoul`, `wcstoull`                | Read numbers with the prefix `0b` or `0B`, for base 0 and base 2.                                           |
| `__STDC_VERSION_WCHAR_H__`                                | `202311L`: the header has everything from C23.                                                              |

## Example

```c
#include <stdio.h>
#include <wchar.h>

int main(void) {
  const wchar_t *setting = L"mask=0b1100";
  const wchar_t *value = wcschr(setting, L'=');
  if (value == nullptr) return 1;
  printf("%ld\n", wcstol(value + 1, nullptr, 0));
}
```

It prints:

```text
12
```

## More complete programs

- [Searches that keep `const`](../labs/library/wide-search-const/wide-search-const.c)
- [Print in binary](../labs/library/printf-binary/printf-binary.c)
- [Strings with `0b`](../labs/library/strtol-binary/strtol-binary.c)

## Official documentation

- [`<wchar.h>` on cppreference](https://en.cppreference.com/c/header/wchar)
- [Draft of the standard, N3220](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3220.pdf), clause 7.31
- The proposal: [Formatted input and output of binary integer numbers (N2630)](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n2630.pdf)
- The proposal: [Specific width length modifier (N2680)](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n2680.pdf)
- The proposal: [Qualifier-preserving standard library functions (N3020)](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3020.pdf)
