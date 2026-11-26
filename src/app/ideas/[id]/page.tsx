import { notFound } from "next/navigation";
import { requireOwner } from "@/lib/supabase/server";
import { STATUSES, ideaCode } from "@/lib/brand";
import { ProviderBadge } from "@/components/ProviderBadge";

const JOB_LABEL: Record<string, string> = {
  transcribe: "Transcripción",
  analyze_idea: "Análisis de la idea",
  creative_director: "Director creativo",
};
const JOB_STATUS: Record<string, string> = {
  queued: "En cola",
  running: "En curso",
  succeeded: "Hecho",
  failed: "Error",
  cancelled: "Cancelado",
  blocked_missing_credentials: "Bloqueado: faltan credenciales",
  blocked_missing_consent: "Bloqueado: falta tu autorización",
  blocked_budget: "Bloqueado: supera el presupuesto",
};

export default async function IdeaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireOwner();
  const { data: idea } = await supabase.from("ideas").select("*").eq("id", id).maybeSingle();
  if (!idea) notFound();

  const [{ data: assets }, { data: jobs }, { data: card }] = await Promise.all([
    supabase.from("idea_assets").select("id, kind, url, storage_path, mime_type").eq("idea_id", id).order("created_at"),
    supabase.from("jobs").select("id, type, status, last_error, created_at").eq("idea_id", id).order("created_at", { ascending: false }),
    supabase.from("validation_cards").select("*").eq("idea_id", id).maybeSingle(),
  ]);

  const stageIndex = STATUSES.findIndex(([k]) => k === idea.status);
  const analysis = idea.analysis as Record<string, unknown> | null;

  return (
    <main className="mx-auto max-w-5xl px-5 pb-16 sm:px-8">
      <p className="pt-6 text-xs tracking-[0.25em]" style={{ color: idea.accent_color ?? undefined }}>{ideaCode(idea.number)}</p>
      <h1 className="display mt-3 text-4xl sm:text-6xl">{idea.title ?? "Idea sin título"}</h1>

      <ol className="mt-8 flex gap-1 overflow-x-auto text-[0.65rem] uppercase tracking-[0.14em]">
        {STATUSES.map(([k, label], i) => (
          <li key={k} className={`whitespace-nowrap border-t-2 pt-2 pr-3 ${i <= stageIndex ? "border-foreground" : "border-line text-muted"}`}>{label}</li>
        ))}
      </ol>

      <div className="mt-10 grid gap-6 md:grid-cols-[1.4fr_1fr]">
        <section className="card p-6">
          <div className="flex items-center justify-between gap-3">
            <p className="eyebrow">Análisis</p>
            <ProviderBadge id="anthropic" />
          </div>
          {idea.raw_text && <p className="mt-4 whitespace-pre-line leading-relaxed">{idea.raw_text}</p>}
          {analysis?.core_idea ? (
            <dl className="mt-6 grid gap-3 text-sm">{/* se rellena con el análisis real de Claude */}</dl>
          ) : (
            <p className="mt-6 text-sm text-muted">El análisis aparecerá aquí cuando el trabajo termine. No se muestra nada que no haya generado el sistema a partir de tus materiales.</p>
          )}
        </section>

        <aside className="flex flex-col gap-6">
          <section className="card p-6">
            <p className="eyebrow">Materiales</p>
            <ul className="mt-4 flex flex-col gap-2 text-sm">
              {(assets ?? []).map((a) => (
                <li key={a.id} className="flex justify-between gap-3">
                  <span className="truncate">{a.url ?? a.storage_path?.split("/").pop()}</span>
                  <span className="text-muted">{a.kind}</span>
                </li>
              ))}
              {!assets?.length && <li className="text-muted">Sin materiales.</li>}
            </ul>
          </section>

          <section className="card p-6">
            <p className="eyebrow">Trabajos</p>
            <ul className="mt-4 flex flex-col gap-3 text-sm">
              {(jobs ?? []).map((j) => (
                <li key={j.id}>
                  <div className="flex justify-between gap-3">
                    <span>{JOB_LABEL[j.type] ?? j.type}</span>
                    <span className={String(j.status).startsWith("blocked") || j.status === "failed" ? "text-accent" : "text-muted"}>{JOB_STATUS[j.status] ?? j.status}</span>
                  </div>
                  {j.last_error && <p className="mt-1 text-xs text-muted">{j.last_error}</p>}
                </li>
              ))}
              {!jobs?.length && <li className="text-muted">Ninguno todavía.</li>}
            </ul>
          </section>

          {card && (
            <section className="card p-6">
              <p className="eyebrow">Laboratorio de validación</p>
              <dl className="mt-4 flex flex-col gap-3 text-sm">
                {(["problem", "solution", "audience", "hypothesis"] as const).map((k) => card[k] && (
                  <div key={k}>
                    <dt className="text-muted">{{ problem: "Problema", solution: "Solución", audience: "Público", hypothesis: "Hipótesis" }[k]}</dt>
                    <dd>{card[k]}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </aside>
      </div>
    </main>
  );
}
