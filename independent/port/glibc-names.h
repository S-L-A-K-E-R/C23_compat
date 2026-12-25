/* Names that glibc has and C23 does not, or that C23 gives in <float.h>.
 * SPDX-License-Identifier: MIT-0 */
#ifndef PORT_GLIBC_NAMES_H
#define PORT_GLIBC_NAMES_H
#include <float.h>
#include <math.h>
#undef SNAN
#define SNANF FLT_SNAN
#define SNAN DBL_SNAN
#define SNANL LDBL_SNAN
#ifndef M_El
#define M_El 2.718281828459045235360287471352662498L
#endif
#endif
