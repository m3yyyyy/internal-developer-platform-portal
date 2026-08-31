import type { EvidenceSource, GoldenPathTemplate, ServiceEntity, Team } from "./types.js";

export const teams: Team[] = [
  { id: "team-payments", name: "Payments", mission: "Reliable checkout and transaction processing.", contact: "#team-payments-demo" },
  { id: "team-identity", name: "Identity", mission: "Authentication, authorization, and access foundations.", contact: "#team-identity-demo" },
  { id: "team-experience", name: "Customer Experience", mission: "Fast and accessible customer-facing journeys.", contact: "#team-experience-demo" },
  { id: "team-data", name: "Data Platform", mission: "Trusted analytics and event-processing capabilities.", contact: "#team-data-demo" }
];

export const templates: GoldenPathTemplate[] = [
  {
    id: "node-http-api",
    name: "Node HTTP API",
    description: "Production-ready TypeScript API with health checks, CI, telemetry, and policy defaults.",
    runtime: "Node.js 22 + Express",
    defaultTier: "2",
    estimatedMonthlyCost: 48,
    capabilities: ["OpenAPI contract", "Structured logs", "SLO starter", "Container build"],
    guardrails: ["Non-root runtime", "Required owner", "Dependency updates", "Health endpoint"]
  },
  {
    id: "python-event-worker",
    name: "Python Event Worker",
    description: "Queue consumer template with retry policy, dead-letter handling, and operational dashboards.",
    runtime: "Python 3.14 + asyncio",
    defaultTier: "2",
    estimatedMonthlyCost: 36,
    capabilities: ["Queue consumer", "Retry policy", "Dead-letter metrics", "Runbook starter"],
    guardrails: ["Bounded retries", "Idempotency key", "Required owner", "Budget label"]
  },
  {
    id: "react-static-web",
    name: "React Static Web",
    description: "Accessible frontend path with preview builds, performance budgets, and ownership metadata.",
    runtime: "React 19 + Vite",
    defaultTier: "2",
    estimatedMonthlyCost: 18,
    capabilities: ["Preview build", "Accessibility checks", "Web vitals", "CDN-ready output"],
    guardrails: ["Content security policy", "Bundle budget", "Required owner", "Dependency updates"]
  }
];

const completeEvidence = { catalog: "complete", ci: "complete", observability: "complete", security: "complete", cost: "complete" } as const;

export const services: ServiceEntity[] = [
  {
    id: "svc-checkout-api", name: "checkout-api", description: "Checkout orchestration and transaction boundary.", system: "commerce",
    ownerTeamId: "team-payments", lifecycle: "production", tier: "1", language: "TypeScript", framework: "Express",
    repository: "github.com/demo-org/checkout-api", documentationUrl: "docs.demo.local/checkout-api", onCall: "payments-primary",
    dependsOn: ["svc-identity-gateway"], tags: ["api", "payments", "customer-critical"], lastDeployAt: "2026-08-30T10:22:00Z",
    deploymentFrequencyPerWeek: 9, leadTimeHours: 3.2, changeFailureRate: 0.04, ciStatus: "passing",
    availabilityTarget: 99.95, availabilityActual: 99.98, latencyTargetMs: 350, latencyActualMs: 244,
    criticalVulnerabilities: 0, highVulnerabilities: 0, estimatedMonthlyCost: 420, monthlyBudget: 500,
    goldenPathAlignment: "aligned", evidence: completeEvidence
  },
  {
    id: "svc-identity-gateway", name: "identity-gateway", description: "Authentication and token-validation edge service.", system: "identity",
    ownerTeamId: "team-identity", lifecycle: "production", tier: "0", language: "Go", framework: "Chi",
    repository: "github.com/demo-org/identity-gateway", documentationUrl: "docs.demo.local/identity-gateway", onCall: "identity-primary",
    dependsOn: [], tags: ["api", "identity", "tier-zero"], lastDeployAt: "2026-08-29T08:15:00Z",
    deploymentFrequencyPerWeek: 5, leadTimeHours: 4.1, changeFailureRate: 0.03, ciStatus: "passing",
    availabilityTarget: 99.99, availabilityActual: 99.97, latencyTargetMs: 180, latencyActualMs: 166,
    criticalVulnerabilities: 0, highVulnerabilities: 0, estimatedMonthlyCost: 610, monthlyBudget: 650,
    goldenPathAlignment: "aligned", evidence: completeEvidence
  },
  {
    id: "svc-customer-web", name: "customer-web", description: "Customer account and checkout frontend.", system: "commerce",
    ownerTeamId: "team-experience", lifecycle: "production", tier: "1", language: "TypeScript", framework: "React",
    repository: "github.com/demo-org/customer-web", documentationUrl: "docs.demo.local/customer-web", onCall: "experience-primary",
    dependsOn: ["svc-checkout-api", "svc-identity-gateway"], tags: ["web", "customer", "edge"], lastDeployAt: "2026-08-31T05:40:00Z",
    deploymentFrequencyPerWeek: 14, leadTimeHours: 2.4, changeFailureRate: 0.06, ciStatus: "passing",
    availabilityTarget: 99.9, availabilityActual: 99.94, latencyTargetMs: 1200, latencyActualMs: 910,
    criticalVulnerabilities: 0, highVulnerabilities: 1, estimatedMonthlyCost: 175, monthlyBudget: 220,
    goldenPathAlignment: "aligned", evidence: completeEvidence
  },
  {
    id: "svc-notification-worker", name: "notification-worker", description: "Event-driven email and notification delivery.", system: "engagement",
    ownerTeamId: "team-experience", lifecycle: "production", tier: "2", language: "Python", framework: "asyncio",
    repository: "github.com/demo-org/notification-worker", documentationUrl: "docs.demo.local/notification-worker", onCall: "experience-secondary",
    dependsOn: ["svc-identity-gateway"], tags: ["worker", "events", "messaging"], lastDeployAt: "2026-08-27T12:12:00Z",
    deploymentFrequencyPerWeek: 3, leadTimeHours: 7.8, changeFailureRate: 0.09, ciStatus: "passing",
    availabilityTarget: 99.5, availabilityActual: 99.61, latencyTargetMs: 5000, latencyActualMs: 4200,
    criticalVulnerabilities: 0, highVulnerabilities: 0, estimatedMonthlyCost: 92, monthlyBudget: 100,
    goldenPathAlignment: "drifted", evidence: completeEvidence
  },
  {
    id: "svc-analytics-pipeline", name: "analytics-pipeline", description: "Batch and streaming analytics transformation pipeline.", system: "analytics",
    ownerTeamId: "team-data", lifecycle: "production", tier: "2", language: "Python", framework: "Dagster",
    repository: "github.com/demo-org/analytics-pipeline", documentationUrl: "docs.demo.local/analytics-pipeline", onCall: "data-primary",
    dependsOn: [], tags: ["data", "pipeline", "batch"], lastDeployAt: "2026-08-25T03:30:00Z",
    deploymentFrequencyPerWeek: 2, leadTimeHours: 11.5, changeFailureRate: 0.08, ciStatus: "passing",
    availabilityTarget: 99.0, availabilityActual: 99.2, latencyTargetMs: null, latencyActualMs: null,
    criticalVulnerabilities: 0, highVulnerabilities: 0, estimatedMonthlyCost: null, monthlyBudget: null,
    goldenPathAlignment: "aligned", evidence: { ...completeEvidence, cost: "missing" }
  },
  {
    id: "svc-legacy-reporter", name: "legacy-reporter", description: "Scheduled finance reporting service pending retirement.", system: "analytics",
    ownerTeamId: null, lifecycle: "deprecated", tier: "3", language: "Java", framework: "Spring",
    repository: "github.com/demo-org/legacy-reporter", documentationUrl: null, onCall: null,
    dependsOn: ["svc-analytics-pipeline"], tags: ["legacy", "batch", "finance"], lastDeployAt: "2026-03-04T01:00:00Z",
    deploymentFrequencyPerWeek: 0.1, leadTimeHours: 96, changeFailureRate: 0.24, ciStatus: "failing",
    availabilityTarget: null, availabilityActual: null, latencyTargetMs: null, latencyActualMs: null,
    criticalVulnerabilities: 1, highVulnerabilities: 3, estimatedMonthlyCost: 380, monthlyBudget: 250,
    goldenPathAlignment: "drifted", evidence: { ...completeEvidence, observability: "missing" }
  }
];

export const evidenceSources: EvidenceSource[] = [
  { id: "catalog", label: "Software catalog", format: "Typed local catalog entities", state: "complete", records: 6, collectedAt: "2026-08-31T12:00:00Z", note: "Ownership, lifecycle, tier, dependencies, and documentation metadata." },
  { id: "ci", label: "Delivery evidence", format: "Synthetic CI and DORA fixture", state: "complete", records: 6, collectedAt: "2026-08-31T12:01:00Z", note: "Build status, deployment frequency, lead time, and change-failure rate." },
  { id: "observability", label: "SLO evidence", format: "Synthetic local telemetry summary", state: "partial", records: 5, collectedAt: "2026-08-31T12:02:00Z", note: "Availability and latency targets/results; legacy-reporter is intentionally unresolved." },
  { id: "security", label: "Security posture", format: "Synthetic vulnerability summary", state: "complete", records: 6, collectedAt: "2026-08-31T12:03:00Z", note: "Critical and high vulnerability counts only; no live scanner connection." },
  { id: "cost", label: "Cost allocation", format: "Synthetic monthly cost fixture", state: "partial", records: 5, collectedAt: "2026-08-31T12:04:00Z", note: "Estimated spend and budget; analytics-pipeline is intentionally unresolved." }
];
