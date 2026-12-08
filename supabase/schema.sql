-- Jalankan sekali di Supabase > SQL Editor
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  username text not null, email text not null, name text not null, phone text default '',
  role text not null default 'warga' check (role in ('warga','teknisi','sopir','admin')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.app_state (
  id int primary key check (id = 1),
  rev int not null, data jsonb not null,
  updated_at timestamptz not null default now()
);

create function public.my_role() returns text language sql stable security definer set search_path = public as
$$ select role from profiles where id = auth.uid() and active $$;

-- Profil otomatis saat daftar; role SELALU warga
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, username, email, name, phone) values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email,'@',1)),
    new.email,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email,'@',1)),
    coalesce(new.raw_user_meta_data->>'phone',''));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

alter table profiles enable row level security;
alter table app_state enable row level security;
create policy "lihat profil" on profiles for select to authenticated
  using (id = auth.uid() or my_role() in ('admin','teknisi'));
create policy "admin ubah profil" on profiles for update to authenticated
  using (my_role() = 'admin') with check (my_role() = 'admin');
revoke insert, update, delete on profiles from anon, authenticated;
grant update (role, active) on profiles to authenticated;
create policy "baca state" on app_state for select to authenticated using (my_role() is not null);
revoke insert, update, delete on app_state from anon, authenticated;

-- Simpan dengan optimistic lock (cegah saling timpa)
create function public.save_state(p_base int, p_data jsonb) returns boolean language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if my_role() is null then raise exception 'Tidak diizinkan'; end if;
  if p_base = 0 then
    insert into app_state (id, rev, data) values (1, 1, p_data) on conflict do nothing;
  else
    update app_state set rev = p_base + 1, data = p_data, updated_at = now() where id = 1 and rev = p_base;
  end if;
  get diagnostics n = row_count;
  return n = 1;
end $$;
revoke execute on function public.save_state(int, jsonb) from public, anon;
grant execute on function public.save_state(int, jsonb) to authenticated;

alter publication supabase_realtime add table public.app_state;
