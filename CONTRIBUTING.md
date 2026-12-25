# Contributing to c23-compat

Thank you for helping C23 programs build against C libraries that do not have the whole C23 library yet.

## What fits here

- **A unit** for a C23 library item that wasi-libc lacks, following [Adding a unit](MAINTAINING.md#adding-a-unit).
- **A fix** to a unit, with a test that fails without it.
- **A lab**, following [Writing a lab](labs/README.md#writing-a-lab).
- **A check** that catches more mistakes, or a clearer explanation in the documentation.

The overlay sits beside the C library and never changes it. A fix that belongs in musl, wasi-libc or Clang goes to that project; nothing is posted there in this repository's name without the owner's approval, and [UPSTREAM.md](UPSTREAM.md) lists the patches already posted.

## How to work

1. Keep a pull request to one unit, fix, lab or check, with its tests and documentation. Do not mix in unrelated changes, reformatting or dependency upgrades: a dependency change is a change of its own.
2. Install with the pinned versions (`.nvmrc` and `packageManager` in `package.json`), then `pnpm install --frozen-lockfile`.
3. Run the checks that the change touches, and say in the pull request which ones you ran: `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm check` and `pnpm labs`, `pnpm crosscheck` and `pnpm accuracy` for a unit that has a `crosscheck.c` or an `accuracy.c`, and `pnpm faults <unit>` for a unit you changed. CI runs them all on every pull request.
4. Regenerate `INVENTORY.md` and `labs/COVERAGE.md` with `pnpm check --markdown > INVENTORY.md` and `pnpm labs --markdown > labs/COVERAGE.md`. Never edit them by hand.
5. Write commit subjects as `type(task): summary`, with the task ID of [Klisson's implementation checklist](https://github.com/Klisson-net/project-info/blob/main/TODO.md) when there is one, such as `feat(REL-01d): add mbrtoc8 and c8rtomb`, and explain in the body what changed, why, and how it was checked.

Releases are made by the owner ([Making a release](MAINTAINING.md#making-a-release)).

## Licence of contributions

Everything in this repository is licensed under [MIT-0](LICENSE). By opening a pull request, you agree that your contribution is licensed under MIT-0 as well, and you confirm that you have the right to offer it under that licence. No separate contributor agreement is needed. Mark every new C file and header `SPDX-License-Identifier: MIT-0`; `pnpm test` refuses any other licence.
