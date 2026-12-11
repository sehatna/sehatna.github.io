-- Baseline: RLS الحالي لموقع صحتنا (Project: ivhgwqfjwsttslbocapz)
-- المصدر: pg_class + pg_policies من قاعدة البيانات نفسها بتاريخ 2026-12-11.
-- الغرض: نسخة مرجعية في الريبو نقدر نقارن بيها أي تغيير، ونتأكد من العزل بحقيقة مش بالظن.
-- ملاحظة: كل الجداول الـ20 في schema public مفعّل عليها RLS.

-- تفعيل RLS على كل جداول public
alter table public.achievements enable row level security;
alter table public.ad_units enable row level security;
alter table public.admins enable row level security;
alter table public.ai_rate enable row level security;
alter table public.challenge_progress enable row level security;
alter table public.coach_messages enable row level security;
alter table public.comments enable row level security;
alter table public.content_blocks enable row level security;
alter table public.content_revisions enable row level security;
alter table public.daily_logs enable row level security;
alter table public.fitness_tests enable row level security;
alter table public.meal_logs enable row level security;
alter table public.measurements enable row level security;
alter table public.pending_admins enable row level security;
alter table public.post_revisions enable row level security;
alter table public.posts enable row level security;
alter table public.profiles enable row level security;
alter table public.progress_photos enable row level security;
alter table public.qa_questions enable row level security;
alter table public.site_settings enable row level security;

-- السياسات (52 سياسة) كما هي في قاعدة البيانات
create policy own_delete on public.achievements as permissive for delete to public using ((user_id = auth.uid()));
create policy own_insert on public.achievements as permissive for insert to public with check ((user_id = auth.uid()));
create policy own_select on public.achievements as permissive for select to public using ((user_id = auth.uid()));
create policy own_update on public.achievements as permissive for update to public using ((user_id = auth.uid())) with check ((user_id = auth.uid()));
create policy "admin write" on public.ad_units as permissive for all to public using (is_admin()) with check (is_admin());
create policy "read enabled ads" on public.ad_units as permissive for select to public using (((enabled = true) OR is_admin()));
create policy admins_self_read on public.admins as permissive for select to authenticated using ((user_id = auth.uid()));
create policy own_delete on public.challenge_progress as permissive for delete to public using ((user_id = auth.uid()));
create policy own_insert on public.challenge_progress as permissive for insert to public with check ((user_id = auth.uid()));
create policy own_select on public.challenge_progress as permissive for select to public using ((user_id = auth.uid()));
create policy own_update on public.challenge_progress as permissive for update to public using ((user_id = auth.uid())) with check ((user_id = auth.uid()));
create policy own_delete on public.coach_messages as permissive for delete to public using ((user_id = auth.uid()));
create policy own_insert on public.coach_messages as permissive for insert to public with check ((user_id = auth.uid()));
create policy own_select on public.coach_messages as permissive for select to public using ((user_id = auth.uid()));
create policy own_update on public.coach_messages as permissive for update to public using ((user_id = auth.uid())) with check ((user_id = auth.uid()));
create policy "admin write" on public.comments as permissive for all to public using (is_admin()) with check (is_admin());
create policy "insert own comment" on public.comments as permissive for insert to authenticated with check (((auth.uid() = user_id) AND (status = 'pending'::text)));
create policy "read approved comments" on public.comments as permissive for select to public using (((status = 'approved'::text) OR is_admin()));
create policy "admin write" on public.content_blocks as permissive for all to public using (is_admin()) with check (is_admin());
create policy "read published content" on public.content_blocks as permissive for select to public using (((published = true) OR is_admin()));
create policy "admin write" on public.content_revisions as permissive for all to public using (is_admin()) with check (is_admin());
create policy own_delete on public.daily_logs as permissive for delete to public using ((user_id = auth.uid()));
create policy own_insert on public.daily_logs as permissive for insert to public with check ((user_id = auth.uid()));
create policy own_select on public.daily_logs as permissive for select to public using ((user_id = auth.uid()));
create policy own_update on public.daily_logs as permissive for update to public using ((user_id = auth.uid())) with check ((user_id = auth.uid()));
create policy own_delete on public.fitness_tests as permissive for delete to public using ((user_id = auth.uid()));
create policy own_insert on public.fitness_tests as permissive for insert to public with check ((user_id = auth.uid()));
create policy own_select on public.fitness_tests as permissive for select to public using ((user_id = auth.uid()));
create policy own_update on public.fitness_tests as permissive for update to public using ((user_id = auth.uid())) with check ((user_id = auth.uid()));
create policy own_delete on public.meal_logs as permissive for delete to public using ((user_id = auth.uid()));
create policy own_insert on public.meal_logs as permissive for insert to public with check ((user_id = auth.uid()));
create policy own_select on public.meal_logs as permissive for select to public using ((user_id = auth.uid()));
create policy own_update on public.meal_logs as permissive for update to public using ((user_id = auth.uid())) with check ((user_id = auth.uid()));
create policy own_delete on public.measurements as permissive for delete to public using ((user_id = auth.uid()));
create policy own_insert on public.measurements as permissive for insert to public with check ((user_id = auth.uid()));
create policy own_select on public.measurements as permissive for select to public using ((user_id = auth.uid()));
create policy own_update on public.measurements as permissive for update to public using ((user_id = auth.uid())) with check ((user_id = auth.uid()));
create policy "admin write" on public.post_revisions as permissive for all to public using (is_admin()) with check (is_admin());
create policy "admin write" on public.posts as permissive for all to public using (is_admin()) with check (is_admin());
create policy "read published posts" on public.posts as permissive for select to public using (((status = 'published'::text) OR is_admin()));
create policy own_delete on public.profiles as permissive for delete to public using ((user_id = auth.uid()));
create policy own_insert on public.profiles as permissive for insert to public with check ((user_id = auth.uid()));
create policy own_select on public.profiles as permissive for select to public using ((user_id = auth.uid()));
create policy own_update on public.profiles as permissive for update to public using ((user_id = auth.uid())) with check ((user_id = auth.uid()));
create policy own_delete on public.progress_photos as permissive for delete to public using ((user_id = auth.uid()));
create policy own_insert on public.progress_photos as permissive for insert to public with check ((user_id = auth.uid()));
create policy own_select on public.progress_photos as permissive for select to public using ((user_id = auth.uid()));
create policy own_update on public.progress_photos as permissive for update to public using ((user_id = auth.uid())) with check ((user_id = auth.uid()));
create policy qa_admin_all on public.qa_questions as permissive for all to authenticated using ((EXISTS ( SELECT 1 FROM admins a WHERE (a.user_id = auth.uid())))) with check ((EXISTS ( SELECT 1 FROM admins a WHERE (a.user_id = auth.uid()))));
create policy qa_public_read on public.qa_questions as permissive for select to anon, authenticated using ((published = true));
create policy "admin write" on public.site_settings as permissive for all to public using (is_admin()) with check (is_admin());
create policy "read public settings" on public.site_settings as permissive for select to public using (((key = 'ads'::text) OR is_admin()));

-- ملاحظات مهمة عن الحالة دي:
-- 1) جداول بيانات المستخدم (profiles, daily_logs, meal_logs, measurements, fitness_tests,
--    progress_photos, achievements, challenge_progress, coach_messages) كلها own_* مربوطة بـ user_id = auth.uid().
-- 2) pending_admins و ai_rate مفعّل عليهم RLS بدون أي سياسة = deny-all للعميل.
--    الكود في الواجهة مبيلمسهمش خالص (اتأكد بالبحث في كل ملفات js)، فده صح.
-- 3) site_settings: القراءة العامة محدودة بالمفتاح ads أو للأدمن (اتغيرت 2026-12-11؛
--    قبل كده كانت using: true لكل الصفوف).
