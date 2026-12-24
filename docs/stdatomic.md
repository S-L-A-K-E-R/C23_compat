# `<stdatomic.h>` in C23

The atomic version of `char8_t`, the type of UTF-8 text.

| Name                           | What it is                                                                |
| ------------------------------ | ------------------------------------------------------------------------- |
| `atomic_char8_t`               | `_Atomic char8_t`: a UTF-8 code unit that threads can share.              |
| `ATOMIC_CHAR8_T_LOCK_FREE`     | 2 when its operations never need a lock, 1 when sometimes, 0 when always. |
| `__STDC_VERSION_STDATOMIC_H__` | `202311L`: the header has everything from C23.                            |

C23 removed `ATOMIC_VAR_INIT`: initialize an atomic object like any other.

## Example

```c
#include <stdatomic.h>
#include <stdio.h>

int main(void) {
  atomic_char8_t status = u8'w';
  atomic_store(&status, u8'd');
  printf("%c, never locks: %s\n", atomic_load(&status),
         ATOMIC_CHAR8_T_LOCK_FREE == 2 ? "yes" : "no");
}
```

It prints:

```text
d, never locks: yes
```

## More complete programs

- [A shared UTF-8 code unit](../labs/library/atomic-char8/atomic-char8.c)

## Official documentation

- [`<stdatomic.h>` on cppreference](https://en.cppreference.com/c/header/stdatomic)
- [Draft of the standard, N3220](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3220.pdf), clause 7.17
- The proposal: [char8_t (N2653)](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n2653.htm)
