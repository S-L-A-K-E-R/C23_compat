// expect-asm: ^(?=[\s\S]*\b(?:call|callq|bl|b|jmp)\s+fromfpxf\b)(?=[\s\S]*\b(?:call|callq|bl|b|jmp)\s+fromfpx\b)(?=[\s\S]*\b(?:call|callq|bl|b|jmp)\s+ufromfpxl\b)
/* fromfpx and ufromfpx differ from fromfp and ufromfp only in that they may
 * raise the "inexact" floating-point exception (C23 7.12.9.10, 7.12.9.11),
 * which WebAssembly does not have. So no result can show whether the
 * type-generic macros call the x functions; the -O2 assembly does, with a
 * call or a tail call: `call` on WebAssembly, `call` or `jmp` on x86-64, `bl`
 * or `b` on AArch64. SPDX-License-Identifier: MIT-0 */
#include <tgmath.h>

float from_float(float x) { return fromfpx(x, FP_INT_UPWARD, 8); }
double from_double(double x) { return fromfpx(x, FP_INT_UPWARD, 8); }
long double from_long_double(long double x) { return ufromfpx(x, FP_INT_UPWARD, 8); }
