# Architectural Decision Records (ADRs)

<!-- Format: ### ADR-001: Title (YYYY-MM-DD) | Status | Context | Decision | Consequences -->

### ADR-001: Example — Use SQLite FTS5 for project memory (2026-11-30) | Accepted
- **Context:** Need persistent, searchable project memory without external services.
- **Decision:** Local SQLite + FTS5 via MCP stdio server (`omniscient-memory`), zero dependencies.
- **Consequences:** Works offline; single-file DB at `~/.gemini/omniscient_memory.db`; migrate later if multi-user sync is needed.
