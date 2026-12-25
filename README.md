<div align="center">

<h1>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/title-dark.svg">
  <img src="images/title-light.svg" width="640" alt="C23_compat">
</picture>
</h1>

**The parts of the C23 standard library that your C library does not have yet.**

[![CI](https://github.com/S-L-A-K-E-R/C23_compat/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/S-L-A-K-E-R/C23_compat/actions/workflows/ci.yml?query=branch%3Amain)
[![Release 1.2.0](images/badge-release.svg)](CHANGELOG.md)
[![C23 and C2y](images/badge-language.svg)](docs/README.md)
[![Made for WebAssembly](images/badge-target.svg)](USING.md#which-compiler-it-needs)
[![Licence MIT-0](images/badge-licence.svg)](LICENSE)

<a href="#using-it"><picture><source media="(prefers-color-scheme: dark)" srcset="images/button-start-dark.svg"><img src="images/button-start-light.svg" height="44" alt="Get started"></picture></a>
<a href="docs/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="images/button-docs-dark.svg"><img src="images/button-docs-light.svg" height="44" alt="Documentation"></picture></a>
<a href="labs/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="images/button-examples-dark.svg"><img src="images/button-examples-light.svg" height="44" alt="Examples"></picture></a>
<a href="https://github.com/S-L-A-K-E-R/C23_compat/releases/latest"><picture><source media="(prefers-color-scheme: dark)" srcset="images/button-download-dark.svg"><img src="images/button-download-light.svg" height="44" alt="Download"></picture></a>

</div>

## What it is

C23 is the newest C standard. Compilers such as Clang already understand most of its language, but the C libraries for WebAssembly are missing most of its functions. So a correct program can stop at its first line: `'stdbit.h' file not found`.

C23_compat adds what is missing. You keep your compiler and your C library, and write normal C23:

```c
#include <stdbit.h>
#include <stdio.h>
#include <string.h>

int main(void) {
  unsigned int settings = 0b1010'0110;
  printf("settings: %#b\n", settings);
  printf("turned on: %u\n", stdc_count_ones(settings));

  char password[] = "hunter2";
  memset_explicit(password, 0, sizeof password);
  printf("password erased: %s\n", password[0] == '\0' ? "yes" : "no");
}
```

```text
settings: 0b10100110
turned on: 4
password erased: yes
```

It is useful if you compile C for the browser or another WebAssembly runtime and want the C23 library today.

## The results

**You go from 11 to 143 of the 150 library features that C23 added.** Each square is one of them:

<p align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/coverage-dark.svg">
  <img src="images/coverage-light.svg" width="560" alt="Two grids of 150 squares. The C library alone has 11 of 150 features, and with C23_compat it has 143 of 150.">
</picture>
</p>

### Our own tests

**All of them pass.** Each square is a program that is compiled, and its result compared with the expected one, before any change is accepted:

<p align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/tests-dark.svg">
  <img src="images/tests-light.svg" width="560" alt="All 216 test programs pass, in six groups.">
</picture>
</p>

**They are tested too.** We put mistakes into the code on purpose to see if the tests notice, and compare the math with [GNU MPFR](https://www.mpfr.org/), a library made for exact results:

<p align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/trust-dark.svg">
  <img src="images/trust-light.svg" width="560" alt="213 of 225 planted mistakes are caught. 253,548 of 255,684 math results are the closest value that exists.">
</picture>
</p>

### Independent tests

**Tests that we did not write.** The C library and the compiler that most of Linux uses have C23 tests of their own, open source. We run them on C23_compat as well: those of [glibc](https://sourceware.org/glibc/) for the library, and those of [GCC](https://gcc.gnu.org/) for the language.

<p align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/independent-dark.svg">
  <img src="images/independent-light.svg" width="560" alt="Tests that pass: 138 of 138 for math functions, 39 of 49 for the rest of the library, 24 of 25 for what each header declares, and 169 of 221 for the C23 language.">
</picture>
</p>

Most of what does not pass is C23 language that Clang does not have yet, which C23_compat cannot change. [INDEPENDENT.md](INDEPENDENT.md) explains every test that does not pass, and how to run them all yourself.

### Header by header

<details>
<summary><b>See the results for each header</b></summary>
<br>

<p align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/headers-dark.svg">
  <img src="images/headers-light.svg" width="560" alt="Features of each header that are available with C23_compat, from 46 of 51 in math.h and 17 of 17 in stdbit.h to 0 of 1 in setjmp.h.">
</picture>
</p>

[INVENTORY.md](INVENTORY.md) has the same results as a table, item by item.

</details>

## Is it good for your project?

**What is good**

- **It is nearly complete.** Everything that C23 requires is there, except `<setjmp.h>`, which this compiler leaves off.
- **It is safe to add.** Your C library is never modified, and programs in C17 or older stay the same, byte for byte.
- **It is light.** Only the functions that you call end up in your program.
- **It is easy to remove.** Once your C library has these functions, take C23_compat away. Your code does not change.
- **It is free for any use**, without even a notice to keep.

**What is less good**

- **It needs the right compiler.** The ready-made package is for Clang 21 and its WebAssembly C library. With another version, you [compile it again](USING.md#with-a-newer-c-library).
- **Some optional parts are left out**, such as decimal numbers, `totalorder` and `TIME_MONOTONIC`.
- **WebAssembly has limits of its own**: no floating-point exceptions, no other rounding modes. This package also has no threads.
- **`long double` math is slow**, because WebAssembly has to do it in software.

**In short:** if you write C23 for WebAssembly, it is ready to use. If your C library already has these functions, as recent versions of glibc have many of them, you do not need it. All details are in [Known limits](USING.md#known-limits).

## How it works

<p align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/how-it-works-dark.svg">
  <img src="images/how-it-works-light.svg" width="560" alt="Your program goes to Clang, which looks in C23_compat first. C23_compat gives what C23 added, only if you use it, and your C library gives everything else, never modified. The result is your WebAssembly file.">
</picture>
</p>

C23_compat is a folder with headers and one small library. The compiler looks in it first. Its `<string.h>`, for example, includes your own `<string.h>` and then adds `memset_explicit`. It is made of small independent parts, called units, and each one can be removed on its own.

## Using it

### With Node.js

You need [Node.js](https://nodejs.org) and nothing else, because the compiler is a package too. Your project looks like this:

```text
my_project/
  package.json
  build.js          compiles and runs the program
  src/main.c        your code, such as the program above
```

1. Install C23_compat and the compiler:

   ```sh
   cd my_project
   npm install https://github.com/S-L-A-K-E-R/C23_compat/releases/download/v1.2.0/c23-compat-1.2.0.tgz
   npm install --save-exact @yowasp/clang@21.1.4-3
   ```

2. Copy `build.js` and `src/main.c` from [example/my_project](example/my_project).
3. Run it with `node build.js`.

### With your own Clang

Only two things are added to the usual command: the headers, and the library after your files.

```sh
clang --target=wasm32-wasip1 --sysroot=wasi-sysroot -std=c23 \
  -isystem c23-compat/include \
  src/main.c c23-compat/lib/libc23compat.a -o my_project.wasm
```

[USING.md](USING.md#from-a-plain-clang-command-line) shows how to get these files and the matching C library, step by step.

## Real projects that use it

- **[Clover Notebook](https://ide.clover-notebook.net)**, a C and C++ IDE in the browser. All its C23 programs use C23_compat. See [how it includes the headers and compiles the library](https://github.com/clover-notebook/website-ide/blob/main/scripts/modern-sysroot.mjs).

Do you use it too? Open a pull request and add your project here.

## Learn more

| I want to…                                | Go to                              |
| ----------------------------------------- | ---------------------------------- |
| See what C23 added, header by header      | [Documentation](docs/README.md)    |
| Read short programs, one for each feature | [78 C23 examples](labs/README.md)  |
| Know how to install it in other ways      | [USING.md](USING.md)               |
| Check if one function is there            | [INVENTORY.md](INVENTORY.md)       |
| Know what each test proves                | [CONFORMANCE.md](CONFORMANCE.md)   |
| See what changed in a version             | [CHANGELOG.md](CHANGELOG.md)       |
| Fix or add something                      | [CONTRIBUTING.md](CONTRIBUTING.md) |
| Build, test and release it                | [MAINTAINING.md](MAINTAINING.md)   |

## Licence

[MIT-0](LICENSE): use it, copy it, change it and share it in any project, without conditions. The programs you build with it carry no conditions either. The code is original, not copied from another C library.
