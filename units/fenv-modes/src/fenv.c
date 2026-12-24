/* The <fenv.h> functions of C23, on top of the C library's own.
 * SPDX-License-Identifier: MIT-0 */
#include <fenv.h>

/* C23 7.6.4.4: sets the flags without the other effects of raising the
 * exceptions. musl's feraiseexcept only sets flags, as musl never enables
 * traps, but fesetexceptflag is the function that promises it. A bit that is
 * no exception of this platform cannot be set. */
int fesetexcept(int excepts) {
  if ((excepts & ~FE_ALL_EXCEPT) != 0) return -1;
  if (excepts == 0) return 0;
  fexcept_t flags = (fexcept_t)excepts;
  return fesetexceptflag(&flags, excepts);
}

/* C23 7.6.4.6: which of `excepts` are set in flags that fegetexceptflag saved.
 * musl's fexcept_t holds the bits of the exceptions themselves. */
int fetestexceptflag(const fexcept_t *flags, int excepts) {
  return (int)*flags & excepts & FE_ALL_EXCEPT;
}

/* C23 7.6.5.1 */
int fegetmode(femode_t *mode) {
  mode->__rounding = fegetround();
  return mode->__rounding < 0 ? -1 : 0;
}

/* C23 7.6.5.3: FE_DFL_MODE stands for the modes at program startup. */
int fesetmode(const femode_t *mode) {
  return fesetround(mode == FE_DFL_MODE ? FE_TONEAREST : mode->__rounding);
}
