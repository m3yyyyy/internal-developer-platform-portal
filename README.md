# Orbit — Internal Developer Platform Portal

> A portfolio-grade, local-first platform engineering portal that turns service metadata and synthetic operational evidence into discoverable ownership, readiness scorecards, golden paths, safe self-service plans, human decisions, and an audit trail.

![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?style=flat-square) ![React](https://img.shields.io/badge/React-19-149eca?style=flat-square) ![Node](https://img.shields.io/badge/Node.js-22-43853d?style=flat-square) ![Safety](https://img.shields.io/badge/execution-simulation_only-635bff?style=flat-square)

[**Open the live demo**](https://internal-developer-platform-portal.onrender.com/) · [Health API](https://internal-developer-platform-portal.onrender.com/api/health) · [Five-minute demo guide](docs/DEMO.md)

![Orbit Platform overview](docs/screenshots/platform-overview.png)

## Why this project

Platform engineering remains a strong 2026 developer trend because teams need a consistent way to discover software, apply operational standards, and use supported delivery paths without hiding important risk. CNCF's Q1 2026 research reports broad use of standardized DevOps and platform environments, while its Technology Radar places Backstage, Helm, and kro in **Adopt**. PlatformEngineering.org's 2026 report describes platforms absorbing observability, security, and FinOps capabilities.

Orbit makes that trend concrete without pretending to be a production platform. It combines familiar internal developer portal ideas—catalog entities, scorecards, software templates, and self-service—with an explicit evidence and safety model grounded in IT operations.

## Product capabilities

| Capability | What the MVP demonstrates |
| --- | --- |
| Service catalog | Six synthetic services with teams, lifecycle, tier, technology, dependencies, on-call routes, and documentation metadata |
| Readiness scorecards | Eight weighted controls across ownership, documentation, delivery, reliability, security, cost, dependencies, and golden-path alignment |
| Evidence ledger | Named catalog, CI, observability, security, and cost sources with collection state and record counts |
| Honest unknowns | Missing or partial service evidence returns unscored `NoData`; it never silently becomes a pass |
| Golden paths | Three supported templates with capabilities, guardrails, default tier, and estimated monthly cost |
| Safe self-service | Policy-checked plan generation with structured JSON and no infrastructure execution |
| Human gate | Approve/reject decisions require a reviewer and justification; blocked requests cannot be approved |
| Auditability | Structured evidence, evaluation, request, safety, and decision events |
| Portfolio delivery | Responsive UI, strict TypeScript, tests, CI, Docker, Compose hardening, Render Blueprint, security notes, and demo guide |

## Architecture

```mermaid
flowchart LR
  B[React dashboard] -->|JSON API| A[Express application]
  A --> C[Typed service catalog]
  A --> E[Evidence-aware evaluator]
  A --> R[In-memory request store]
  C --> E
  E --> S[Readiness scorecards]
  R --> P[Policy outcomes and plan]
  P --> H{Human decision}
  H -->|Approve or reject| U[Audit event]
  H -.->|Never called| X[Infrastructure execution]
  style X stroke-dasharray: 5 5,fill:#fee,color:#900
```

The browser has no direct fixture or control-plane access. The API has no cloud SDK, GitHub token, shell executor, or provisioning endpoint. See [the detailed architecture decision](docs/ARCHITECTURE.md).

## Safety invariant

This repository is deliberately safe by default:

1. All evidence and organizations are synthetic.
2. Requests generate a preview plan only.
3. Policy failures produce `blocked` and expose no approval action.
4. Valid plans require a human approve/reject decision.
5. Approval records accountability but still returns `executionPerformed: false`.
6. There are no create-repository, deploy, shell, cloud, or infrastructure routes.

The automated suite tests this boundary, including a direct assertion that `/api/provision` is unavailable.

![Simulation-only self-service plan](docs/screenshots/self-service-plan.png)

## Scorecard model

| Domain | Weight | Evidence |
| --- | ---: | --- |
| Ownership | 15% | Catalog |
| Documentation | 10% | Catalog |
| Delivery | 15% | CI/DORA fixture |
| Reliability | 20% | Observability/SLO fixture |
| Security | 20% | Vulnerability fixture |
| Cost | 10% | Cost allocation fixture |
| Dependencies | 5% | Catalog graph |
| Golden path | 5% | Catalog alignment |

Passing controls score 100, warnings 60, and failures 0. `NoData` is `null` and excluded from the assessed score, while platform-level coverage and the visible `NoData` count prevent missing evidence from being hidden. This is a demo policy, not an industry benchmark.

![Service scorecard](docs/screenshots/service-scorecard.png)

## Stack choices

- **TypeScript everywhere** keeps API, fixture, evaluation, and UI contracts understandable for a learner while demonstrating a modern GitHub language.
- **React + Vite** provides a fast, approachable dashboard workflow without a complex full-stack framework.
- **Express** keeps the structured API explicit and makes the safety boundary easy to inspect.
- **Zod** validates untrusted request and approval data at the API boundary.
- **Node's test runner** avoids an extra test framework while covering domain rules and real HTTP endpoints.
- **Local fixtures + in-memory requests** make the portfolio demo deterministic, private, and free to run.

## Quick start

Requirements: Node.js 20 or newer (Node 22 is used in CI and containers).

### Windows PowerShell

```powershell
npm.cmd install
npm.cmd run dev
```

Open `http://127.0.0.1:5176`. Vite proxies API requests to port `4600`.

### macOS or Linux

```bash
npm install
npm run dev
```

### Production-style local build

```powershell
npm.cmd run check
npm.cmd start
```

Open `http://127.0.0.1:4600` after the build completes.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Run the API and Vite dashboard together |
| `npm run lint` | Strict type-check for server and client |
| `npm test` | Compile and run 10 domain/API tests |
| `npm run build` | Produce `dist/server` and `dist/web` |
| `npm run check` | Type-check, test, and build—the same quality gate as CI |
| `npm start` | Serve the built API and dashboard on `PORT` |

## API

| Method | Route | Result |
| --- | --- | --- |
| `GET` | `/api/health` | Health, mode, and execution-disabled proof |
| `GET` | `/api/platform` | Complete evaluated dashboard snapshot |
| `GET` | `/api/catalog` | Services, teams, and scorecards |
| `GET` | `/api/services/:id` | One service, owner, dependencies, and scorecard |
| `GET` | `/api/templates` | Golden-path templates |
| `GET` | `/api/requests` | In-memory requests and execution state |
| `POST` | `/api/requests` | Validate policy and generate a simulation-only plan |
| `POST` | `/api/requests/:id/decisions` | Record an approve/reject decision |
| `GET` | `/api/export` | Download the full structured snapshot |

Example health output:

```json
{
  "status": "ok",
  "mode": "local-simulation",
  "executionEnabled": false,
  "timestamp": "2026-08-31T12:00:00.000Z"
}
```

## Demonstration scenarios

- `checkout-api`: strong, fully evidenced baseline.
- `identity-gateway`: availability below its registered objective, producing a Reliability failure.
- `customer-web`: one high vulnerability, producing a Security warning.
- `analytics-pipeline`: missing cost evidence, producing `NoData`.
- `legacy-reporter`: missing ownership/docs, failing CI, security exposure, budget overrun, and missing observability.
- Valid `inventory-api` request: all policies pass and the plan waits for approval.
- Tier 0 + Payments request: policy blocks the plan before approval.

Follow the [five-minute demo script](docs/DEMO.md).

## Docker

```bash
docker compose up --build
```

The production image uses a non-root runtime. Compose makes the container filesystem read-only, drops all Linux capabilities, and enables `no-new-privileges`.

## Render deployment

The included `render.yaml` defines a free Node web service named `internal-developer-platform-portal`, health-checked at `/api/health`.

1. Push this repository to GitHub.
2. In Render, create a **Blueprint** and select the repository.
3. Confirm the service and deploy.
4. Open the generated `onrender.com` URL. Free instances may take time to wake after inactivity.

The app binds to Render's `PORT` automatically. No environment secrets are required.

## Repository structure

```text
src/
  app.ts               Express API and static delivery
  catalog.ts           Synthetic catalog and evidence fixtures
  evaluator.ts         Evidence-aware readiness policy
  request-store.ts     Safe plan, approval, and audit workflow
  types.ts             Shared contracts
  client/              React dashboard
tests/                 Domain and real HTTP boundary tests
samples/               Publish-safe JSON examples
docs/                  Architecture, demo, and screenshots
.github/               CI and dependency automation
```

## Security and limitations

The MVP has no authentication, persistent database, enterprise authorization, secret management, live integrations, or tamper-resistant audit store. Reviewer names are demo input. Do not use it with sensitive or production data. Read [SECURITY.md](SECURITY.md) before adapting the design.

## Roadmap

- Catalog ingestion from signed `catalog-info.yaml` files
- OIDC authentication and server-enforced role policies
- PostgreSQL request history and append-only audit export
- Open Policy Agent or Cedar policy bundles with versioned decisions
- OpenTelemetry/Prometheus evidence adapter with freshness checks
- Template provenance, signing, and software-bill-of-materials evidence
- Dependency graph visualization and blast-radius queries
- Separate preview and execution services with least-privilege identities
- Accessibility automation and browser end-to-end tests

## Resume-ready description

> Built a full-stack internal developer platform portal in TypeScript, React, and Express that catalogs six services, evaluates eight evidence-aware readiness controls, visualizes SLO/security/cost/dependency context, and generates policy-checked golden-path plans behind a human approval gate. Added structured APIs, audit events, fail-closed `NoData` handling, 10 automated tests, GitHub Actions, Docker hardening, and Render deployment—while deliberately excluding infrastructure execution.

## Suggested GitHub About

**Description:** Evidence-aware internal developer portal with service catalog, scorecards, golden paths, safe self-service plans, approval gates, and audit trail.

**Topics:** `platform-engineering`, `internal-developer-platform`, `developer-portal`, `service-catalog`, `golden-path`, `scorecards`, `typescript`, `react`, `express`, `devops`, `observability`, `finops`

## References and inspiration

- [CNCF State of Cloud Native Development — Q1 2026](https://www.cncf.io/reports/state-of-cloud-native-development-q1-2026/)
- [CNCF Technology Radar — Q1 2026](https://www.cncf.io/reports/q1-2026-the-cncf-technology-radar-report/)
- [State of Platform Engineering Report — Volume 4](https://platformengineering.org/reports/state-of-platform-engineering-volume-4)
- [Backstage software templates documentation](https://backstage.io/docs/features/software-templates/adding-templates/)

Orbit is an original portfolio implementation inspired by the broader internal developer portal and platform engineering ecosystem. It does not claim to implement or embed Backstage.
