-- صحتنا (Personal Health AI) — مخطط قاعدة البيانات
-- المصدر: مشروع Supabase الحقيقي (ivhgwqfjwsttslbocapz)، مأخوذ من pg_catalog مباشرة بتاريخ 2026-12-11.
-- الغرض: مرجع للقراءة والمراجعة، عشان أي تعديل مستقبلي يبقى على أساس الشكل الحقيقي مش على الظن.
-- الـRLS والسياسات موجودة في 0001_baseline_rls.sql.
-- ملاحظة: الجداول هنا مأخوذة كما هي على السيرفر. الملف مش بيلمس أي بيانات.

-- ============ الجداول (20) ============

CREATE TABLE IF NOT EXISTS public.achievements (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  code text NOT NULL,
  earned_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ad_units (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  placement text NOT NULL,
  code text NOT NULL DEFAULT ''::text,
  unit_type text NOT NULL DEFAULT 'banner'::text,
  enabled boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admins (
  user_id uuid NOT NULL,
  note text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ai_rate (
  id bigint NOT NULL DEFAULT nextval('ai_rate_id_seq'::regclass),
  rkey text NOT NULL,
  ts timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.challenge_progress (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  code text NOT NULL,
  started_on date NOT NULL DEFAULT CURRENT_DATE,
  best integer DEFAULT 0,
  current integer DEFAULT 0,
  done boolean DEFAULT false,
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.coach_messages (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  role text NOT NULL,
  body text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.comments (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  post_id uuid,
  user_id uuid,
  author_name text NOT NULL DEFAULT ''::text,
  body text NOT NULL,
  status text NOT NULL DEFAULT 'pending'::text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.content_blocks (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  page text NOT NULL,
  block_key text NOT NULL,
  kind text NOT NULL DEFAULT 'text'::text,
  value text NOT NULL,
  published boolean NOT NULL DEFAULT true,
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_by uuid
);

CREATE TABLE IF NOT EXISTS public.content_revisions (
  id bigint NOT NULL DEFAULT nextval('content_revisions_id_seq'::regclass),
  block_id uuid NOT NULL,
  value text,
  action text NOT NULL DEFAULT 'update'::text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  created_by uuid
);

CREATE TABLE IF NOT EXISTS public.daily_logs (
  user_id uuid NOT NULL DEFAULT auth.uid(),
  log_date date NOT NULL,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.fitness_tests (
  user_id uuid NOT NULL DEFAULT auth.uid(),
  test_date date NOT NULL,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.meal_logs (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  log_date date NOT NULL,
  slot text,
  food_id text,
  name_ar text,
  grams numeric,
  kcal numeric,
  protein_g numeric,
  carbs_g numeric,
  fat_g numeric,
  fiber_g numeric,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  client_id text
);

CREATE TABLE IF NOT EXISTS public.measurements (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  log_date date NOT NULL,
  chest_cm numeric,
  arm_cm numeric,
  waist_cm numeric,
  thigh_cm numeric,
  shoulder_cm numeric,
  hip_cm numeric,
  note text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pending_admins (
  email text NOT NULL,
  note text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.post_revisions (
  id bigint NOT NULL DEFAULT nextval('post_revisions_id_seq'::regclass),
  post_id uuid NOT NULL,
  snapshot jsonb NOT NULL,
  action text NOT NULL DEFAULT 'save'::text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  created_by uuid
);

CREATE TABLE IF NOT EXISTS public.posts (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  slug text NOT NULL,
  title text NOT NULL,
  excerpt text NOT NULL DEFAULT ''::text,
  cover_url text,
  cover_alt text,
  body_md text NOT NULL DEFAULT ''::text,
  body_html text NOT NULL DEFAULT ''::text,
  category text,
  tags text[] NOT NULL DEFAULT '{}'::text[],
  seo_title text,
  seo_description text,
  status text NOT NULL DEFAULT 'draft'::text,
  published_at timestamp with time zone,
  author_name text,
  views integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  created_by uuid
);

CREATE TABLE IF NOT EXISTS public.profiles (
  user_id uuid NOT NULL DEFAULT auth.uid(),
  full_name text,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.progress_photos (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  log_date date NOT NULL,
  storage_path text NOT NULL,
  note text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.qa_questions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  cat text NOT NULL,
  q_ar text NOT NULL,
  q_en text,
  a_ar text NOT NULL,
  source_name text,
  source_url text,
  reviewed_on date,
  published boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 100,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  caveat text
);

CREATE TABLE IF NOT EXISTS public.site_settings (
  key text NOT NULL,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_by uuid
);

-- ============ القيود: مفاتيح أساسية، فريدة، ومراجع ============

ALTER TABLE public.achievements ADD CONSTRAINT achievements_pkey PRIMARY KEY (id);
ALTER TABLE public.achievements ADD CONSTRAINT achievements_user_id_code_key UNIQUE (user_id, code);
ALTER TABLE public.achievements ADD CONSTRAINT achievements_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.ad_units ADD CONSTRAINT ad_units_pkey PRIMARY KEY (id);
ALTER TABLE public.admins ADD CONSTRAINT admins_pkey PRIMARY KEY (user_id);
ALTER TABLE public.admins ADD CONSTRAINT admins_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.ai_rate ADD CONSTRAINT ai_rate_pkey PRIMARY KEY (id);
ALTER TABLE public.challenge_progress ADD CONSTRAINT challenge_progress_pkey PRIMARY KEY (id);
ALTER TABLE public.challenge_progress ADD CONSTRAINT challenge_progress_user_id_code_key UNIQUE (user_id, code);
ALTER TABLE public.challenge_progress ADD CONSTRAINT challenge_progress_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.coach_messages ADD CONSTRAINT coach_messages_pkey PRIMARY KEY (id);
ALTER TABLE public.coach_messages ADD CONSTRAINT coach_messages_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.comments ADD CONSTRAINT comments_pkey PRIMARY KEY (id);
ALTER TABLE public.comments ADD CONSTRAINT comments_post_id_fkey FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE;
ALTER TABLE public.comments ADD CONSTRAINT comments_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'approved'::text, 'spam'::text])));
ALTER TABLE public.content_blocks ADD CONSTRAINT content_blocks_page_block_key_kind_key UNIQUE (page, block_key, kind);
ALTER TABLE public.content_blocks ADD CONSTRAINT content_blocks_pkey PRIMARY KEY (id);
ALTER TABLE public.content_revisions ADD CONSTRAINT content_revisions_block_id_fkey FOREIGN KEY (block_id) REFERENCES content_blocks(id) ON DELETE CASCADE;
ALTER TABLE public.content_revisions ADD CONSTRAINT content_revisions_pkey PRIMARY KEY (id);
ALTER TABLE public.daily_logs ADD CONSTRAINT daily_logs_pkey PRIMARY KEY (user_id, log_date);
ALTER TABLE public.daily_logs ADD CONSTRAINT daily_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.fitness_tests ADD CONSTRAINT fitness_tests_pkey PRIMARY KEY (user_id, test_date);
ALTER TABLE public.fitness_tests ADD CONSTRAINT fitness_tests_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.meal_logs ADD CONSTRAINT meal_logs_pkey PRIMARY KEY (id);
ALTER TABLE public.meal_logs ADD CONSTRAINT meal_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.measurements ADD CONSTRAINT measurements_pkey PRIMARY KEY (id);
ALTER TABLE public.measurements ADD CONSTRAINT measurements_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.measurements ADD CONSTRAINT measurements_user_id_log_date_key UNIQUE (user_id, log_date);
ALTER TABLE public.pending_admins ADD CONSTRAINT pending_admins_pkey PRIMARY KEY (email);
ALTER TABLE public.post_revisions ADD CONSTRAINT post_revisions_pkey PRIMARY KEY (id);
ALTER TABLE public.post_revisions ADD CONSTRAINT post_revisions_post_id_fkey FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE;
ALTER TABLE public.posts ADD CONSTRAINT posts_pkey PRIMARY KEY (id);
ALTER TABLE public.posts ADD CONSTRAINT posts_slug_key UNIQUE (slug);
ALTER TABLE public.posts ADD CONSTRAINT posts_status_check CHECK ((status = ANY (ARRAY['draft'::text, 'published'::text, 'archived'::text])));
ALTER TABLE public.profiles ADD CONSTRAINT profiles_pkey PRIMARY KEY (user_id);
ALTER TABLE public.profiles ADD CONSTRAINT profiles_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.progress_photos ADD CONSTRAINT progress_photos_pkey PRIMARY KEY (id);
ALTER TABLE public.progress_photos ADD CONSTRAINT progress_photos_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.progress_photos ADD CONSTRAINT progress_photos_user_id_storage_path_key UNIQUE (user_id, storage_path);
ALTER TABLE public.qa_questions ADD CONSTRAINT qa_questions_pkey PRIMARY KEY (id);
ALTER TABLE public.site_settings ADD CONSTRAINT site_settings_pkey PRIMARY KEY (key);

-- ============ الفهارس ============

CREATE INDEX ad_units_placement_idx ON public.ad_units USING btree (placement, enabled, sort_order);
CREATE INDEX ai_rate_key_ts ON public.ai_rate USING btree (rkey, ts DESC);
CREATE INDEX coach_messages_user_time ON public.coach_messages USING btree (user_id, created_at);
CREATE INDEX comments_post_idx ON public.comments USING btree (post_id, status, created_at DESC);
CREATE INDEX content_revisions_block_idx ON public.content_revisions USING btree (block_id, created_at DESC);
CREATE INDEX daily_logs_user_date ON public.daily_logs USING btree (user_id, log_date DESC);
CREATE INDEX fitness_tests_user_date ON public.fitness_tests USING btree (user_id, test_date DESC);
CREATE UNIQUE INDEX meal_logs_user_client ON public.meal_logs USING btree (user_id, client_id);
CREATE INDEX meal_logs_user_date ON public.meal_logs USING btree (user_id, log_date DESC);
CREATE INDEX measurements_user_date ON public.measurements USING btree (user_id, log_date DESC);
CREATE INDEX post_revisions_post_idx ON public.post_revisions USING btree (post_id, created_at DESC);
CREATE INDEX posts_status_pub_idx ON public.posts USING btree (status, published_at DESC);
CREATE INDEX progress_photos_user_date ON public.progress_photos USING btree (user_id, log_date DESC);
CREATE INDEX qa_questions_cat_idx ON public.qa_questions USING btree (cat);
CREATE INDEX qa_questions_pub_idx ON public.qa_questions USING btree (published);
