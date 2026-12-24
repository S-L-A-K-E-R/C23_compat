// expect-error: discards qualifiers
/* C23 7.24.5.1: bsearch in a const array returns const void *.
 * SPDX-License-Identifier: MIT-0 */
#include <stdlib.h>

static int same(const void *a, const void *b) { return *(const char *)a - *(const char *)b; }

int main(void) {
  static const char letters[] = {'a', 'b', 'c'};
  char *found = bsearch("b", letters, 3, 1, same);
  return found == nullptr;
}
