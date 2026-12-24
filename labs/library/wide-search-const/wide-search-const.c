/* wcschr and its relatives keep const, as strchr does (C23 7.31.4.6)
 *
 * The searches for wide strings follow the same rule as those for ordinary
 * strings: wcschr, wcspbrk, wcsrchr, wcsstr and wmemchr return a pointer to
 * const when they are given one, and a plain pointer otherwise.
 *
 * When to use it: always, in programs that work with wchar_t. A result kept
 * as wchar_t * from a const string is now an error: declare it const.
 *
 * SPDX-License-Identifier: MIT-0 */
#include <stdio.h>
#include <wchar.h>

/* 1 if a search result points to const, without calling the function. */
#define IS_CONST(call) _Generic((call), const wchar_t *: 1, wchar_t *: 0)

int main(void) {
  const wchar_t *title = L"The C Programming Language";
  wchar_t copy[] = L"one,two;three";

  const wchar_t *word = wcsstr(title, L"Prog");
  printf("found \"%ls\" at %td\n", word, word - title);
  printf("last word \"%ls\"\n", wcsrchr(title, L' ') + 1);

  /* The copy is not const, so its separators can be replaced. */
  for (wchar_t *at = copy; (at = wcspbrk(at, L",;")) != nullptr;) *at = L' ';
  printf("copy \"%ls\"\n", copy);

  printf("const title: wcschr %d, wcspbrk %d, wcsrchr %d, wcsstr %d, wmemchr %d\n",
         IS_CONST(wcschr(title, L'C')), IS_CONST(wcspbrk(title, L"CP")),
         IS_CONST(wcsrchr(title, L'C')), IS_CONST(wcsstr(title, L"C")),
         IS_CONST(wmemchr(title, L'C', 5)));
  printf("plain copy:  wcschr %d, wcspbrk %d, wcsrchr %d, wcsstr %d, wmemchr %d\n",
         IS_CONST(wcschr(copy, L'o')), IS_CONST(wcspbrk(copy, L"to")),
         IS_CONST(wcsrchr(copy, L'o')), IS_CONST(wcsstr(copy, L"o")),
         IS_CONST(wmemchr(copy, L'o', 5)));
  return 0;
}
