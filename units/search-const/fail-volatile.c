// expect-error: discards qualifiers
/* C23 7.24.5.1 and 7.26.5.1: the argument may be const, but not volatile.
 * SPDX-License-Identifier: MIT-0 */
#include <wchar.h>

int main(void) {
  static volatile wchar_t text[] = L"volatile";
  return wcschr(text, L'v') == nullptr;
}
