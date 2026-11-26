-- ════════════════════════════════════════════════════════════
-- AMARANTA STUDIO — esquema inicial
-- Privado, un único propietario por fila (owner_id = auth.uid()).
-- ════════════════════════════════════════════════════════════

create extension if not exists pgcrypto;

-- ── Tipos ───────────────────────────────────────────────────

create type idea_status as enum (
  'idea', 'concepto', 'storyboard', 'produccion', 'edicion',
  'aprobacion', 'programado', 'publicado', 'aprendizaje'
);

create type asset_kind as enum ('audio', 'video', 'image', 'document', 'link');
create type asset_origin as enum ('own', 'licensed', 'generated', 'capture');
create type concept_type as enum ('the_idea', 'the_creation', 'what_if', 'combined');
create type production_tier as enum ('express', 'cinematic', 'wow');
create type job_status as enum (
  'queued', 'running', 'succeeded', 'failed', 'cancelled',
  'blocked_missing_credentials', 'blocked_missing_consent', 'blocked_budget'
);
create type publication_status as enum (
  'draft', 'awaiting_approval', 'approved', 'scheduled',
  'container_created', 'publishing', 'published', 'failed', 'cancelled'
);
create type signal_kind as enum ('popularity', 'declared_interest', 'purchase_intent', 'objection', 'question', 'other');
create type validation_status as enum ('sin_validar', 'explorando', 'senales_debiles', 'senales_fuertes', 'validada', 'descartada');

-- ── Utilidades ──────────────────────────────────────────────

create or replace function set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ── Brand DNA ───────────────────────────────────────────────

create table brand_dna (
  owner_id uuid primary key references auth.users (id) on delete cascade,
  config jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- ── Ideas ───────────────────────────────────────────────────

create table ideas (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  number integer not null,
  title text,
  status idea_status not null default 'idea',
  raw_text text,
  source_url text,
  -- Análisis automático: core_idea, problem, real_story, solution, audience,
  -- hook, emotion, validation_question, recommended_format
  analysis jsonb,
  accent_color text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, number)
);

create index ideas_owner_status on ideas (owner_id, status);

-- Numeración automática: IDEA 001, 002, 003…
create or replace function assign_idea_number() returns trigger
language plpgsql as $$
begin
  if new.number is null then
    perform pg_advisory_xact_lock(hashtext('ideas:' || new.owner_id::text));
    select coalesce(max(number), 0) + 1 into new.number
    from ideas where owner_id = new.owner_id;
  end if;
  return new;
end $$;

create trigger ideas_number before insert on ideas
  for each row execute function assign_idea_number();
create trigger ideas_updated before update on ideas
  for each row execute function set_updated_at();

-- ── Materiales ──────────────────────────────────────────────

create table idea_assets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  idea_id uuid not null references ideas (id) on delete cascade,
  kind asset_kind not null,
  origin asset_origin not null default 'own',
  storage_path text,          -- bucket "materials"
  url text,                   -- para kind = 'link'
  mime_type text,
  size_bytes bigint,
  duration_s numeric,
  license_note text,          -- derechos: obligatorio si origin = 'licensed'
  is_personal boolean not null default true,
  created_at timestamptz not null default now(),
  check (storage_path is not null or url is not null)
);

create index idea_assets_idea on idea_assets (idea_id);

create table transcripts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  asset_id uuid not null references idea_assets (id) on delete cascade,
  provider text not null,
  language text,
  text text not null,
  words jsonb not null default '[]'::jsonb,  -- [{word, start, end}]
  silences jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- ── Director creativo ───────────────────────────────────────

create table concepts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  idea_id uuid not null references ideas (id) on delete cascade,
  type concept_type not null,
  title text not null,
  hook text,
  script text,
  storyboard jsonb not null default '[]'::jsonb,
  shots jsonb not null default '[]'::jsonb,
  duration_s integer,
  resources jsonb not null default '[]'::jsonb,
  art_direction text,
  sound_design text,
  final_question text,
  cost_estimate_eur numeric(10, 2),
  selected boolean not null default false,
  derived_from uuid[] not null default '{}',  -- combinación de varios conceptos
  created_at timestamptz not null default now()
);

create index concepts_idea on concepts (idea_id);

-- ── Producción ──────────────────────────────────────────────

create table productions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  idea_id uuid not null references ideas (id) on delete cascade,
  concept_id uuid references concepts (id) on delete set null,
  tier production_tier not null default 'express',
  version integer not null default 1,
  parent_id uuid references productions (id) on delete set null,
  budget_cap_eur numeric(10, 2) not null default 10,
  estimated_cost_eur numeric(10, 2),
  actual_cost_eur numeric(10, 2) not null default 0,
  -- Timeline de Remotion: escenas, clips, textos, subtítulos, música
  composition jsonb not null default '{}'::jsonb,
  edit_instructions jsonb not null default '[]'::jsonb,  -- historial de instrucciones naturales
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger productions_updated before update on productions
  for each row execute function set_updated_at();

create table renders (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  production_id uuid not null references productions (id) on delete cascade,
  storage_path text,          -- bucket "renders"
  width integer default 1080,
  height integer default 1920,
  fps integer default 30,
  duration_s numeric,
  codec text default 'h264',
  audio_codec text default 'aac',
  covers jsonb not null default '[]'::jsonb,  -- [{storage_path, label}]
  selected_cover integer default 0,
  rights_cleared boolean not null default false,
  created_at timestamptz not null default now()
);

create table editorial_packs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  production_id uuid not null references productions (id) on delete cascade,
  caption text,
  alt_hook text,
  hashtags text[] not null default '{}',
  comment_question text,
  story_text text,
  tiktok text,
  youtube_shorts text,
  linkedin text,
  created_at timestamptz not null default now()
);

-- ── Cola de trabajos ────────────────────────────────────────

create table jobs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  type text not null,               -- transcribe, analyze_idea, creative_director, render_express…
  payload jsonb not null default '{}'::jsonb,
  result jsonb,
  status job_status not null default 'queued',
  attempts integer not null default 0,
  max_attempts integer not null default 3,
  run_after timestamptz not null default now(),
  locked_at timestamptz,
  locked_by text,
  last_error text,
  idempotency_key text unique,
  estimated_cost_eur numeric(10, 2),
  idea_id uuid references ideas (id) on delete cascade,
  production_id uuid references productions (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index jobs_ready on jobs (status, run_after) where status = 'queued';
create trigger jobs_updated before update on jobs
  for each row execute function set_updated_at();

-- Reclama el siguiente trabajo disponible. Recupera los trabajos de workers caídos.
-- Solo el service role (worker) puede ejecutarla.
create or replace function claim_job(p_worker text, p_types text[] default null, p_stale interval default '15 minutes')
returns setof jobs
language plpgsql security definer set search_path = public as $$
begin
  -- Recuperación: trabajos bloqueados por un worker que dejó de responder
  update jobs set status = 'queued', locked_at = null, locked_by = null,
         last_error = coalesce(last_error, '') || ' [recuperado tras caída del worker]'
  where status = 'running' and locked_at < now() - p_stale and attempts < max_attempts;

  return query
  update jobs j set status = 'running', locked_at = now(), locked_by = p_worker, attempts = j.attempts + 1
  where j.id = (
    select id from jobs
    where status = 'queued' and run_after <= now()
      and (p_types is null or type = any (p_types))
    order by run_after
    for update skip locked
    limit 1
  )
  returning j.*;
end $$;

revoke all on function claim_job(text, text[], interval) from public, anon, authenticated;

-- Fallo con reintento y backoff exponencial
create or replace function fail_job(p_id uuid, p_error text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  update jobs set
    status = case when attempts >= max_attempts then 'failed'::job_status else 'queued'::job_status end,
    run_after = now() + (interval '30 seconds' * power(2, attempts)),
    locked_at = null, locked_by = null, last_error = p_error
  where id = p_id;
end $$;

revoke all on function fail_job(uuid, text) from public, anon, authenticated;

-- ── Costes ──────────────────────────────────────────────────

create table cost_ledger (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  job_id uuid references jobs (id) on delete set null,
  production_id uuid references productions (id) on delete set null,
  provider text not null,
  units numeric not null,
  unit text not null,               -- seconds, minutes, tokens, characters
  amount_eur numeric(10, 4) not null,
  is_estimate boolean not null default false,
  created_at timestamptz not null default now()
);

-- ── Consentimientos ─────────────────────────────────────────

-- Autorización para enviar material personal a un proveedor concreto
create table provider_consents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  provider text not null,           -- openai, anthropic, runway, elevenlabs…
  purpose text not null,            -- transcripción, generación de vídeo, voz…
  granted_at timestamptz not null default now(),
  revoked_at timestamptz
);

create unique index provider_consents_active on provider_consents (owner_id, provider, purpose) where revoked_at is null;

create table voice_consents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  speaker_name text not null,
  statement text not null,          -- texto de consentimiento aceptado
  sample_asset_id uuid references idea_assets (id) on delete set null,
  provider text not null default 'elevenlabs',
  provider_voice_id text,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz
);

-- ── Instagram ───────────────────────────────────────────────

create table instagram_accounts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  ig_user_id text not null,
  username text not null,
  token_secret_id uuid,             -- referencia a vault.secrets; el token nunca está aquí
  token_expires_at timestamptz,
  scopes text[] not null default '{}',
  connected_at timestamptz not null default now(),
  unique (owner_id, ig_user_id)
);

create table publications (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  idea_id uuid not null references ideas (id) on delete cascade,
  render_id uuid not null references renders (id) on delete restrict,
  account_id uuid references instagram_accounts (id) on delete set null,
  platform text not null default 'instagram',
  caption text,
  hashtags text[] not null default '{}',
  scheduled_at timestamptz,
  status publication_status not null default 'draft',
  approved_at timestamptz,          -- aprobación expresa: sin esto no se publica
  container_id text,
  media_id text,
  permalink text,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (render_id, platform)      -- prevención de duplicados
);

create trigger publications_updated before update on publications
  for each row execute function set_updated_at();

-- ── Laboratorio de validación ───────────────────────────────

create table validation_cards (
  idea_id uuid primary key references ideas (id) on delete cascade,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  problem text,
  solution text,
  audience text,
  hypothesis text,
  purchase_intent text,
  objections jsonb not null default '[]'::jsonb,
  prospects jsonb not null default '[]'::jsonb,
  learnings text,
  next_experiments jsonb not null default '[]'::jsonb,
  status validation_status not null default 'sin_validar',
  updated_at timestamptz not null default now()
);

create trigger validation_cards_updated before update on validation_cards
  for each row execute function set_updated_at();

create table feedback_signals (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  idea_id uuid not null references ideas (id) on delete cascade,
  publication_id uuid references publications (id) on delete set null,
  source text not null,             -- ig_comment, dm, manual
  external_id text,
  author_handle text,
  body text not null,
  kind signal_kind,                 -- popularidad ≠ interés declarado ≠ intención de compra
  created_at timestamptz not null default now(),
  unique (source, external_id)
);

create table metrics_snapshots (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  publication_id uuid not null references publications (id) on delete cascade,
  captured_at timestamptz not null default now(),
  metrics jsonb not null
);

-- ── Registro de errores y auditoría ─────────────────────────

create table audit_events (
  id bigint generated always as identity primary key,
  owner_id uuid references auth.users (id) on delete cascade,
  level text not null default 'info',  -- info, warn, error
  event text not null,
  detail jsonb,
  created_at timestamptz not null default now()
);

-- ════════════════════════════════════════════════════════════
-- RLS: cada fila pertenece a su propietaria
-- ════════════════════════════════════════════════════════════

do $$
declare t text;
begin
  foreach t in array array[
    'brand_dna', 'ideas', 'idea_assets', 'transcripts', 'concepts', 'productions',
    'renders', 'editorial_packs', 'jobs', 'cost_ledger', 'provider_consents',
    'voice_consents', 'instagram_accounts', 'publications', 'validation_cards',
    'feedback_signals', 'metrics_snapshots', 'audit_events'
  ] loop
    execute format('alter table %I enable row level security', t);
    execute format(
      'create policy owner_all on %I for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid())', t);
  end loop;
end $$;

-- La propietaria puede leer sus trabajos y cancelarlos, pero el estado lo controla el worker.
-- (La política genérica ya cubre lectura e inserción; la publicación real solo la hace el worker.)

-- ════════════════════════════════════════════════════════════
-- Storage privado
-- Ruta obligatoria: {auth.uid()}/{idea_id}/{archivo}
-- ════════════════════════════════════════════════════════════

insert into storage.buckets (id, name, public, file_size_limit)
values
  ('materials', 'materials', false, 2147483648),  -- 2 GB: vídeos del móvil
  ('renders', 'renders', false, 1073741824),
  ('covers', 'covers', false, 20971520)
on conflict (id) do nothing;

create policy "owner read" on storage.objects for select to authenticated
  using (bucket_id in ('materials', 'renders', 'covers') and (storage.foldername(name))[1] = auth.uid()::text);
create policy "owner insert" on storage.objects for insert to authenticated
  with check (bucket_id in ('materials', 'renders', 'covers') and (storage.foldername(name))[1] = auth.uid()::text);
create policy "owner update" on storage.objects for update to authenticated
  using (bucket_id in ('materials', 'renders', 'covers') and (storage.foldername(name))[1] = auth.uid()::text);
create policy "owner delete" on storage.objects for delete to authenticated
  using (bucket_id in ('materials', 'renders', 'covers') and (storage.foldername(name))[1] = auth.uid()::text);
