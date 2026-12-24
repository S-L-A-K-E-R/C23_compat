/* bsearch keeps the const of the array it searches (C23 7.24.5.1): a const
 * array gives a pointer to const.
 * Unit "search-const" of Klisson's C23 compatibility module: remove it once
 * the C library's own functions do this.
 *
 * The functions stay the C library's. As C23 allows, a macro of the same name
 * gives each call its result type, and &bsearch reaches the function
 * itself, which returns a pointer to a non-const object as before
 * (7.24.5.1). As with any macro, a comma in an argument needs parentheses
 * when no others surround it: bsearch((&(struct item){1, 2}), …).
 * SPDX-License-Identifier: MIT-0 */
#ifndef __KLISSON_C23COMPAT_SEARCH_CONST_STDLIB
#define __KLISSON_C23COMPAT_SEARCH_CONST_STDLIB
/* `__call`, converted to `const __type *` if `__base` points to a const object,
 * and to `__type *` otherwise. The operand of typeof is not evaluated, so
 * `__base` is evaluated only once, in `__call`. */
#ifndef __KLISSON_C23_KEEP_CONST
#define __KLISSON_C23_KEEP_CONST(__type, __base, __call)                         \
  ((typeof(_Generic(0 ? (__base) : (void *)1,                                    \
                    const void *: (const __type *)0,                             \
                    default: (__type *)0)))(__call))
#endif
#define bsearch(__key, __base, __count, __size, __compare) \
  __KLISSON_C23_KEEP_CONST(void, __base, bsearch(__key, __base, __count, __size, __compare))
#endif
