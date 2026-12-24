/* Tests for unit search-const (C23 7.24.5.1, 7.26.5 and 7.31.4.6): the
 * result type of each search for a const and a non-const argument, that the
 * functions themselves keep their external declarations, that arguments are
 * evaluated once, and the results compared with a simple search.
 * SPDX-License-Identifier: MIT-0 */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <wchar.h>

#define IS(expression, type) (_Generic((expression), type: 1, default: 0))
#define QUALIFIED(call_const, call, type) \
  static_assert(IS(call_const, const type *) && IS(call, type *))

static char text[] = "a needle in a haystack";
static const char *const ctext = text;
static wchar_t wide[] = L"a needle in a haystack";
static const wchar_t *const cwide = wide;
static int numbers[] = {2, 3, 5, 7, 11, 13, 17};
static const int *const cnumbers = numbers;
static const char literal[] = "const array";
static int compare(const void *a, const void *b) {
  int x = *(const int *)a, y = *(const int *)b;
  return (x > y) - (x < y);
}

/* A: the result has the const of the argument, for char, void and wchar_t. */
QUALIFIED(memchr(ctext, 'n', 9), memchr(text, 'n', 9), void);
QUALIFIED(strchr(ctext, 'n'), strchr(text, 'n'), char);
QUALIFIED(strpbrk(ctext, "xyz"), strpbrk(text, "xyz"), char);
QUALIFIED(strrchr(ctext, 'a'), strrchr(text, 'a'), char);
QUALIFIED(strstr(ctext, "in"), strstr(text, "in"), char);
QUALIFIED(wcschr(cwide, L'n'), wcschr(wide, L'n'), wchar_t);
QUALIFIED(wcspbrk(cwide, L"xyz"), wcspbrk(wide, L"xyz"), wchar_t);
QUALIFIED(wcsrchr(cwide, L'a'), wcsrchr(wide, L'a'), wchar_t);
QUALIFIED(wcsstr(cwide, L"in"), wcsstr(wide, L"in"), wchar_t);
QUALIFIED(wmemchr(cwide, L'n', 9), wmemchr(wide, L'n', 9), wchar_t);
QUALIFIED(bsearch(&numbers[2], cnumbers, 7, sizeof(int), compare),
          bsearch(&numbers[2], numbers, 7, sizeof(int), compare), void);

/* Arrays, literals and const void * too. A string literal is not const in C. */
static_assert(IS(strchr(literal, 'c'), const char *) && IS(strchr("abc", 'c'), char *));
static_assert(IS(memchr((const void *)text, 0, 1), const void *));
static_assert(IS(memchr((void *)text, 0, 1), void *));
/* Only the searched array counts, not the key, the set or the substring. */
static_assert(IS(strstr(text, ctext), char *) && IS(strpbrk(text, ctext), char *));
static_assert(IS(bsearch(cnumbers, numbers, 7, sizeof(int), compare), void *));

/* The external declarations are as before C23 (7.26.5.1, 7.24.5.1). */
static_assert(IS(&memchr, void *(*)(const void *, int, size_t)));
static_assert(IS(&strchr, char *(*)(const char *, int)));
static_assert(IS(&strpbrk, char *(*)(const char *, const char *)));
static_assert(IS(&strrchr, char *(*)(const char *, int)));
static_assert(IS(&strstr, char *(*)(const char *, const char *)));
static_assert(IS(&wcschr, wchar_t *(*)(const wchar_t *, wchar_t)));
static_assert(IS(&wcspbrk, wchar_t *(*)(const wchar_t *, const wchar_t *)));
static_assert(IS(&wcsrchr, wchar_t *(*)(const wchar_t *, wchar_t)));
static_assert(IS(&wcsstr, wchar_t *(*)(const wchar_t *restrict, const wchar_t *restrict)));
static_assert(IS(&wmemchr, wchar_t *(*)(const wchar_t *, wchar_t, size_t)));
static_assert(IS(&bsearch, void *(*)(const void *, const void *, size_t, size_t,
                                     int (*)(const void *, const void *))));
static_assert(IS((strchr)(ctext, 'n'), char *));

static int failures = 0;
#define CHECK(condition) \
  ((condition) ? (void)0 : (void)(failures++, printf("FAIL line %d: %s\n", __LINE__, #condition)))

static int calls = 0;
static const char *next_text(void) { return calls++, ctext; }

int main(void) {
  /* The same results as before, in both forms. */
  CHECK(memchr(ctext, 'n', 9) == text + 2 && memchr(text, 'n', 2) == nullptr);
  CHECK(strchr(ctext, 'n') == text + 2 && strchr(text, 'n') == text + 2);
  CHECK(strchr(ctext, 0) == text + strlen(text) && strchr(ctext, 'z') == nullptr);
  CHECK(strpbrk(ctext, "ld") == text + 5 && strpbrk(text, "zq") == nullptr);
  CHECK(strrchr(ctext, 'a') == text + 19 && strrchr(text, 0) == text + strlen(text));
  CHECK(strstr(ctext, "in") == text + 9 && strstr(text, "") == text && !strstr(text, "no"));
  CHECK(wcschr(cwide, L'n') == wide + 2 && wcschr(wide, L'z') == nullptr);
  CHECK(wcspbrk(cwide, L"ld") == wide + 5 && wcspbrk(wide, L"zq") == nullptr);
  CHECK(wcsrchr(cwide, L'a') == wide + 19 && wcsrchr(wide, 0) == wide + wcslen(wide));
  CHECK(wcsstr(cwide, L"in") == wide + 9 && wcsstr(wide, L"no") == nullptr);
  CHECK(wmemchr(cwide, L'n', 9) == wide + 2 && wmemchr(wide, L'n', 2) == nullptr);
  for (int key = 0; key < 20; key++) {
    int *found = bsearch(&key, numbers, 7, sizeof(int), compare);
    const int *cfound = bsearch(&key, cnumbers, 7, sizeof(int), compare);
    int *expected = nullptr;
    for (int i = 0; i < 7; i++)
      if (numbers[i] == key) expected = &numbers[i];
    CHECK(found == expected && cfound == expected);
  }

  CHECK(strchr(literal, 'a') == literal + 6 && strrchr(literal, 'a') == literal + 9);

  /* Each argument is evaluated once, also in nested calls. */
  const char *p = ctext;
  int c = 'a';
  CHECK(strchr(p++, c++) == text && p == ctext + 1 && c == 'b');
  CHECK(strchr(strchr(strchr(next_text(), 'n'), 'd'), 'l') == text + 6 && calls == 1);

  /* A result for a non-const argument can be written through. */
  *strchr(text, 'n') = 'N';
  CHECK(strcmp(text, "a Needle in a haystack") == 0);

  /* Every byte value in a string that has them all, against a plain loop. */
  char all[257];
  for (int i = 0; i < 256; i++) all[i] = (char)(i + 1);
  all[256] = 0;
  int compared = 0;
  for (int value = -300; value < 300; value++, compared++) {
    const char *first = nullptr;
    for (int i = 0; i < 257 && first == nullptr; i++)
      if (all[i] == (char)value) first = &all[i];
    CHECK(strchr((const char *)all, value) == first && strchr(all, value) == first);
    CHECK(memchr((const char *)all, value, 257) == first);
  }
  printf("11 searches: types, results and one evaluation; %d byte values compared\n", compared);
  printf("%d failures\n", failures);
  return failures != 0;
}
