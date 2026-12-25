/* Tests for unit limits-bool-max: BOOL_MAX is an integer constant, usable in
 * #if, of the type that bool promotes to, and the largest value a bool holds.
 * SPDX-License-Identifier: MIT-0 */
#include <limits.h>
#include <stdio.h>

#if BOOL_MAX != 1
#error "BOOL_MAX must be 1"
#endif

static_assert(BOOL_MAX == true);
static_assert(_Generic(BOOL_MAX, int: true, default: false));
static_assert(_Generic(+(bool)BOOL_MAX, typeof(BOOL_MAX): true, default: false));

int main(void) {
  bool any = (bool)12345;
  printf("BOOL_MAX: %d\n", BOOL_MAX);
  printf("the bool of 12345: %d\n", any);
  printf("%s\n", any == BOOL_MAX && (bool)(BOOL_MAX + 1) == BOOL_MAX ? "ok" : "FAIL");
  return any != BOOL_MAX;
}
