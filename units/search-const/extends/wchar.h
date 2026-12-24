/* wcschr, wcspbrk, wcsrchr, wcsstr and wmemchr keep the const of their argument
 * (C23 7.31.4.6): searching a const wide string gives a pointer to const.
 * Unit "search-const" of Klisson's C23 compatibility module: remove it once
 * the C library's own functions do this.
 *
 * The functions stay the C library's. As C23 allows, a macro of the same name
 * gives each call its result type, and (strchr)(s, c) or &strchr reach the
 * function itself, which returns a pointer to a non-const object as before
 * (7.31.4.6.1). As with any macro, a comma in an argument needs parentheses
 * when no others surround it: strchr(((char[]){'a', 0}), 'a').
 * SPDX-License-Identifier: MIT-0 */
#ifndef __KLISSON_C23COMPAT_SEARCH_CONST_WCHAR
#define __KLISSON_C23COMPAT_SEARCH_CONST_WCHAR
/* `__call`, converted to `const __type *` if `__base` points to a const object,
 * and to `__type *` otherwise. The operand of typeof is not evaluated, so
 * `__base` is evaluated only once, in `__call`. */
#ifndef __KLISSON_C23_KEEP_CONST
#define __KLISSON_C23_KEEP_CONST(__type, __base, __call)                         \
  ((typeof(_Generic(0 ? (__base) : (void *)1,                                    \
                    const void *: (const __type *)0,                             \
                    default: (__type *)0)))(__call))
#endif
#define wcschr(__s, __c) __KLISSON_C23_KEEP_CONST(wchar_t, __s, wcschr(__s, __c))
#define wcspbrk(__s, __accept) __KLISSON_C23_KEEP_CONST(wchar_t, __s, wcspbrk(__s, __accept))
#define wcsrchr(__s, __c) __KLISSON_C23_KEEP_CONST(wchar_t, __s, wcsrchr(__s, __c))
#define wcsstr(__s, __find) __KLISSON_C23_KEEP_CONST(wchar_t, __s, wcsstr(__s, __find))
#define wmemchr(__s, __c, __n) __KLISSON_C23_KEEP_CONST(wchar_t, __s, wmemchr(__s, __c, __n))
#endif
