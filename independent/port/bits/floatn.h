/* What glibc's own headers tell its tests: here, that no _FloatN type exists,
 * and that no rounding direction can be named "undefined".
 * SPDX-License-Identifier: MIT-0 */
#ifndef PORT_BITS_FLOATN_H
#define PORT_BITS_FLOATN_H
#define __HAVE_FLOAT16 0
#define __HAVE_FLOAT32 0
#define __HAVE_FLOAT64 0
#define __HAVE_FLOAT128 0
#define __HAVE_FLOAT32X 0
#define __HAVE_FLOAT64X 0
#define __HAVE_FLOAT128X 0
#define __HAVE_DISTINCT_FLOAT128 0
#define __FE_UNDEFINED (-1)
#ifndef __GNUC_PREREQ
#define __GNUC_PREREQ(major, minor) 1
#endif
#ifndef __CONCAT
#define __CONCAT(x, y) x##y
#endif
#ifndef __STRING
#define __STRING(x) #x
#endif
#ifndef __BEGIN_DECLS
#define __BEGIN_DECLS
#define __END_DECLS
#endif
#endif
