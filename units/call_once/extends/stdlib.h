/* call_once, once_flag and ONCE_FLAG_INIT, which C23 adds to <stdlib.h>. Unit
 * "call_once" of Klisson's C23 compatibility module. The definitions match the
 * C library's <threads.h>. wasi-libc declares call_once there but does not
 * define it for the single-threaded wasm32-wasip1, so the unit defines it
 * for that target (src/call_once.c). Remove the unit once the C library
 * provides it. SPDX-License-Identifier: MIT-0 */
#ifndef __KLISSON_C23COMPAT_CALL_ONCE
#define __KLISSON_C23COMPAT_CALL_ONCE
typedef int once_flag;
#ifndef ONCE_FLAG_INIT
#define ONCE_FLAG_INIT 0
#endif
void call_once(once_flag *, void (*)(void));
#endif
