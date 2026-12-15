/* Cross-check for unit "math-ieee-bits": nextup, nextdown, llogb,
 * canonicalize and the classification macros agree with another C library's
 * on special values and 20 000 random encodings of float and double. long
 * double, whose format differs between targets, is checked through
 * properties that hold for both formats. SPDX-License-Identifier: MIT-0 */
#include <float.h>
#include <limits.h>
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>

/* Values as their encodings, since printf's %a writes subnormals
 * differently in different C libraries; NaNs by kind only. */
static void show(double v) {
  uint64_t b;
  memcpy(&b, &v, sizeof b);
  if (isnan(v)) printf(" %snan", issignaling(v) ? "s" : "q");
  else printf(" %016llx", (unsigned long long)b);
}
static void show_f(float v) {
  uint32_t b;
  memcpy(&b, &v, sizeof b);
  if (isnan(v)) printf(" %snan", issignaling(v) ? "s" : "q");
  else printf(" %08lx", (unsigned long)b);
}
/* llogb's result: an exponent, or for a zero, an infinity or a NaN the
 * value that 7.12.6.10 names. Their numbers depend on the width of long (32
 * bits on wasm32) and on the C library's choice (glibc's differs between
 * x86-64 and 64-bit Arm), so they are shown by name. */
static void show_logb(long v, int kind) {
  if (kind == FP_ZERO && v == FP_LLOGB0) printf(" FP_LLOGB0");
  else if (kind == FP_NAN && v == FP_LLOGBNAN) printf(" FP_LLOGBNAN");
  else if (kind == FP_INFINITE && v == LONG_MAX) printf(" LONG_MAX");
  else printf(" %ld", v);
}

static void check_double(double x) {
  show(x);
  printf(":");
  show(nextup(x));
  show(nextdown(x));
  double c = 1;
  int r = canonicalize(&c, &x);
  show_logb(llogb(x), fpclassify(x));
  printf(" %d%d%d%d %d", iscanonical(x), issignaling(x), issubnormal(x), iszero(x), r);
  show(c);
  long double l = x;
  long double up = nextupl(l), down = nextdownl(l);
  printf(" |");
  show_logb(llogbl(l), fpclassify(l));
  printf(" %d%d %d %d\n", issubnormal(l), iszero(l),
         isnan(l) ? isnan(up) : up > l || (isinf(l) && l > 0),
         isnan(l) ? isnan(down) : down < l || (isinf(l) && l < 0));
}

static void check_float(float x) {
  printf("f");
  show_f(x);
  printf(":");
  show_f(nextupf(x));
  show_f(nextdownf(x));
  float c = 1;
  int r = canonicalizef(&c, &x);
  show_logb(llogbf(x), fpclassify(x));
  printf(" %d%d%d%d %d", iscanonical(x), issignaling(x), issubnormal(x), iszero(x), r);
  show_f(c);
  printf("\n");
}

static uint64_t state = 0x243F6A8885A308D3u;
static uint64_t next_random(void) {
  state ^= state << 13;
  state ^= state >> 7;
  state ^= state << 17;
  return state;
}

int main(void) {
  /* 7.12: FP_LLOGB0 is LONG_MIN or -LONG_MAX as FP_ILOGB0 is INT_MIN or
   * -INT_MAX, and FP_LLOGBNAN is LONG_MAX or LONG_MIN as FP_ILOGBNAN is
   * INT_MAX or INT_MIN. */
  printf("FP_LLOGB0 follows FP_ILOGB0 %d, FP_LLOGBNAN follows FP_ILOGBNAN %d\n",
         FP_ILOGB0 == INT_MIN ? FP_LLOGB0 == LONG_MIN
                              : FP_ILOGB0 == -INT_MAX && FP_LLOGB0 == -LONG_MAX,
         FP_ILOGBNAN == INT_MAX ? FP_LLOGBNAN == LONG_MAX
                                : FP_ILOGBNAN == INT_MIN && FP_LLOGBNAN == LONG_MIN);
  double specials[] = {0.0, -0.0, 0x1p-1074, -0x1p-1074, 0x1p-1022, 0x1.fffffffffffffp-1023,
                       1.0, -1.0, DBL_MAX, -DBL_MAX, INFINITY, -INFINITY, NAN};
  for (size_t i = 0; i < sizeof specials / sizeof specials[0]; i++) {
    check_double(specials[i]);
    check_float((float)specials[i]);
  }
  check_double(__builtin_nans(""));
  check_float(__builtin_nansf(""));
  for (int n = 0; n < 20000; n++) {
    uint64_t r = next_random();
    double x;
    memcpy(&x, &r, sizeof x);
    float y;
    uint32_t s = (uint32_t)(r >> 17);
    memcpy(&y, &s, sizeof y);
    if (isnan(x) || isnan(y)) continue; /* NaN payloads are not compared */
    check_double(x);
    check_float(y);
  }
  return 0;
}
