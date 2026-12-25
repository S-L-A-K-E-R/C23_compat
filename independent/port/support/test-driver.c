/* Runs a test of glibc: its do_test, or what TEST_FUNCTION calls.
 * SPDX-License-Identifier: MIT-0 */
#include <support/check.h>

#ifndef TEST_FUNCTION
#define TEST_FUNCTION do_test()
#endif

int main(void) {
  int result = TEST_FUNCTION;
  return result == 0 && support_record_failure_is_failed() ? 1 : result;
}
