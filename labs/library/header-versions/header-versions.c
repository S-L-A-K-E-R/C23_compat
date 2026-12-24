/* __STDC_VERSION_MATH_H__ and the other header versions: is a header complete? (C23 7.1.2)
 *
 * Each standard header to which C23 adds names has a version macro:
 * __STDC_VERSION_ followed by the name of the header, such as
 * __STDC_VERSION_MATH_H__ for <math.h> or __STDC_VERSION_STDBIT_H__ for
 * <stdbit.h>, equal to 202311L. __STDC_VERSION__ tells which version of C the
 * compiler follows; these macros tell the same of each header of the C library,
 * which is often older than the compiler: a C library that lacks some of a
 * header's C23 additions leaves its macro undefined. glibc 2.39, for example,
 * has no __STDC_VERSION_MATH_H__, as it lacks sinpi and other functions.
 * Headers that C23 did not change, such as <ctype.h>, have no version macro.
 *
 * In #if, a name that is not a macro counts as 0, so a test such as
 * __STDC_VERSION_MATH_H__ >= 202311L needs no #ifdef.
 *
 * When to use them: in code that must also build with C libraries that lack
 * parts of C23, to choose at compile time between a C23 function and a
 * fallback.
 *
 * SPDX-License-Identifier: MIT-0 */
#include <assert.h>
#include <complex.h>
#include <fenv.h>
#include <float.h>
#include <inttypes.h>
#include <limits.h>
#include <math.h>
#include <stdarg.h>
#include <stdatomic.h>
#include <stdbit.h>
#include <stdckdint.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <tgmath.h>
#include <time.h>
#include <uchar.h>
#include <wchar.h>

/* The sine of an angle in half-turns, with sinpi where <math.h> has it. */
static double sin_of_half_turns(double x) {
#if __STDC_VERSION_MATH_H__ >= 202311L
  return sinpi(x);
#else
  return sin(x * 3.141592653589793);
#endif
}

static void complete(const char *header) { printf("<%s> has all of C23\n", header); }
[[maybe_unused]] static void incomplete(const char *header) {
  printf("<%s> lacks some of C23\n", header);
}

int main(void) {
#if __STDC_VERSION_ASSERT_H__ >= 202311L
  complete("assert.h");
#else
  incomplete("assert.h");
#endif
#if __STDC_VERSION_COMPLEX_H__ >= 202311L
  complete("complex.h");
#else
  incomplete("complex.h");
#endif
#if __STDC_VERSION_FENV_H__ >= 202311L
  complete("fenv.h");
#else
  incomplete("fenv.h");
#endif
#if __STDC_VERSION_FLOAT_H__ >= 202311L
  complete("float.h");
#else
  incomplete("float.h");
#endif
#if __STDC_VERSION_INTTYPES_H__ >= 202311L
  complete("inttypes.h");
#else
  incomplete("inttypes.h");
#endif
#if __STDC_VERSION_LIMITS_H__ >= 202311L
  complete("limits.h");
#else
  incomplete("limits.h");
#endif
#if __STDC_VERSION_MATH_H__ >= 202311L
  complete("math.h");
#else
  incomplete("math.h");
#endif
#if __STDC_VERSION_STDARG_H__ >= 202311L
  complete("stdarg.h");
#else
  incomplete("stdarg.h");
#endif
#if __STDC_VERSION_STDATOMIC_H__ >= 202311L
  complete("stdatomic.h");
#else
  incomplete("stdatomic.h");
#endif
#if __STDC_VERSION_STDBIT_H__ >= 202311L
  complete("stdbit.h");
#else
  incomplete("stdbit.h");
#endif
#if __STDC_VERSION_STDCKDINT_H__ >= 202311L
  complete("stdckdint.h");
#else
  incomplete("stdckdint.h");
#endif
#if __STDC_VERSION_STDDEF_H__ >= 202311L
  complete("stddef.h");
#else
  incomplete("stddef.h");
#endif
#if __STDC_VERSION_STDINT_H__ >= 202311L
  complete("stdint.h");
#else
  incomplete("stdint.h");
#endif
#if __STDC_VERSION_STDIO_H__ >= 202311L
  complete("stdio.h");
#else
  incomplete("stdio.h");
#endif
#if __STDC_VERSION_STDLIB_H__ >= 202311L
  complete("stdlib.h");
#else
  incomplete("stdlib.h");
#endif
#if __STDC_VERSION_STRING_H__ >= 202311L
  complete("string.h");
#else
  incomplete("string.h");
#endif
#if __STDC_VERSION_TGMATH_H__ >= 202311L
  complete("tgmath.h");
#else
  incomplete("tgmath.h");
#endif
#if __STDC_VERSION_TIME_H__ >= 202311L
  complete("time.h");
#else
  incomplete("time.h");
#endif
#if __STDC_VERSION_UCHAR_H__ >= 202311L
  complete("uchar.h");
#else
  incomplete("uchar.h");
#endif
#if __STDC_VERSION_WCHAR_H__ >= 202311L
  complete("wchar.h");
#else
  incomplete("wchar.h");
#endif
  printf("sine of half a turn: %g\n", sin_of_half_turns(0.5));
  return 0;
}
