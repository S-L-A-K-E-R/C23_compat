# Alpine Linux 3.25 with musl 1.2.6, Clang 21 (the major version of the pinned
# browser compiler), binutils and GCC's runtime files for linking, GNU MPFR
# with GMP's headers (which Alpine's mpfr-dev does not pull in) for
# `pnpm accuracy`, and Node.js 26, for the CI job "musl" (MAINTAINING.md, "Other C
# libraries"). The base image is pinned by digest, for every platform.
FROM alpine:3.25@sha256:69447917796609cfd4bc55d0e4989e311549510ca3c5ee4eb768e25dce5f78bc
RUN apk add --no-cache clang21 musl-dev binutils gcc nodejs mpfr-dev gmp-dev
