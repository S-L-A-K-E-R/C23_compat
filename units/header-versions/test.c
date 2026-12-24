/* Tests for unit header-versions: the version macro of each header is the
 * token 202311L, usable in #if. That each header has everything it announces is
 * checked by the inventory: pnpm check refuses a unit that defines the macro of
 * a header while an item that C23 requires of it is missing.
 * SPDX-License-Identifier: MIT-0 */

#include <assert.h>
#include <complex.h>
#include <fenv.h>
#include <inttypes.h>
#include <stdatomic.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include <uchar.h>
#include <wchar.h>

#if __STDC_VERSION_ASSERT_H__ != 202311L
#error "the version macro of <assert.h> must be 202311L"
#endif
#if __STDC_VERSION_COMPLEX_H__ != 202311L
#error "the version macro of <complex.h> must be 202311L"
#endif
#if __STDC_VERSION_FENV_H__ != 202311L
#error "the version macro of <fenv.h> must be 202311L"
#endif
#if __STDC_VERSION_INTTYPES_H__ != 202311L
#error "the version macro of <inttypes.h> must be 202311L"
#endif
#if __STDC_VERSION_STDATOMIC_H__ != 202311L
#error "the version macro of <stdatomic.h> must be 202311L"
#endif
#if __STDC_VERSION_STDINT_H__ != 202311L
#error "the version macro of <stdint.h> must be 202311L"
#endif
#if __STDC_VERSION_STDIO_H__ != 202311L
#error "the version macro of <stdio.h> must be 202311L"
#endif
#if __STDC_VERSION_STDLIB_H__ != 202311L
#error "the version macro of <stdlib.h> must be 202311L"
#endif
#if __STDC_VERSION_TIME_H__ != 202311L
#error "the version macro of <time.h> must be 202311L"
#endif
#if __STDC_VERSION_UCHAR_H__ != 202311L
#error "the version macro of <uchar.h> must be 202311L"
#endif
#if __STDC_VERSION_WCHAR_H__ != 202311L
#error "the version macro of <wchar.h> must be 202311L"
#endif

#define STRING(x) #x
#define CHECK(header, macro)                                 \
  (count++, strcmp(STRING(macro), "202311L") == 0 ? (void)0  \
                                                  : (void)(failures++, printf("FAIL <" #header ".h>: %s\n", STRING(macro))))

int main(void) {
  int count = 0, failures = 0;
  CHECK(assert, __STDC_VERSION_ASSERT_H__);
  CHECK(complex, __STDC_VERSION_COMPLEX_H__);
  CHECK(fenv, __STDC_VERSION_FENV_H__);
  CHECK(inttypes, __STDC_VERSION_INTTYPES_H__);
  CHECK(stdatomic, __STDC_VERSION_STDATOMIC_H__);
  CHECK(stdint, __STDC_VERSION_STDINT_H__);
  CHECK(stdio, __STDC_VERSION_STDIO_H__);
  CHECK(stdlib, __STDC_VERSION_STDLIB_H__);
  CHECK(time, __STDC_VERSION_TIME_H__);
  CHECK(uchar, __STDC_VERSION_UCHAR_H__);
  CHECK(wchar, __STDC_VERSION_WCHAR_H__);
  printf("%d version macros expand to 202311L: %d failures\n", count, failures);
  return failures != 0;
}
