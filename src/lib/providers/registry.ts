/**
 * Estado real de cada integración. Si faltan credenciales, la interfaz lo dice
 * y el trabajo queda bloqueado: nunca se simula un resultado.
 */
export type ProviderId =
  | "supabase"
  | "anthropic"
  | "openai_whisper"
  | "runway"
  | "elevenlabs"
  | "instagram"
  | "worker";

export interface ProviderStatus {
  id: ProviderId;
  label: string;
  purpose: string;
  phase: 1 | 2 | 3;
  configured: boolean;
  /** Recibe material personal: exige consentimiento explícito por proveedor. */
  receivesPersonalMaterial: boolean;
}

const has = (...keys: string[]) => keys.every((k) => Boolean(process.env[k]?.trim()));

export function isSupabaseConfigured() {
  return has("NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY");
}

export function providerStatuses(): ProviderStatus[] {
  return [
    { id: "supabase", label: "Supabase", purpose: "Acceso, base de datos y almacenamiento", phase: 1, configured: isSupabaseConfigured() && has("SUPABASE_SERVICE_ROLE_KEY", "OWNER_EMAIL"), receivesPersonalMaterial: true },
    { id: "anthropic", label: "Claude", purpose: "Análisis, dirección creativa y textos", phase: 1, configured: has("ANTHROPIC_API_KEY"), receivesPersonalMaterial: true },
    { id: "openai_whisper", label: "Whisper", purpose: "Transcripción palabra por palabra", phase: 1, configured: has("OPENAI_API_KEY"), receivesPersonalMaterial: true },
    { id: "worker", label: "Worker de medios", purpose: "Remotion, FFmpeg y Playwright", phase: 1, configured: has("WORKER_WEBHOOK_SECRET"), receivesPersonalMaterial: false },
    { id: "runway", label: "Runway", purpose: "Escenas cinematográficas generadas", phase: 2, configured: has("RUNWAY_API_KEY"), receivesPersonalMaterial: true },
    { id: "elevenlabs", label: "ElevenLabs", purpose: "Narración con voz autorizada", phase: 2, configured: has("ELEVENLABS_API_KEY"), receivesPersonalMaterial: true },
    { id: "instagram", label: "Instagram", purpose: "Publicación de Reels tras aprobación", phase: 3, configured: has("INSTAGRAM_APP_ID", "INSTAGRAM_APP_SECRET"), receivesPersonalMaterial: false },
  ];
}
