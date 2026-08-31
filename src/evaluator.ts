import { evidenceSources, services, teams, templates } from "./catalog.js";
import { getAuditTrail, getRequests } from "./request-store.js";
import type {
  EvidenceSourceId,
  PlatformSnapshot,
  ScorecardCheck,
  ServiceEntity,
  ServiceHealth,
  ServiceScorecard
} from "./types.js";

type CheckInput = Omit<ScorecardCheck, "status" | "score" | "assessedWeight"> & {
  evidenceState: ServiceEntity["evidence"][EvidenceSourceId];
  outcome: "pass" | "warning" | "fail";
};

function makeCheck(input: CheckInput): ScorecardCheck {
  if (input.evidenceState !== "complete") {
    return {
      id: input.id,
      domain: input.domain,
      title: input.title,
      status: "nodata",
      score: null,
      weight: input.weight,
      assessedWeight: 0,
      evidenceSourceId: input.evidenceSourceId,
      summary: "Evidence unresolved",
      detail: input.detail,
      recommendation: `Restore complete ${input.evidenceSourceId} evidence before interpreting this control.`
    };
  }

  const score = input.outcome === "pass" ? 100 : input.outcome === "warning" ? 60 : 0;
  return {
    id: input.id,
    domain: input.domain,
    title: input.title,
    status: input.outcome,
    score,
    weight: input.weight,
    assessedWeight: input.weight,
    evidenceSourceId: input.evidenceSourceId,
    summary: input.summary,
    detail: input.detail,
    recommendation: input.recommendation
  };
}

function ownershipCheck(service: ServiceEntity): ScorecardCheck {
  const complete = Boolean(service.ownerTeamId && service.onCall);
  return makeCheck({
    id: "ownership",
    domain: "Ownership",
    title: "Accountable owner and on-call route",
    evidenceSourceId: "catalog",
    evidenceState: service.evidence.catalog,
    weight: 15,
    outcome: complete ? "pass" : "fail",
    summary: complete ? "Ownership is operationally actionable" : "Ownership metadata is incomplete",
    detail: complete ? "A team and on-call route are registered." : "A team, on-call route, or both are missing.",
    recommendation: complete ? "Review ownership during the next catalog sync." : "Assign a team and a valid escalation route."
  });
}

function documentationCheck(service: ServiceEntity): ScorecardCheck {
  const documented = Boolean(service.documentationUrl);
  return makeCheck({
    id: "documentation",
    domain: "Documentation",
    title: "Discoverable service documentation",
    evidenceSourceId: "catalog",
    evidenceState: service.evidence.catalog,
    weight: 10,
    outcome: documented ? "pass" : "fail",
    summary: documented ? "Documentation is registered" : "No documentation is registered",
    detail: documented ? `Catalog record points to ${service.documentationUrl}.` : "The documentation field is empty.",
    recommendation: documented ? "Keep operational guidance close to the service." : "Add a service overview, runbook, and recovery owner."
  });
}

function deliveryCheck(service: ServiceEntity): ScorecardCheck {
  const metricsAvailable = service.leadTimeHours !== null && service.changeFailureRate !== null;
  const poor = service.ciStatus === "failing" || (service.changeFailureRate ?? 0) > 0.2 || (service.leadTimeHours ?? 0) > 72;
  const watch = !poor && (!metricsAvailable || service.ciStatus === "unknown" || (service.leadTimeHours ?? 0) > 24 || (service.changeFailureRate ?? 0) > 0.12);
  return makeCheck({
    id: "delivery",
    domain: "Delivery",
    title: "Healthy delivery signal",
    evidenceSourceId: "ci",
    evidenceState: service.evidence.ci,
    weight: 15,
    outcome: poor ? "fail" : watch ? "warning" : "pass",
    summary: poor ? "Delivery health needs intervention" : watch ? "Delivery health needs watching" : "Delivery health is within the demo policy",
    detail: `CI ${service.ciStatus}; lead time ${service.leadTimeHours ?? "unknown"}h; change failure rate ${service.changeFailureRate === null ? "unknown" : `${Math.round(service.changeFailureRate * 100)}%`}.`,
    recommendation: poor ? "Stabilize CI and reduce risky change size before increasing release frequency." : "Keep measuring lead time and change outcomes."
  });
}

function reliabilityCheck(service: ServiceEntity): ScorecardCheck {
  const targetMissing = service.availabilityTarget === null || service.availabilityActual === null;
  const belowAvailability = !targetMissing && service.availabilityActual! < service.availabilityTarget!;
  const aboveLatency = service.latencyTargetMs !== null && service.latencyActualMs !== null && service.latencyActualMs > service.latencyTargetMs;
  const narrowMargin = !belowAvailability && !targetMissing && service.availabilityActual! - service.availabilityTarget! < 0.03;
  return makeCheck({
    id: "reliability",
    domain: "Reliability",
    title: "SLO readiness",
    evidenceSourceId: "observability",
    evidenceState: targetMissing ? "missing" : service.evidence.observability,
    weight: 20,
    outcome: belowAvailability || aboveLatency ? "fail" : narrowMargin ? "warning" : "pass",
    summary: belowAvailability || aboveLatency ? "A reliability objective is missed" : narrowMargin ? "SLO margin is narrow" : "Observed reliability meets registered objectives",
    detail: targetMissing ? "Availability target or result is unavailable." : `Availability ${service.availabilityActual}% / ${service.availabilityTarget}% target; latency ${service.latencyActualMs ?? "not tracked"}ms / ${service.latencyTargetMs ?? "not tracked"}ms target.`,
    recommendation: belowAvailability || aboveLatency ? "Review error-budget burn and the highest-impact failure modes." : "Keep objectives and telemetry ownership current."
  });
}

function securityCheck(service: ServiceEntity): ScorecardCheck {
  const missing = service.criticalVulnerabilities === null || service.highVulnerabilities === null;
  const critical = (service.criticalVulnerabilities ?? 0) > 0;
  const high = (service.highVulnerabilities ?? 0) > 0;
  return makeCheck({
    id: "security",
    domain: "Security",
    title: "Known vulnerability posture",
    evidenceSourceId: "security",
    evidenceState: missing ? "missing" : service.evidence.security,
    weight: 20,
    outcome: critical ? "fail" : high ? "warning" : "pass",
    summary: critical ? "Critical exposure is unresolved" : high ? "High-severity findings are open" : "No critical or high findings in the fixture",
    detail: missing ? "Vulnerability evidence is unavailable." : `${service.criticalVulnerabilities} critical and ${service.highVulnerabilities} high findings.`,
    recommendation: critical || high ? "Triage findings with the owning team and record a time-bound remediation decision." : "Continue scanning and dependency maintenance."
  });
}

function costCheck(service: ServiceEntity): ScorecardCheck {
  const missing = service.estimatedMonthlyCost === null || service.monthlyBudget === null;
  const ratio = missing ? 0 : service.estimatedMonthlyCost! / service.monthlyBudget!;
  return makeCheck({
    id: "cost",
    domain: "Cost",
    title: "Cost allocation and budget",
    evidenceSourceId: "cost",
    evidenceState: missing ? "missing" : service.evidence.cost,
    weight: 10,
    outcome: ratio > 1 ? "fail" : ratio >= 0.9 ? "warning" : "pass",
    summary: ratio > 1 ? "Estimated spend exceeds budget" : ratio >= 0.9 ? "Estimated spend is near budget" : "Estimated spend is within budget",
    detail: missing ? "Cost or budget evidence is unavailable." : `$${service.estimatedMonthlyCost} estimated against a $${service.monthlyBudget} monthly budget.`,
    recommendation: ratio > 1 ? "Review allocation drivers and agree a budget or optimization action." : "Keep ownership labels and budgets current."
  });
}

function dependencyCheck(service: ServiceEntity): ScorecardCheck {
  const dependencies = service.dependsOn.map((id) => services.find((candidate) => candidate.id === id));
  const invalid = dependencies.some((dependency) => !dependency);
  const deprecated = dependencies.some((dependency) => dependency?.lifecycle === "deprecated");
  return makeCheck({
    id: "dependencies",
    domain: "Dependencies",
    title: "Resolvable dependency context",
    evidenceSourceId: "catalog",
    evidenceState: service.evidence.catalog,
    weight: 5,
    outcome: invalid ? "fail" : deprecated ? "warning" : "pass",
    summary: invalid ? "A dependency reference cannot be resolved" : deprecated ? "A deprecated dependency remains" : "Dependencies resolve in the catalog",
    detail: service.dependsOn.length === 0 ? "No service dependencies are registered." : `${service.dependsOn.length} dependency reference(s) checked.`,
    recommendation: invalid || deprecated ? "Repair catalog references and create a migration plan." : "Review dependencies when service contracts change."
  });
}

function goldenPathCheck(service: ServiceEntity): ScorecardCheck {
  return makeCheck({
    id: "golden-path",
    domain: "Golden path",
    title: "Supported platform path alignment",
    evidenceSourceId: "catalog",
    evidenceState: service.goldenPathAlignment === "unknown" ? "missing" : service.evidence.catalog,
    weight: 5,
    outcome: service.goldenPathAlignment === "drifted" ? "warning" : "pass",
    summary: service.goldenPathAlignment === "drifted" ? "Service has platform-path drift" : "Service follows a supported platform path",
    detail: `Golden-path alignment is ${service.goldenPathAlignment}.`,
    recommendation: service.goldenPathAlignment === "drifted" ? "Assess migration value without forcing a risky rewrite." : "Adopt platform updates through the supported template lifecycle."
  });
}

export function evaluateService(service: ServiceEntity): ServiceScorecard {
  const checks = [
    ownershipCheck(service), documentationCheck(service), deliveryCheck(service), reliabilityCheck(service),
    securityCheck(service), costCheck(service), dependencyCheck(service), goldenPathCheck(service)
  ];
  const assessedWeight = checks.reduce((total, check) => total + check.assessedWeight, 0);
  const weightedScore = checks.reduce((total, check) => total + (check.score ?? 0) * check.assessedWeight, 0);
  const score = assessedWeight === 0 ? null : Math.round(weightedScore / assessedWeight);
  const health: ServiceHealth = score === null ? "nodata" : score >= 85 ? "healthy" : score >= 60 ? "watch" : "attention";
  return {
    serviceId: service.id,
    score,
    health,
    checks,
    passCount: checks.filter((check) => check.status === "pass").length,
    warningCount: checks.filter((check) => check.status === "warning").length,
    failCount: checks.filter((check) => check.status === "fail").length,
    noDataCount: checks.filter((check) => check.status === "nodata").length
  };
}

export function buildPlatformSnapshot(): PlatformSnapshot {
  const scorecards = services.map(evaluateService);
  const scored = scorecards.filter((scorecard) => scorecard.score !== null);
  const platformScore = scored.length === 0 ? null : Math.round(scored.reduce((total, scorecard) => total + scorecard.score!, 0) / scored.length);
  const requests = getRequests();
  return {
    generatedAt: new Date().toISOString(),
    mode: "local-simulation",
    summary: {
      totalServices: services.length,
      productionServices: services.filter((service) => service.lifecycle === "production").length,
      platformScore,
      healthyServices: scorecards.filter((scorecard) => scorecard.health === "healthy").length,
      attentionServices: scorecards.filter((scorecard) => scorecard.health === "attention").length,
      ownershipCoverage: Math.round(services.filter((service) => service.ownerTeamId && service.onCall).length / services.length * 100),
      sloCoverage: Math.round(services.filter((service) => service.evidence.observability === "complete" && service.availabilityTarget !== null).length / services.length * 100),
      goldenPathCoverage: Math.round(services.filter((service) => service.goldenPathAlignment === "aligned").length / services.length * 100),
      noDataChecks: scorecards.reduce((total, scorecard) => total + scorecard.noDataCount, 0),
      pendingRequests: requests.filter((request) => request.status === "pending-approval").length
    },
    services,
    scorecards,
    teams,
    templates,
    evidenceSources,
    requests,
    auditTrail: getAuditTrail(),
    safetyNotice: "Simulation only. Plans require a human decision and never create repositories, cloud resources, deployments, or infrastructure."
  };
}
