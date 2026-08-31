import { type FormEvent, useDeferredValue, useEffect, useMemo, useState } from "react";
import type { PlatformSnapshot, ServiceRequest } from "../types";
import { getPlatform, submitDecision, submitRequest, type RequestDraft } from "./api";
import { EmptyState, Icon, ScoreRing, SectionHeading, StatusBadge } from "./components";

const initialDraft: RequestDraft = {
  serviceName: "inventory-api",
  templateId: "node-http-api",
  ownerTeamId: "team-payments",
  tier: "2",
  region: "ap-southeast-1",
  description: "Inventory availability API for internal commerce workflows.",
  requestedBy: "platform-demo-user"
};

function formatTime(value: string | null): string {
  if (!value) return "Not recorded";
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }).format(new Date(value)) + " UTC";
}

function metric(value: number | null, suffix = ""): string {
  return value === null ? "NoData" : `${value}${suffix}`;
}

export function App() {
  const [snapshot, setSnapshot] = useState<PlatformSnapshot | null>(null);
  const [selectedId, setSelectedId] = useState("svc-checkout-api");
  const [query, setQuery] = useState("");
  const [lifecycle, setLifecycle] = useState("all");
  const [draft, setDraft] = useState<RequestDraft>(initialDraft);
  const [reviewer, setReviewer] = useState("platform-reviewer");
  const [justification, setJustification] = useState("Policy checks reviewed; approve the simulated plan only.");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const deferredQuery = useDeferredValue(query.trim().toLowerCase());

  async function refresh() {
    try {
      setSnapshot(await getPlatform());
      setError("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to load platform data.");
    }
  }

  useEffect(() => { void refresh(); }, []);

  const selected = snapshot?.services.find((service) => service.id === selectedId) ?? snapshot?.services[0];
  const selectedScorecard = snapshot?.scorecards.find((scorecard) => scorecard.serviceId === selected?.id);
  const selectedTeam = snapshot?.teams.find((team) => team.id === selected?.ownerTeamId);
  const latestRequest = snapshot?.requests[0];
  const filteredServices = useMemo(() => snapshot?.services.filter((service) => {
    const matchesQuery = !deferredQuery || [service.name, service.description, service.system, ...service.tags].some((value) => value.toLowerCase().includes(deferredQuery));
    return matchesQuery && (lifecycle === "all" || service.lifecycle === lifecycle);
  }) ?? [], [snapshot, deferredQuery, lifecycle]);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setNotice(""); setError("");
    try {
      const result = await submitRequest(draft);
      await refresh();
      setNotice(result.status === "blocked" ? "Plan generated but blocked by policy. Nothing was executed." : "Plan generated and waiting for human approval. Nothing was executed.");
      document.getElementById("request-result")?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Request failed."); }
    finally { setBusy(false); }
  }

  async function handleDecision(decision: "approved" | "rejected") {
    if (!latestRequest) return;
    setBusy(true); setNotice(""); setError("");
    try {
      const result = await submitDecision(latestRequest.id, decision, reviewer, justification);
      await refresh();
      setNotice(`Plan ${result.status}. Audit record saved; infrastructure execution remained disabled.`);
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Decision failed."); }
    finally { setBusy(false); }
  }

  if (!snapshot && !error) return <div className="loading-screen"><div className="orbit-mark">O</div><p>Loading the platform control room…</p></div>;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#overview"><span className="brand-mark"><i /></span><span><b>Orbit</b><small>Platform portal</small></span></a>
        <nav aria-label="Portal sections">
          <a className="active" href="#overview"><Icon name="grid" />Overview</a>
          <a href="#catalog"><Icon name="catalog" />Service catalog</a>
          <a href="#scorecard"><Icon name="score" />Scorecards</a>
          <a href="#golden-paths"><Icon name="path" />Golden paths</a>
          <a href="#self-service"><Icon name="request" />Self-service</a>
          <a href="#audit"><Icon name="audit" />Audit trail</a>
        </nav>
        <div className="sidebar-safety"><Icon name="shield" /><div><strong>Simulation mode</strong><span>No infrastructure changes</span></div></div>
        <div className="sidebar-footer"><span className="live-dot" />Local fixtures connected</div>
      </aside>

      <main>
        <header className="topbar">
          <div><p>Platform engineering workspace</p><h1>Developer platform control room</h1></div>
          <div className="topbar-actions"><span className="mode-pill"><i /> Read-only evidence</span><a className="button button--secondary" href="/api/export"><Icon name="download" />Export JSON</a></div>
        </header>

        {(error || notice) && <div className={`banner ${error ? "banner--error" : "banner--success"}`} role="status"><span>{error || notice}</span><button type="button" onClick={() => { setError(""); setNotice(""); }}>Dismiss</button></div>}

        {snapshot && <div className="content">
          <section id="overview" className="hero">
            <div className="hero-copy"><p className="eyebrow">Operational context, in one place</p><h2>Ship with confidence.<br/><span>Keep humans in control.</span></h2><p>Orbit brings service ownership, delivery evidence, reliability, security, cost, and safe self-service planning into a portfolio-ready platform engineering portal.</p><div className="hero-actions"><a className="button button--primary" href="#catalog">Explore the catalog</a><a className="text-link" href="#self-service">Preview a golden path →</a></div></div>
            <div className="hero-score"><ScoreRing score={snapshot.summary.platformScore} /><div><strong>Platform readiness</strong><span>Across assessed evidence</span></div><div className="coverage-strip"><div><b>{snapshot.summary.sloCoverage}%</b><span>SLO coverage</span></div><div><b>{snapshot.summary.goldenPathCoverage}%</b><span>Path alignment</span></div></div></div>
          </section>

          <section className="metric-grid" aria-label="Platform summary">
            <article><span className="metric-icon metric-icon--indigo"><Icon name="catalog" /></span><div><b>{snapshot.summary.totalServices}</b><span>Cataloged services</span></div><small>{snapshot.summary.productionServices} in production</small></article>
            <article><span className="metric-icon metric-icon--cyan"><Icon name="score" /></span><div><b>{snapshot.summary.healthyServices}</b><span>Healthy services</span></div><small>{snapshot.summary.attentionServices} need attention</small></article>
            <article><span className="metric-icon metric-icon--coral"><Icon name="shield" /></span><div><b>{snapshot.summary.ownershipCoverage}%</b><span>Ownership coverage</span></div><small>Team + on-call route</small></article>
            <article><span className="metric-icon metric-icon--amber"><Icon name="audit" /></span><div><b>{snapshot.summary.noDataChecks}</b><span>NoData controls</span></div><small>Never counted as passing</small></article>
          </section>

          <section className="panel evidence-panel">
            <SectionHeading eyebrow="Evidence ledger" title="Know what the score knows" detail="Every readiness result traces to a named local evidence source. Partial or missing records fail closed as NoData." />
            <div className="evidence-grid">{snapshot.evidenceSources.map((source) => <article key={source.id}><div><span className={`source-dot source-dot--${source.state}`} /><b>{source.label}</b><StatusBadge status={source.state} /></div><p>{source.note}</p><footer><span>{source.records} records</span><span>{formatTime(source.collectedAt)}</span></footer></article>)}</div>
          </section>

          <section id="catalog" className="panel catalog-panel">
            <SectionHeading eyebrow="Software catalog" title="Services and accountable teams" detail="Search ownership, lifecycle, system, and technology context without opening six different tools." action={<span className="record-count">{filteredServices.length} / {snapshot.services.length} services</span>} />
            <div className="catalog-toolbar"><label className="search-field"><Icon name="search" /><span className="sr-only">Search services</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search services, systems, or tags" /></label><label><span className="sr-only">Filter lifecycle</span><select value={lifecycle} onChange={(event) => setLifecycle(event.target.value)}><option value="all">All lifecycle states</option><option value="production">Production</option><option value="experimental">Experimental</option><option value="deprecated">Deprecated</option></select></label></div>
            <div className="table-wrap"><table><thead><tr><th>Service</th><th>Owner</th><th>Tier</th><th>Lifecycle</th><th>Readiness</th><th>Last deploy</th></tr></thead><tbody>{filteredServices.map((service) => { const scorecard = snapshot.scorecards.find((item) => item.serviceId === service.id); const team = snapshot.teams.find((item) => item.id === service.ownerTeamId); return <tr key={service.id} className={selected?.id === service.id ? "selected-row" : ""}><td><button type="button" className="service-button" onClick={() => { setSelectedId(service.id); document.getElementById("scorecard")?.scrollIntoView({ behavior: "smooth" }); }}><span className="service-glyph">{service.name.slice(0, 2).toUpperCase()}</span><span><b>{service.name}</b><small>{service.language} · {service.framework}</small></span></button></td><td>{team?.name ?? <span className="danger-text">Unassigned</span>}</td><td><span className="tier-pill">T{service.tier}</span></td><td><StatusBadge status={service.lifecycle} /></td><td><div className="table-score"><ScoreRing score={scorecard?.score ?? null} size="small"/><StatusBadge status={scorecard?.health ?? "nodata"}/></div></td><td>{formatTime(service.lastDeployAt)}</td></tr>; })}</tbody></table></div>
            {filteredServices.length === 0 && <EmptyState title="No services match" detail="Try clearing the search or lifecycle filter." />}
          </section>

          {selected && selectedScorecard && <section id="scorecard" className="scorecard-layout">
            <article className="panel service-profile">
              <div className="service-profile-top"><span className="service-glyph service-glyph--large">{selected.name.slice(0, 2).toUpperCase()}</span><div><div className="inline-badges"><span className="tier-pill">Tier {selected.tier}</span><StatusBadge status={selected.lifecycle} /></div><h2>{selected.name}</h2><p>{selected.description}</p></div><ScoreRing score={selectedScorecard.score} /></div>
              <div className="profile-grid"><div><span>Owner</span><b>{selectedTeam?.name ?? "Unassigned"}</b></div><div><span>System</span><b>{selected.system}</b></div><div><span>On-call</span><b>{selected.onCall ?? "NoData"}</b></div><div><span>Repository</span><b>{selected.repository}</b></div></div>
              <div className="service-metrics"><div><span>Availability</span><b>{metric(selected.availabilityActual, "%")}</b><small>{selected.availabilityTarget === null ? "No target" : `${selected.availabilityTarget}% target`}</small></div><div><span>Lead time</span><b>{metric(selected.leadTimeHours, "h")}</b><small>{metric(selected.deploymentFrequencyPerWeek, "/week")}</small></div><div><span>Change failure</span><b>{selected.changeFailureRate === null ? "NoData" : `${Math.round(selected.changeFailureRate * 100)}%`}</b><small>CI {selected.ciStatus}</small></div><div><span>Monthly cost</span><b>{selected.estimatedMonthlyCost === null ? "NoData" : `$${selected.estimatedMonthlyCost}`}</b><small>{selected.monthlyBudget === null ? "No budget" : `$${selected.monthlyBudget} budget`}</small></div></div>
              <div className="dependency-box"><div><p className="eyebrow">Dependency context</p><h3>What this service relies on</h3></div>{selected.dependsOn.length === 0 ? <span className="muted">No service dependencies registered</span> : <div className="dependency-list">{selected.dependsOn.map((id) => { const dependency = snapshot.services.find((service) => service.id === id); return <button type="button" key={id} onClick={() => dependency && setSelectedId(dependency.id)}>{dependency?.name ?? id}<span>→</span></button>; })}</div>}</div>
            </article>
            <article className="panel checks-panel">
              <SectionHeading eyebrow="Readiness scorecard" title="Evidence-aware controls" detail={`${selectedScorecard.passCount} passing · ${selectedScorecard.warningCount} warnings · ${selectedScorecard.failCount} failing · ${selectedScorecard.noDataCount} NoData`} />
              <div className="check-list">{selectedScorecard.checks.map((check) => <details key={check.id} open={check.status === "fail" || check.status === "nodata"}><summary><span className={`check-symbol check-symbol--${check.status}`}>{check.status === "pass" ? "✓" : check.status === "warning" ? "!" : check.status === "fail" ? "×" : "?"}</span><span><b>{check.title}</b><small>{check.domain} · {check.weight}% weight · {check.evidenceSourceId}</small></span><StatusBadge status={check.status} /></summary><div className="check-detail"><strong>{check.summary}</strong><p>{check.detail}</p><p><b>Next:</b> {check.recommendation}</p></div></details>)}</div>
            </article>
          </section>}

          <section id="golden-paths" className="panel">
            <SectionHeading eyebrow="Golden paths" title="Supported starting points, visible guardrails" detail="Templates standardize the repetitive foundation while leaving product decisions with the owning team." />
            <div className="template-grid">{snapshot.templates.map((template, index) => <article key={template.id}><div className={`template-orb template-orb--${index + 1}`}><Icon name={index === 1 ? "audit" : index === 2 ? "grid" : "path"}/></div><span className="template-runtime">{template.runtime}</span><h3>{template.name}</h3><p>{template.description}</p><ul>{template.capabilities.slice(0, 3).map((capability) => <li key={capability}>✓ {capability}</li>)}</ul><footer><span>from <b>${template.estimatedMonthlyCost}/mo</b></span><button type="button" onClick={() => { setDraft((current) => ({ ...current, templateId: template.id, tier: template.defaultTier })); document.getElementById("self-service")?.scrollIntoView({ behavior: "smooth" }); }}>Use this path →</button></footer></article>)}</div>
          </section>

          <section id="self-service" className="request-layout">
            <article className="panel request-form-panel">
              <SectionHeading eyebrow="Safe self-service" title="Generate a plan, not infrastructure" detail="Policy checks run first. A human must approve any valid plan, and approval still performs no execution." />
              <form onSubmit={handleCreate}><div className="field-grid"><label><span>Service name</span><input required minLength={3} value={draft.serviceName} onChange={(event) => setDraft({ ...draft, serviceName: event.target.value })}/></label><label><span>Golden path</span><select value={draft.templateId} onChange={(event) => setDraft({ ...draft, templateId: event.target.value })}>{snapshot.templates.map((template) => <option key={template.id} value={template.id}>{template.name}</option>)}</select></label><label><span>Owning team</span><select value={draft.ownerTeamId} onChange={(event) => setDraft({ ...draft, ownerTeamId: event.target.value })}>{snapshot.teams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}</select></label><label><span>Service tier</span><select value={draft.tier} onChange={(event) => setDraft({ ...draft, tier: event.target.value as RequestDraft["tier"] })}><option value="0">Tier 0 — foundational</option><option value="1">Tier 1 — customer critical</option><option value="2">Tier 2 — business service</option><option value="3">Tier 3 — internal utility</option></select></label><label><span>Simulated region</span><select value={draft.region} onChange={(event) => setDraft({ ...draft, region: event.target.value as RequestDraft["region"] })}><option value="ap-southeast-1">ap-southeast-1</option><option value="us-west-2">us-west-2</option><option value="eu-west-1">eu-west-1</option></select></label><label><span>Requested by</span><input required value={draft.requestedBy} onChange={(event) => setDraft({ ...draft, requestedBy: event.target.value })}/></label></div><label><span>Description</span><textarea required minLength={10} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })}/></label><div className="safety-callout"><Icon name="shield" /><p><b>Execution is disabled.</b> This creates structured policy results, a preview plan, and an audit record only.</p></div><button className="button button--primary button--wide" disabled={busy}>{busy ? "Working…" : "Generate safe plan"}</button></form>
            </article>
            <RequestResult request={latestRequest} reviewer={reviewer} justification={justification} busy={busy} onReviewer={setReviewer} onJustification={setJustification} onDecision={handleDecision}/>
          </section>

          <section id="audit" className="panel audit-panel">
            <SectionHeading eyebrow="Immutable-style local record" title="Audit trail" detail="Evidence loads, evaluations, requests, and decisions are captured with structured metadata." action={<a className="text-link" href="/api/export">Download snapshot →</a>} />
            <div className="timeline">{snapshot.auditTrail.map((event) => <article key={event.id}><span className={`timeline-icon timeline-icon--${event.type}`}><Icon name={event.type === "decision" ? "score" : event.type === "request" ? "request" : event.type === "safety" ? "shield" : "audit"}/></span><div><div><b>{event.message}</b><StatusBadge status={event.type} /></div><p>{event.actor} · {formatTime(event.timestamp)}</p><code>{JSON.stringify(event.metadata)}</code></div></article>)}</div>
          </section>

          <footer className="page-footer"><div><span className="brand-mark brand-mark--small"><i /></span><b>Orbit Platform Portal</b></div><p>Local-first portfolio lab · Synthetic evidence · Human-in-the-loop by design</p><span>Mode: {snapshot.mode}</span></footer>
        </div>}
      </main>
    </div>
  );
}

function RequestResult({ request, reviewer, justification, busy, onReviewer, onJustification, onDecision }: { request: ServiceRequest | undefined; reviewer: string; justification: string; busy: boolean; onReviewer: (value: string) => void; onJustification: (value: string) => void; onDecision: (decision: "approved" | "rejected") => void }) {
  return <article className="panel request-result" id="request-result"><SectionHeading eyebrow="Plan preview" title={request ? request.serviceName : "Awaiting a request"} detail={request ? `Estimated $${request.estimatedMonthlyCost}/month · ${request.region}` : "Complete the form to produce a policy-checked, structured plan."} />{!request ? <EmptyState title="No plan generated yet" detail="The preview, human decision gate, and execution proof will appear here."/> : <><div className="request-status"><StatusBadge status={request.status}/><span>Execution performed: <b>{String(request.executionPerformed)}</b></span></div><div className="policy-list">{request.policies.map((policy) => <div key={policy.id}><span className={`policy-mark policy-mark--${policy.status}`}>{policy.status === "pass" ? "✓" : "×"}</span><p><b>{policy.label}</b><small>{policy.detail}</small></p></div>)}</div><ol className="plan-steps">{request.plan.map((step) => <li key={step.order}><span>{step.order}</span><div><b>{step.title}</b><p>{step.detail}</p><code>{step.executionMode}</code></div></li>)}</ol>{request.status === "pending-approval" && <div className="approval-box"><p className="eyebrow">Human approval required</p><label><span>Reviewer</span><input value={reviewer} onChange={(event) => onReviewer(event.target.value)}/></label><label><span>Decision note</span><textarea value={justification} onChange={(event) => onJustification(event.target.value)}/></label><div><button type="button" className="button button--approve" disabled={busy || reviewer.length < 2 || justification.length < 8} onClick={() => onDecision("approved")}>Approve plan</button><button type="button" className="button button--reject" disabled={busy || reviewer.length < 2 || justification.length < 8} onClick={() => onDecision("rejected")}>Reject</button></div></div>}{request.status === "blocked" && <div className="blocked-callout"><b>Policy blocked</b><p>Fix failing policy checks and create a new request. Blocked plans cannot be approved.</p></div>}{request.decision && <div className="decision-proof"><Icon name="shield"/><div><b>Decision recorded: {request.decision.decision}</b><p>{request.decision.justification}</p><small>{request.decision.reviewer} · execution performed: {String(request.decision.executionPerformed)}</small></div></div>}</>}</article>;
}
