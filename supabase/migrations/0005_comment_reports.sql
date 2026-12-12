-- 0005_comment_reports.sql
-- بند ٤٧ (جزء «بلّغ»): زر تبليغ عن التعليقات المنشورة + صندوق للمدير.
-- إضافي بالكامل: جدول جديد لوحده. مفيش أي تعديل أو حذف على أي جدول موجود،
-- ومفيش أي لمس لبيانات المستخدمين الحالية.
-- الحد من تكرار التعليقات (٣ كل ١٠ دقايق) موجود أصلاً في comments_guard() من 0003.

create table if not exists public.comment_reports (
  id uuid primary key default gen_random_uuid(),
  comment_id uuid not null references public.comments(id) on delete cascade,
  user_id uuid not null,
  reason text not null default 'inappropriate',
  created_at timestamptz not null default now(),
  handled boolean not null default false,
  constraint comment_reports_comment_user_key unique (comment_id, user_id)
);

create index if not exists comment_reports_open_idx
  on public.comment_reports (handled, created_at desc);

alter table public.comment_reports enable row level security;

-- المستخدم بيسجل بلاغ واحد بس عن كل تعليق، وباسمه هو
drop policy if exists "insert own report" on public.comment_reports;
create policy "insert own report" on public.comment_reports
  as permissive for insert to authenticated
  with check (user_id = auth.uid());

-- البلاغات بتتقرا وتتظبط من المدير بس
drop policy if exists "admin read reports" on public.comment_reports;
create policy "admin read reports" on public.comment_reports
  as permissive for select to public
  using (is_admin());

drop policy if exists "admin write reports" on public.comment_reports;
create policy "admin write reports" on public.comment_reports
  as permissive for all to public
  using (is_admin()) with check (is_admin());

grant select, insert on public.comment_reports to authenticated;
grant select, insert, update, delete on public.comment_reports to service_role;
