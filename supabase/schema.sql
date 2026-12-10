-- Schema del database (Supabase / Postgres). Da eseguire nell'SQL editor di Supabase.

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  nome text,
  email text unique,
  ruolo text not null default 'docente' check (ruolo in ('docente', 'admin')),
  classi text[] not null default '{}'
);

create table sources (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('pdf', 'docx', 'image', 'email')),
  numero_circolare int,
  oggetto text,
  data_emissione date,
  file_path text,            -- percorso in Supabase Storage
  testo_estratto text,
  caricato_da uuid not null references profiles(id),
  creato_il timestamptz not null default now()
);

create table events (
  id uuid primary key default gen_random_uuid(),
  source_id uuid references sources(id) on delete set null,
  titolo text not null,
  tipo text not null default 'altro',
  inizio timestamptz not null,
  fine timestamptz,
  tutto_il_giorno boolean not null default false,
  luogo text,
  classi text[] not null default '{}',
  affidabilita real,
  pubblico boolean not null default false,
  creato_da uuid not null references profiles(id)
);

create table gmail_tokens (
  user_id uuid primary key references profiles(id) on delete cascade,
  refresh_token text not null,  -- cifrato, letto solo dalla funzione serverless
  etichetta_filtro text
);

-- Row Level Security: ogni docente vede i propri eventi e quelli pubblici
alter table profiles enable row level security;
alter table sources enable row level security;
alter table events enable row level security;
alter table gmail_tokens enable row level security;

create policy "profilo proprio" on profiles for all using (auth.uid() = id);
create policy "sorgenti proprie" on sources for all using (auth.uid() = caricato_da);
create policy "leggi eventi propri o pubblici" on events for select using (pubblico or auth.uid() = creato_da);
create policy "modifica eventi propri" on events for all using (auth.uid() = creato_da);
-- gmail_tokens: nessuna policy, accessibile solo con la service key lato server
