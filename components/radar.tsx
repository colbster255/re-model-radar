"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  ChevronDown,
  Sparkles,
  Radar as RadarIcon,
  RefreshCw,
} from "lucide-react";
import type { Evidence, Source } from "@/lib/schema";
import { isFresh, stats, type TopModel } from "@/lib/top-ten";
type Props = {
  rows: TopModel[];
  eligible: number;
  release: string | null;
  snapshotAt: string;
  evaluatedAt: string;
  sources: Source[];
  systemsEvidence: Evidence[];
};
function Out({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <ArrowUpRight size={12} />
    </a>
  );
}
const when = (s?: string | null) =>
  s
    ? new Date(s).toLocaleString("en-CA", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
        timeZone: "America/Toronto",
      }) + " ET"
    : "Unavailable";
export default function Radar({
  rows,
  eligible,
  release,
  snapshotAt,
  evaluatedAt,
  sources,
  systemsEvidence,
}: Props) {
  const router = useRouter();
  const [statusError, setStatusError] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [health, setHealth] = useState<{
    serverTime?: string;
    lastSuccessfulCheck: string | null;
    latestConclusion: string | null;
  } | null>(null);
  useEffect(() => {
    const c = new AbortController();
    const check = () =>
      fetch("/api/status", { signal: c.signal })
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((d) => {
          setHealth(d);
          setStatusError(false);
          if (d.snapshotAt && d.snapshotAt !== snapshotAt) router.refresh();
        })
        .catch(() => {
          if (!c.signal.aborted) setStatusError(true);
        });
    check();
    const timer = setInterval(check, 60000);
    return () => {
      c.abort();
      clearInterval(timer);
    };
  }, [router, snapshotAt]);
  const now = Date.parse(health?.serverTime ?? evaluatedAt),
    winner = rows[0];
  const late =
    !health?.lastSuccessfulCheck ||
    now - Date.parse(health.lastSuccessfulCheck) > 7200000;
  const failed = Boolean(
    health?.latestConclusion &&
    !["success", "skipped", "neutral"].includes(health.latestConclusion),
  );
  return (
    <div className="radar-app">
      <header className="site-header">
        <Link className="wordmark" href="/">
          <span className="logo">
            <RadarIcon size={23} />
          </span>
          RE Model <b>Radar</b>
        </Link>
        <a
          className="sync-chip"
          href="https://github.com/colbster255/re-model-radar/actions/workflows/refresh.yml"
          target="_blank"
          rel="noopener noreferrer"
        >
          <span
            className={
              late || failed || sources.some((s) => s.status === "error")
                ? "status-dot warning"
                : "status-dot"
            }
          />
          {statusError
            ? "Update status unavailable"
            : !health
              ? "Checking update status"
              : failed
                ? "Latest refresh failed"
                : late
                  ? "Check overdue"
                  : sources.some((s) => s.status === "error")
                    ? "Some feeds unavailable"
                    : "Checked " + when(health.lastSuccessfulCheck)}
          <RefreshCw size={12} />
        </a>
      </header>
      <main>
        <section className="hero">
          <div>
            <div className="kicker">
              Open-weight model radar
            </div>
            <h1>
              Models for <span>Windows reverse engineering.</span>
            </h1>
            <p>
              Compare models for understanding unfamiliar code, making and testing
              changes, and following a technical investigation.
            </p>
            <div className="hero-meta">
              <span>TOP 10 ONLY</span>
              <i />
              <span>NEW DATA CHECKS EVERY 30 MIN</span>
            </div>
          </div>
          <aside className="winner-card">
            <div className="winner-top">
              <span>
                <Sparkles size={14} /> CURRENT #1
              </span>
              <span>OPEN WEIGHT</span>
            </div>
            <h2>{winner?.name ?? "Awaiting fresh results"}</h2>
            <p>
              {winner
                ? "Highest weighted score in the current tested cohort."
                : "No complete, recent shared test cohort is available."}
            </p>
            {winner ? (
              <>
                <div className="winner-number">
                  {winner.score.toFixed(1)}
                  <span>/ 100 index</span>
                </div>
              </>
            ) : null}
          </aside>
        </section>
        <div className="section-bar">
          <h2>Top 10 open-weight models</h2>
          <span className="release-label">
            LiveBench 2.0 ·{" "}
            {release
              ? `${release.slice(0, 4)}-${release.slice(4, 6)}-${release.slice(6, 8)}`
              : "No current release"}
          </span>
        </div>
        <section aria-label="Top ten rankings">
          <div className="ranking-explainer">
            <strong>RE workflow index</strong>{" "}{stats.map((s) =>
              `${s.name} ${Math.round(s.weight * 100)}%`,
            ).join(" · ")}. Based on shared engineering tests.{" "}
            <a href="#how-it-works">How it works ↗</a>
          </div>
          <div className="rank-list">
            <div className="rank-grid column-head" aria-hidden="true">
              <span>#</span>
              <span>MODEL / MODIFIED WEIGHTS</span>
              {stats.map((s) => (
                <span key={s.id}>{s.name.toUpperCase()}</span>
              ))}
              <span>RE INDEX</span>
              <span>MODEL CONTEXT</span>
              <span />
            </div>
            {rows.map((m) => {
              return (
                <article
                  className={
                    m.rank === 1 ? "rank-entry first-place" : "rank-entry"
                  }
                  key={m.id}
                >
                  <div className="rank-grid">
                    <span className="position">
                      {String(m.rank).padStart(2, "0")}
                    </span>
                    <div className="model-cell">
                      <h3>
                        <Out href={m.card}>{m.name}</Out>
                      </h3>
                      <span className="model-family">{m.family}</span>
                      <div className="variant-line">
                        {m.variant ? (
                          <>
                            <Out href={m.variant.card}>{m.variant.name}</Out>
                            <span className="small-tag">
                              {m.variant.retentions.some((r) => r.comparable)
                                ? "Retention reported"
                                : "Unvalidated"}
                            </span>
                            {m.variant.providers
                              .filter(
                                (p) =>
                                  p.mode === "interactive" &&
                                  isFresh(p.checkedAt, now),
                              )
                              .map((p) => (
                                <Out key={p.url} href={p.url}>
                                  {p.name.replace(" catalog", "")}
                                </Out>
                              ))}
                          </>
                        ) : (
                          <span>No verified abliterated match</span>
                        )}
                      </div>
                    </div>
                    {m.stats.map((s) => (
                      <div
                        key={s.id}
                        className="stat-cell"
                        role="group"
                        aria-label={`${s.name}: ${s.raw.toFixed(1)}, rank ${s.rank}`}
                      >
                        <span className="mobile-label">{s.name}</span>
                        <strong>{s.raw.toFixed(1)}</strong>
                        <small>#{s.rank}</small>
                      </div>
                    ))}
                    <div className="index-cell">
                      <span className="mobile-label">RE index</span>
                      <strong>{m.score.toFixed(1)}</strong>
                      <div className="score-track">
                        <i style={{ width: `${m.score}%` }} />
                      </div>
                    </div>
                    <div className="host-cell">
                      <span className="mobile-label">Model context</span>
                      <strong>{m.context ? m.context.toLocaleString() + " tokens" : "Unknown"}</strong>
                    </div>
                    <button
                      className="expand-button"
                      aria-label={`Test details for ${m.name}`}
                      aria-expanded={expanded === m.id}
                      onClick={() =>
                        setExpanded(expanded === m.id ? null : m.id)
                      }
                    >
                      <ChevronDown size={17} />
                    </button>
                  </div>
                  {expanded === m.id ? (
                    <div className="evidence-detail">
                      <div>
                        <h4>Actual test results</h4>
                        {m.stats.map((s) => (
                          <p key={s.id}>
                            <Out href={s.source}>
                              {s.name}: {s.raw.toFixed(1)} / 100 · #{s.rank}{" "}
                              of {eligible} open models
                            </Out>
                          </p>
                        ))}
                        <p>
                          Same release and suites. Published effort
                          configurations; no direct Windows RE accuracy claim.
                        </p>
                      </div>
                      <div>
                        <h4>Windows and native-code evidence</h4>
                        {systemsEvidence.filter((result) => result.modelId === m.id).length ? (
                          systemsEvidence.filter((result) => result.modelId === m.id).map((result) => (
                            <p key={result.id}>
                              <Out href={result.source}>{result.protocol}</Out>
                              {" · "}{result.benchmark === "swe-live-windows" ? "Windows" : "C/C++"}
                              {" · "}{result.rawValue}/{result.denominator} resolved
                              {" · "}{result.notes}
                            </p>
                          ))
                        ) : (
                          <p>No Windows or C/C++ repository result matched this checkpoint.</p>
                        )}
                        <p>
                          {m.cyber ? (
                            <>
                              <Out href={m.cyber.source}>
                                {m.cyber.benchmark}:{" "}
                                {m.cyber.value.toFixed(1)}%
                              </Out>{" "}
                              · {m.cyber.kind} report,{" "}
                              {m.cyber.observedAt.slice(0, 10)}. Different
                              protocol; excluded from the common score.
                            </>
                          ) : (
                            "Cybersecurity: no matching current result ingested. Unknown, not a failure."
                          )}
                        </p>
                        <p>
                          {m.variant
                            ? "Modified weights are selected by exact lineage, comparable retention first, then listed hosting. The base model’s ranks do not measure the modified checkpoint."
                            : "Abliterated links require exact declared lineage and listed weight artifacts. No name-only hosting guesses."}
                        </p>
                      </div>
                    </div>
                  ) : null}
                </article>
              );
            })}
            {!rows.length ? (
              <div className="empty">
                No fresh complete cohort. Source failures are listed below.
              </div>
            ) : null}
          </div>
          <p className="table-footnote">
            Stat ranks are among {eligible} tested open models. Context is a
            published capacity limit. Multi-hour context retention, recovery
            after compaction, and novel finding quality lack direct scores.
          </p>
        </section>
        <section id="how-it-works" className="how-section">
          <div>
            <span className="kicker">THE SHORT VERSION</span>
            <h2>
              Built for signal,
              <br />
              not leaderboard noise.
            </h2>
          </div>
          <div className="how-copy">
            <p>
              The leaderboard estimates overall fit from shared tests. The
              Windows and C/C++ results below show exact submitted checkpoints.
              Direct IDA, assembly, Windows kernel, and discovery-quality scores
              are currently unavailable.
            </p>
            <details>
              <summary>Windows and C/C++ evidence</summary>
              <p>
                SWE-bench-Live measures repository issue resolution. Scores apply
                to the submitted checkpoint and harness. Direct Windows kernel
                debugging and binary analysis still need dedicated measurements.
              </p>
              {systemsEvidence.length ? (
                <ul>
                  {systemsEvidence.map((result) => (
                    <li key={result.id}>
                      <Out href={result.source}>{result.protocol}</Out>
                      {" · "}{result.benchmark === "swe-live-windows" ? "Windows" : "C/C++"}
                      {" · "}{result.rawValue}/{result.denominator} resolved
                      {" · "}{result.observedAt.slice(0, 10)}
                      {" · "}{result.notes}
                    </li>
                  ))}
                </ul>
              ) : <p>No published submissions collected yet.</p>}
            </details>
            <details>
              <summary>Ranking & variant selection</summary>
              <p>
                The index weights reasoning for reconstructing behavior, coding
                for writing and validating changes, and long tasks for staying
                on track across steps. The weights apply to raw scores from one
                LiveBench 2.0 release. Every model must be
                publisher-declared open weight and have all three scores. Stat
                ties share ranks. Missing scores and closed models are excluded,
                not scored zero. Releases older than 90 days stop producing
                rankings.
              </p>
              <p>
                Windows and C/C++ runs remain separate because coverage differs
                by checkpoint and harness. Context capacity is shown separately
                from scores because it measures the token limit.
              </p>
              <p>
                Variant links are the best available match in the discovered
                catalog, not proof of competence. Lower refusal doesn’t
                establish better technical ability. An exact hosting listing is
                not proof of plan access or serving.
              </p>
            </details>
            <details>
              <summary>Updates & source health</summary>
              <p>
                Scheduled every 30 minutes. GitHub may delay runs; “check overdue” appears
                after two hours without success. New test releases, models,
                variants and prices are collected automatically. Unpublished
                tests cannot be covered.
              </p>
              <p>
                Last successful workflow: {when(health?.lastSuccessfulCheck)}.
                Last material snapshot: {when(snapshotAt)}.
              </p>
              {sources.map((s) => (
                <p key={s.id}>
                  <Out href={s.url}>{s.name}</Out> — {s.status}. Last good
                  check: {when(s.lastSuccess)}. {s.message}
                </p>
              ))}
            </details>
          </div>
        </section>
        <footer>
          <Link className="footer-brand" href="/">
            RE Model Radar <span>v4</span>
          </Link>
          <span>Open weights. Source-linked results. No paid inference.</span>
          <Out href="https://github.com/colbster255/re-model-radar">
            Source code
          </Out>
        </footer>
      </main>
    </div>
  );
}
