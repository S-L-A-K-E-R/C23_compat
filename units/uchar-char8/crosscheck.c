/* Cross-check for unit "uchar-char8": mbrtoc8 and c8rtomb return and store the
 * same as another C library's in a UTF-8 locale, for pseudo-random characters
 * in pieces of 1 to 4 bytes, and for bytes that are often almost valid UTF-8,
 * with at least 4 of them in sight. After an error the state is unspecified,
 * so it is not compared and starts afresh.
 *
 * Wrong bytes are not cut in pieces for mbrtoc8, because both libraries are
 * right in different ways: after 0xE0 0x9F, which no character starts with,
 * musl reports the error and glibc first asks for a third byte.
 * SPDX-License-Identifier: MIT-0 */
#include <locale.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>
#include <uchar.h>
#include <wchar.h>

static uint64_t state = 0x452821E638D01377u;
static unsigned next_random(unsigned limit) { /* splitmix64 */
  uint64_t z = (state += 0x9E3779B97F4A7C15u);
  z = (z ^ (z >> 30)) * 0xBF58476D1CE4E5B9u;
  z = (z ^ (z >> 27)) * 0x94D049BB133111EBu;
  return (unsigned)((z ^ (z >> 31)) % limit);
}

static uint32_t hash = 2166136261u;
static void add(long value) { hash = (hash ^ (uint32_t)value) * 16777619u; }

enum { SIZE = 60000 };
static char bytes[SIZE + 4]; /* four null characters at the end */

/* Fills bytes with characters and, if `wrong`, stray bytes among them. */
static void fill(bool wrong) {
  /* The edges of what may follow what in UTF-8. */
  static const unsigned char edges[] = {0x00, 0x41, 0x7F, 0x80, 0x8F, 0x90, 0x9F, 0xA0, 0xBF,
                                        0xC0, 0xC1, 0xC2, 0xDF, 0xE0, 0xE1, 0xEC, 0xED, 0xEE,
                                        0xEF, 0xF0, 0xF1, 0xF3, 0xF4, 0xF5, 0xFF};
  size_t size = 0;
  memset(bytes, 0, sizeof bytes);
  while (size < SIZE - 4) {
    if (wrong && next_random(3) == 0) {
      bytes[size++] = (char)edges[next_random(sizeof edges)];
      continue;
    }
    unsigned c = next_random(3) == 0 ? next_random(0x110000) : next_random(0x3000);
    if (c >= 0xD800 && c < 0xE000) continue;
    if (c < 0x80) {
      bytes[size++] = (char)c;
      continue;
    }
    int more = c < 0x800 ? 1 : c < 0x10000 ? 2 : 3;
    bytes[size++] = (char)(0xFF80 >> more | c >> 6 * more);
    while (more-- > 0) bytes[size++] = (char)(0x80 | (c >> 6 * more & 0x3F));
  }
}

static void from_bytes(size_t least, size_t most) {
  mbstate_t in = {0};
  int calls = 0, errors = 0;
  for (size_t at = 0; at < SIZE; calls++) {
    size_t piece = least + next_random((unsigned)(most - least + 1));
    char8_t unit = 0xAA;
    size_t r = mbrtoc8(&unit, bytes + at, piece, &in);
    add((long)(int)r), add(unit), add(r != (size_t)-1 && mbsinit(&in) != 0);
    if (calls < 24) printf("%d:%02X ", (int)r, unit);
    if (r == (size_t)-1) errors++, at++, memset(&in, 0, sizeof in);
    else if (r == (size_t)-2) at += piece;
    else if (r == 0) at++;
    else if (r != (size_t)-3) at += r;
  }
  printf("\nmbrtoc8: %d calls, %d errors, hash %08lx\n", calls, errors, (unsigned long)hash);
}

static void to_bytes(void) {
  mbstate_t out = {0};
  int errors = 0;
  for (size_t at = 0; at < SIZE; at++) {
    char text[16] = {0};
    size_t r = c8rtomb(text, (char8_t)bytes[at], &out);
    add((long)(int)r), add(r != (size_t)-1 && mbsinit(&out) != 0);
    if (r == (size_t)-1) errors++, memset(&out, 0, sizeof out);
    else for (size_t i = 0; i < r; i++) add(text[i]);
    if (at < 24) printf("%d ", (int)r);
  }
  printf("\nc8rtomb: %d calls, %d errors, hash %08lx\n", SIZE, errors, (unsigned long)hash);
}

int main(void) {
  if (setlocale(LC_CTYPE, "C.UTF-8") == NULL) return puts("no UTF-8 locale"), 1;
  fill(false);
  from_bytes(1, 4);
  to_bytes();
  fill(true);
  from_bytes(4, 4);
  to_bytes();
  return 0;
}
