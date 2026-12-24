// expect-error: too many arguments to function call, expected 1, have 2
/* A second argument is not a message: C23's assert has one condition.
 * SPDX-License-Identifier: MIT-0 */
#include <assert.h>

int main(int argc, char **) { assert(argc > 5, "too few arguments"); }
