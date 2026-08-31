import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { services } from "../src/catalog.js";
import { buildPlatformSnapshot, evaluateService } from "../src/evaluator.js";

describe("evidence-aware scorecards", () => {
  it("does not turn missing cost evidence into a passing control", () => {
    const service = services.find((candidate) => candidate.id === "svc-analytics-pipeline");
    assert.ok(service);
    const scorecard = evaluateService(service);
    const cost = scorecard.checks.find((check) => check.id === "cost");
    assert.equal(cost?.status, "nodata");
    assert.equal(cost?.score, null);
    assert.equal(cost?.assessedWeight, 0);
  });

  it("keeps missing observability distinct from a failed reliability objective", () => {
    const legacy = services.find((candidate) => candidate.id === "svc-legacy-reporter");
    const identity = services.find((candidate) => candidate.id === "svc-identity-gateway");
    assert.ok(legacy);
    assert.ok(identity);
    assert.equal(evaluateService(legacy).checks.find((check) => check.id === "reliability")?.status, "nodata");
    assert.equal(evaluateService(identity).checks.find((check) => check.id === "reliability")?.status, "fail");
  });

  it("reports global coverage separately from readiness scores", () => {
    const snapshot = buildPlatformSnapshot();
    assert.equal(snapshot.summary.totalServices, 6);
    assert.equal(snapshot.summary.noDataChecks, 2);
    assert.ok(snapshot.summary.sloCoverage < 100);
    assert.equal(snapshot.mode, "local-simulation");
  });
});
