/* The version macro of <stddef.h> (C23 7.21): the header has everything that C23
 * requires of it, from the C library, from Clang or from the other units.
 * Unit "header-versions-wasi" of Klisson's C23 compatibility module.
 *
 * Other headers of the C library ask <stddef.h> for a part of it, such as
 * NULL or size_t, with macros of Clang's own. That does not include the header as
 * the program sees it, so the macro waits until offsetof is there.
 * SPDX-License-Identifier: MIT-0 */
#if defined(offsetof) && !defined(__STDC_VERSION_STDDEF_H__)
#define __STDC_VERSION_STDDEF_H__ 202311L
#endif
