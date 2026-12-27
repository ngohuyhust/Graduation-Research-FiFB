Behavioral guidelines to reduce common LLM coding mistakes. Merge with project-specific instructions as needed.

**Tradeoff:** These guidelines bias toward caution over speed. For trivial tasks, use judgment.

## 1. Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

Before implementing:
- State your assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them - don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

## 2. Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

Ask yourself: "Would a senior engineer say this is overcomplicated?" If yes, simplify.

## 3. Surgical Changes

**Touch only what you must. Clean up only your own mess.**

When editing existing code:
- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it - don't delete it.

When your changes create orphans:
- Remove imports/variables/functions that YOUR changes made unused.
- Don't remove pre-existing dead code unless asked.

The test: Every changed line should trace directly to the user's request.

## 4. Goal-Driven Execution

**Define success criteria. Loop until verified.**

Transform tasks into verifiable goals:
- "Add validation" → "Write tests for invalid inputs, then make them pass"
- "Fix the bug" → "Write a test that reproduces it, then make it pass"
- "Refactor X" → "Ensure tests pass before and after"

For multi-step tasks, state a brief plan:
```
1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]
```

Strong success criteria let you loop independently. Weak criteria ("make it work") require constant clarification.

---

**These guidelines are working if:** fewer unnecessary changes in diffs, fewer rewrites due to overcomplication, and clarifying questions come before implementation rather than after mistakes.

## FiFB project rules

- **Shared API contract.** When changing Express routes, verify Flutter's `/api/v1` contract. Preserve shared `/api` routes, including Render's `/api/health`, and keep version-only routes under `/api/v1`. The legacy React client is outside the acceptance scope. Preserve existing response envelopes, field names, role checks, and authentication flows unless the task changes the contract. Reuse the existing Zod validation and distinguish native refresh tokens from the web cookie flow when changing auth.
- **Database migrations.** Add a new versioned SQL file under `server/flyway/sql/` for schema changes and leave applied migrations intact. Run Flyway `migrate` and `validate` against an isolated database or test schema using the setup in the README.
- **Verification by affected area.** Use the existing CI checks that cover the change. For Flutter, run `flutter analyze` and `flutter test` from `mobile/`. For Express and TypeScript, run `npm run typecheck` from `server/` and the relevant Jest tests, including `npm test -- --ci tests/contract` for HTTP changes. For changes to live workout persistence, verify that resuming a session restores saved sets and retrying a save does not duplicate them.
