/* memchr, strchr, strpbrk, strrchr and strstr keep the const of their argument
 * (C23 7.26.5): searching a const string gives a pointer to const.
 * Unit "search-const" of Klisson's C23 compatibility module: remove it once
 * the C library's own functions do this.
 *
 * The functions stay the C library's. As C23 allows, a macro of the same name
 * gives each call its result type, and (strchr)(s, c) or &strchr reach the
 * function itself, which returns a pointer to a non-const object as before
 * (7.26.5.1). As with any macro, a comma in an argument needs parentheses
 * when no others surround it: strchr(((char[]){'a', 0}), 'a').
 * SPDX-License-Identifier: MIT-0 */
#ifndef __KLISSON_C23COMPAT_SEARCH_CONST_STRING
#define __KLISSON_C23COMPAT_SEARCH_CONST_STRING
/* `__call`, converted to `const __type *` if `__base` points to a const object,
 * and to `__type *` otherwise. The operand of typeof is not evaluated, so
 * `__base` is evaluated only once, in `__call`. */
#ifndef __KLISSON_C23_KEEP_CONST
#define __KLISSON_C23_KEEP_CONST(__type, __base, __call)                         \
  ((typeof(_Generic(0 ? (__base) : (void *)1,                                    \
                    const void *: (const __type *)0,                             \
                    default: (__type *)0)))(__call))
#endif
#define memchr(__s, __c, __n) __KLISSON_C23_KEEP_CONST(void, __s, memchr(__s, __c, __n))
#define strchr(__s, __c) __KLISSON_C23_KEEP_CONST(char, __s, strchr(__s, __c))
#define strpbrk(__s, __accept) __KLISSON_C23_KEEP_CONST(char, __s, strpbrk(__s, __accept))
#define strrchr(__s, __c) __KLISSON_C23_KEEP_CONST(char, __s, strrchr(__s, __c))
#define strstr(__s, __find) __KLISSON_C23_KEEP_CONST(char, __s, strstr(__s, __find))
#endif
