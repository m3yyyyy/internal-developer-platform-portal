import assert from "node:assert/strict";
import type { Server } from "node:http";
import { after, before, describe, it } from "node:test";
import { createApp } from "../src/app.js";
import { resetStoreForTests } from "../src/request-store.js";

describe("platform API", () => {
  let server: Server;
  let origin = "";

  before(async () => {
    resetStoreForTests();
    server = createApp().listen(0, "127.0.0.1");
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    origin = `http://127.0.0.1:${address.port}`;
  });

  after(async () => {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  });

  it("exposes local simulation health as structured JSON", async () => {
    const response = await fetch(`${origin}/api/health`);
    const body = await response.json() as { status: string; executionEnabled: boolean };
    assert.equal(response.status, 200);
    assert.equal(body.status, "ok");
    assert.equal(body.executionEnabled, false);
  });

  it("returns catalog and scorecards together", async () => {
    const response = await fetch(`${origin}/api/platform`);
    const body = await response.json() as { services: unknown[]; scorecards: unknown[]; safetyNotice: string };
    assert.equal(body.services.length, 6);
    assert.equal(body.scorecards.length, 6);
    assert.match(body.safetyNotice, /never create repositories/i);
  });

  it("generates and approves a plan without execution", async () => {
    const createdResponse = await fetch(`${origin}/api/requests`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        serviceName: "catalog-search", templateId: "node-http-api", ownerTeamId: "team-experience", tier: "2",
        region: "us-west-2", description: "Search index API for internal catalog consumers.", requestedBy: "api-test"
      })
    });
    const created = await createdResponse.json() as { id: string; status: string; executionPerformed: boolean };
    assert.equal(createdResponse.status, 201);
    assert.equal(created.status, "pending-approval");
    const decisionResponse = await fetch(`${origin}/api/requests/${created.id}/decisions`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision: "approved", reviewer: "test-reviewer", justification: "The simulated plan passes review." })
    });
    const decided = await decisionResponse.json() as { status: string; executionPerformed: boolean; decision: { executionPerformed: boolean } };
    assert.equal(decided.status, "approved");
    assert.equal(decided.executionPerformed, false);
    assert.equal(decided.decision.executionPerformed, false);
  });

  it("does not expose provisioning routes", async () => {
    const response = await fetch(`${origin}/api/provision`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    const body = await response.json() as { error: string };
    assert.equal(response.status, 404);
    assert.equal(body.error, "api_route_not_found");
  });
});
