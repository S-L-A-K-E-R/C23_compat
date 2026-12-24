/* What C17 programs do with assert must work and print the same in C23.
 * SPDX-License-Identifier: MIT-0 */
#include <assert.h>
#include <stdio.h>

static int evaluated = 0;
static int check(int value) { return evaluated++, value; }

int main(void) {
  int x = 3;
  assert(x == 3);
  assert(check(x) && check(1));
  if (x > 2) assert(check(7) == 7);
  else printf("not reached\n");
  for (int i = 0; i < 3; i++, assert(i <= 3)) printf("%d ", i);
  printf("%d\n", evaluated);
#undef assert
#define NDEBUG
#include <assert.h>
  assert(check(0));
  printf("%d\n", evaluated);
  return 0;
}
