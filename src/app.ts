import express, { type NextFunction, type Request, type Response } from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { services, teams, templates } from "./catalog.js";
import { buildPlatformSnapshot, evaluateService } from "./evaluator.js";
import { createRequest, decideRequest, getRequests } from "./request-store.js";

const moduleDirectory = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(moduleDirectory, "..", "web");

const requestSchema = z.object({
  serviceName: z.string().trim().min(3).max(40),
  templateId: z.string().trim().min(1),
  ownerTeamId: z.string().trim().min(1),
  tier: z.enum(["0", "1", "2", "3"]),
  region: z.enum(["ap-southeast-1", "us-west-2", "eu-west-1"]),
  description: z.string().trim().min(10).max(240),
  requestedBy: z.string().trim().min(2).max(60)
}).strict();

const decisionSchema = z.object({
  decision: z.enum(["approved", "rejected"]),
  reviewer: z.string().trim().min(2).max(60),
  justification: z.string().trim().min(8).max(240)
}).strict();

function jsonLog(entry: Record<string, unknown>): void {
  console.info(JSON.stringify({ timestamp: new Date().toISOString(), ...entry }));
}

export function createApp(): express.Express {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "24kb" }));
  app.use((request: Request, response: Response, next: NextFunction) => {
    const startedAt = performance.now();
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("Referrer-Policy", "no-referrer");
    response.setHeader("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'");
    response.on("finish", () => jsonLog({
      event: "request.completed",
      method: request.method,
      route: request.path,
      statusCode: response.statusCode,
      durationMs: Math.round(performance.now() - startedAt)
    }));
    next();
  });

  app.get("/api/health", (_request: Request, response: Response) => {
    response.json({ status: "ok", mode: "local-simulation", executionEnabled: false, timestamp: new Date().toISOString() });
  });

  app.get("/api/platform", (_request: Request, response: Response) => {
    response.json(buildPlatformSnapshot());
  });

  app.get("/api/catalog", (_request: Request, response: Response) => {
    const snapshot = buildPlatformSnapshot();
    response.json({ generatedAt: snapshot.generatedAt, services: snapshot.services, scorecards: snapshot.scorecards, teams: snapshot.teams });
  });

  app.get("/api/services/:id", (request: Request, response: Response) => {
    const service = services.find((candidate) => candidate.id === request.params.id);
    if (!service) {
      response.status(404).json({ error: "service_not_found", message: "No service matches that catalog id." });
      return;
    }
    response.json({
      service,
      owner: teams.find((team) => team.id === service.ownerTeamId) ?? null,
      dependencies: service.dependsOn.map((id) => services.find((candidate) => candidate.id === id)).filter(Boolean),
      scorecard: evaluateService(service)
    });
  });

  app.get("/api/templates", (_request: Request, response: Response) => {
    response.json({ mode: "simulation-only", templates });
  });

  app.get("/api/requests", (_request: Request, response: Response) => {
    response.json({ executionEnabled: false, requests: getRequests() });
  });

  app.post("/api/requests", (request: Request, response: Response) => {
    const parsed = requestSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: "invalid_request", message: "Request data did not pass validation.", issues: parsed.error.issues });
      return;
    }
    const created = createRequest(parsed.data);
    response.status(201).json(created);
  });

  app.post("/api/requests/:id/decisions", (request: Request, response: Response, next: NextFunction) => {
    const parsed = decisionSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: "invalid_decision", message: "Decision data did not pass validation.", issues: parsed.error.issues });
      return;
    }
    try {
      const requestId = typeof request.params.id === "string" ? request.params.id : "";
      const decided = decideRequest(requestId, parsed.data);
      if (!decided) {
        response.status(404).json({ error: "request_not_found", message: "No self-service request matches that id." });
        return;
      }
      response.json(decided);
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/export", (_request: Request, response: Response) => {
    response.setHeader("Content-Disposition", "attachment; filename=orbit-platform-snapshot.json");
    response.json(buildPlatformSnapshot());
  });

  app.use("/api", (_request: Request, response: Response) => {
    response.status(404).json({ error: "api_route_not_found", message: "This API route is not available. Provisioning and execution routes are intentionally absent." });
  });

  app.use(express.static(webRoot, { index: false, maxAge: "1h" }));
  app.get("/{*path}", (_request: Request, response: Response) => {
    response.sendFile(path.join(webRoot, "index.html"));
  });

  app.use((error: unknown, _request: Request, response: Response, _next: NextFunction) => {
    const message = error instanceof Error ? error.message : "Unexpected error";
    jsonLog({ event: "request.error", message });
    response.status(409).json({ error: "request_conflict", message });
  });

  return app;
}
