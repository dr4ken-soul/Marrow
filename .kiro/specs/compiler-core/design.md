# Compiler core design

Modules: `types`, `db/sqliteStore`, `crawler/guardrail`, `crawler/ariaExtractor`, `crawler/probeRunner`, `compiler/scxmlBuilder`, `compiler/earsGenerator`, `compiler/llmEnricher`, `compiler/mcpEmitter`, `verifier/pbtFuzzer`, `runner/liveMcpRunner`.

The compiler consumes `AriaAnchor[]` per observed state and emits `ScxmlState[]`, `ScxmlTransition[]`, `CompiledTool[]`, SCXML XML, EARS markdown, MCP server code, and a Kiro Power manifest. SQLite is the single source of truth for runs and Berth sessions. `node:sqlite` avoids native addon installation.

Invariants checked by fast-check: reachability, no dead-end modal states, guardrail non-bypass, and input schema bounds.
