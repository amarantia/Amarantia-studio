import Link from "next/link";
import { requireOwner } from "@/lib/supabase/server";
import { STATUSES, ideaCode } from "@/lib/brand";
import { seedMatiz } from "@/app/actions";

export default async function StudioPage() {
  const { supabase } = await requireOwner();
  const [{ data: ideas }, { data: jobs }, { data: costs }] = await Promise.all([
    supabase.from("ideas").select("id, number, title, raw_text, status, accent_color, created_at").order("number", { ascending: false }),
    supabase.from("jobs").select("id, status"),
    supabase.from("cost_ledger").select("amount_eur"),
  ]);

  const list = ideas ?? [];
  const counts = Object.fromEntries(STATUSES.map(([k]) => [k, list.filter((i) => i.status === k).length]));
  const running = (jobs ?? []).filter((j) => j.status === "queued" || j.status === "running").length;
  const blocked = (jobs ?? []).filter((j) => String(j.status).startsWith("blocked")).length;
  const spent = (costs ?? []).reduce((s, c) => s + Number(c.amount_eur), 0);

  return (
    <main className="mx-auto max-w-6xl px-5 pb-16 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 pt-6">
        <h1 className="display text-5xl sm:text-6xl">Estudio</h1>
        <Link href="/" className="btn-primary">Nueva idea</Link>
      </div>

      <section className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Ideas" value={list.length} />
        <Stat label="Trabajos en curso" value={running} />
        <Stat label="Bloqueados" value={blocked} hint={blocked ? "Revisa Ajustes" : undefined} />
        <Stat label="Coste acumulado" value={`${spent.toFixed(2)} €`} />
      </section>

      <section className="mt-8 flex gap-2 overflow-x-auto pb-2">
        {STATUSES.map(([key, label]) => (
          <div key={key} className="card min-w-[7.5rem] flex-1 px-4 py-3">
            <p className="eyebrow">{label}</p>
            <p className="display mt-1 text-3xl">{counts[key]}</p>
          </div>
        ))}
      </section>

      <section className="mt-10">
        {list.length === 0 ? (
          <div className="card p-8">
            <p className="text-lg">Todavía no hay ideas.</p>
            <form action={async () => { "use server"; await seedMatiz(); }} className="mt-4">
              <button className="btn-ghost">Cargar IDEA 001 — MATIZ</button>
            </form>
          </div>
        ) : (
          <ul className="divide-y divide-line border-y border-line">
            {list.map((idea) => (
              <li key={idea.id}>
                <Link href={`/ideas/${idea.id}`} className="grid grid-cols-[6.5rem_1fr_auto] items-baseline gap-4 py-5 hover:opacity-70">
                  <span className="text-xs tracking-[0.2em]" style={{ color: idea.accent_color ?? undefined }}>{ideaCode(idea.number)}</span>
                  <span className="display truncate text-2xl">{idea.title ?? idea.raw_text?.slice(0, 80) ?? "Sin título"}</span>
                  <span className="tag">{STATUSES.find(([k]) => k === idea.status)?.[1]}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="card px-5 py-4">
      <p className="eyebrow">{label}</p>
      <p className="display mt-2 text-4xl">{value}</p>
      {hint && <p className="mt-1 text-xs text-accent">{hint}</p>}
    </div>
  );
}
