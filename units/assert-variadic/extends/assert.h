/* assert as a macro with variable arguments (C23 7.2.1.1), so that a condition
 * may have commas outside parentheses, as compound literals do:
 * assert(sum((int[]){1, 2}, 2) == 3) always worked, and now also
 * assert((int[]){1, 2}[1] == 2). Unit "assert-variadic" of Klisson's C23
 * compatibility module: remove it once the C library's own assert does this.
 *
 * There is no include guard around assert: each inclusion of <assert.h>
 * defines it again, by whether NDEBUG is a macro at that point (7.2).
 *
 * The condition is still one expression. In assert(count > 0, "no items"),
 * which other languages allow, a comma operator would make the message the
 * condition, and the assertion could never fail. The sizeof makes that an
 * error, as it calls a function of one parameter, and evaluates nothing.
 * SPDX-License-Identifier: MIT-0 */
#ifndef __KLISSON_C23COMPAT_ASSERT_VARIADIC
#define __KLISSON_C23COMPAT_ASSERT_VARIADIC
bool __klisson_assert_takes_one_condition(bool);
#endif

/* A keyword in C23, no longer a macro of this header. */
#undef static_assert

#undef assert
#ifdef NDEBUG
#define assert(...) ((void)0)
#else
#define assert(...)                                                     \
  ((void)sizeof(__klisson_assert_takes_one_condition(__VA_ARGS__)),     \
   (void)((__VA_ARGS__) || (__assert_fail(#__VA_ARGS__, __FILE__, __LINE__, __func__), 0)))
#endif
