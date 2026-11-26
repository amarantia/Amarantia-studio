import { providerStatuses, type ProviderId } from "@/lib/providers/registry";

/** Etiqueta visible cuando una integración está en modo demostración (sin credenciales). */
export function ProviderBadge({ id }: { id: ProviderId }) {
  const p = providerStatuses().find((s) => s.id === id);
  if (!p || p.configured) return null;
  return <span className="tag tag-demo">Demo · sin credenciales de {p.label}</span>;
}
