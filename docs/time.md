# `<time.h>` in C23

Conversions that are safe with threads, the inverse of `gmtime`, and the precision of the clock.

| Name                                                           | What it does                                                          |
| -------------------------------------------------------------- | --------------------------------------------------------------------- |
| `struct tm *gmtime_r(const time_t *time, struct tm *parts)`    | `gmtime` into your own structure.                                     |
| `struct tm *localtime_r(const time_t *time, struct tm *parts)` | `localtime` into your own structure.                                  |
| `time_t timegm(struct tm *parts)`                              | The time of a date in UTC. It also corrects dates such as January 32. |
| `int timespec_getres(struct timespec *step, int base)`         | The precision of the clock that `timespec_get` reads.                 |
| `strftime` with `%OB` and `%Ob`                                | The name of the month on its own, as in a calendar heading.           |
| `__STDC_VERSION_TIME_H__`                                      | `202311L`: the header has everything from C23.                        |

### Not available

`TIME_MONOTONIC`, `TIME_ACTIVE` and `TIME_THREAD_ACTIVE` are optional in C23. This C library has `TIME_UTC` only, and programs can test the others with `#ifdef`.

## Example

```c
#include <stdio.h>
#include <time.h>

int main(void) {
  /* 30 days after December 14, 2024: timegm turns December 44 into January 13. */
  struct tm date = {.tm_year = 2024 - 1900, .tm_mon = 11, .tm_mday = 14 + 30};
  time_t time = timegm(&date);

  struct tm parts;
  if (gmtime_r(&time, &parts) == nullptr) return 1;
  char text[64];
  strftime(text, sizeof text, "%d %OB %Y", &parts);
  puts(text);
}
```

It prints:

```text
13 January 2025
```

## More complete programs

- [Your own structure](../labs/library/time-r-functions/time-r-functions.c)
- [Compute with dates](../labs/library/timegm/timegm.c)
- [Precision of the clock](../labs/library/timespec-getres/timespec-getres.c)
- [Names of months](../labs/library/strftime-month-names/strftime-month-names.c)

## Official documentation

- [`<time.h>` on cppreference](https://en.cppreference.com/c/header/time)
- [Draft of the standard, N3220](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3220.pdf), clause 7.29
- The proposal: [Add timegm (N2833)](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n2833.htm)
