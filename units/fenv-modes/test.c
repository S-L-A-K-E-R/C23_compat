/* Tests for unit fenv-modes (C23 7.6): exact prototypes, and what the
 * functions do with every exception and rounding direction that the target
 * has: none and one on WebAssembly, five and four on most processors. The
 * output is the same on all of them.
 * SPDX-License-Identifier: MIT-0 */
#include <fenv.h>
#include <float.h>
#include <stdio.h>

#if FE_ALL_EXCEPT != 0 /* Clang refuses the pragma where there is nothing to access */
#pragma STDC FENV_ACCESS ON
#endif

#define IS(expression, type) (_Generic((expression), type: 1, default: 0))
static_assert(IS(&fesetexcept, int (*)(int)));
static_assert(IS(&fetestexceptflag, int (*)(const fexcept_t *, int)));
static_assert(IS(&fegetmode, int (*)(femode_t *)));
static_assert(IS(&fesetmode, int (*)(const femode_t *)));
static_assert(IS(FE_DFL_MODE, const femode_t *));

static const int exceptions[] = {
#ifdef FE_DIVBYZERO
    FE_DIVBYZERO,
#endif
#ifdef FE_INEXACT
    FE_INEXACT,
#endif
#ifdef FE_INVALID
    FE_INVALID,
#endif
#ifdef FE_OVERFLOW
    FE_OVERFLOW,
#endif
#ifdef FE_UNDERFLOW
    FE_UNDERFLOW,
#endif
    0,
};
static const int directions[] = {
#ifdef FE_DOWNWARD
    FE_DOWNWARD,
#endif
#ifdef FE_TOWARDZERO
    FE_TOWARDZERO,
#endif
#ifdef FE_UPWARD
    FE_UPWARD,
#endif
    FE_TONEAREST,
};
#define COUNT(array) (int)(sizeof(array) / sizeof((array)[0]))

static int failures = 0;
#define CHECK(condition) \
  ((condition) ? (void)0 : (void)(failures++, printf("FAIL line %d: %s\n", __LINE__, #condition)))

int main(void) {
  /* Every set of exceptions: set, seen, and no other flag touched. */
  for (int set = 0; set < 1 << COUNT(exceptions); set++) {
    int excepts = 0;
    for (int i = 0; i < COUNT(exceptions); i++)
      if (set >> i & 1) excepts |= exceptions[i];
    for (int i = 0; i < COUNT(exceptions); i++) {
      feclearexcept(FE_ALL_EXCEPT);
      CHECK(fesetexcept(exceptions[i]) == 0);
      CHECK(fesetexcept(excepts) == 0);
      CHECK(fetestexcept(FE_ALL_EXCEPT) == (excepts | exceptions[i]));
    }
    /* Saved flags keep their value when the flags change. */
    fexcept_t saved;
    feclearexcept(FE_ALL_EXCEPT);
    CHECK(fesetexcept(excepts) == 0 && fegetexceptflag(&saved, FE_ALL_EXCEPT) == 0);
    feclearexcept(FE_ALL_EXCEPT);
    CHECK(fetestexceptflag(&saved, FE_ALL_EXCEPT) == excepts);
    for (int i = 0; i < COUNT(exceptions); i++)
      CHECK(fetestexceptflag(&saved, exceptions[i]) == (excepts & exceptions[i]));
    CHECK(fetestexceptflag(&saved, 0) == 0 && fetestexcept(FE_ALL_EXCEPT) == 0);
  }
  /* What is not an exception here cannot be set. */
  CHECK(fesetexcept(FE_ALL_EXCEPT + 1) != 0 || (FE_ALL_EXCEPT & (FE_ALL_EXCEPT + 1)) != 0);
  CHECK(fesetexcept(~FE_ALL_EXCEPT) != 0 && fetestexcept(FE_ALL_EXCEPT) == 0);

  /* The modes: saved, changed, restored, and back to those of the start. */
  femode_t start, mode;
  CHECK(fegetmode(&start) == 0);
  for (int i = 0; i < COUNT(directions); i++) {
    CHECK(fesetround(directions[i]) == 0 && fegetmode(&mode) == 0);
    for (int j = 0; j < COUNT(directions); j++) {
      CHECK(fesetround(directions[j]) == 0);
      CHECK(fesetmode(&mode) == 0 && fegetround() == directions[i]);
    }
    CHECK(fesetmode(FE_DFL_MODE) == 0 && fegetround() == FE_TONEAREST);
    CHECK(fesetmode(&mode) == 0 && fesetmode(&start) == 0 && fegetround() == FE_TONEAREST);
  }
  /* fesetmode leaves the flags alone, and calculations use the mode. */
  CHECK(fesetexcept(FE_ALL_EXCEPT) == 0 && fesetmode(FE_DFL_MODE) == 0);
  CHECK(fetestexcept(FE_ALL_EXCEPT) == FE_ALL_EXCEPT);
#ifdef FE_UPWARD
  volatile double one = 1.0, tiny = DBL_EPSILON / 4;
  fesetround(FE_UPWARD), fegetmode(&mode), fesetmode(FE_DFL_MODE);
  CHECK(one + tiny == 1.0);
  fesetmode(&mode);
  CHECK(one + tiny == 1.0 + DBL_EPSILON);
  fesetmode(FE_DFL_MODE);
#endif
  printf("fesetexcept, fetestexceptflag, fegetmode and fesetmode: %d failures\n", failures);
  return failures != 0;
}
