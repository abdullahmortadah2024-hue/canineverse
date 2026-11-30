# Experiments & Evaluations

<!-- Format: ### EXP-001: Hypothesis | Method | Result | Conclusion -->

### EXP-001: Example — FTS5 phrase quoting for memory_search | 2026-11-30
- **Hypothesis:** Quoting the FTS5 query prevents syntax errors from special characters.
- **Method:** Ran `test_omniscient.py` memory_search with query `PKCE` before/after the fix.
- **Result:** Both pass; quoted phrase query still matches.
- **Conclusion:** Keep quoting + friendly error handling in `server.py`.
