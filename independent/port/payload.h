/* getpayload, which C23 makes optional, for the harness of glibc's math tests.
 * SPDX-License-Identifier: MIT-0 */
#ifndef PORT_PAYLOAD_H
#define PORT_PAYLOAD_H
#include <stdint.h>
#include <string.h>

static inline float port_getpayloadf(const float *x) {
  uint32_t bits;
  memcpy(&bits, x, sizeof bits);
  return (float)(bits & 0x3fffff);
}
static inline double port_getpayload(const double *x) {
  uint64_t bits;
  memcpy(&bits, x, sizeof bits);
  return (double)(bits & 0x7ffffffffffff);
}
static inline long double port_getpayloadl(const long double *x) {
  uint64_t bits[2];
  memcpy(bits, x, sizeof bits);
  return (long double)(bits[1] & 0x7fffffffffff) * 0x1p64L + (long double)bits[0];
}
#define getpayloadf port_getpayloadf
#define getpayload port_getpayload
#define getpayloadl port_getpayloadl
#endif
