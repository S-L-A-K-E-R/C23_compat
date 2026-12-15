/* SPDX-License-Identifier: MIT-0 */
#include <stdlib.h>

/* wasi-libc declares call_once in <threads.h> but does not define it for
 * wasm32-wasip1, a target without threads (__wasm_atomics__ marks one with
 * threads). Other C libraries, such as musl, define it, safe for threads: the
 * unit then only declares it in <stdlib.h>, and the C library's is used. */
#if defined(__wasi__) && !defined(__wasm_atomics__)
/* Programs run on a single thread, so the flag only records the first call.
 * It is set before func runs: a call from inside func, which C23 leaves
 * undefined, returns instead of recursing forever. */
void call_once(once_flag *flag, void (*func)(void)) {
  if (*flag != ONCE_FLAG_INIT) return;
  *flag = ONCE_FLAG_INIT + 1;
  func();
}
#endif
