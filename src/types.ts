export type EvidenceState = "complete" | "partial" | "missing";
export type EvidenceSourceId = "catalog" | "ci" | "observability" | "security" | "cost";
export type CheckStatus = "pass" | "warning" | "fail" | "nodata";
export type Lifecycle = "production" | "experimental" | "deprecated";
export type ServiceTier = "0" | "1" | "2" | "3";
export type ServiceHealth = "healthy" | "watch" | "attention" | "nodata";

export interface Team {
  id: string;
  name: string;
  mission: string;
  contact: string;
}

export interface ServiceEntity {
  id: string;
  name: string;
  description: string;
  system: string;
  ownerTeamId: string | null;
  lifecycle: Lifecycle;
  tier: ServiceTier;
  language: string;
  framework: string;
  repository: string;
  documentationUrl: string | null;
  onCall: string | null;
  dependsOn: string[];
  tags: string[];
  lastDeployAt: string | null;
  deploymentFrequencyPerWeek: number | null;
  leadTimeHours: number | null;
  changeFailureRate: number | null;
  ciStatus: "passing" | "failing" | "unknown";
  availabilityTarget: number | null;
  availabilityActual: number | null;
  latencyTargetMs: number | null;
  latencyActualMs: number | null;
  criticalVulnerabilities: number | null;
  highVulnerabilities: number | null;
  estimatedMonthlyCost: number | null;
  monthlyBudget: number | null;
  goldenPathAlignment: "aligned" | "drifted" | "unknown";
  evidence: Record<EvidenceSourceId, EvidenceState>;
}

export interface EvidenceSource {
  id: EvidenceSourceId;
  label: string;
  format: string;
  state: EvidenceState;
  records: number;
  collectedAt: string;
  note: string;
}

export interface ScorecardCheck {
  id: string;
  domain: "Ownership" | "Documentation" | "Delivery" | "Reliability" | "Security" | "Cost" | "Dependencies" | "Golden path";
  title: string;
  status: CheckStatus;
  score: number | null;
  weight: number;
  assessedWeight: number;
  evidenceSourceId: EvidenceSourceId;
  summary: string;
  detail: string;
  recommendation: string;
}

export interface ServiceScorecard {
  serviceId: string;
  score: number | null;
  health: ServiceHealth;
  checks: ScorecardCheck[];
  passCount: number;
  warningCount: number;
  failCount: number;
  noDataCount: number;
}

export interface GoldenPathTemplate {
  id: string;
  name: string;
  description: string;
  runtime: string;
  defaultTier: ServiceTier;
  estimatedMonthlyCost: number;
  capabilities: string[];
  guardrails: string[];
}

export interface PolicyOutcome {
  id: string;
  label: string;
  status: "pass" | "fail";
  detail: string;
}

export interface PlanStep {
  order: number;
  title: string;
  detail: string;
  executionMode: "simulation-only";
}

export type RequestStatus = "pending-approval" | "approved" | "rejected" | "blocked";

export interface RequestDecision {
  id: string;
  decision: "approved" | "rejected";
  reviewer: string;
  justification: string;
  decidedAt: string;
  executionPerformed: false;
}

export interface ServiceRequest {
  id: string;
  serviceName: string;
  templateId: string;
  ownerTeamId: string;
  tier: ServiceTier;
  region: "ap-southeast-1" | "us-west-2" | "eu-west-1";
  description: string;
  requestedBy: string;
  requestedAt: string;
  status: RequestStatus;
  estimatedMonthlyCost: number;
  policies: PolicyOutcome[];
  plan: PlanStep[];
  executionPerformed: false;
  decision?: RequestDecision;
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  type: "evidence" | "evaluation" | "request" | "decision" | "safety";
  actor: string;
  message: string;
  metadata: Record<string, string | number | boolean>;
}

export interface PlatformSnapshot {
  generatedAt: string;
  mode: "local-simulation";
  summary: {
    totalServices: number;
    productionServices: number;
    platformScore: number | null;
    healthyServices: number;
    attentionServices: number;
    ownershipCoverage: number;
    sloCoverage: number;
    goldenPathCoverage: number;
    noDataChecks: number;
    pendingRequests: number;
  };
  services: ServiceEntity[];
  scorecards: ServiceScorecard[];
  teams: Team[];
  templates: GoldenPathTemplate[];
  evidenceSources: EvidenceSource[];
  requests: ServiceRequest[];
  auditTrail: AuditEvent[];
  safetyNotice: string;
}
