/* Tests for unit assert-variadic (C23 7.2): conditions with commas, conditions
 * of every scalar type, one evaluation, NDEBUG at each inclusion of the header,
 * a void expression as the result, and what a failed assertion reports.
 *
 * The program defines the C library's __assert_fail itself, to print on
 * standard output what the macro passes, and to end normally.
 * SPDX-License-Identifier: MIT-0 */
#include <assert.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#ifdef static_assert
#error "static_assert is a keyword in C23, not a macro"
#endif
static_assert(true);

struct point {
  int x, y;
};
static int sum(const int *values, int count) {
  int total = 0;
  for (int i = 0; i < count; i++) total += values[i];
  return total;
}

static int checks = 0;

[[noreturn]] void __assert_fail(const char *condition, const char *file, int line,
                                const char *function) {
  const char *name = strrchr(file, '/');
  printf("failed: %s\n", condition);
  printf("in %s of %s, on the line of the assertion: %d\n", function, name ? name + 1 : file,
         line == 91);
  printf("%d checks before it\n", checks);
  exit(0);
}

/* With no return after assert(false): the compiler sees that it does not
 * continue, so there is no warning about the end of the function. */
static int sign(int x) {
  if (x > 0) return 1;
  if (x < 0) return -1;
  if (x == 0) return 0;
  assert(false);
}

int main(void) {
  /* Commas outside parentheses. */
  assert((int[2]){1, 2}[1] == 2), checks++;
  assert((struct point){3, 4}.y == 4), checks++;
  assert((struct point){.x = 3, .y = 4}.x == 3 && (int[]){5, 6, 7}[2] == 7), checks++;
  /* As before. */
  assert(sum((int[]){1, 2, 3}, 3) == 6), checks++;
  assert(1 == 1), checks++;
  assert((sum(nullptr, 0), 1)), checks++; /* a comma operator needs its own parentheses */

  /* Any scalar type: the condition holds if it compares unequal to 0. */
  assert(0.25), checks++;
  assert(1e-320L), checks++;
  assert("a pointer"), checks++;
  assert(&main), checks++;
  assert(0x100000000), checks++; /* not converted to int */
  assert(true), checks++;
  int length = 3;
  int array[length];
  assert(sizeof array == 3 * sizeof(int)), checks++;

  /* Evaluated exactly once. */
  int n = 0;
  assert(++n), checks++;
  assert(n == 1), checks++;
  assert((n = 5)), checks++;
  assert(n == 5 || ++n), checks++;

  /* An expression of type void (7.2.1.1). */
  n == 5 ? assert(n) : (void)0, checks++;
  checks += sign(3) + sign(-3) + sign(0);

#define NDEBUG
#include <assert.h>
  /* Nothing is evaluated, and the arguments need not even mean anything. */
  assert(n = 0, exit(3), undeclared);
  assert();
  n == 5 ? assert(n) : (void)0, checks++;

#undef NDEBUG
#include <assert.h>
  assert(n == 5), checks++;

  assert((struct point){n, 6}.x == 6);
}
