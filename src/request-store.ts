import { randomUUID } from "node:crypto";
import { services, teams, templates } from "./catalog.js";
import type { AuditEvent, PlanStep, PolicyOutcome, RequestDecision, ServiceRequest, ServiceTier } from "./types.js";

export interface CreateRequestInput {
  serviceName: string;
  templateId: string;
  ownerTeamId: string;
  tier: ServiceTier;
  region: ServiceRequest["region"];
  description: string;
  requestedBy: string;
}

export interface DecisionInput {
  decision: "approved" | "rejected";
  reviewer: string;
  justification: string;
}

const requests: ServiceRequest[] = [];
const auditTrail: AuditEvent[] = [
  { id: "audit-safety", timestamp: "2026-08-31T12:05:00Z", type: "safety", actor: "platform-policy", message: "Simulation-only mode verified; infrastructure execution routes are disabled.", metadata: { executionEnabled: false } },
  { id: "audit-evidence", timestamp: "2026-08-31T12:04:00Z", type: "evidence", actor: "local-fixture-loader", message: "Five synthetic evidence feeds loaded; two records intentionally remain unresolved.", metadata: { sources: 5, unresolvedRecords: 2 } },
  { id: "audit-evaluation", timestamp: "2026-08-31T12:04:10Z", type: "evaluation", actor: "scorecard-engine", message: "Service readiness scorecards evaluated using evidence-aware controls.", metadata: { services: 6, controlsPerService: 8 } }
];

const allowedRegions = new Set<ServiceRequest["region"]>(["ap-southeast-1", "us-west-2", "eu-west-1"]);

function clean(value: string): string {
  return value.trim();
}

function buildPolicies(input: CreateRequestInput): PolicyOutcome[] {
  const normalizedName = clean(input.serviceName).toLowerCase();
  const namePattern = /^[a-z][a-z0-9-]{2,39}$/;
  const nameAvailable = !services.some((service) => service.name === normalizedName) && !requests.some((request) => request.serviceName === normalizedName);
  return [
    { id: "valid-name", label: "Service name follows the catalog convention", status: namePattern.test(normalizedName) ? "pass" : "fail", detail: "Use 3-40 lowercase letters, numbers, or hyphens, starting with a letter." },
    { id: "unique-name", label: "Service name is available", status: nameAvailable ? "pass" : "fail", detail: nameAvailable ? "No matching service or request exists." : "The service name already exists in this simulation." },
    { id: "known-template", label: "Golden path is supported", status: templates.some((template) => template.id === input.templateId) ? "pass" : "fail", detail: "The request must use a registered golden path." },
    { id: "known-owner", label: "Owning team is registered", status: teams.some((team) => team.id === input.ownerTeamId) ? "pass" : "fail", detail: "Every request needs an accountable catalog team." },
    { id: "allowed-region", label: "Region is in the demo allowlist", status: allowedRegions.has(input.region) ? "pass" : "fail", detail: "Only the three simulated regions are accepted." },
    { id: "tier-zero-owner", label: "Tier 0 ownership is restricted", status: input.tier !== "0" || input.ownerTeamId === "team-identity" ? "pass" : "fail", detail: "In this demo policy, only the Identity team may own a Tier 0 service." }
  ];
}

function buildPlan(input: CreateRequestInput): PlanStep[] {
  const template = templates.find((candidate) => candidate.id === input.templateId);
  return [
    { order: 1, title: "Register catalog metadata", detail: `Prepare ${input.serviceName} ownership, lifecycle, tier, and dependency metadata.`, executionMode: "simulation-only" },
    { order: 2, title: "Render the golden path", detail: `Preview ${template?.name ?? "selected template"} files and documented guardrails. No repository is created.`, executionMode: "simulation-only" },
    { order: 3, title: "Attach delivery evidence", detail: "Describe CI, dependency update, and artifact-signing expectations.", executionMode: "simulation-only" },
    { order: 4, title: "Register reliability baseline", detail: "Draft health, telemetry, SLO, and runbook metadata for team review.", executionMode: "simulation-only" },
    { order: 5, title: "Verify platform policy", detail: `Recheck owner, Tier ${input.tier}, region ${input.region}, and estimated cost before approval.`, executionMode: "simulation-only" },
    { order: 6, title: "Human approval gate", detail: "Record an approve or reject decision. Approval closes the simulation; it does not provision anything.", executionMode: "simulation-only" }
  ];
}

export function createRequest(input: CreateRequestInput): ServiceRequest {
  const normalized: CreateRequestInput = {
    ...input,
    serviceName: clean(input.serviceName).toLowerCase(),
    description: clean(input.description),
    requestedBy: clean(input.requestedBy)
  };
  const policies = buildPolicies(normalized);
  const template = templates.find((candidate) => candidate.id === normalized.templateId);
  const tierMultiplier: Record<ServiceTier, number> = { "0": 2.4, "1": 1.7, "2": 1, "3": 0.7 };
  const request: ServiceRequest = {
    id: `req-${randomUUID().slice(0, 8)}`,
    serviceName: normalized.serviceName,
    templateId: normalized.templateId,
    ownerTeamId: normalized.ownerTeamId,
    tier: normalized.tier,
    region: normalized.region,
    description: normalized.description,
    requestedBy: normalized.requestedBy,
    requestedAt: new Date().toISOString(),
    status: policies.some((policy) => policy.status === "fail") ? "blocked" : "pending-approval",
    estimatedMonthlyCost: Math.round((template?.estimatedMonthlyCost ?? 0) * tierMultiplier[normalized.tier]),
    policies,
    plan: buildPlan(normalized),
    executionPerformed: false
  };
  requests.unshift(request);
  auditTrail.unshift({
    id: `audit-${randomUUID().slice(0, 8)}`,
    timestamp: request.requestedAt,
    type: "request",
    actor: request.requestedBy,
    message: `${request.serviceName} plan generated with status ${request.status}.`,
    metadata: { requestId: request.id, policyFailures: policies.filter((policy) => policy.status === "fail").length, executionPerformed: false }
  });
  return structuredClone(request);
}

export function decideRequest(id: string, input: DecisionInput): ServiceRequest | null {
  const request = requests.find((candidate) => candidate.id === id);
  if (!request) return null;
  if (request.status !== "pending-approval") throw new Error(`Request is ${request.status} and cannot receive a new decision.`);
  const decision: RequestDecision = {
    id: `decision-${randomUUID().slice(0, 8)}`,
    decision: input.decision,
    reviewer: clean(input.reviewer),
    justification: clean(input.justification),
    decidedAt: new Date().toISOString(),
    executionPerformed: false
  };
  request.status = input.decision === "approved" ? "approved" : "rejected";
  request.decision = decision;
  auditTrail.unshift({
    id: `audit-${randomUUID().slice(0, 8)}`,
    timestamp: decision.decidedAt,
    type: "decision",
    actor: decision.reviewer,
    message: `${request.serviceName} plan ${input.decision}; no infrastructure action was performed.`,
    metadata: { requestId: request.id, decision: input.decision, executionPerformed: false }
  });
  return structuredClone(request);
}

export function getRequests(): ServiceRequest[] {
  return structuredClone(requests);
}

export function getAuditTrail(): AuditEvent[] {
  return structuredClone(auditTrail);
}

export function resetStoreForTests(): void {
  requests.splice(0, requests.length);
  auditTrail.splice(0, Math.max(0, auditTrail.length - 3));
}
