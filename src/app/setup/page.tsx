import { providerStatuses } from "@/lib/providers/registry";

export default function SetupPage() {
  return (
    <main className="mx-auto max-w-3xl px-5 pb-16 pt-10 sm:px-8">
      <p className="eyebrow">Configuración pendiente</p>
      <h1 className="display mt-4 text-5xl">Falta conectar Supabase</h1>
      <p className="mt-6 text-muted">Copia <code>.env.example</code> a <code>.env.local</code>, rellena las claves y aplica <code>supabase/migrations</code>. Sin Supabase no hay acceso privado ni almacenamiento, así que el estudio no arranca.</p>
      <ul className="mt-8 divide-y divide-line border-y border-line text-sm">
        {providerStatuses().map((p) => (
          <li key={p.id} className="flex justify-between py-3">
            <span>{p.label}</span>
            <span className={p.configured ? "" : "text-accent"}>{p.configured ? "Listo" : "Sin credenciales"}</span>
          </li>
        ))}
      </ul>
    </main>
  );
}
