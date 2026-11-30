# Guardrail safety steering

Destructive intent is detected from control text, `aria-label`, `data-*` attributes, and known verbs: void, delete, remove, revoke, purge, pay, transfer, cancel order, destroy, submit payment.

Rules:
- Automated probing never clicks a destructive control. It records a guarded conditional edge instead.
- fast-check fuzzing never bypasses `requiresApproval`.
- The live MCP runner returns HTTP 409 `GUARDRAIL_APPROVAL_REQUIRED` unless the request carries an explicit `approvalToken` matching the confirmation phrase.
- The confirmation dialog shows the exact selector, target URL, and transition before approval.
- The Berth `Void Manifest` control always requires typing `VOID`.
