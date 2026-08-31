import type { PlatformSnapshot, ServiceRequest } from "../types";

export interface RequestDraft {
  serviceName: string;
  templateId: string;
  ownerTeamId: string;
  tier: "0" | "1" | "2" | "3";
  region: "ap-southeast-1" | "us-west-2" | "eu-west-1";
  description: string;
  requestedBy: string;
}

async function readJson<T>(response: Response): Promise<T> {
  const body = await response.json() as T & { message?: string };
  if (!response.ok) throw new Error(body.message ?? `Request failed with status ${response.status}.`);
  return body;
}

export async function getPlatform(): Promise<PlatformSnapshot> {
  return readJson<PlatformSnapshot>(await fetch("/api/platform"));
}

export async function submitRequest(draft: RequestDraft): Promise<ServiceRequest> {
  return readJson<ServiceRequest>(await fetch("/api/requests", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(draft)
  }));
}

export async function submitDecision(id: string, decision: "approved" | "rejected", reviewer: string, justification: string): Promise<ServiceRequest> {
  return readJson<ServiceRequest>(await fetch(`/api/requests/${encodeURIComponent(id)}/decisions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ decision, reviewer, justification })
  }));
}
