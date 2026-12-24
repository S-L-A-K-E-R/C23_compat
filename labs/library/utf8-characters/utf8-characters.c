/* char8_t, mbrtoc8 and c8rtomb: UTF-8 text, one code unit at a time (C23 7.30)
 *
 * char8_t, in <uchar.h>, is the type of the elements of UTF-8 text: the same
 * type as unsigned char, and since C23 the type of u8"..." and u8'...'. A
 * character takes one to four of them. The bytes of ordinary strings depend on
 * the locale instead. mbrtoc8 converts from those to UTF-8 and c8rtomb converts
 * back, both one code unit for each call, with the unfinished character kept
 * in an mbstate_t:
 *
 * - mbrtoc8 returns how many bytes it read, or (size_t)-3 when it gave the
 *   next code unit of the same character without reading more;
 * - c8rtomb returns how many bytes it wrote: 0 until the character is complete.
 *
 * When to use it: char8_t for text that is UTF-8 whatever the locale is, such
 * as the contents of a JSON file. The two functions at the border between such
 * text and the strings of the locale.
 *
 * SPDX-License-Identifier: MIT-0 */
#include <locale.h>
#include <stdio.h>
#include <string.h>
#include <uchar.h>

static_assert(_Generic(u8"text"[0], char8_t: true, default: false));
static_assert(_Generic((char8_t)0, unsigned char: true, default: false));

int main(void) {
  /* The characters a, e with acute accent, the euro sign and a clover. */
  const char8_t text[] = u8"a\u00E9\u20AC\U0001F340";
  printf("%zu code units\n", sizeof text - 1);

  /* The program needs a locale whose strings can hold these characters. */
  if (setlocale(LC_CTYPE, "C.UTF-8") == nullptr) return 1;

  /* From UTF-8 to a string of the locale. */
  char string[64] = "";
  size_t length = 0;
  mbstate_t state = {};
  for (size_t i = 0; i < sizeof text; i++) {
    size_t written = c8rtomb(string + length, text[i], &state);
    if (written == (size_t)-1) return 1; /* not valid UTF-8 */
    printf("%02X writes %zu\n", text[i], written);
    length += written;
  }

  /* And back. */
  char8_t back[64];
  size_t count = 0;
  const char *at = string;
  state = (mbstate_t){};
  while (true) {
    size_t read = mbrtoc8(&back[count], at, string + length - at, &state);
    if (read == (size_t)-1 || read == (size_t)-2) return 1; /* invalid or cut off */
    if (read == 0) break;                                   /* the null character */
    if (read == (size_t)-3) printf(" then %02X\n", back[count]);
    else {
      printf("read %zu: %02X\n", read, back[count]);
      at += read;
    }
    count++;
  }
  printf("the same text: %s\n", memcmp(back, text, count) == 0 ? "yes" : "no");
  return 0;
}
