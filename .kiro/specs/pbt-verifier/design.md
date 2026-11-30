# PBT verifier design

`pbtFuzzer.ts` uses four invariants: reachability, no dead-end traps, guardrail preservation, and input schema bounds. fast-check seeds are fixed for reproducibility and reported in each persisted run.
