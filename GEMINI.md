# Project Context — OMNISCIENT OS 2.0

This workspace is managed with **OMNISCIENT OS 2.0**.

## Where Project Knowledge Lives
- `.aios/INDEX.md` — Map of project memory files
- `.aios/PROJECT_PROFILE.md` — Tech stack, commands, and constraints
- `.aios/CURRENT_FOCUS.md` — Active sprint, goals, and blockers
- `.aios/ARCHITECTURE.md` — System design and module boundaries
- `.aios/DECISIONS.md` — Architectural Decision Records (ADRs)
- `.aios/KNOWN_ISSUES.md` — Active bugs and workarounds

## Operating Rules
1. Query `omniscient-memory` (`project_get_profile`, `memory_search`) and `.aios/CURRENT_FOCUS.md` at the start of non-trivial work.
2. Run project tests before claiming completion.
3. Never commit or log secrets, `.env` files, or credentials.
