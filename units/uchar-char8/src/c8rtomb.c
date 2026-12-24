/* c8rtomb (C23 7.30.2.2): takes UTF-8 one code unit for each call, and writes
 * the multibyte character once it is complete. The C library's c32rtomb
 * writes it.
 *
 * The state in the middle of a character: the bits of the character so far in
 * bits 0 to 20, the number of code units still to come in bits 21 and 22, and
 * bit 23 when only the first code unit was seen.
 * SPDX-License-Identifier: MIT-0 */
#include <errno.h>
#include <limits.h>
#include <uchar.h>

#include "state.h"

enum { MISSING_SHIFT = 21, FIRST_SEEN = 1 << 23, VALUE_BITS = (1 << MISSING_SHIFT) - 1 };

/* Whether the bits after the second code unit can belong to a character: not
 * a longer form than needed, not a surrogate, and at most 0x10FFFF. */
static bool is_valid_start(unsigned value, unsigned missing) {
  if (missing == 0) return true; /* a first unit of 0xC2 to 0xDF is enough */
  if (missing == 1) return value >= 0x800 >> 6 && !(value >= 0xD800 >> 6 && value < 0xE000 >> 6);
  return value >= 0x10000 >> 12 && value <= 0x10FFFF >> 12;
}

size_t c8rtomb(char *restrict s, char8_t c8, mbstate_t *restrict ps) {
  static mbstate_t internal;
  char unused[MB_LEN_MAX];
  if (ps == nullptr) ps = &internal;
  /* A null s means c8rtomb(unused, u8'\0', ps). */
  if (s == nullptr) {
    s = unused;
    c8 = 0;
  }

  unsigned state = __klisson_state(ps);
  __klisson_set_state(ps, 0);
  unsigned value = c8;
  if (state != 0) {
    if ((c8 & 0xC0) != 0x80) goto invalid;
    unsigned missing = ((state & (FIRST_SEEN - 1)) >> MISSING_SHIFT) - 1;
    value = (state & VALUE_BITS) << 6 | (c8 & 0x3F);
    if ((state & FIRST_SEEN) != 0 && !is_valid_start(value, missing)) goto invalid;
    if (missing > 0) {
      __klisson_set_state(ps, missing << MISSING_SHIFT | value);
      return 0;
    }
  } else if (c8 >= 0x80) {
    if (c8 < 0xC2 || c8 > 0xF4) goto invalid;
    unsigned missing = c8 < 0xE0 ? 1 : c8 < 0xF0 ? 2 : 3;
    __klisson_set_state(ps, FIRST_SEEN | missing << MISSING_SHIFT | (c8 & (0x3Fu >> missing)));
    return 0;
  }
  return c32rtomb(s, value, ps);

invalid:
  errno = EILSEQ;
  return (size_t)-1;
}
