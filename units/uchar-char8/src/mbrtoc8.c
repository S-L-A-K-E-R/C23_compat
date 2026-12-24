/* mbrtoc8 (C23 7.30.2.1): converts a multibyte character to UTF-8, one code
 * unit for each call. The C library's mbrtoc32 reads the character; the code
 * units after the first wait in the conversion state.
 *
 * The state while n code units wait: n in bits 18 and 19, and the last 18
 * bits of the character, 6 for each of the last three code units.
 * SPDX-License-Identifier: MIT-0 */
#include <errno.h>
#include <uchar.h>

#include "state.h"

enum { WAITING_SHIFT = 18, LOW_BITS = (1 << WAITING_SHIFT) - 1 };

size_t mbrtoc8(char8_t *restrict pc8, const char *restrict s, size_t n, mbstate_t *restrict ps) {
  static mbstate_t internal;
  if (ps == nullptr) ps = &internal;
  /* A null s means mbrtoc8(nullptr, "", 1, ps). */
  if (s == nullptr) {
    pc8 = nullptr;
    s = "";
    n = 1;
  }

  unsigned state = __klisson_state(ps);
  if (state != 0 && state >> 31 == 0) {
    unsigned waiting = (state >> WAITING_SHIFT) - 1;
    if (pc8 != nullptr) *pc8 = (char8_t)(0x80 | (state >> 6 * waiting & 0x3F));
    __klisson_set_state(ps, waiting == 0 ? 0 : waiting << WAITING_SHIFT | (state & LOW_BITS));
    return (size_t)-3;
  }

  char32_t c;
  size_t length = mbrtoc32(&c, s, n, ps);
  if (length == (size_t)-1 || length == (size_t)-2) return length;
  /* In the "C" locale, musl gives the bytes above 0x7F as values in the range
   * of the surrogates (0xDF80 to 0xDFFF). They are not characters, so UTF-8
   * cannot represent them. */
  if ((c >= 0xD800 && c < 0xE000) || c > 0x10FFFF) {
    errno = EILSEQ;
    return (size_t)-1;
  }
  if (c < 0x80) {
    if (pc8 != nullptr) *pc8 = (char8_t)c;
    return length;
  }
  unsigned waiting = c < 0x800 ? 1 : c < 0x10000 ? 2 : 3;
  /* The first unit starts with 110, 1110 or 11110, by how many follow. */
  if (pc8 != nullptr) *pc8 = (char8_t)(0xFF80 >> waiting | c >> 6 * waiting);
  __klisson_set_state(ps, waiting << WAITING_SHIFT | (c & LOW_BITS));
  return length;
}
