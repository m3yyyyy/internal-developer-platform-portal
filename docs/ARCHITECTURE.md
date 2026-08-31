# Architecture and decision record

## Boundary

Orbit is an internal developer portal simulation, not an infrastructure control plane. The browser talks only to an Express API. That API reads local fixtures, evaluates scorecards, and stores request decisions in memory. It has no cloud SDK, GitHub token, shell execution, queue, or database.

## Evidence contract

Each control names exactly one evidence source. A control is scored only when its service-level source is `complete`. `partial` and `missing` both return `NoData` with `assessedWeight: 0`. The service score uses assessed controls, while separate coverage metrics expose the unresolved evidence so a high score cannot hide low coverage.

## Approval contract

Valid requests begin as `pending-approval`; policy failures begin as `blocked`. Only pending requests may receive one approve or reject decision. Every request, step, and decision permanently carries `executionPerformed: false` or `executionMode: simulation-only`.

## Production evolution

A production implementation would separate a catalog service, evidence ingestion pipeline, policy engine, template registry, workflow orchestrator, and immutable audit store. Preview and execution would use separate identities and permissions. This repository intentionally stops before that boundary.
