/* char8_t, mbrtoc8 and c8rtomb (C23 7.30): the type of UTF-8 code units, and
 * the conversions between them and the locale's multibyte characters. Unit
 * "uchar-char8" of Klisson's C23 compatibility module: remove it once the C
 * library has them.
 * SPDX-License-Identifier: MIT-0 */
#ifndef __KLISSON_C23COMPAT_UCHAR_CHAR8
#define __KLISSON_C23COMPAT_UCHAR_CHAR8
typedef unsigned char char8_t;
size_t mbrtoc8(char8_t *restrict, const char *restrict, size_t, mbstate_t *restrict);
size_t c8rtomb(char *restrict, char8_t, mbstate_t *restrict);
#endif
