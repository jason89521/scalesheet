---
name: mvp-grill-implement
description: >-
  MANDATORY before implementing any new feature, UI change, or non-trivial modification
  in this project (e.g., when the user asks to implement, build, add, or change functionality /
  實作、新增功能、調整行為). Interviews the user in rounds along a design tree (with MVP pruning)
  until all high-impact decisions reach shared understanding, before writing any code.
---

# MVP Grill-Me & Implement

Before writing code for any non-trivial implementation request in this project, grill the
requirements **relentlessly along a design tree** (while pruning non-MVP fluff) until every
high-impact branch reaches shared understanding. Only implement after the user confirms the
settled decisions.

## Core Principles

1. **Grill first, code never during grilling**: While interviewing, your *only* job is to
   uncover hidden assumptions, contradictions, and unsettled decisions. Do **not** rush toward
   implementation or treat grilling as a 1-round formality.
2. **Codebase first**: Read the relevant files (`SPEC.md`, affected components, stores, types)
   before asking. Never ask a question that the codebase already answers.
3. **Design tree + frontier rounds**: Map the request as a design tree where each decision
   unlocks child decisions that depend on it. Work the tree in **rounds** until the frontier
   is empty.
4. **MVP pruning (be sharp, not bloated)**:
   - **Dig relentlessly into high-cost-to-change branches**: core user flow, data model /
     persistence / backward compatibility, UI interaction boundaries, destructive or data-loss
     actions, and logical contradictions.
   - **Prune low-value / easily-deferred branches**: speculative future extensibility,
     non-current requirements, or rare low-impact edge cases. Do not spend rounds grilling
     them—explicitly note them as deferred (`Out of Scope`) unless the user pulls them back in.

---

## Workflow

### Phase 1: Ground Yourself in the Codebase
- Inspect relevant files (`SPEC.md`, affected components/modules/state) to understand existing
  architecture, conventions, and constraints.
- Silently map the open decisions into a **design tree** (root decisions → dependent child
  decisions) and prune non-MVP branches.

### Phase 2: Work the Design Tree in Rounds (Frontier Loop)
Repeat the following loop until the frontier is **genuinely empty** (or the user explicitly
tells you to stop grilling and start coding):

1. **Identify the current frontier**: Collect every unsettled, high-impact decision whose
   prerequisites are already settled. Do **not** ask questions whose answers depend on an
   unsettled parent decision.
2. **Ask the round clearly (default to `ask_question`)**:
   - **Always use the `ask_question` tool** by default to present the current frontier as a
     clickable multiple-choice form (the UI automatically adds an "Other" free-text input).
     Only fall back to a plain numbered list if a question genuinely cannot be framed as
     concrete options or if `ask_question` is unavailable.
   - For **every** question, put your **recommended option first** prefixed with
     `(Recommended)`, with a concise reason (either inline or in a brief note before calling
     `ask_question`), so the user has something concrete to accept or push back against.
   - Actively challenge vague assumptions or trade-offs instead of passively agreeing.
3. **Expand newly unlocked branches**:
   - When the user replies, **do NOT jump straight to confirmation or coding** just because
     one round is done.
   - Update the design tree with the user's answers and check what **child decisions** those
     answers just unlocked (e.g., choosing a specific UX flow unlocks state/reset/error
     behavior for that flow).
   - If new high-impact branches are unlocked—or if an answer introduced a tension with an
     earlier decision—start the **next round**.
   - Only exit Phase 2 when no high-impact unsettled branches remain on the frontier.

### Phase 3: Decision Summary & Go-Ahead
Once the frontier is empty, present a concise summary of what was settled:
- **In Scope (MVP)**: Crisp bullets of what will be built.
- **Out of Scope / Deferred**: Branches intentionally pruned for MVP.
- **Settled Decisions**: Key UX, data/state, and edge-case choices agreed upon across rounds.

Wait for the user to confirm (e.g., "開工" / "開始寫") before editing files—unless they already
explicitly told you to proceed immediately.

### Phase 4: Implement & Verify
Follow the project's MVP development & verification rules in `AGENTS.md`:
- Write straightforward, idiomatic code that is easy to change or delete as the MVP evolves.
- **No unrequested tests**: Do **not** add unit, integration, or E2E tests unless explicitly
  requested, and do **not** over-abstract production code for testability. If an existing test
  breaks due to an intentional MVP behavior change, report it instead of hacking production
  code.
- **Always run `pnpm build`**: Verify there are no TypeScript or Vite bundling errors locally
  before reporting completion.

---

## When to Skip Phase 2–3
- Skip grilling for tiny, unambiguous tasks (e.g., copy fixes, simple styling tweaks, renames,
  bug fixes with an obvious root cause) or when the user explicitly says to skip questions and
  implement directly ("直接做").
- Even when skipping grilling, **always follow Phase 4 (no unrequested tests + `pnpm build`)**.
