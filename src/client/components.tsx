import type { CheckStatus, EvidenceState, ServiceHealth } from "../types";

export function Icon({ name }: { name: "grid" | "catalog" | "score" | "path" | "request" | "audit" | "shield" | "search" | "download" }) {
  const paths: Record<typeof name, React.ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    catalog: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 5.5v16M8 7h8M8 11h6"/></>,
    score: <><circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16.5 8"/></>,
    path: <><circle cx="5" cy="6" r="2"/><circle cx="19" cy="18" r="2"/><path d="M7 6h4a3 3 0 0 1 3 3v6a3 3 0 0 0 3 3"/></>,
    request: <><path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 14v6h14v-6"/></>,
    audit: <><path d="M4 5h16v16H4zM8 3v4M16 3v4M8 11h8M8 15h5"/></>,
    shield: <><path d="M12 3 4.5 6v5c0 4.8 3 8.2 7.5 10 4.5-1.8 7.5-5.2 7.5-10V6z"/><path d="m9 12 2 2 4-5"/></>,
    search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/></>,
    download: <><path d="M12 3v12M7.5 11.5 12 16l4.5-4.5M5 21h14"/></>
  };
  return <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

export function StatusBadge({ status }: { status: CheckStatus | EvidenceState | ServiceHealth | string }) {
  const readable = status === "nodata" ? "NoData" : status.replaceAll("-", " ");
  return <span className={`badge badge--${status}`}>{readable}</span>;
}

export function ScoreRing({ score, size = "large" }: { score: number | null; size?: "large" | "small" }) {
  const safeScore = score ?? 0;
  return (
    <div className={`score-ring score-ring--${size}`} style={{ "--score": `${safeScore * 3.6}deg` } as React.CSSProperties} aria-label={score === null ? "Score unavailable" : `Score ${score} out of 100`}>
      <div><strong>{score ?? "—"}</strong>{size === "large" && <span>/100</span>}</div>
    </div>
  );
}

export function SectionHeading({ eyebrow, title, detail, action }: { eyebrow: string; title: string; detail: string; action?: React.ReactNode }) {
  return (
    <div className="section-heading">
      <div><p className="eyebrow">{eyebrow}</p><h2>{title}</h2><p>{detail}</p></div>
      {action}
    </div>
  );
}

export function EmptyState({ title, detail }: { title: string; detail: string }) {
  return <div className="empty-state"><span>◎</span><strong>{title}</strong><p>{detail}</p></div>;
}
