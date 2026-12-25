/* WebAssembly has one rounding direction.
 * SPDX-License-Identifier: MIT-0 */
#define ROUNDING_TESTS_float(mode) ((mode) == FE_TONEAREST)
#define ROUNDING_TESTS_double(mode) ((mode) == FE_TONEAREST)
#define ROUNDING_TESTS_long_double(mode) ((mode) == FE_TONEAREST)
