-- Daggerheart · Fichas e Mesas
-- Rode UMA vez em: Supabase > SQL Editor > New query > cole tudo > Run.
-- Pode rodar de novo sem quebrar nada (é idempotente). Não mexe nas tabelas antigas (estados, encontros).

create extension if not exists pgcrypto;

-- ---------- Tabelas ----------
create table if not exists public.mesas (
  id         uuid primary key default gen_random_uuid(),
  nome       text not null,
  mestre     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  codigo     text not null unique,
  config     jsonb not null default '{}'::jsonb,       -- ex.: {"expansao": {"hf": true}}
  created_at timestamptz not null default now()
);

create table if not exists public.mesa_membros (
  mesa_id   uuid not null references public.mesas (id) on delete cascade,
  user_id   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  apelido   text,
  entrou_em timestamptz not null default now(),
  primary key (mesa_id, user_id)
);

create table if not exists public.personagens (
  id         uuid primary key default gen_random_uuid(),
  dono       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  mesa_id    uuid references public.mesas (id) on delete set null,
  nome       text not null default '',
  data       jsonb not null default '{}'::jsonb,
  rev        bigint not null default 0,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists personagens_dono_idx on public.personagens (dono);
create index if not exists personagens_mesa_idx on public.personagens (mesa_id);

-- ---------- Funções auxiliares (evitam recursão nas políticas) ----------
create or replace function public.eh_mestre(m uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.mesas where id = m and mestre = auth.uid());
$$;

create or replace function public.eh_membro(m uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.mesa_membros where mesa_id = m and user_id = auth.uid())
      or exists (select 1 from public.mesas where id = m and mestre = auth.uid());
$$;

-- Entrar numa mesa pelo código de convite (o jogador não consegue ler a mesa antes de ser membro).
create or replace function public.entrar_na_mesa(cod text, nome_jogador text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare m uuid;
begin
  if auth.uid() is null then raise exception 'precisa estar logado'; end if;
  select id into m from public.mesas where codigo = lower(trim(cod));
  if m is null then raise exception 'codigo invalido'; end if;
  insert into public.mesa_membros (mesa_id, user_id, apelido) values (m, auth.uid(), nome_jogador)
  on conflict (mesa_id, user_id) do update set apelido = coalesce(excluded.apelido, public.mesa_membros.apelido);
  return m;
end; $$;

grant execute on function public.eh_mestre(uuid), public.eh_membro(uuid), public.entrar_na_mesa(text, text) to authenticated;

-- updated_at automático
create or replace function public.toca_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); new.rev = coalesce(old.rev, 0) + 1; return new; end; $$;
drop trigger if exists personagens_touch on public.personagens;
create trigger personagens_touch before update on public.personagens
  for each row execute function public.toca_updated_at();

-- ---------- Segurança por linha ----------
alter table public.mesas enable row level security;
alter table public.mesa_membros enable row level security;
alter table public.personagens enable row level security;

drop policy if exists "mesas: ver" on public.mesas;
create policy "mesas: ver" on public.mesas for select to authenticated using (mestre = auth.uid() or public.eh_membro(id));
drop policy if exists "mesas: criar" on public.mesas;
create policy "mesas: criar" on public.mesas for insert to authenticated with check (mestre = auth.uid());
drop policy if exists "mesas: editar" on public.mesas;
create policy "mesas: editar" on public.mesas for update to authenticated using (mestre = auth.uid()) with check (mestre = auth.uid());
drop policy if exists "mesas: excluir" on public.mesas;
create policy "mesas: excluir" on public.mesas for delete to authenticated using (mestre = auth.uid());

drop policy if exists "membros: ver" on public.mesa_membros;
create policy "membros: ver" on public.mesa_membros for select to authenticated using (public.eh_membro(mesa_id));
drop policy if exists "membros: sair ou remover" on public.mesa_membros;
create policy "membros: sair ou remover" on public.mesa_membros for delete to authenticated
  using (user_id = auth.uid() or public.eh_mestre(mesa_id));
drop policy if exists "membros: editar apelido" on public.mesa_membros;
create policy "membros: editar apelido" on public.mesa_membros for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Personagem: o dono faz tudo; quem está na mesma mesa pode ver; o mestre da mesa pode ver e editar.
drop policy if exists "personagens: ver" on public.personagens;
create policy "personagens: ver" on public.personagens for select to authenticated
  using (dono = auth.uid() or (mesa_id is not null and public.eh_membro(mesa_id)));
drop policy if exists "personagens: criar" on public.personagens;
create policy "personagens: criar" on public.personagens for insert to authenticated
  with check (dono = auth.uid() and (mesa_id is null or public.eh_membro(mesa_id)));
drop policy if exists "personagens: editar" on public.personagens;
create policy "personagens: editar" on public.personagens for update to authenticated
  using (dono = auth.uid() or (mesa_id is not null and public.eh_mestre(mesa_id)))
  with check (dono = auth.uid() or (mesa_id is not null and public.eh_mestre(mesa_id)));
drop policy if exists "personagens: excluir" on public.personagens;
create policy "personagens: excluir" on public.personagens for delete to authenticated using (dono = auth.uid());

-- ---------- Tempo real (o mestre vê as fichas mudarem na hora) ----------
do $$ begin
  alter publication supabase_realtime add table public.personagens;
exception when duplicate_object then null; end $$;
alter table public.personagens replica identity full;
-- mesas no tempo real: o "Reiniciar tokens" e as homebrews do mestre chegam na hora aos jogadores
do $$ begin
  alter publication supabase_realtime add table public.mesas;
exception when duplicate_object then null; end $$;


-- ---------- Dados do mestre (batalhas, adversários criados, notas) ----------
create table if not exists public.mestre_dados (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.mestre_dados enable row level security;
drop policy if exists "mestre: ver" on public.mestre_dados;
create policy "mestre: ver" on public.mestre_dados for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "mestre: criar" on public.mestre_dados;
create policy "mestre: criar" on public.mestre_dados for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "mestre: atualizar" on public.mestre_dados;
create policy "mestre: atualizar" on public.mestre_dados for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);


-- ---------- Passar item entre jogadores ----------
-- A política de edição só deixa o dono ou o mestre mexer numa ficha. Esta função é a única porta
-- para um jogador colocar UM item na ficha de outro jogador da mesma mesa (sem poder alterar mais nada).
--   tipo 'inv' : item do inventário  -> item = {n, q, ref?, k?, nota?}
--   tipo 'res' : arma/armadura guardada -> item = {k: 'weapons'|'armor', id}
create or replace function public.entregar_item(destino uuid, tipo text, item jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare
  d      public.personagens;
  el     jsonb;
  novo   jsonb := '[]'::jsonb;
  achou  boolean := false;
  qtd    int;
  limpo  jsonb;
begin
  if auth.uid() is null then raise exception 'precisa estar logado'; end if;
  select * into d from public.personagens where id = destino for update;
  if d.id is null or d.mesa_id is null or not public.eh_membro(d.mesa_id) then
    raise exception 'destino invalido';
  end if;

  if tipo = 'inv' then
    qtd := greatest(1, least(99, coalesce((item->>'q')::int, 1)));
    limpo := jsonb_strip_nulls(jsonb_build_object(
      'n', left(coalesce(item->>'n', 'Item'), 120), 'q', qtd,
      'ref', left(item->>'ref', 80), 'k', left(item->>'k', 20), 'nota', left(item->>'nota', 300)));
    for el in select value from jsonb_array_elements(coalesce(d.data->'inventario', '[]'::jsonb)) loop
      if not achou and limpo ? 'ref' and el->>'ref' = limpo->>'ref' then
        el := jsonb_set(el, '{q}', to_jsonb(coalesce((el->>'q')::int, 1) + qtd));
        achou := true;
      end if;
      novo := novo || jsonb_build_array(el);
    end loop;
    if not achou then novo := novo || jsonb_build_array(limpo); end if;
    update public.personagens set data = jsonb_set(data, '{inventario}', novo) where id = destino;

  elsif tipo = 'res' then
    if coalesce(item->>'k', '') not in ('weapons', 'armor') or coalesce(item->>'id', '') = '' then raise exception 'item invalido'; end if;
    limpo := jsonb_build_object('k', item->>'k', 'id', left(item->>'id', 80));
    update public.personagens
       set data = jsonb_set(data, '{reserva}', coalesce(data->'reserva', '[]'::jsonb) || jsonb_build_array(limpo))
     where id = destino;
  else
    raise exception 'tipo invalido';
  end if;
end; $$;
grant execute on function public.entregar_item(uuid, text, jsonb) to authenticated;
