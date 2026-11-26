import { providerStatuses } from "@/lib/providers/registry";
import { requireOwner } from "@/lib/supabase/server";
import { grantConsent, revokeConsent } from "@/app/actions";

const CONSENTS = [
  { provider: "anthropic", purpose: "analisis_editorial", label: "Claude (Anthropic) puede leer tus textos y transcripciones para analizarlos y escribir guiones." },
  { provider: "openai", purpose: "transcripcion", label: "Whisper (OpenAI) puede recibir tus audios y vídeos para transcribirlos." },
  { provider: "runway", purpose: "generacion_video", label: "Runway puede recibir imágenes de referencia para generar escenas." },
  { provider: "elevenlabs", purpose: "voz", label: "ElevenLabs puede recibir tu voz para narraciones autorizadas." },
];

export default async function SettingsPage() {
  const { supabase } = await requireOwner();
  const { data: consents } = await supabase.from("provider_consents").select("id, provider, purpose, granted_at").is("revoked_at", null);

  return (
    <main className="mx-auto max-w-4xl px-5 pb-16 sm:px-8">
      <h1 className="display pt-6 text-5xl">Ajustes</h1>

      <section className="mt-10">
        <p className="eyebrow">Integraciones</p>
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {providerStatuses().map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div>
                <p className="font-medium">{p.label} <span className="text-xs text-muted">· Fase {p.phase}</span></p>
                <p className="text-sm text-muted">{p.purpose}</p>
              </div>
              {p.configured ? <span className="tag">Conectado</span> : <span className="tag tag-demo">Demo · sin credenciales</span>}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12">
        <p className="eyebrow">Tus materiales y terceros</p>
        <p className="mt-3 max-w-2xl text-sm text-muted">Nada personal sale del sistema hacia un proveedor sin tu autorización. Puedes retirarla cuando quieras.</p>
        <ul className="mt-6 flex flex-col gap-4">
          {CONSENTS.map((c) => {
            const active = consents?.find((x) => x.provider === c.provider && x.purpose === c.purpose);
            return (
              <li key={c.provider} className="card flex flex-wrap items-center justify-between gap-4 p-5">
                <p className="max-w-xl text-sm">{c.label}</p>
                {active ? (
                  <form action={revokeConsent}>
                    <input type="hidden" name="id" value={active.id} />
                    <button className="btn-ghost">Retirar</button>
                  </form>
                ) : (
                  <form action={grantConsent}>
                    <input type="hidden" name="provider" value={c.provider} />
                    <input type="hidden" name="purpose" value={c.purpose} />
                    <button className="btn-ghost">Autorizar</button>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
