// expect-error: too many arguments to function call, expected 1, have 2
/* C23 7.2.1.1: assert has one condition. With a comma operator, this message
 * would be the condition and the assertion could never fail.
 * SPDX-License-Identifier: MIT-0 */
#include <assert.h>

int main(int argc, char **) { assert(argc > 5, "too few arguments"); }
