# AMARANTA STUDIO

**From idea to reality.** Sistema operativo creativo privado: cuentas una idea desde el móvil y recibes un vídeo listo para publicar.

- Plan técnico, costes, permisos y riesgos: [`docs/PLAN.md`](docs/PLAN.md)
- Esquema de base de datos, RLS, Storage y cola: [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql)
- Variables de entorno: [`.env.example`](.env.example)

## Puesta en marcha

1. Crea un proyecto en Supabase y aplica la migración (SQL Editor o `supabase db push`).
2. En Supabase → Authentication → URL Configuration, añade `NEXT_PUBLIC_SITE_URL/auth/callback` como URL de redirección.
3. Copia `.env.example` a `.env.local` y rellena al menos Supabase y `OWNER_EMAIL`.
4. Arranca la app:

```bash
npm install
npm run dev
```

Las integraciones sin credenciales aparecen marcadas como **Demo · sin credenciales** y sus trabajos quedan bloqueados. Nunca se simula un resultado.

## Estado

Fase 1 en curso. Ver la sección 7 de `docs/PLAN.md`.
