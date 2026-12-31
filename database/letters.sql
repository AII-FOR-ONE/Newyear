create table public.orbit_letters (
 id uuid primary key,
 body text not null check (octet_length(body) between 35 and 4096 and body ~ '^[a-zA-Z0-9_-]+$'),
 posted_at timestamptz not null default now()
);
alter table public.orbit_letters enable row level security;
revoke all on public.orbit_letters from public, anon, authenticated;
grant insert(id,body),select(id,body) on public.orbit_letters to anon;
create policy post_sealed on public.orbit_letters for insert to anon with check (true);
create policy read_by_id on public.orbit_letters for select to anon using (
 id::text = (select current_setting('request.headers',true)::json->>'x-letter-id')
);
comment on table public.orbit_letters is 'Ciphertext only. The 256-bit key stays in the link fragment.';
