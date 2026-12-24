/* The word of an mbstate_t in which mbrtoc8 and c8rtomb keep what they have
 * not delivered yet.
 *
 * musl, and so wasi-libc, keeps its own state in the first unsigned int of an
 * mbstate_t: zero in the initial state, which is what mbsinit tests, and with
 * the top bit set in the middle of a multibyte character. Its mbrtoc16 keeps a
 * waiting surrogate there as a positive number. These functions do the same
 * with positive numbers of their own, so that mbsinit is right for them too.
 * SPDX-License-Identifier: MIT-0 */
#include <string.h>
#include <wchar.h>

static_assert(sizeof(mbstate_t) >= sizeof(unsigned) && sizeof(unsigned) == 4);

static inline unsigned __klisson_state(const mbstate_t *state) {
  unsigned word;
  memcpy(&word, state, sizeof word);
  return word;
}

static inline void __klisson_set_state(mbstate_t *state, unsigned word) {
  memcpy(state, &word, sizeof word);
}
