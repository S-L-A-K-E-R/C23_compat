/* fegetmode, fesetexcept and relatives: the floating-point environment in parts (C23 7.6)
 *
 * The floating-point environment has two parts: control modes, such as the
 * rounding direction, which a program sets, and exception flags, which
 * calculations set, for example after a division by zero. Before C23,
 * fegetenv and fesetenv saved and restored both together. C23 adds:
 *
 * - fegetmode and fesetmode for the modes alone. FE_DFL_MODE stands for the
 *   modes that the program started with;
 * - fesetexcept, to set flags without raising the exceptions;
 * - fetestexceptflag, to look at flags that fegetexceptflag saved earlier.
 *
 * Which exceptions and rounding directions exist depends on the computer, so
 * FE_DIVBYZERO, FE_UPWARD and the others are macros to test with #ifdef.
 * WebAssembly has no exception flags and always rounds to nearest: there,
 * FE_ALL_EXCEPT is 0.
 *
 * When to use them: in a function that changes the rounding direction and must
 * leave its caller's as it was, or that must hide or report the exceptions of
 * its own calculations.
 *
 * SPDX-License-Identifier: MIT-0 */
#include <fenv.h>
#include <stdio.h>

/* The pragma tells the compiler that this file uses the environment. Clang
 * does not know it where there is none to use. */
#if FE_ALL_EXCEPT != 0
#pragma STDC FENV_ACCESS ON
#endif

/* Runs a calculation with the default modes, and restores the caller's. The
 * flags that the calculation sets stay set, which fesetenv would undo. */
static double with_default_modes(double (*calculate)(double), double x) {
  femode_t callers;
  fegetmode(&callers);
  fesetmode(FE_DFL_MODE);
  double result = calculate(x);
  fesetmode(&callers);
  return result;
}

static double third(double x) { return x / 3; }

int main(void) {
  int direction = fegetround();
  printf("a third of 6: %g\n", with_default_modes(third, 6));
  printf("the caller's direction is unchanged: %d\n", fegetround() == direction);

  /* Sets every flag there is, saves them, and clears them. */
  fexcept_t saved;
  printf("set: %d\n", fesetexcept(FE_ALL_EXCEPT) == 0);
  fegetexceptflag(&saved, FE_ALL_EXCEPT);
  feclearexcept(FE_ALL_EXCEPT);

  /* The saved flags still tell what had happened. */
  printf("flags now: %d\n", fetestexcept(FE_ALL_EXCEPT));
  printf("all were set when saved: %d\n",
         fetestexceptflag(&saved, FE_ALL_EXCEPT) == FE_ALL_EXCEPT);
  return 0;
}
