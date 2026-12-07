# CLAUDE.md

Guidance for Claude Code. All shared project rules live in `AGENTS.md`; add new rules there, not here.

@AGENTS.md

## Claude Code only

- A PostToolUse hook in `.claude/settings.json` runs ESLint on every edited `.ts`, `.tsx` or `.mjs` file. Fix what it reports before moving on.
- Design work uses the Impeccable skill (`.claude/skills/impeccable/`, gitignored) and its agents in `.claude/agents/`. It reads `PRODUCT.md`, `DESIGN.md` and the surface briefs in `.impeccable/surfaces/`.
