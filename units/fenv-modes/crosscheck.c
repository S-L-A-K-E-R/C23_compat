/* Cross-check for unit "fenv-modes": what a program can see of the four
 * functions in the floating-point environment that every target has, the
 * default one, is the same as with another C library.
 * SPDX-License-Identifier: MIT-0 */
#include <fenv.h>
#include <stdio.h>

int main(void) {
  fexcept_t flags;
  femode_t mode;
  printf("fesetexcept(0) %d\n", fesetexcept(0));
  printf("fesetexcept(all) %d, all set %d\n", fesetexcept(FE_ALL_EXCEPT),
         fetestexcept(FE_ALL_EXCEPT) == FE_ALL_EXCEPT);
  printf("fegetexceptflag %d\n", fegetexceptflag(&flags, FE_ALL_EXCEPT));
  feclearexcept(FE_ALL_EXCEPT);
  printf("fetestexceptflag all %d, none %d, now %d\n",
         fetestexceptflag(&flags, FE_ALL_EXCEPT) == FE_ALL_EXCEPT, fetestexceptflag(&flags, 0),
         fetestexcept(FE_ALL_EXCEPT));
  printf("fegetmode %d\n", fegetmode(&mode));
  printf("fesetmode %d, to nearest %d\n", fesetmode(&mode), fegetround() == FE_TONEAREST);
  printf("fesetmode(FE_DFL_MODE) %d, to nearest %d\n", fesetmode(FE_DFL_MODE),
         fegetround() == FE_TONEAREST);
  return 0;
}
