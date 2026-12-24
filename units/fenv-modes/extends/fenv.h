/* fesetexcept, fetestexceptflag, fegetmode, fesetmode, femode_t and
 * FE_DFL_MODE (C23 7.6, from TS 18661-1). Unit "fenv-modes" of Klisson's C23
 * compatibility module: remove it once the C library has them.
 *
 * WebAssembly has no floating-point exception flags and only rounds to
 * nearest, so there FE_ALL_EXCEPT is 0 and the only mode is the default one.
 * The functions still do what C23 says about that environment.
 * SPDX-License-Identifier: MIT-0 */
#ifndef __KLISSON_C23COMPAT_FENV_MODES
#define __KLISSON_C23COMPAT_FENV_MODES
/* The dynamic floating-point control modes: the rounding direction, the only
 * one that the C library controls. */
typedef struct {
  int __rounding;
} femode_t;
#define FE_DFL_MODE ((const femode_t *)-1)
int fesetexcept(int);
int fetestexceptflag(const fexcept_t *, int);
int fegetmode(femode_t *);
int fesetmode(const femode_t *);
#endif
