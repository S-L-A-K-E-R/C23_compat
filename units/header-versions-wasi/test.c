/* Tests for unit header-versions-wasi: the version macro of each header is the
 * token 202311L, usable in #if. That each header has everything it announces is
 * checked by the inventory: pnpm check refuses a unit that defines the macro of
 * a header while an item that C23 requires of it is missing.
 * SPDX-License-Identifier: MIT-0 */

/* <string.h> takes size_t or NULL from <stddef.h>, which is not the same as
 * including that header. */
#include <string.h>
#ifdef __STDC_VERSION_STDDEF_H__
#define PART_OF_STDDEF 1
#else
#define PART_OF_STDDEF 0
#endif

#include <float.h>
#include <limits.h>
#include <stdarg.h>
#include <stddef.h>
#include <stdio.h>
#include <string.h>

#if __STDC_VERSION_FLOAT_H__ != 202311L
#error "the version macro of <float.h> must be 202311L"
#endif
#if __STDC_VERSION_LIMITS_H__ != 202311L
#error "the version macro of <limits.h> must be 202311L"
#endif
#if __STDC_VERSION_STDARG_H__ != 202311L
#error "the version macro of <stdarg.h> must be 202311L"
#endif
#if __STDC_VERSION_STDDEF_H__ != 202311L
#error "the version macro of <stddef.h> must be 202311L"
#endif
#if __STDC_VERSION_STRING_H__ != 202311L
#error "the version macro of <string.h> must be 202311L"
#endif

#define STRING(x) #x
#define CHECK(header, macro)                                 \
  (count++, strcmp(STRING(macro), "202311L") == 0 ? (void)0  \
                                                  : (void)(failures++, printf("FAIL <" #header ".h>: %s\n", STRING(macro))))

int main(void) {
  int count = 0, failures = 0;
  CHECK(float, __STDC_VERSION_FLOAT_H__);
  CHECK(limits, __STDC_VERSION_LIMITS_H__);
  CHECK(stdarg, __STDC_VERSION_STDARG_H__);
  CHECK(stddef, __STDC_VERSION_STDDEF_H__);
  CHECK(string, __STDC_VERSION_STRING_H__);
  printf("%d version macros expand to 202311L: %d failures\n", count, failures);
  printf("<string.h> announces <stddef.h>: %d\n", PART_OF_STDDEF);
  return failures != 0;
}
