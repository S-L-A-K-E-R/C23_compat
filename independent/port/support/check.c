/* The functions that glibc's <support/check.h> declares, written for this
 * repository: each reports a difference and counts it.
 * SPDX-License-Identifier: MIT-0 */
#include <stdarg.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <wchar.h>
#include <support/check.h>

static int failures;

void support_record_failure(void) { failures++; }
int support_record_failure_is_failed(void) { return failures; }
void support_record_failure_barrier(void) {
  if (failures > 0) exit(1);
}

static void report(const char *file, int line, const char *format, ...) {
  va_list arguments;
  va_start(arguments, format);
  failures++;
  printf("%s:%d: ", file, line);
  vprintf(format, arguments);
  putchar('\n');
  va_end(arguments);
}

int support_print_failure_impl(const char *file, int line, const char *format, ...) {
  char message[512];
  va_list arguments;
  va_start(arguments, format);
  vsnprintf(message, sizeof message, format, arguments);
  va_end(arguments);
  report(file, line, "%s", message);
  return 1;
}

/* 77 says that the test cannot run here, unless it already found a mistake. */
void support_exit_failure_impl(int status, const char *file, int line, const char *format, ...) {
  int before = failures;
  char message[512];
  va_list arguments;
  va_start(arguments, format);
  vsnprintf(message, sizeof message, format, arguments);
  va_end(arguments);
  report(file, line, "%s", message);
  exit(status == 77 && before > 0 ? 1 : status);
}

void support_test_verify_impl(const char *file, int line, const char *expression) {
  report(file, line, "not true: %s", expression);
}
void support_test_verify_exit_impl(int status, const char *file, int line, const char *expression) {
  report(file, line, "not true: %s", expression);
  exit(status);
}

void support_test_compare_failure(const char *file, int line, const char *left_text,
                                  long long left, int left_positive, int left_size,
                                  const char *right_text, long long right, int right_positive,
                                  int right_size) {
  (void)left_positive, (void)left_size, (void)right_positive, (void)right_size;
  report(file, line, "%s is %lld, %s is %lld", left_text, left, right_text, right);
}

void support_test_compare_blob(const void *left, unsigned long left_size, const void *right,
                               unsigned long right_size, const char *file, int line,
                               const char *left_text, const char *left_size_text,
                               const char *right_text, const char *right_size_text) {
  (void)left_size_text, (void)right_size_text;
  if (left_size != right_size || (left_size > 0 && memcmp(left, right, left_size) != 0))
    report(file, line, "%s differs from %s", left_text, right_text);
}

void support_test_compare_string(const char *left, const char *right, const char *file, int line,
                                 const char *left_text, const char *right_text) {
  if (left == nullptr || right == nullptr ? left != right : strcmp(left, right) != 0)
    report(file, line, "%s is \"%s\", %s is \"%s\"", left_text, left != nullptr ? left : "NULL",
           right_text, right != nullptr ? right : "NULL");
}

void support_test_compare_string_wide(const wchar_t *left, const wchar_t *right, const char *file,
                                      int line, const char *left_text, const char *right_text) {
  if (left == nullptr || right == nullptr ? left != right : wcscmp(left, right) != 0)
    report(file, line, "%s is \"%ls\", %s is \"%ls\"", left_text, left != nullptr ? left : L"NULL",
           right_text, right != nullptr ? right : L"NULL");
}
