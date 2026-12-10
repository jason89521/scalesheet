---
name: mvp-grill-implement
description: >-
  MANDATORY before implementing any new feature, UI change, or non-trivial modification
  in this project (e.g., when the user asks to implement, build, add, or change functionality /
  實作、新增功能、調整行為). Runs a focused grill-me style interview to converge MVP requirements
  and scope before coding, while explicitly avoiding adding unrequested tests so MVP code stays
  clean and adaptable.
---

# MVP Grill-Me & Implement

Before writing code for any implementation request in this project, use a concise, interactive
"grill-me" interview to converge requirements and cut scope down to an MVP—without defaulting
to writing tests.

## Core Principles

1. **Converge before coding**: Uncover ambiguity, UX edge cases, and scope boundaries *before*
   editing files.
2. **Codebase first**: Inspect the existing code before asking—never ask the user a question
   that the codebase already answers.
3. **MVP-first**: Actively suggest the simplest viable version and call out what should be
   deferred.
4. **No unrequested tests**: Do **not** add unit, integration, or E2E tests by default. In an
   MVP, premature or excessive tests often cause AI to degrade production code later just to
   keep brittle tests passing.

---

## Workflow

### 1. Ground Yourself in the Codebase
- Read the relevant files (e.g. `SPEC.md`, affected components/modules) to understand current
  architecture, conventions, and constraints.
- Identify the real open decisions—skip anything already settled by the codebase.

### 2. Grill the Requirements (One Branch at a Time)
- Walk through the open design decisions systematically:
  - **Goal & User Flow**: What exact problem does this solve, and how does the user interact with it?
  - **MVP Cutline**: What is the smallest version that delivers value right now? What is explicitly out of scope?
  - **Data & State**: Any persistence, state shape, or compatibility implications?
  - **Key Edge Cases**: Empty states, errors, mobile/desktop differences, or destructive actions.
- Ask **one focused question at a time** (or a tight batch of 1–3 closely related multiple-choice
  questions via `ask_question`).
- Always provide a **recommended default** with a brief reason so the user can converge quickly.
- Stop grilling as soon as the core ambiguities are resolved. Do not drag out trivial details.

### 3. Confirm the Converged Plan
Before writing code, present a brief summary for confirmation:
- **In Scope (MVP)**: 2–5 crisp bullets of what will be built.
- **Out of Scope**: What is intentionally deferred.
- **Key Decisions**: Any resolved edge cases or trade-offs.

Proceed to implementation once the user confirms (or immediately if the user explicitly tells
you to go ahead after answering).

### 4. Implement Cleanly (MVP Test Policy)
- Write straightforward, idiomatic code that is easy to change or delete as the MVP evolves.
- **Test Policy**:
  - **Do NOT add new test files or test cases** unless the user explicitly asks for tests.
  - **Do NOT over-abstract or contort production code** just for testability.
  - If an **existing** test fails because intentional MVP behavior changed, do **not** hack the
    production code to satisfy the old test. Report the mismatch to the user and ask whether to
    update or remove that outdated test.

### 5. Lightweight Verification
- Run the project build/typecheck (`pnpm build`) to verify there are no TypeScript or Vite
  bundling errors.
- Report what changed and give concise manual verification steps if relevant.

---

## When to Skip the Interview
- Skip Phase 2–3 for tiny, unambiguous tasks (e.g., copy fixes, simple styling tweaks, renames,
  bug fixes with an obvious root cause) or when the user explicitly says to skip questions and
  implement directly.
- Even when skipping the interview, **always keep the MVP Test Policy (no unrequested tests)**.
