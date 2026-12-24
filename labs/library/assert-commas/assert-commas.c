/* assert(...): conditions with commas, such as compound literals (C23 7.2)
 *
 * assert ends the program with a message if its condition is false. It is a
 * macro, and before C23 it had one parameter, so a comma that was not inside
 * parentheses split the condition in two: assert((int[2]){1, 2}[1] == 2) did
 * not compile. In C23, assert takes everything up to its closing parenthesis.
 *
 * It is still one condition: assert(x > 0, "message") is not C. To add an
 * explanation, write assert(x > 0 && "x must be positive"), which prints it as
 * part of the condition.
 *
 * When to use it: to state what must be true at a point of the program, while
 * you develop it. Define NDEBUG before including <assert.h> to remove the
 * checks, so never put anything the program needs, such as n++, in them.
 *
 * SPDX-License-Identifier: MIT-0 */
#include <assert.h>
#include <stdio.h>

struct point {
  int x, y;
};

static struct point add(struct point a, struct point b) {
  return (struct point){a.x + b.x, a.y + b.y};
}
static bool equal(struct point a, struct point b) { return a.x == b.x && a.y == b.y; }

int main(void) {
  struct point sum = add((struct point){1, 2}, (struct point){3, 4});

  /* These commas were always inside the parentheses of a call. */
  assert(equal(sum, (struct point){4, 6}));

  /* These are not: C23 accepts them too. */
  assert(sum.x == (struct point){4, 6}.x);
  assert((int[]){10, 20, 30}[sum.x - 2] == 30);
  assert(sum.y > sum.x && "the sum must lie above the diagonal");
  printf("sum (%d, %d): 4 assertions hold\n", sum.x, sum.y);

  int evaluated = 0;
#define NDEBUG
#include <assert.h> /* defines assert again, now without checks */
  assert(evaluated++ > 5);
  printf("with NDEBUG, conditions evaluated: %d\n", evaluated);
  return 0;
}
