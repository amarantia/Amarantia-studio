import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { providerStatuses, type ProviderId } from "@/lib/providers/registry";

const JOB_PROVIDER: Record<string, { provider: ProviderId; consent?: { provider: string; purpose: string } }> = {
  transcribe: { provider: "openai_whisper", consent: { provider: "openai", purpose: "transcripcion" } },
  analyze_idea: { provider: "anthropic", consent: { provider: "anthropic", purpose: "analisis_editorial" } },
  creative_director: { provider: "anthropic", consent: { provider: "anthropic", purpose: "analisis_editorial" } },
};

/**
 * Encola un trabajo. Si falta la credencial o el consentimiento, el trabajo
 * se guarda bloqueado y la interfaz lo explica; nunca se simula el resultado.
 */
export async function enqueueJob(
  supabase: SupabaseClient,
  ownerId: string,
  job: { type: string; payload: Record<string, unknown>; ideaId?: string; idempotencyKey?: string },
) {
  let status: string = "queued";
  let lastError: string | null = null;
  const rule = JOB_PROVIDER[job.type];

  if (rule) {
    const configured = providerStatuses().find((p) => p.id === rule.provider)?.configured;
    if (!configured) {
      status = "blocked_missing_credentials";
      lastError = `Falta la credencial de ${rule.provider}.`;
    } else if (rule.consent) {
      const { data } = await supabase
        .from("provider_consents")
        .select("id")
        .eq("provider", rule.consent.provider)
        .eq("purpose", rule.consent.purpose)
        .is("revoked_at", null)
        .maybeSingle();
      if (!data) {
        status = "blocked_missing_consent";
        lastError = `Necesitas autorizar a ${rule.consent.provider} para ${rule.consent.purpose}.`;
      }
    }
  }

  return supabase.from("jobs").upsert(
    {
      owner_id: ownerId,
      type: job.type,
      payload: job.payload,
      idea_id: job.ideaId ?? null,
      idempotency_key: job.idempotencyKey ?? null,
      status,
      last_error: lastError,
    },
    { onConflict: "idempotency_key", ignoreDuplicates: true },
  );
}
