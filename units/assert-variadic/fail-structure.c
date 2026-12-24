// expect-error: passing 'struct pair' to parameter of incompatible type 'bool'
/* C23 7.2.1.1: the condition has a scalar type.
 * SPDX-License-Identifier: MIT-0 */
#include <assert.h>

struct pair {
  int a, b;
};
int main(void) { assert((struct pair){1, 2}); }
