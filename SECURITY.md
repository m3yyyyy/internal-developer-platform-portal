# Security model

Orbit Platform Portal is a local-first portfolio lab. It demonstrates platform-engineering controls without connecting to production systems.

## Safety boundary

- All catalog, CI, observability, security, and cost records are synthetic fixtures.
- The self-service API generates plans only. There are no repository creation, cloud provisioning, deployment, shell execution, or infrastructure mutation routes.
- Human approval records a decision but deliberately keeps `executionPerformed: false`.
- Unknown or incomplete evidence is represented as unscored `NoData`; it is never converted to a passing result.
- The server limits JSON bodies, disables the Express signature, sets basic browser security headers, and returns structured errors.
- The container runs as a non-root user. The Compose profile is read-only, drops Linux capabilities, and prevents privilege escalation.

## Not production-ready authentication

This MVP has no identity provider, role-based access control, persistent database, secrets manager, or tamper-resistant audit store. The reviewer name is demo input, not authenticated identity. Do not expose the app to sensitive data or treat a recorded approval as enterprise authorization.

## Reporting

Please open a private GitHub security advisory for a vulnerability. Do not include real credentials, customer information, or production infrastructure details in reports or demo fixtures.

## Before a real integration

Add authenticated identity, server-side authorization, CSRF protection where applicable, persistent append-only audit storage, secret isolation, outbound-network allowlists, signed templates, policy versioning, request idempotency, rate limits, and an explicit break-glass process. Keep preview and execution permissions separate.
