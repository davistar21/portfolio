-- Portfolio content update, 17 Dec 2026.
-- Paste into Supabase > SQL Editor and run once. Everything runs in one
-- transaction, so if any statement fails, nothing is changed.
-- Safe to re-run: the inserts skip rows that already exist.

begin;

-- ============================================================
-- 1. Experience: updates to existing rows
-- ============================================================

-- Nithub: Frontend Developer Intern -> Software Engineer Intern, ended Oct 2026
update public.experience
set title = 'Software Engineer Intern',
    end_date = '2026-10-31',
    location = 'Lagos, Nigeria',
    description = $$Built full-stack features for a multi-tenant audio dataset platform, implementing role-aware routing, permission-based workflows, and typed API integrations across 4 user tiers. Developed a browser-based audio ingestion pipeline using the MediaRecorder API with cross-browser MIME handling, secure upload preparation, memory-safe cleanup, and hardware failure recovery. Architected a 3-step upload workflow using signed URLs and direct-to-storage PUT requests across 16 REST endpoints.$$,
    updated_at = now()
where id = '7fecb496-1fbe-4224-a2cb-932146ab24a9';

-- ECX Frontend Developer (ECX 6.0): ended Aug 2026, LinkedIn bullets
update public.experience
set end_date = '2026-08-31',
    highlights = array[
      'Enhanced the ECX merchandise e-commerce platform, improving UI reliability and user flow',
      'Implemented robust frontend error handling, reducing user-facing errors by ~40%',
      'Integrated Cloudinary image optimization, decreasing image load times by ~35% and improving performance scores',
      'Worked closely with backend and product stakeholders to ship improvements without disrupting existing users'
    ],
    updated_at = now()
where id = '8feee628-cc45-4ace-b194-38b1985163ef';

-- SEES UNILAG Operations Team Member: ended Jan 2026
update public.experience
set end_date = '2026-01-31', updated_at = now()
where id = '9d9338c6-11cb-4c05-a9c0-d0190b0f0349';

-- IEEE UNILAG Web Dev Team: ended Mar 2026
update public.experience
set end_date = '2026-03-31', updated_at = now()
where id = 'fae1d224-ef82-4a55-b7e3-708cd9ed3d9e';

-- ============================================================
-- 2. Experience: new roles
-- ============================================================

do $do$
begin
  if not exists (
    select 1 from public.experience
    where title = 'Development Team Lead' and organization = 'Engineering Career Expo'
  ) then
    insert into public.experience
      (title, type, organization, organization_url, location, start_date, end_date, description, highlights, order_index)
    values
      ('Development Team Lead', 'job', 'Engineering Career Expo', null, 'Lagos, Nigeria',
       '2026-10-01', null, 'Leading the development team for ECX 7.0.', null, 0);
  end if;

  if not exists (
    select 1 from public.experience
    where title = 'Technical Lead' and organization = 'SEES Tech Hub'
  ) then
    insert into public.experience
      (title, type, organization, organization_url, location, start_date, end_date, description, highlights, order_index)
    values
      ('Technical Lead', 'job', 'SEES Tech Hub', 'https://tech.seesunilag.com', 'Lagos, Nigeria',
       '2026-07-01', null,
       $txt$Technical lead for SEES Tech Hub, a student tech community of 1,000+ members across 15+ countries. I lead the hub's builds, including SEES Games and Testbench, and mentor the squads that ship them.$txt$,
       null, 0);
  end if;
end
$do$;

-- ============================================================
-- 3. Projects: new rows
-- (project_url = live link, github_url = repo; null where there isn't one)
-- ============================================================

insert into public.projects
  (title, slug, is_featured, description, project_url, github_url, image_url, tags, order_index)
select v.title, v.slug, v.is_featured, v.description, v.project_url, v.github_url, v.image_url, v.tags, v.order_index
from (values
  (
    'SEES Games Hub', 'sees-games-hub', true,
    $$Live scores, tables and fantasy football for SEES Games 2026, the department's HOD games (28 Nov – 9 Dec 2026).

Officials scored each match from their phones while about 200 signed-in students followed results live and picked fantasy squads from the real team lists. Built for SEES Tech Hub; I wrote most of it (289 of 353 commits).

## What it does

- Live scores, results and league tables, updated from the touchline
- Fantasy football built on the real squads
- Google sign-in for students and a scoring flow for officials$$,
    'https://games.seesunilag.com', null, null,
    array['Next.js', 'TypeScript', 'Supabase', 'Google OAuth'], 1
  ),
  (
    'Concurrent KV Store', 'concurrent-kv-store', true,
    $$A thread-safe, in-memory key-value store in C++17, built two ways behind the same interface and measured against each other.

## Two designs

- **Single-lock store:** one hash map guarded by one mutex. Simple and correct, the baseline.
- **Sharded store:** keys are partitioned across a fixed number of independently locked maps, so threads working on different shards don't wait on each other.

## How it works

- `put`, `get`, `erase` and `contains`, with overwrite semantics and owned return values
- Exclusive mutexes held through RAII lock guards
- Functional and concurrent tests, including shared-key contention
- Benchmarks on read-heavy and mixed workloads across thread counts$$,
    null, 'https://github.com/davistar21/concurrent-kv-store', null,
    array['C++17', 'Concurrency', 'Multithreading', 'Data Structures', 'Benchmarking'], 2
  ),
  (
    'Testbench', 'testbench', true,
    $$Turns past-question papers and lecture slides into practice sets that students check before practising, timed or untimed.

A SEES Tech Hub build, live at testbench.study, supporting MCQ and theory questions.

## My part: the extraction backend

An Express and TypeScript service that takes an upload and returns a clean question set:

- A pipeline controller validates payloads with Zod
- An orchestrator runs OCR through Azure Document Intelligence and question extraction with Groq, using the strategy pattern, with mock providers for local development
- Files are stored in Cloudflare R2
- A reconciliation step removes duplicate questions before they are saved to PostgreSQL
- Deployed on Heroku$$,
    'https://testbench.study', null, null,
    array['Node.js', 'Express', 'TypeScript', 'PostgreSQL', 'Zod', 'Azure Document Intelligence', 'Cloudflare R2', 'Groq'], 3
  ),
  (
    'LastMile ID', 'lastmile-id', false,
    $$Location identity for buildings in places without formal addresses.

Field agents enumerate structures through an offline-first PWA. Each structure gets a permanent, human-readable ID like `IKJ-A0001-LAG`, with unit suffixes inside compounds (`IKJ-A0001-LAG-01`). Admins verify submissions with photos and GPS, and anyone can look up an ID to confirm it exists.

## Backend

- PostGIS with GiST-indexed spatial queries
- Idempotent ingestion of field submissions
- Redis cache-aside with a database fallback
- QStash email jobs with retries
- Offline capture with Dexie (IndexedDB), maps with Leaflet, photos through Cloudinary$$,
    null, null, null,
    array['Next.js', 'Supabase', 'PostgreSQL', 'PostGIS', 'Redis', 'TanStack Query', 'Dexie', 'Leaflet', 'Cloudinary', 'QStash'], 5
  ),
  (
    'Studently', 'studently', false,
    $$1st place at AWS Community Day West Africa 2025: a study companion that brings course management, assignments, GPA tracking and AI study tools into one place.

## Features

- Semester and course management, with GPA tracking
- Assignments and course progress
- Notes and document uploads to Amazon S3
- AI summaries and question generation with Amazon Bedrock

## Architecture

Serverless on AWS: Amazon Cognito for auth (through Amplify), DynamoDB for data, S3 for files, and Lambda functions behind API Gateway, with a React and TypeScript frontend.$$,
    null, 'https://github.com/davistar21/studently', 'https://www.eyitayo.tech/studently-dashboard.jpeg',
    array['React', 'TypeScript', 'AWS Amplify', 'Cognito', 'DynamoDB', 'S3', 'Lambda', 'API Gateway', 'Bedrock'], 6
  ),
  (
    'Meridian', 'meridian', false,
    $$Election observers capture tamper-evident photo and video evidence without revealing who they are, and civil society situation rooms turn those reports into corroborated incidents and court-ready evidence.

Built for the #AI4Elections hackathon, with the finale on 15–16 December 2026 in Lagos. I owned the project setup and much of the web app (183 of 290 commits).

## Structure

- A Next.js app with the capture PWA, the situation-room dashboard and the API
- Shared Zod contracts and crypto helpers used by the client, server and verifier
- A Python analysis worker, with services run in Docker$$,
    'https://meridian-35cf9936.southafricanorth.cloudapp.azure.com/', 'https://github.com/davistar21/meridian', null,
    array['Next.js', 'TypeScript', 'PostgreSQL', 'Python', 'Docker', 'Zod', 'pnpm'], 8
  ),
  (
    'PulseID', 'pulseid', false,
    $$Static KYC says who someone was. PulseID checks who is present before money moves.

Built for Squad Hackathon 3.0 (May 2026) with team CyberForce. Identity is anchored once via BVN, then presence is renewed with lightweight, browser-based liveness checks before Squad payouts run.

## How it works

- Browser-side presence attestation with MediaPipe
- Squad sandbox for virtual accounts and payroll payouts
- Every person gets an ID like `PI-LSM-26-7K9X4M`, enforced by a Postgres check constraint and generated by a SQL function
- Separate employee and admin roles, with an operational console for admins$$,
    null, 'https://github.com/davistar21/pulse-id', null,
    array['Next.js', 'TypeScript', 'Supabase', 'PostgreSQL', 'MediaPipe', 'Squad API', 'Tailwind CSS'], 9
  ),
  (
    'Subba', 'subba', false,
    $$An event-driven recurring-billing engine built on Nomba's payment APIs.

Built for the Nomba hackathon (2026). Subba takes webhook idempotency, proration and subscription state off the hands of SaaS businesses, leaning on Nomba's virtual accounts for cardless subscriptions. I worked across the Go backend and the Next.js frontend.$$,
    'https://subba-theta.vercel.app', 'https://github.com/shemigam1/subba', null,
    array['Go', 'Next.js', 'PostgreSQL', 'Nomba API', 'Webhooks'], 10
  ),
  (
    'RevAI', 'revai', false,
    $$Revenue intelligence over transaction data, for merchants.

Built for the Enyata × Interswitch Buildathon (March 2026) with team CyberForce.

## Features

- Z-score anomaly detection, with an AI-written action card for each anomaly
- A 0–100 credit score for merchants built from their transaction history
- An assistant that answers questions using the dashboard's current state
- A 3D interface built with Three.js and GSAP$$,
    null, 'https://github.com/davistar21/rev-ai', null,
    array['Next.js', 'TypeScript', 'Three.js', 'GSAP', 'Groq', 'Drizzle', 'SQLite'], 11
  ),
  (
    'Voicer AI', 'voicer-ai', false,
    $$A multi-tenant platform for collecting speech datasets, built during my Nithub internship.

## What I built

- Recording, review and export workflows across 4 permission tiers
- Browser audio recording with the MediaRecorder API, with cross-browser MIME handling and recovery from hardware failures
- A 3-step signed-URL upload flow straight to storage
- Typed integration with the backend's OpenAPI schema, with TanStack Query handling caching and export polling$$,
    null, null, null,
    array['Next.js', 'TypeScript', 'TanStack Query', 'MediaRecorder API', 'OpenAPI'], 13
  ),
  (
    'PassEduAI Mobile', 'passeduai-mobile', false,
    $$The mobile app for PassEduAI, AI-powered CBT exam preparation for Nigerian students.

Built with Expo and React Native, using Expo Router for file-based navigation and NativeWind for styling.$$,
    'https://www.passeduai.com', null, null,
    array['Expo', 'React Native', 'TypeScript', 'Expo Router', 'NativeWind'], 14
  )
) as v(title, slug, is_featured, description, project_url, github_url, image_url, tags, order_index)
where not exists (select 1 from public.projects p where p.slug = v.slug);

-- ============================================================
-- 4. Projects: featured flags and order for existing rows
-- Featured on the homepage, in order: SEES Games Hub, Concurrent KV Store,
-- Testbench, Scoutly.
-- ============================================================

update public.projects set is_featured = true,  order_index = 4,  updated_at = now() where slug = 'scoutly';
update public.projects set is_featured = false, order_index = 7,  updated_at = now() where slug = 'neuroquest';
update public.projects set is_featured = false, order_index = 12, updated_at = now() where slug = 'nova';
update public.projects set is_featured = false, order_index = 15, updated_at = now() where slug = 'resume-ai';
update public.projects set order_index = 16, updated_at = now() where slug = 'lifeline';
update public.projects set order_index = 17, updated_at = now() where slug = 'leetflow';
update public.projects set order_index = 18, updated_at = now() where slug = 'blockedlearning';

commit;

-- ============================================================
-- Check afterwards (optional): run these to see the result.
-- ============================================================
-- select order_index, title, is_featured, project_url, github_url from public.projects order by order_index;
-- select start_date, end_date, type, title, organization from public.experience order by start_date desc;
