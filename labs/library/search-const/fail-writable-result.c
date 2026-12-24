// expect-error: discards qualifiers
/* C23: the result of searching a const string is a pointer to const.
 * SPDX-License-Identifier: MIT-0 */
#include <string.h>

int main(void) {
  const char *path = "/home/ada";
  char *slash = strrchr(path, '/'); /* needs const char * */
  return slash == nullptr;
}
