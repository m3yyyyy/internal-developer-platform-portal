import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { createRequest, decideRequest, getAuditTrail, resetStoreForTests } from "../src/request-store.js";

describe("safe self-service request store", () => {
  beforeEach(() => resetStoreForTests());

  it("creates an approval-gated simulation plan", () => {
    const request = createRequest({
      serviceName: "inventory-api", templateId: "node-http-api", ownerTeamId: "team-payments", tier: "2",
      region: "ap-southeast-1", description: "Inventory availability for commerce flows.", requestedBy: "demo-user"
    });
    assert.equal(request.status, "pending-approval");
    assert.equal(request.executionPerformed, false);
    assert.ok(request.plan.every((step) => step.executionMode === "simulation-only"));
    assert.ok(request.policies.every((policy) => policy.status === "pass"));
  });

  it("blocks unauthorized Tier 0 ownership before approval", () => {
    const request = createRequest({
      serviceName: "critical-api", templateId: "node-http-api", ownerTeamId: "team-payments", tier: "0",
      region: "ap-southeast-1", description: "A critical service request for policy testing.", requestedBy: "demo-user"
    });
    assert.equal(request.status, "blocked");
    assert.equal(request.policies.find((policy) => policy.id === "tier-zero-owner")?.status, "fail");
    assert.throws(() => decideRequest(request.id, { decision: "approved", reviewer: "reviewer", justification: "Should remain blocked." }));
  });

  it("records a decision while proving execution remained disabled", () => {
    const request = createRequest({
      serviceName: "orders-worker", templateId: "python-event-worker", ownerTeamId: "team-data", tier: "2",
      region: "eu-west-1", description: "Processes order events for analytics consumers.", requestedBy: "demo-user"
    });
    const decided = decideRequest(request.id, { decision: "approved", reviewer: "platform-reviewer", justification: "Policies and plan reviewed." });
    assert.equal(decided?.status, "approved");
    assert.equal(decided?.decision?.executionPerformed, false);
    assert.match(getAuditTrail()[0]?.message ?? "", /no infrastructure action/i);
  });
});
