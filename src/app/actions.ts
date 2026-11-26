"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireOwner } from "@/lib/supabase/server";
import { enqueueJob } from "@/lib/jobs";
import { MATIZ_SEED } from "@/lib/seed/matiz";

const IdeaInput = z.object({
  text: z.string().trim().max(20000).optional(),
  url: z.union([z.literal(""), z.url()]).optional(),
});

export async function createIdea(input: { text?: string; url?: string }) {
  const { supabase, user } = await requireOwner();
  if (!user) throw new Error("No autorizado");
  const parsed = IdeaInput.parse(input);

  const { data, error } = await supabase
    .from("ideas")
    .insert({ raw_text: parsed.text || null, source_url: parsed.url || null })
    .select("id, number")
    .single();
  if (error) throw new Error(error.message);

  if (parsed.url) {
    await supabase.from("idea_assets").insert({ idea_id: data.id, kind: "link", url: parsed.url, is_personal: false });
  }
  return { id: data.id as string, number: data.number as number, ownerId: user.id };
}

const AssetInput = z.array(
  z.object({
    storagePath: z.string().min(3),
    mimeType: z.string(),
    sizeBytes: z.number().int().nonnegative(),
  }),
);

function kindFromMime(mime: string) {
  if (mime.startsWith("audio/")) return "audio";
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("image/")) return "image";
  return "document";
}

/** Registra los archivos ya subidos a Storage y encola su procesamiento. */
export async function registerAssets(ideaId: string, assets: z.infer<typeof AssetInput>) {
  const { supabase, user } = await requireOwner();
  if (!user) throw new Error("No autorizado");
  const list = AssetInput.parse(assets);

  for (const a of list) {
    // La ruta debe pertenecer a la usuaria y a esta idea (Storage RLS también lo impone)
    if (!a.storagePath.startsWith(`${user.id}/${ideaId}/`)) throw new Error("Ruta de archivo no válida");
  }

  const rows = list.map((a) => ({
    idea_id: ideaId,
    kind: kindFromMime(a.mimeType),
    storage_path: a.storagePath,
    mime_type: a.mimeType,
    size_bytes: a.sizeBytes,
  }));
  const { data: inserted, error } = rows.length
    ? await supabase.from("idea_assets").insert(rows).select("id, kind")
    : { data: [], error: null };
  if (error) throw new Error(error.message);

  for (const asset of inserted ?? []) {
    if (asset.kind === "audio" || asset.kind === "video") {
      await enqueueJob(supabase, user.id, {
        type: "transcribe",
        ideaId,
        payload: { assetId: asset.id },
        idempotencyKey: `transcribe:${asset.id}`,
      });
    }
  }
  await enqueueJob(supabase, user.id, {
    type: "analyze_idea",
    ideaId,
    payload: { ideaId },
    idempotencyKey: `analyze:${ideaId}:${Date.now()}`,
  });

  revalidatePath("/ideas");
  return { ok: true };
}

export async function seedMatiz() {
  const { supabase, user } = await requireOwner();
  if (!user) throw new Error("No autorizado");

  const { count } = await supabase.from("ideas").select("id", { count: "exact", head: true });
  if ((count ?? 0) > 0) return { skipped: true };

  const { data: idea, error } = await supabase
    .from("ideas")
    .insert({
      title: MATIZ_SEED.title,
      raw_text: MATIZ_SEED.raw_text,
      source_url: MATIZ_SEED.source_url,
      accent_color: MATIZ_SEED.accent_color,
      analysis: { creative_brief: MATIZ_SEED.creative_brief },
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);

  await supabase.from("idea_assets").insert({ idea_id: idea.id, kind: "link", url: MATIZ_SEED.source_url, is_personal: false });
  await supabase.from("validation_cards").insert({ idea_id: idea.id, ...MATIZ_SEED.validation });

  revalidatePath("/ideas");
  return { skipped: false, id: idea.id as string };
}

export async function grantConsent(formData: FormData) {
  const { supabase, user } = await requireOwner();
  if (!user) throw new Error("No autorizado");
  const provider = String(formData.get("provider"));
  const purpose = String(formData.get("purpose"));
  await supabase.from("provider_consents").insert({ provider, purpose });
  // Desbloquea los trabajos que esperaban este consentimiento
  await supabase.from("jobs").update({ status: "queued", last_error: null }).eq("status", "blocked_missing_consent");
  revalidatePath("/ajustes");
}

export async function revokeConsent(formData: FormData) {
  const { supabase, user } = await requireOwner();
  if (!user) throw new Error("No autorizado");
  await supabase.from("provider_consents").update({ revoked_at: new Date().toISOString() }).eq("id", String(formData.get("id")));
  revalidatePath("/ajustes");
}
