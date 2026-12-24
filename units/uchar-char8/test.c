/* Tests for unit uchar-char8 (C23 7.30): the type char8_t, exact prototypes,
 * every character from U+0000 to U+10FFFF in both directions, null arguments,
 * incomplete input, and every way UTF-8 can be wrong.
 * SPDX-License-Identifier: MIT-0 */
#include <errno.h>
#include <locale.h>
#include <stdio.h>
#include <string.h>
#include <uchar.h>
#include <wchar.h>

#define IS(expression, type) (_Generic((expression), type: 1, default: 0))
static_assert(IS((char8_t)0, unsigned char) && IS(u8'a', char8_t) && IS(u8"a"[0], char8_t));
static_assert(IS(&mbrtoc8, size_t (*)(char8_t *restrict, const char *restrict, size_t,
                                      mbstate_t *restrict)));
static_assert(IS(&c8rtomb, size_t (*)(char *restrict, char8_t, mbstate_t *restrict)));

static const size_t ERROR = (size_t)-1, INCOMPLETE = (size_t)-2, NEXT = (size_t)-3;

static int failures = 0;
#define CHECK(condition) \
  ((condition) ? (void)0 : (void)(failures++, printf("FAIL line %d: %s\n", __LINE__, #condition)))

/* UTF-8 worked out from the table of ISO/IEC 10646, not as the unit does it. */
static size_t encode(unsigned c, char8_t out[static 4]) {
  if (c <= 0x7F) return out[0] = (char8_t)c, 1;
  if (c <= 0x7FF) return out[0] = (char8_t)(192 + c / 64), out[1] = (char8_t)(128 + c % 64), 2;
  if (c <= 0xFFFF)
    return out[0] = (char8_t)(224 + c / 4096), out[1] = (char8_t)(128 + c / 64 % 64),
           out[2] = (char8_t)(128 + c % 64), 3;
  return out[0] = (char8_t)(240 + c / 262144), out[1] = (char8_t)(128 + c / 4096 % 64),
         out[2] = (char8_t)(128 + c / 64 % 64), out[3] = (char8_t)(128 + c % 64), 4;
}

static int check_character(unsigned c) {
  char8_t expected[4], units[4] = {};
  size_t length = encode(c, expected);
  char bytes[4], back[16] = {};
  memcpy(bytes, expected, length);

  /* mbrtoc8: the first call reads the bytes, each next one gives a unit. */
  mbstate_t state = {};
  if (mbrtoc8(&units[0], bytes, length, &state) != (c == 0 ? 0 : length)) return 1;
  for (size_t i = 1; i < length; i++) {
    if (mbsinit(&state)) return 1;
    if (mbrtoc8(&units[i], "x", 1, &state) != NEXT) return 1;
  }
  if (!mbsinit(&state) || memcmp(units, expected, length) != 0) return 1;

  /* c8rtomb: nothing until the last unit, then all bytes. */
  for (size_t i = 0; i + 1 < length; i++)
    if (c8rtomb(back, units[i], &state) != 0 || mbsinit(&state)) return 1;
  if (c8rtomb(back, units[length - 1], &state) != length || !mbsinit(&state)) return 1;
  return memcmp(back, bytes, length) != 0;
}

/* Feeds units to c8rtomb: how many it takes before an error, or -1. */
static int error_after(const char *units) {
  mbstate_t state = {};
  char out[16];
  for (int i = 0; units[i] != 0; i++) {
    errno = 0;
    if (c8rtomb(out, (char8_t)units[i], &state) == ERROR) return errno == EILSEQ ? i : -2;
  }
  return -1;
}

int main(void) {
  mbstate_t state = {};
  char8_t unit = 'x';
  char out[16] = "unchanged";

  /* The "C" locale has only the basic characters. */
  CHECK(mbrtoc8(&unit, "A", 1, &state) == 1 && unit == 'A');
  CHECK(c8rtomb(out, u8'A', &state) == 1 && out[0] == 'A');
  CHECK(c8rtomb(out, 0xC3, &state) == 0);
  errno = 0;
  CHECK(c8rtomb(out, 0xA9, &state) == ERROR && errno == EILSEQ);
  state = (mbstate_t){};
  errno = 0;
  CHECK(mbrtoc8(&unit, "\xE9", 1, &state) == ERROR && errno == EILSEQ && unit == 'A');

  if (setlocale(LC_CTYPE, "C.UTF-8") == nullptr) return puts("no UTF-8 locale"), 1;

  int characters = 0, wrong = 0;
  for (unsigned c = 0; c <= 0x10FFFF; c++) {
    if (c == 0xD800) c = 0xE000; /* surrogates are not characters */
    wrong += check_character(c);
    characters++;
  }
  printf("%d characters in both directions: %d wrong\n", characters, wrong);
  failures += wrong;

  /* Bytes that arrive one by one: -2 until the character is complete. */
  state = (mbstate_t){};
  CHECK(mbrtoc8(&unit, "\xF0", 1, &state) == INCOMPLETE && !mbsinit(&state));
  CHECK(mbrtoc8(&unit, "\x9F\x8D", 2, &state) == INCOMPLETE);
  CHECK(mbrtoc8(&unit, "\x80!", 2, &state) == 1 && unit == 0xF0);
  CHECK(mbrtoc8(nullptr, "!", 1, &state) == NEXT); /* 0x9F, not stored */
  CHECK(mbrtoc8(&unit, "!", 0, &state) == NEXT && unit == 0x8D);
  CHECK(mbrtoc8(nullptr, nullptr, 0, &state) == NEXT && mbsinit(&state));
  CHECK(mbrtoc8(&unit, "!", 1, &state) == 1 && unit == '!');
  CHECK(mbrtoc8(&unit, "!", 0, &state) == INCOMPLETE && mbsinit(&state));

  /* Null arguments: s stands for "", and ps for a state of the function. */
  CHECK(mbrtoc8(&unit, nullptr, 0, &state) == 0 && unit == '!');
  CHECK(mbrtoc8(&unit, nullptr, 0, nullptr) == 0);
  CHECK(mbrtoc8(&unit, "\xC3\xA9", 2, nullptr) == 2 && unit == 0xC3);
  CHECK(c8rtomb(out, 0xE2, nullptr) == 0); /* a state of its own */
  CHECK(mbrtoc8(&unit, "?", 1, nullptr) == NEXT && unit == 0xA9);
  CHECK(c8rtomb(out, 0x82, nullptr) == 0);
  CHECK(c8rtomb(out, 0xAC, nullptr) == 3 && memcmp(out, "\xE2\x82\xAC", 3) == 0);
  CHECK(c8rtomb(nullptr, u8'A', nullptr) == 1);
  CHECK(c8rtomb(out, 0xE2, nullptr) == 0);
  CHECK(c8rtomb(nullptr, 0x82, nullptr) == ERROR); /* a null character cannot follow */
  CHECK(c8rtomb(out, u8'\0', &state) == 1 && out[0] == 0);

  /* Wrong multibyte input. */
  static const char *const bad[] = {"\x80", "\xC0\x80", "\xC1\xBF", "\xE0\x9F\xBF", "\xED\xA0\x80",
                                    "\xF0\x8F\xBF\xBF", "\xF4\x90\x80\x80", "\xF5\x80\x80\x80",
                                    "\xFF", "\xC3!", "\xE2\x82!"};
  for (size_t i = 0; i < sizeof bad / sizeof bad[0]; i++) {
    state = (mbstate_t){};
    errno = 0;
    CHECK(mbrtoc8(&unit, bad[i], strlen(bad[i]), &state) == ERROR && errno == EILSEQ);
  }

  /* Wrong code units: each at the first one that cannot belong. */
  CHECK(error_after("\x80") == 0 && error_after("\xBF") == 0);
  CHECK(error_after("\xC0\x80") == 0 && error_after("\xC1\xBF") == 0);
  CHECK(error_after("\xF5") == 0 && error_after("\xFF") == 0);
  CHECK(error_after("\xE0\x9F\xBF") == 1 && error_after("\xE0\xA0\x80") == -1);
  CHECK(error_after("\xED\xA0\x80") == 1 && error_after("\xED\xBF\xBF") == 1);
  CHECK(error_after("\xED\x9F\xBF") == -1 && error_after("\xEE\x80\x80") == -1);
  CHECK(error_after("\xF0\x8F\xBF\xBF") == 1 && error_after("\xF0\x90\x80\x80") == -1);
  CHECK(error_after("\xF4\x90\x80\x80") == 1 && error_after("\xF4\x8F\xBF\xBF") == -1);
  CHECK(error_after("\xC3!") == 1 && error_after("\xC3\xC3") == 1);
  CHECK(error_after("\xE2\x82!") == 2 && error_after("\xF0\x9F\x8D\xF0") == 3);
  CHECK(error_after("ok \xC3\xA9 \xE2\x82\xAC") == -1);

  printf("%d failures\n", failures);
  return failures != 0;
}
