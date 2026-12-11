-- 0003_functions_policies_grants.sql
-- الحالة الفعلية للدوال والـtriggers والسياسات والصلاحيات، مولّدة من القاعدة
-- (pg_get_functiondef / pg_get_triggerdef / pg_policies / role_table_grants /
--  role_routine_grants) بتاريخ 2026-12-11.
-- الملف قابل للتطبيق بعد 0001 و0002 وقابل لإعادة التنفيذ: كل سياسة وكل trigger
-- بيتشال الأول، والدوال بتتعمل CREATE OR REPLACE.
-- ملاحظة: triggers مخطط storage مش موجودة هنا لأنها مملوكة لـSupabase نفسه
-- (protect_delete, enforce_bucket_name_length, ...) وبتتعمل تلقائيًا مع المشروع.


-- ===== الدوال =====
CREATE OR REPLACE FUNCTION public.touch_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
begin new.updated_at = now(); return new; end $function$
;

CREATE OR REPLACE FUNCTION public.rls_auto_enable()
 RETURNS event_trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE
  cmd record;
  tbl name;
BEGIN
  FOR cmd IN
    SELECT *
    FROM pg_event_trigger_ddl_commands()
    WHERE command_tag IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
      AND object_type IN ('table','partitioned table')
  LOOP
     IF cmd.schema_name IS NOT NULL AND cmd.schema_name IN ('public') AND cmd.schema_name NOT IN ('pg_catalog','information_schema') AND cmd.schema_name NOT LIKE 'pg_toast%' AND cmd.schema_name NOT LIKE 'pg_temp%' THEN
      BEGIN
        SELECT c.relname INTO tbl FROM pg_catalog.pg_class c WHERE c.oid = cmd.objid;
        EXECUTE format('alter table if exists %I.%I enable row level security', cmd.schema_name, tbl);
        RAISE LOG 'rls_auto_enable: enabled RLS on %', cmd.object_identity;
      EXCEPTION
        WHEN OTHERS THEN
          RAISE LOG 'rls_auto_enable: failed to enable RLS on %', cmd.object_identity;
      END;
     ELSE
        RAISE LOG 'rls_auto_enable: skip % (either system schema or not in enforced list: %.)', cmd.object_identity, cmd.schema_name;
     END IF;
  END LOOP;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  insert into public.profiles (user_id, full_name, data)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''), '{}'::jsonb)
  on conflict (user_id) do nothing;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.grant_pending_admin()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if exists (select 1 from public.pending_admins p where lower(p.email) = lower(new.email)) then
    insert into public.admins(user_id, note)
    values (new.id, 'auto: ' || new.email)
    on conflict (user_id) do nothing;
    delete from public.pending_admins where lower(email) = lower(new.email);
  end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.ai_rate_hit(p_key text, p_hour_limit integer, p_day_limit integer)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare h int; d int;
begin
  delete from public.ai_rate where ts < now() - interval '2 days';
  select count(*) into h from public.ai_rate where rkey = p_key and ts > now() - interval '1 hour';
  select count(*) into d from public.ai_rate where rkey = p_key and ts > now() - interval '1 day';
  if p_hour_limit is not null and h >= p_hour_limit then return 'hour'; end if;
  if p_day_limit is not null and d >= p_day_limit then return 'day'; end if;
  insert into public.ai_rate (rkey) values (p_key);
  return 'ok';
end $function$
;

CREATE OR REPLACE FUNCTION public.is_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from public.admins a where a.user_id = auth.uid());
$function$
;

CREATE OR REPLACE FUNCTION public.admin_is_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from public.admins a where a.user_id = auth.uid());
$function$
;

CREATE OR REPLACE FUNCTION public.admin_users(q text DEFAULT ''::text, p_page integer DEFAULT 1, p_per integer DEFAULT 50)
 RETURNS TABLE(id uuid, email text, created_at timestamp with time zone, last_sign_in_at timestamp with time zone, email_confirmed boolean, is_admin boolean, full_name text, total bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with me as (select public.admin_is_admin() as ok),
  base as (
    select u.id, u.email::text as email, u.created_at, u.last_sign_in_at,
           (u.email_confirmed_at is not null) as email_confirmed,
           exists (select 1 from public.admins a where a.user_id = u.id) as is_admin,
           coalesce((select p.full_name from public.profiles p where p.user_id = u.id), '') as full_name
    from auth.users u
    where (select ok from me)
      and (coalesce(q,'') = '' or u.email ilike '%'||q||'%')
  )
  select b.*, count(*) over () as total
  from base b
  order by b.created_at desc
  limit greatest(1, least(200, coalesce(p_per,50)))
  offset (greatest(1, coalesce(p_page,1)) - 1) * greatest(1, least(200, coalesce(p_per,50)));
$function$
;

CREATE OR REPLACE FUNCTION public.admin_stats()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select case when public.admin_is_admin() then jsonb_build_object(
    'users', (select count(*) from auth.users),
    'users_new_7d', (select count(*) from auth.users where created_at > now() - interval '7 days'),
    'users_active_7d', (select count(*) from auth.users where last_sign_in_at > now() - interval '7 days'),
    'profiles', (select count(*) from public.profiles),
    'posts_published', (select count(*) from public.posts where status='published'),
    'posts_draft', (select count(*) from public.posts where status='draft'),
    'comments_pending', (select count(*) from public.comments where status='pending'),
    'ads_enabled', (select count(*) from public.ad_units where enabled),
    'qa_questions', (select count(*) from public.qa_questions)
  ) else '{}'::jsonb end;
$function$
;

CREATE OR REPLACE FUNCTION public.admin_set_role(p_user uuid, p_admin boolean)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.admin_is_admin() then raise exception 'not_admin'; end if;
  if p_admin then
    insert into public.admins (user_id, note) values (p_user, 'dashboard') on conflict (user_id) do nothing;
  else
    if p_user = auth.uid() then raise exception 'cannot_remove_self'; end if;
    delete from public.admins where user_id = p_user;
  end if;
  return true;
end $function$
;

CREATE OR REPLACE FUNCTION public.admin_delete_user(p_user uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.admin_is_admin() then raise exception 'not_admin'; end if;
  if p_user = auth.uid() then raise exception 'cannot_delete_self'; end if;
  delete from auth.users where id = p_user;
  return true;
end $function$
;

CREATE OR REPLACE FUNCTION public.increment_post_views(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  update public.posts
     set views = coalesce(views, 0) + 1
   where id = p_id and status = 'published';
end;
$function$
;

CREATE OR REPLACE FUNCTION public.delete_my_account()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;
  delete from public.daily_logs where user_id = uid;
  delete from public.meal_logs where user_id = uid;
  delete from public.measurements where user_id = uid;
  delete from public.fitness_tests where user_id = uid;
  delete from public.progress_photos where user_id = uid;
  delete from public.achievements where user_id = uid;
  delete from public.challenge_progress where user_id = uid;
  delete from public.coach_messages where user_id = uid;
  delete from public.comments where user_id = uid;
  delete from public.profiles where user_id = uid;
  delete from auth.users where id = uid;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.comments_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  nm text;
  recent int;
begin
  if uid is null then
    return new;
  end if;
  new.user_id := uid;
  new.status := 'pending';
  select nullif(btrim(coalesce(full_name, '')), '') into nm from public.profiles where user_id = uid;
  new.author_name := coalesce(nm, 'زائر');
  select count(*) into recent from public.comments
    where user_id = uid and created_at > now() - interval '10 minutes';
  if recent >= 3 then
    raise exception 'تمهّل شوية: مسموح ٣ تعليقات كل ١٠ دقايق.' using errcode = 'check_violation';
  end if;
  return new;
end $function$ ;

-- ===== الصلاحيات على الدوال =====
GRANT EXECUTE ON FUNCTION public.ai_rate_hit(p_key text, p_hour_limit integer, p_day_limit integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.admin_is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_users(q text, p_page integer, p_per integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_stats() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_role(p_user uuid, p_admin boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_delete_user(p_user uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.increment_post_views(p_id uuid) TO anon;
GRANT EXECUTE ON FUNCTION public.increment_post_views(p_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_my_account() TO authenticated;

-- ===== الـtriggers (مخطط public) =====
DO $$
DECLARE t text;
BEGIN
  BEGIN EXECUTE $q$CREATE TRIGGER qa_touch BEFORE UPDATE ON public.qa_questions FOR EACH ROW EXECUTE FUNCTION touch_updated_at()$q$; EXCEPTION WHEN undefined_function OR duplicate_object OR undefined_object THEN NULL; END;
  BEGIN EXECUTE $q$CREATE TRIGGER trg_touch BEFORE UPDATE ON public.site_settings FOR EACH ROW EXECUTE FUNCTION touch_updated_at()$q$; EXCEPTION WHEN undefined_function OR duplicate_object OR undefined_object THEN NULL; END;
  BEGIN EXECUTE $q$CREATE TRIGGER trg_touch BEFORE UPDATE ON public.content_blocks FOR EACH ROW EXECUTE FUNCTION touch_updated_at()$q$; EXCEPTION WHEN undefined_function OR duplicate_object OR undefined_object THEN NULL; END;
  BEGIN EXECUTE $q$CREATE TRIGGER trg_touch BEFORE UPDATE ON public.posts FOR EACH ROW EXECUTE FUNCTION touch_updated_at()$q$; EXCEPTION WHEN undefined_function OR duplicate_object OR undefined_object THEN NULL; END;
  BEGIN EXECUTE $q$CREATE TRIGGER trg_touch BEFORE UPDATE ON public.ad_units FOR EACH ROW EXECUTE FUNCTION touch_updated_at()$q$; EXCEPTION WHEN undefined_function OR duplicate_object OR undefined_object THEN NULL; END;
  BEGIN EXECUTE $q$CREATE TRIGGER comments_guard_ins BEFORE INSERT ON public.comments FOR EACH ROW EXECUTE FUNCTION comments_guard()$q$; EXCEPTION WHEN undefined_function OR duplicate_object OR undefined_object THEN NULL; END;
END $$;

-- ===== السياسات (public + storage) =====
DROP POLICY IF EXISTS photos_own_all ON storage.objects;
CREATE POLICY photos_own_all ON storage.objects AS PERMISSIVE FOR ALL TO public USING (((bucket_id = 'progress-photos'::text) AND ((storage.foldername(name))[1] = (auth.uid())::text))) WITH CHECK (((bucket_id = 'progress-photos'::text) AND ((storage.foldername(name))[1] = (auth.uid())::text)));
DROP POLICY IF EXISTS own_select ON public.profiles;
CREATE POLICY own_select ON public.profiles AS PERMISSIVE FOR SELECT TO public USING ((user_id = auth.uid()));
DROP POLICY IF EXISTS own_insert ON public.profiles;
CREATE POLICY own_insert ON public.profiles AS PERMISSIVE FOR INSERT TO public WITH CHECK ((user_id = auth.uid()));
DROP POLICY IF EXISTS own_update ON public.profiles;
CREATE POLICY own_update ON public.profiles AS PERMISSIVE FOR UPDATE TO public USING ((user_id = auth.uid())) WITH CHECK ((user_id = auth.uid()));
DROP POLICY IF EXISTS own_delete ON public.profiles;
CREATE POLICY own_delete ON public.profiles AS PERMISSIVE FOR DELETE TO public USING ((user_id = auth.uid()));
DROP POLICY IF EXISTS own_select ON public.daily_logs;
CREATE POLICY own_select ON public.daily_logs AS PERMISSIVE FOR SELECT TO public USING ((user_id = auth.uid()));
DROP POLICY IF EXISTS own_insert ON public.daily_logs;
CREATE POLICY own_insert ON public.daily_logs AS PERMISSIVE FOR INSERT TO public WITH CHECK ((user_id = auth.uid()));
DROP POLICY IF EXISTS own_update ON public.daily_logs;
CREATE POLICY own_update ON public.daily_logs AS PERMISSIVE FOR UPDATE TO public USING ((user_id = auth.uid())) WITH CHECK ((user_id = auth.uid()));
DROP POLICY IF EXISTS own_delete ON public.daily_logs;
CREATE POLICY own_delete ON public.daily_logs AS PERMISSIVE FOR DELETE TO public USING ((user_id = auth.uid()));
DROP POLICY IF EXISTS own_select ON public.fitness_tests;
CREATE POLICY own_select ON public.fitness_tests AS PERMISSIVE FOR SELECT TO public USING ((user_id = auth.uid()));
DROP POLICY IF EXISTS own_insert ON public.fitness_tests;
CREATE POLICY own_insert ON public.fitness_tests AS PERMISSIVE FOR INSERT TO public WITH CHECK ((user_id = auth.uid()));
DROP POLICY IF EXISTS own_update ON public.fitness_tests;
CREATE POLICY own_update ON public.fitness_tests AS PERMISSIVE FOR UPDATE TO public USING ((user_id = auth.uid())) WITH CHECK ((user_id = auth.uid()));
DROP POLICY IF EXISTS own_delete ON public.fitness_tests;
CREATE POLICY own_delete ON public.fitness_tests AS PERMISSIVE FOR DELETE TO public USING ((user_id = auth.uid()));
DROP POLICY IF EXISTS own_select ON public.meal_logs;
CREATE POLICY own_select ON public.meal_logs AS PERMISSIVE FOR SELECT TO public USING ((user_id = auth.uid()));
DROP POLICY IF EXISTS own_insert ON public.meal_logs;
CREATE POLICY own_insert ON public.meal_logs AS PERMISSIVE FOR INSERT TO public WITH CHECK ((user_id = auth.uid()));
DROP POLICY IF EXISTS own_update ON public.meal_logs;
CREATE POLICY own_update ON public.meal_logs AS PERMISSIVE FOR UPDATE TO public USING ((user_id = auth.uid())) WITH CHECK ((user_id = auth.uid()));
DROP POLICY IF EXISTS own_delete ON public.meal_logs;
CREATE POLICY own_delete ON public.meal_logs AS PERMISSIVE FOR DELETE TO public USING ((user_id = auth.uid()));
DROP POLICY IF EXISTS own_select ON public.measurements;
CREATE POLICY own_select ON public.measurements AS PERMISSIVE FOR SELECT TO public USING ((user_id = auth.uid()));
DROP POLICY IF EXISTS own_insert ON public.measurements;
CREATE POLICY own_insert ON public.measurements AS PERMISSIVE FOR INSERT TO public WITH CHECK ((user_id = auth.uid()));
DROP POLICY IF EXISTS own_update ON public.measurements;
CREATE POLICY own_update ON public.measurements AS PERMISSIVE FOR UPDATE TO public USING ((user_id = auth.uid())) WITH CHECK ((user_id = auth.uid()));
DROP POLICY IF EXISTS own_delete ON public.measurements;
CREATE POLICY own_delete ON public.measurements AS PERMISSIVE FOR DELETE TO public USING ((user_id = auth.uid()));
DROP POLICY IF EXISTS own_select ON public.progress_photos;
CREATE POLICY own_select ON public.progress_photos AS PERMISSIVE FOR SELECT TO public USING ((user_id = auth.uid()));
DROP POLICY IF EXISTS own_insert ON public.progress_photos;
CREATE POLICY own_insert ON public.progress_photos AS PERMISSIVE FOR INSERT TO public WITH CHECK ((user_id = auth.uid()));
DROP POLICY IF EXISTS own_update ON public.progress_photos;
CREATE POLICY own_update ON public.progress_photos AS PERMISSIVE FOR UPDATE TO public USING ((user_id = auth.uid())) WITH CHECK ((user_id = auth.uid()));
DROP POLICY IF EXISTS own_delete ON public.progress_photos;
CREATE POLICY own_delete ON public.progress_photos AS PERMISSIVE FOR DELETE TO public USING ((user_id = auth.uid()));
DROP POLICY IF EXISTS own_select ON public.achievements;
CREATE POLICY own_select ON public.achievements AS PERMISSIVE FOR SELECT TO public USING ((user_id = auth.uid()));
DROP POLICY IF EXISTS own_insert ON public.achievements;
CREATE POLICY own_insert ON public.achievements AS PERMISSIVE FOR INSERT TO public WITH CHECK ((user_id = auth.uid()));
DROP POLICY IF EXISTS own_update ON public.achievements;
CREATE POLICY own_update ON public.achievements AS PERMISSIVE FOR UPDATE TO public USING ((user_id = auth.uid())) WITH CHECK ((user_id = auth.uid()));
DROP POLICY IF EXISTS own_delete ON public.achievements;
CREATE POLICY own_delete ON public.achievements AS PERMISSIVE FOR DELETE TO public USING ((user_id = auth.uid()));
DROP POLICY IF EXISTS own_select ON public.challenge_progress;
CREATE POLICY own_select ON public.challenge_progress AS PERMISSIVE FOR SELECT TO public USING ((user_id = auth.uid()));
DROP POLICY IF EXISTS own_insert ON public.challenge_progress;
CREATE POLICY own_insert ON public.challenge_progress AS PERMISSIVE FOR INSERT TO public WITH CHECK ((user_id = auth.uid()));
DROP POLICY IF EXISTS own_update ON public.challenge_progress;
CREATE POLICY own_update ON public.challenge_progress AS PERMISSIVE FOR UPDATE TO public USING ((user_id = auth.uid())) WITH CHECK ((user_id = auth.uid()));
DROP POLICY IF EXISTS own_delete ON public.challenge_progress;
CREATE POLICY own_delete ON public.challenge_progress AS PERMISSIVE FOR DELETE TO public USING ((user_id = auth.uid()));
DROP POLICY IF EXISTS own_select ON public.coach_messages;
CREATE POLICY own_select ON public.coach_messages AS PERMISSIVE FOR SELECT TO public USING ((user_id = auth.uid()));
DROP POLICY IF EXISTS own_insert ON public.coach_messages;
CREATE POLICY own_insert ON public.coach_messages AS PERMISSIVE FOR INSERT TO public WITH CHECK ((user_id = auth.uid()));
DROP POLICY IF EXISTS own_update ON public.coach_messages;
CREATE POLICY own_update ON public.coach_messages AS PERMISSIVE FOR UPDATE TO public USING ((user_id = auth.uid())) WITH CHECK ((user_id = auth.uid()));
DROP POLICY IF EXISTS own_delete ON public.coach_messages;
CREATE POLICY own_delete ON public.coach_messages AS PERMISSIVE FOR DELETE TO public USING ((user_id = auth.uid()));
DROP POLICY IF EXISTS admins_self_read ON public.admins;
CREATE POLICY admins_self_read ON public.admins AS PERMISSIVE FOR SELECT TO authenticated USING ((user_id = auth.uid()));
DROP POLICY IF EXISTS qa_public_read ON public.qa_questions;
CREATE POLICY qa_public_read ON public.qa_questions AS PERMISSIVE FOR SELECT TO anon,authenticated USING ((published = true));
DROP POLICY IF EXISTS qa_admin_all ON public.qa_questions;
CREATE POLICY qa_admin_all ON public.qa_questions AS PERMISSIVE FOR ALL TO authenticated USING ((EXISTS ( SELECT 1    FROM admins a   WHERE (a.user_id = auth.uid())))) WITH CHECK ((EXISTS ( SELECT 1    FROM admins a   WHERE (a.user_id = auth.uid()))));
DROP POLICY IF EXISTS "read published posts" ON public.posts;
CREATE POLICY "read published posts" ON public.posts AS PERMISSIVE FOR SELECT TO public USING (((status = 'published'::text) OR is_admin()));
DROP POLICY IF EXISTS "read enabled ads" ON public.ad_units;
CREATE POLICY "read enabled ads" ON public.ad_units AS PERMISSIVE FOR SELECT TO public USING (((enabled = true) OR is_admin()));
DROP POLICY IF EXISTS "read published content" ON public.content_blocks;
CREATE POLICY "read published content" ON public.content_blocks AS PERMISSIVE FOR SELECT TO public USING (((published = true) OR is_admin()));
DROP POLICY IF EXISTS "read approved comments" ON public.comments;
CREATE POLICY "read approved comments" ON public.comments AS PERMISSIVE FOR SELECT TO public USING (((status = 'approved'::text) OR is_admin()));
DROP POLICY IF EXISTS "admin write" ON public.site_settings;
CREATE POLICY "admin write" ON public.site_settings AS PERMISSIVE FOR ALL TO public USING (is_admin()) WITH CHECK (is_admin());
DROP POLICY IF EXISTS "admin write" ON public.content_blocks;
CREATE POLICY "admin write" ON public.content_blocks AS PERMISSIVE FOR ALL TO public USING (is_admin()) WITH CHECK (is_admin());
DROP POLICY IF EXISTS "admin write" ON public.content_revisions;
CREATE POLICY "admin write" ON public.content_revisions AS PERMISSIVE FOR ALL TO public USING (is_admin()) WITH CHECK (is_admin());
DROP POLICY IF EXISTS "admin write" ON public.posts;
CREATE POLICY "admin write" ON public.posts AS PERMISSIVE FOR ALL TO public USING (is_admin()) WITH CHECK (is_admin());
DROP POLICY IF EXISTS "admin write" ON public.post_revisions;
CREATE POLICY "admin write" ON public.post_revisions AS PERMISSIVE FOR ALL TO public USING (is_admin()) WITH CHECK (is_admin());
DROP POLICY IF EXISTS "admin write" ON public.ad_units;
CREATE POLICY "admin write" ON public.ad_units AS PERMISSIVE FOR ALL TO public USING (is_admin()) WITH CHECK (is_admin());
DROP POLICY IF EXISTS "admin write" ON public.comments;
CREATE POLICY "admin write" ON public.comments AS PERMISSIVE FOR ALL TO public USING (is_admin()) WITH CHECK (is_admin());
DROP POLICY IF EXISTS "insert own comment" ON public.comments;
CREATE POLICY "insert own comment" ON public.comments AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (((auth.uid() = user_id) AND (status = 'pending'::text)));
DROP POLICY IF EXISTS "read public settings" ON public.site_settings;
CREATE POLICY "read public settings" ON public.site_settings AS PERMISSIVE FOR SELECT TO public USING (((key = 'ads'::text) OR is_admin()));

-- ===== الصلاحيات على الجداول =====
GRANT SELECT ON public.qa_questions TO anon;
GRANT INSERT ON public.qa_questions TO authenticated;
GRANT SELECT ON public.qa_questions TO authenticated;
GRANT UPDATE ON public.qa_questions TO authenticated;
GRANT DELETE ON public.qa_questions TO authenticated;
GRANT INSERT ON public.admins TO authenticated;
GRANT SELECT ON public.admins TO authenticated;
GRANT UPDATE ON public.admins TO authenticated;
GRANT DELETE ON public.admins TO authenticated;
GRANT INSERT ON public.admins TO service_role;
GRANT SELECT ON public.admins TO service_role;
GRANT UPDATE ON public.admins TO service_role;
GRANT DELETE ON public.admins TO service_role;
GRANT INSERT ON public.ai_rate TO authenticated;
GRANT SELECT ON public.ai_rate TO authenticated;
GRANT UPDATE ON public.ai_rate TO authenticated;
GRANT DELETE ON public.ai_rate TO authenticated;
GRANT INSERT ON public.ai_rate TO service_role;
GRANT SELECT ON public.ai_rate TO service_role;
GRANT UPDATE ON public.ai_rate TO service_role;
GRANT DELETE ON public.ai_rate TO service_role;
GRANT INSERT ON storage.s3_multipart_uploads_parts TO service_role;
GRANT SELECT ON storage.s3_multipart_uploads_parts TO service_role;
GRANT UPDATE ON storage.s3_multipart_uploads_parts TO service_role;
GRANT DELETE ON storage.s3_multipart_uploads_parts TO service_role;
GRANT SELECT ON storage.s3_multipart_uploads_parts TO authenticated;
GRANT SELECT ON storage.s3_multipart_uploads_parts TO anon;
GRANT INSERT ON storage.objects TO service_role;
GRANT SELECT ON storage.objects TO service_role;
GRANT UPDATE ON storage.objects TO service_role;
GRANT DELETE ON storage.objects TO service_role;
GRANT INSERT ON storage.objects TO authenticated;
GRANT SELECT ON storage.objects TO authenticated;
GRANT UPDATE ON storage.objects TO authenticated;
GRANT DELETE ON storage.objects TO authenticated;
GRANT INSERT ON storage.objects TO anon;
GRANT SELECT ON storage.objects TO anon;
GRANT UPDATE ON storage.objects TO anon;
GRANT DELETE ON storage.objects TO anon;
GRANT INSERT ON storage.buckets TO service_role;
GRANT SELECT ON storage.buckets TO service_role;
GRANT UPDATE ON storage.buckets TO service_role;
GRANT DELETE ON storage.buckets TO service_role;
GRANT INSERT ON storage.buckets TO authenticated;
GRANT SELECT ON storage.buckets TO authenticated;
GRANT UPDATE ON storage.buckets TO authenticated;
GRANT DELETE ON storage.buckets TO authenticated;
GRANT INSERT ON storage.buckets TO anon;
GRANT SELECT ON storage.buckets TO anon;
GRANT UPDATE ON storage.buckets TO anon;
GRANT DELETE ON storage.buckets TO anon;
GRANT INSERT ON storage.s3_multipart_uploads TO service_role;
GRANT SELECT ON storage.s3_multipart_uploads TO service_role;
GRANT UPDATE ON storage.s3_multipart_uploads TO service_role;
GRANT DELETE ON storage.s3_multipart_uploads TO service_role;
GRANT SELECT ON storage.s3_multipart_uploads TO authenticated;
GRANT SELECT ON storage.s3_multipart_uploads TO anon;
GRANT SELECT ON storage.buckets_vectors TO service_role;
GRANT SELECT ON storage.buckets_vectors TO anon;
GRANT SELECT ON storage.buckets_vectors TO authenticated;
GRANT SELECT ON storage.vector_indexes TO service_role;
GRANT SELECT ON storage.vector_indexes TO anon;
GRANT SELECT ON storage.vector_indexes TO authenticated;
GRANT INSERT ON storage.buckets_analytics TO service_role;
GRANT SELECT ON storage.buckets_analytics TO service_role;
GRANT UPDATE ON storage.buckets_analytics TO service_role;
GRANT DELETE ON storage.buckets_analytics TO service_role;
GRANT INSERT ON storage.buckets_analytics TO authenticated;
GRANT SELECT ON storage.buckets_analytics TO authenticated;
GRANT UPDATE ON storage.buckets_analytics TO authenticated;
GRANT DELETE ON storage.buckets_analytics TO authenticated;
GRANT INSERT ON storage.buckets_analytics TO anon;
GRANT SELECT ON storage.buckets_analytics TO anon;
GRANT UPDATE ON storage.buckets_analytics TO anon;
GRANT DELETE ON storage.buckets_analytics TO anon;
GRANT INSERT ON storage.bucket_lifecycle_states TO service_role;
GRANT SELECT ON storage.bucket_lifecycle_states TO service_role;
GRANT UPDATE ON storage.bucket_lifecycle_states TO service_role;
GRANT DELETE ON storage.bucket_lifecycle_states TO service_role;
GRANT INSERT ON storage.lifecycle_abandoned_artifacts TO service_role;
GRANT SELECT ON storage.lifecycle_abandoned_artifacts TO service_role;
GRANT UPDATE ON storage.lifecycle_abandoned_artifacts TO service_role;
GRANT DELETE ON storage.lifecycle_abandoned_artifacts TO service_role;
GRANT SELECT ON public.post_revisions TO anon;
GRANT INSERT ON public.post_revisions TO authenticated;
GRANT SELECT ON public.post_revisions TO authenticated;
GRANT UPDATE ON public.post_revisions TO authenticated;
GRANT DELETE ON public.post_revisions TO authenticated;
GRANT INSERT ON public.post_revisions TO service_role;
GRANT SELECT ON public.post_revisions TO service_role;
GRANT UPDATE ON public.post_revisions TO service_role;
GRANT DELETE ON public.post_revisions TO service_role;
GRANT SELECT ON public.comments TO anon;
GRANT INSERT ON public.comments TO authenticated;
GRANT SELECT ON public.comments TO authenticated;
GRANT UPDATE ON public.comments TO authenticated;
GRANT DELETE ON public.comments TO authenticated;
GRANT INSERT ON public.comments TO service_role;
GRANT SELECT ON public.comments TO service_role;
GRANT UPDATE ON public.comments TO service_role;
GRANT DELETE ON public.comments TO service_role;
GRANT SELECT ON public.ad_units TO anon;
GRANT INSERT ON public.ad_units TO authenticated;
GRANT SELECT ON public.ad_units TO authenticated;
GRANT UPDATE ON public.ad_units TO authenticated;
GRANT DELETE ON public.ad_units TO authenticated;
GRANT INSERT ON public.ad_units TO service_role;
GRANT SELECT ON public.ad_units TO service_role;
GRANT UPDATE ON public.ad_units TO service_role;
GRANT DELETE ON public.ad_units TO service_role;
GRANT SELECT ON public.site_settings TO anon;
GRANT INSERT ON public.site_settings TO authenticated;
GRANT SELECT ON public.site_settings TO authenticated;
GRANT UPDATE ON public.site_settings TO authenticated;
GRANT DELETE ON public.site_settings TO authenticated;
GRANT INSERT ON public.site_settings TO service_role;
GRANT SELECT ON public.site_settings TO service_role;
GRANT UPDATE ON public.site_settings TO service_role;
GRANT DELETE ON public.site_settings TO service_role;
GRANT SELECT ON public.content_blocks TO anon;
GRANT INSERT ON public.content_blocks TO authenticated;
GRANT SELECT ON public.content_blocks TO authenticated;
GRANT UPDATE ON public.content_blocks TO authenticated;
GRANT DELETE ON public.content_blocks TO authenticated;
GRANT INSERT ON public.content_blocks TO service_role;
GRANT SELECT ON public.content_blocks TO service_role;
GRANT UPDATE ON public.content_blocks TO service_role;
GRANT DELETE ON public.content_blocks TO service_role;
GRANT SELECT ON public.content_revisions TO anon;
GRANT INSERT ON public.content_revisions TO authenticated;
GRANT SELECT ON public.content_revisions TO authenticated;
GRANT UPDATE ON public.content_revisions TO authenticated;
GRANT DELETE ON public.content_revisions TO authenticated;
GRANT INSERT ON public.content_revisions TO service_role;
GRANT SELECT ON public.content_revisions TO service_role;
GRANT UPDATE ON public.content_revisions TO service_role;
GRANT DELETE ON public.content_revisions TO service_role;
GRANT SELECT ON public.posts TO anon;
GRANT INSERT ON public.posts TO authenticated;
GRANT SELECT ON public.posts TO authenticated;
GRANT UPDATE ON public.posts TO authenticated;
GRANT DELETE ON public.posts TO authenticated;
GRANT INSERT ON public.posts TO service_role;
GRANT SELECT ON public.posts TO service_role;
GRANT UPDATE ON public.posts TO service_role;
GRANT DELETE ON public.posts TO service_role;
GRANT INSERT ON public.measurements TO authenticated;
GRANT SELECT ON public.measurements TO authenticated;
GRANT UPDATE ON public.measurements TO authenticated;
GRANT DELETE ON public.measurements TO authenticated;
GRANT INSERT ON public.profiles TO authenticated;
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE ON public.profiles TO authenticated;
GRANT DELETE ON public.profiles TO authenticated;
GRANT INSERT ON public.daily_logs TO authenticated;
GRANT SELECT ON public.daily_logs TO authenticated;
GRANT UPDATE ON public.daily_logs TO authenticated;
GRANT DELETE ON public.daily_logs TO authenticated;
GRANT INSERT ON public.fitness_tests TO authenticated;
GRANT SELECT ON public.fitness_tests TO authenticated;
GRANT UPDATE ON public.fitness_tests TO authenticated;
GRANT DELETE ON public.fitness_tests TO authenticated;
GRANT INSERT ON public.meal_logs TO authenticated;
GRANT SELECT ON public.meal_logs TO authenticated;
GRANT UPDATE ON public.meal_logs TO authenticated;
GRANT DELETE ON public.meal_logs TO authenticated;
GRANT INSERT ON public.progress_photos TO authenticated;
GRANT SELECT ON public.progress_photos TO authenticated;
GRANT UPDATE ON public.progress_photos TO authenticated;
GRANT DELETE ON public.progress_photos TO authenticated;
GRANT INSERT ON public.achievements TO authenticated;
GRANT SELECT ON public.achievements TO authenticated;
GRANT UPDATE ON public.achievements TO authenticated;
GRANT DELETE ON public.achievements TO authenticated;
GRANT INSERT ON public.challenge_progress TO authenticated;
GRANT SELECT ON public.challenge_progress TO authenticated;
GRANT UPDATE ON public.challenge_progress TO authenticated;
GRANT DELETE ON public.challenge_progress TO authenticated;
GRANT INSERT ON public.coach_messages TO authenticated;
GRANT SELECT ON public.coach_messages TO authenticated;
GRANT UPDATE ON public.coach_messages TO authenticated;
GRANT DELETE ON public.coach_messages TO authenticated;
