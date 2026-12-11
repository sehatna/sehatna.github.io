-- 0004_contact_messages.sql
-- صندوق رسايل صفحة «تواصل معنا».
-- الإدخال مسموح لأي زائر (anon) وأي مستخدم مسجل، والقراءة والتعديل والحذف للمدير بس.
-- الحد من السبام على مستوى العميل: 3 رسايل لكل جلسة (js/contact.js).

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  contact text not null check (char_length(btrim(contact)) between 3 and 200),
  message text not null check (char_length(btrim(message)) between 3 and 4000),
  user_id uuid default auth.uid(),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists contact_messages_created_idx on public.contact_messages (created_at desc);
create index if not exists contact_messages_unread_idx on public.contact_messages (is_read) where is_read = false;

alter table public.contact_messages enable row level security;

drop policy if exists "contact send" on public.contact_messages;
create policy "contact send" on public.contact_messages
  for insert to anon, authenticated with check (is_read = false);

drop policy if exists "contact admin read" on public.contact_messages;
create policy "contact admin read" on public.contact_messages
  for select to authenticated using (is_admin());

drop policy if exists "contact admin update" on public.contact_messages;
create policy "contact admin update" on public.contact_messages
  for update to authenticated using (is_admin()) with check (is_admin());

drop policy if exists "contact admin delete" on public.contact_messages;
create policy "contact admin delete" on public.contact_messages
  for delete to authenticated using (is_admin());

grant insert on public.contact_messages to anon, authenticated;
grant select, update, delete on public.contact_messages to authenticated;
