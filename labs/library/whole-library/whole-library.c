/* The whole C23 library in one program (C23 7, the library clause)
 *
 * Uses what C23 added to each header of the standard library, and checks each
 * result. It prints one line for each header, and a line for each check that
 * fails. The other labs explain the functions one by one.
 *
 * When to use it: to see at once whether a compiler and its C library have the
 * C23 library. Where they do not, the program does not compile, and the first
 * error names what is missing.
 *
 * SPDX-License-Identifier: MIT-0 */
#include <assert.h>
#include <complex.h>
#include <fenv.h>
#include <float.h>
#include <inttypes.h>
#include <limits.h>
#include <locale.h>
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
#include <time.h>
#include <uchar.h>
#include <wchar.h>

static int checks;
static int failures;

static void check(bool passed, const char *what) {
  checks++;
  if (passed) return;
  failures++;
  printf("  FAILED: %s\n", what);
}

#define CHECK(...) check((__VA_ARGS__), #__VA_ARGS__)

/* The result has the type of the first argument, or not. */
#define SAME_TYPE(type, x) _Generic((x), type: true, default: false)

static void report(const char *header) {
  static int before;
  printf("%-13s %2d checks\n", header, checks - before);
  before = checks;
}

struct point {
  int x, y;
};

static void check_assert(void) {
  assert((struct point){1, 2}.y == 2);
  CHECK(__STDC_VERSION_ASSERT_H__ >= 202311L);
  report("<assert.h>");
}

static void check_complex(void) {
  CHECK(__STDC_VERSION_COMPLEX_H__ >= 202311L);
  report("<complex.h>");
}

static void check_fenv(void) {
  femode_t modes;
  CHECK(fegetmode(&modes) == 0);
  CHECK(fesetmode(FE_DFL_MODE) == 0);
  CHECK(fesetmode(&modes) == 0);
  CHECK(fesetexcept(0) == 0);
  fexcept_t flags;
  CHECK(fegetexceptflag(&flags, FE_ALL_EXCEPT) == 0);
  CHECK(fetestexceptflag(&flags, FE_ALL_EXCEPT) == 0);
  CHECK(__STDC_VERSION_FENV_H__ >= 202311L);
  report("<fenv.h>");
}

static void check_float(void) {
  CHECK(FLT_IS_IEC_60559 >= 1 && DBL_IS_IEC_60559 >= 1 && LDBL_IS_IEC_60559 >= 0);
  CHECK(FLT_NORM_MAX <= FLT_MAX && DBL_NORM_MAX <= DBL_MAX && LDBL_NORM_MAX <= LDBL_MAX);
  CHECK(isnan(FLT_SNAN) && isnan(DBL_SNAN) && isnan(LDBL_SNAN));
  CHECK(__STDC_VERSION_FLOAT_H__ >= 202311L);
  report("<float.h>");
}

static void check_inttypes(void) {
  char text[80];
  snprintf(text, sizeof text, "%" PRIb8 " %#" PRIb32 " %" PRIbMAX, (uint8_t)5, (uint32_t)6,
           (uintmax_t)7);
  CHECK(strcmp(text, "101 0b110 111") == 0);
  uint16_t value = 0;
  CHECK(sscanf("1001", "%" SCNb16, &value) == 1 && value == 9);
  CHECK(strtoimax("-0b11", nullptr, 0) == -3 && strtoumax("0B11", nullptr, 2) == 3);
  CHECK(__STDC_VERSION_INTTYPES_H__ >= 202311L);
  report("<inttypes.h>");
}

static void check_limits(void) {
  CHECK(BOOL_WIDTH == 1);
  CHECK(CHAR_WIDTH == CHAR_BIT && SCHAR_WIDTH == CHAR_BIT && UCHAR_WIDTH == CHAR_BIT);
  CHECK(INT_MAX >> (INT_WIDTH - 2) == 1 && UINT_MAX >> (UINT_WIDTH - 1) == 1);
  CHECK(SHRT_WIDTH == USHRT_WIDTH && LONG_WIDTH == ULONG_WIDTH && LLONG_WIDTH == ULLONG_WIDTH);
  CHECK(BITINT_MAXWIDTH >= ULLONG_WIDTH);
  CHECK(BOOL_MAX == 1);
  CHECK(__STDC_VERSION_LIMITS_H__ >= 202311L);
  report("<limits.h>");
}

static bool near(double x, double expected) { return fabs(x - expected) < 1e-12; }

static void check_math(void) {
  CHECK(sinpi(1) == 0 && cospi(0.5) == 0 && tanpi(0.25) == 1);
  CHECK(asinpi(1) == 0.5 && acospi(0) == 0.5 && atanpi(1) == 0.25 && atan2pi(1, -1) == 0.75);
  CHECK(exp10(3) == 1000 && exp2m1(3) == 7 && exp10m1(2) == 99);
  CHECK(logp1(0) == 0 && log2p1(7) == 3 && log10p1(99) == 2);
  CHECK(pown(-2, 3) == -8 && powr(4, 0.5) == 2 && rootn(-8, 3) == -2 && rsqrt(4) == 0.5);
  CHECK(near(compoundn(0.5, 2), 2.25));
  CHECK(roundeven(2.5) == 2 && fromfp(2.5, FP_INT_UPWARD, 8) == 3);
  CHECK(ufromfp(2.5, FP_INT_DOWNWARD, 8) == 2 && isnan(fromfp(300, FP_INT_TONEAREST, 8)));
  CHECK(fromfpx(-2.5, FP_INT_TOWARDZERO, 8) == -2);
  CHECK(ufromfpx(2.5, FP_INT_TONEARESTFROMZERO, 8) == 3);
  CHECK(fmaximum(1, 2) == 2 && fminimum(1, 2) == 1 && isnan(fmaximum(NAN, 1)));
  CHECK(fmaximum_num(NAN, 1) == 1 && fminimum_num(NAN, 1) == 1);
  CHECK(fmaximum_mag(-3, 2) == -3 && fminimum_mag(-3, 2) == 2);
  CHECK(fmaximum_mag_num(NAN, -3) == -3 && fminimum_mag_num(-3, NAN) == -3);
  CHECK(nextup(1.0) == 1 + DBL_EPSILON && nextdown(1 + DBL_EPSILON) == 1);
  CHECK(llogb(1024) == 10 && llogb(0) == FP_LLOGB0 && llogb(NAN) == FP_LLOGBNAN);
  double canonical, one = 1;
  CHECK(canonicalize(&canonical, &one) == 0 && canonical == 1);
  CHECK(iszero(-0.0) && issubnormal(DBL_TRUE_MIN) && iscanonical(one) && !issignaling(NAN));
  CHECK(iseqsig(1.0, 1.0) && !iseqsig(1.0, 2.0));
  /* The exact sum is just above halfway between two floats: only one rounding
   * gives the upper one. */
  double x = 1 + 0x1p-24;
  CHECK((float)(x + 0x1p-60) == 1 && fadd(x, 0x1p-60) == 1 + FLT_EPSILON);
  CHECK(fsub(3, 1) == 2 && fmul(3, 2) == 6 && fdiv(3, 2) == 1.5f && fsqrt(4) == 2);
  CHECK(ffma(2, 3, 4) == 10 && daddl(1, 2) == 3 && dsqrtl(9) == 3 && ffmal(2, 3, 1) == 7);
  CHECK(__STDC_VERSION_MATH_H__ >= 202311L);
  report("<math.h>");
}

static int first_argument(...) {
  va_list arguments;
  va_start(arguments);
  int first = va_arg(arguments, int);
  va_end(arguments);
  return first;
}

static void check_stdarg(void) {
  CHECK(first_argument(42) == 42);
  CHECK(__STDC_VERSION_STDARG_H__ >= 202311L);
  report("<stdarg.h>");
}

static void check_stdatomic(void) {
  atomic_char8_t unit = u8'a';
  atomic_store(&unit, u8'b');
  CHECK(atomic_load(&unit) == u8'b');
  CHECK(ATOMIC_CHAR8_T_LOCK_FREE >= 0 && ATOMIC_CHAR8_T_LOCK_FREE <= 2);
  CHECK(__STDC_VERSION_STDATOMIC_H__ >= 202311L);
  report("<stdatomic.h>");
}

static void check_stdbit(void) {
  CHECK(stdc_count_ones(0b1011u) == 3 && stdc_count_zeros_uc(0b1011) == 5);
  CHECK(stdc_leading_zeros_uc(1) == 7 && stdc_leading_ones_uc(0xF0) == 4);
  CHECK(stdc_trailing_zeros(8u) == 3 && stdc_trailing_ones(7ull) == 3);
  CHECK(stdc_first_leading_one_uc(0x40) == 2 && stdc_first_leading_zero_uc(0xC0) == 3);
  CHECK(stdc_first_trailing_one(8ul) == 4 && stdc_first_trailing_zero(7u) == 4);
  CHECK(stdc_has_single_bit(64u) && !stdc_has_single_bit(0u));
  CHECK(stdc_bit_width(100u) == 7 && stdc_bit_floor(100u) == 64 && stdc_bit_ceil(100u) == 128);
  CHECK(__STDC_ENDIAN_LITTLE__ != __STDC_ENDIAN_BIG__);
  uint16_t two_bytes = 1;
  bool little = *(unsigned char *)&two_bytes == 1;
  CHECK(little == (__STDC_ENDIAN_NATIVE__ == __STDC_ENDIAN_LITTLE__));
  CHECK(__STDC_VERSION_STDBIT_H__ >= 202311L);
  report("<stdbit.h>");
}

static void check_stdckdint(void) {
  int result;
  CHECK(ckd_add(&result, INT_MAX, 1) && result == INT_MIN);
  CHECK(!ckd_sub(&result, 0u, 1) && result == -1);
  CHECK(!ckd_mul(&result, 6, 7) && result == 42);
  CHECK(__STDC_VERSION_STDCKDINT_H__ >= 202311L);
  report("<stdckdint.h>");
}

static int sign(int x) {
  if (x > 0) return 1;
  if (x <= 0) return x < 0 ? -1 : 0;
  unreachable();
}

static void check_stddef(void) {
  CHECK(SAME_TYPE(nullptr_t, nullptr));
  CHECK(sign(5) == 1 && sign(-5) == -1 && sign(0) == 0);
  CHECK(__STDC_VERSION_STDDEF_H__ >= 202311L);
  report("<stddef.h>");
}

static void check_stdint(void) {
  CHECK(INT8_WIDTH == 8 && UINT64_WIDTH == 64 && INT_LEAST16_WIDTH >= 16);
  CHECK(INT_FAST32_WIDTH == CHAR_BIT * sizeof(int_fast32_t));
  CHECK(UINTPTR_WIDTH == CHAR_BIT * sizeof(void *) && INTMAX_WIDTH >= 64);
  CHECK(SIZE_WIDTH == CHAR_BIT * sizeof(size_t) && PTRDIFF_WIDTH >= 16);
  CHECK(WCHAR_WIDTH == CHAR_BIT * sizeof(wchar_t) && WINT_WIDTH >= 16 && SIG_ATOMIC_WIDTH >= 8);
  CHECK(__STDC_VERSION_STDINT_H__ >= 202311L);
  report("<stdint.h>");
}

/* Clang 21 warns about %w, which it does not know yet, unless the format is
 * not a literal in the call. */
static void check_width_formats(const char *print, const char *read) {
  char text[80];
  snprintf(text, sizeof text, print, (int32_t)-7, (int_fast8_t)8);
  CHECK(strcmp(text, "-7 8") == 0);
  int64_t value;
  CHECK(sscanf("-9000000000", read, &value) == 1 && value == -9'000'000'000);
}

static void check_stdio(void) {
  char text[80];
  snprintf(text, sizeof text, "%b %#b %#B %08b", 5u, 5u, 5u, 5u);
  CHECK(strcmp(text, "101 0b101 0B101 00000101") == 0);
  unsigned int binary;
  int number;
  CHECK(sscanf("1010 0b11", "%b %i", &binary, &number) == 2 && binary == 10 && number == 3);
  CHECK(_PRINTF_NAN_LEN_MAX > 0);
  CHECK(__STDC_VERSION_STDIO_H__ >= 202311L);
}

static int calls;
static void count_call(void) { calls++; }

static int compare_ints(const void *a, const void *b) {
  return *(const int *)a - *(const int *)b;
}

static void check_stdlib(void) {
  void *memory = malloc(100);
  CHECK(memalignment(memory) >= alignof(max_align_t) && memalignment(nullptr) == 0);
  free_sized(memory, 100);
  void *aligned = aligned_alloc(64, 128);
  CHECK(memalignment(aligned) >= 64);
  free_aligned_sized(aligned, 64, 128);

  char text[32];
  CHECK(strfromd(text, sizeof text, "%.2f", 3.14159) == 4 && strcmp(text, "3.14") == 0);
  CHECK(strfromf(text, sizeof text, "%g", 0.5f) == 3 && strcmp(text, "0.5") == 0);
  CHECK(strfroml(text, sizeof text, "%g", 2.5L) == 3 && strcmp(text, "2.5") == 0);

  static once_flag once = ONCE_FLAG_INIT;
  call_once(&once, count_call);
  call_once(&once, count_call);
  CHECK(calls == 1);

  CHECK(strtol("0b101", nullptr, 0) == 5 && strtoul("101", nullptr, 2) == 5);
  CHECK(strtoll("-0B11", nullptr, 0) == -3 && strtoull("0b11", nullptr, 2) == 3);

  static const int sorted[] = {1, 3, 5};
  int key = 3;
  auto found = bsearch(&key, sorted, 3, sizeof(int), compare_ints);
  CHECK(found == sorted + 1);
  CHECK(SAME_TYPE(const void *, found));
  CHECK(__STDC_VERSION_STDLIB_H__ >= 202311L);
  report("<stdlib.h>");
}

static void check_string(void) {
  const char *text = "one,two";
  char *copy = strdup(text);
  char *part = strndup(text, 3);
  CHECK(copy != nullptr && strcmp(copy, text) == 0);
  CHECK(part != nullptr && strcmp(part, "one") == 0);
  CHECK(SAME_TYPE(const char *, strchr(text, ',')) && SAME_TYPE(char *, strchr(copy, ',')));
  CHECK(strrchr(text, 'o') == text + 6 && strpbrk(text, ",;") == text + 3);
  CHECK(strstr(text, "two") == text + 4 && memchr(text, 'n', 7) == text + 1);

  char buffer[8] = {};
  CHECK(memccpy(buffer, text, ',', sizeof buffer) == buffer + 4 && buffer[4] == 0);
  CHECK(memset_explicit(buffer, 0, sizeof buffer) == buffer && buffer[0] == 0);
  CHECK(__STDC_VERSION_STRING_H__ >= 202311L);
  free(copy);
  free(part);
  report("<string.h>");
}

static void check_time(void) {
  struct tm date = {.tm_year = 2024 - 1900, .tm_mon = 11, .tm_mday = 14};
  time_t time = timegm(&date);
  CHECK(time == 1'734'134'400);
  struct tm parts;
  CHECK(gmtime_r(&time, &parts) == &parts && parts.tm_mday == 14 && parts.tm_wday == 6);
  CHECK(localtime_r(&time, &parts) == &parts);
  struct timespec step;
  CHECK(timespec_getres(&step, TIME_UTC) == TIME_UTC && step.tv_sec >= 0);
  char text[32];
  CHECK(strftime(text, sizeof text, "%OB %Ob", &date) > 0 && strcmp(text, "December Dec") == 0);
  CHECK(__STDC_VERSION_TIME_H__ >= 202311L);
  report("<time.h>");
}

static void check_uchar(void) {
  CHECK(SAME_TYPE(char8_t, u8"text"[0]));
  CHECK(setlocale(LC_CTYPE, "C.UTF-8") != nullptr);
  mbstate_t state = {};
  char8_t unit;
  CHECK(mbrtoc8(&unit, "\u00E9", 2, &state) == 2 && unit == 0xC3);
  CHECK(mbrtoc8(&unit, "", 0, &state) == (size_t)-3 && unit == 0xA9);
  char bytes[MB_LEN_MAX];
  mbstate_t back = {};
  CHECK(c8rtomb(bytes, 0xC3, &back) == 0 && c8rtomb(bytes, 0xA9, &back) == 2);
  CHECK(__STDC_VERSION_UCHAR_H__ >= 202311L);
  report("<uchar.h>");
}

static void check_wchar(void) {
  const wchar_t *text = L"one,two";
  CHECK(SAME_TYPE(const wchar_t *, wcschr(text, L',')));
  CHECK(wcsrchr(text, L'o') == text + 6 && wcspbrk(text, L",;") == text + 3);
  CHECK(wcsstr(text, L"two") == text + 4 && wmemchr(text, L'n', 7) == text + 1);
  CHECK(wcstol(L"0b101", nullptr, 0) == 5 && wcstoull(L"0b11", nullptr, 2) == 3);
  wchar_t wide[32];
  CHECK(swprintf(wide, 32, L"%#b", 5u) == 5 && wcscmp(wide, L"0b101") == 0);
  unsigned int value;
  CHECK(swscanf(L"110", L"%b", &value) == 1 && value == 6);
  CHECK(__STDC_VERSION_WCHAR_H__ >= 202311L);
  report("<wchar.h>");
}

int main(void) {
  check_assert();
  check_complex();
  check_fenv();
  check_float();
  check_inttypes();
  check_limits();
  check_math();
  check_stdarg();
  check_stdatomic();
  check_stdbit();
  check_stdckdint();
  check_stddef();
  check_stdint();
  check_stdio();
  check_width_formats("%w32d %wf8d", "%w64d");
  report("<stdio.h>");
  check_stdlib();
  check_string();
  check_time();
  check_uchar();
  check_wchar();
  printf("%d checks, %d failures\n", checks, failures);
  return failures != 0;
}
