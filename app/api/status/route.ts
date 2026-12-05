import snapshot from "@/data/radar.json";
import { z } from "zod";

const workflowRuns = z.object({
  workflow_runs: z.array(z.object({
    id: z.number().int().positive(),
    status: z.string(),
    conclusion: z.string().nullable(),
    updated_at: z.iso.datetime(),
  })),
});
const actions = "https://github.com/colbster255/re-model-radar/actions";
const responseOptions = { headers: { "Cache-Control": "no-store" } };

export async function GET() {
  try {
    const r = await fetch(
      "https://api.github.com/repos/colbster255/re-model-radar/actions/workflows/refresh.yml/runs?per_page=5",
      {
        headers: { Accept: "application/vnd.github+json" },
        next: { revalidate: 60 },
        signal: AbortSignal.timeout(5000),
      },
    );
    if (!r.ok) throw Error("Workflow status unavailable");
    const { workflow_runs } = workflowRuns.parse(await r.json());
    const run = workflow_runs.find(
      (r) => r.status === "completed" && r.conclusion === "success",
    );
    return Response.json({
      snapshotAt: snapshot.refreshedAt,
      serverTime: new Date().toISOString(),
      lastSuccessfulCheck: run?.updated_at ?? null,
      workflowUrl: run ? `${actions}/runs/${run.id}` : actions,
      latestConclusion: workflow_runs[0]?.conclusion ?? null,
    }, responseOptions);
  } catch {
    return Response.json({
      snapshotAt: snapshot.refreshedAt,
      serverTime: new Date().toISOString(),
      lastSuccessfulCheck: null,
      latestConclusion: null,
      workflowUrl: actions,
    }, responseOptions);
  }
}
