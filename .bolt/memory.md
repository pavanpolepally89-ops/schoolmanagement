# Project memory

## Product intent & audience

- Multi-tenant school management platform named **SchoolStack** (Next.js + Supabase) for four roles: **Super Admin**, **School Admin**, **Teacher**, **Parent** — targeted at pilot-ready use with real schools.
- Full module scope: school onboarding (register → super admin approves → activate), student/class/subject/teacher management, attendance, FA1–FA4 + SA1/SA2 exams with marks entry, weighted report cards (PDF), parent portal (multi-child), homework, announcements, per-role dashboards.
- Out of scope for MVP: fee management, payroll, transport, native mobile apps (PWA covers mobile install).
- Commercial model: SaaS landing page with three monthly pricing tiers (in ₹) — Basic, Standard ("Most popular"), Premium.
- Demo data: ~4 schools (Sunrise, Green Valley, etc.), 50 students, 6 teachers, 1100 attendance records, 72 exams, 780 marks; 10 demo accounts, password `Password123!` (platform-owner@demo.edu, admin@sunrise.edu, admin@greenvalley.edu, teacher.sunitha@sunrise.edu, teacher.deepa@greenvalley.edu, parent@sunrise.edu — parent has 2 linked children). All four roles verified able to log in.
- **Parents must not see percentages** — all parent-facing scores shown as "18 / 20" style; parent dashboard avg shown as score out of 100 without % symbol.
- Telangana CCE context: FA max 20 / SA max 80; CCE grades (A1–E) and 10-point GPA calculated on report cards; CSV exports formatted for Telangana ISMS reporting.

## Brand personality & voice

- Premium, professional commercial SaaS aesthetic — inspiration: Linear, Notion, modern education SaaS. Avoid childish school-themed graphics.
- Brand name "SchoolStack" established; blue theme with graduation-cap mark (login screen branding).

## Visual design & UX direction

- Stack: Tailwind CSS, shadcn/ui, lucide-react icons/logos, JSX (global tooling constraints live in `.bolt/prompt`).
- Palette: white/light-grey backgrounds with professional blue accent; clean sidebar; responsive layout.
- Patterns: modern tables with search + filters, dashboard stat cards, interactive charts, toasts, loading/empty states, confirmation dialogs.
- Spreadsheet-style grid for marks entry; parent dashboard mobile-friendly with child-switcher.
- **Responsive rules established**: tables scroll horizontally with sticky first (student name) column on small screens; touch targets ≥44px with larger text to prevent mobile zoom; chart labels rotated on narrow screens; child-switcher/buttons wrap; mobile nav is a drawer.
- PWA layer: app manifest, blue graduation-cap icon with maskable variant, full-screen standalone display, theme-color matching blue, viewport meta for correct mobile rendering, lightweight offline service worker registered from a dedicated client component (root layout is a server component).

## Decisions, constraints & rationale

- **Pricing**: monthly — Basic ₹10,999; Standard ₹20,999 ("Most popular"); Premium ₹27,999; heading "Simple monthly pricing."
- **WhatsApp = click-to-chat, no gateway** (explained to user): external prefilled `wa.me` links; app cannot auto-send, admin/teacher presses send per chat. WhatsApp Business API provider deferred until user requests it.
  - **Announcements**: school admin posting to Parents/Everyone sees checkbox "Also send as WhatsApp message to all parents"; after posting, prefilled chats open for each parent phone from student records; duplicate numbers (multi-child families) sent once; each broadcast recorded in in-app notification records.
  - **Attendance**: "Send WhatsApp alert" button when absentees exist → prefilled absence message per absent student's parent.
- **Security is DB-enforced**: Supabase RLS on all 20 tables (UUID PKs, `school_id` on school-owned tables) with helpers `fn_current_school_id()`, `fn_current_role()`, `fn_is_super_admin()`, `fn_teacher_can_access()`. Isolation: admins → own school; teachers → assigned classes/subjects; parents → linked children; super admin → platform-wide.
- **Teacher–school model (explained to user)**: teachers never self-signup; school admin creates classes/subjects and assigns teachers; teachers see only their school's assigned classes/subjects, enforced by RLS.
- Grading uses each school's configured weightages/scales — no hardcoded board scheme; never sum raw marks across different maxima.
- Attendance: present/absent/late/half-day; no duplicates per student+date; bulk marking; defaults all students to "Present" on date load with quick toggles; absent ≠ zero marks; "AB" allowed in marks entry; scores capped at exam max.
- Parent results print stylesheet produces clean progress card with school logo/name; PDF report card also uses school logo uploaded in school settings.
- Phase plan: 1) auth/onboarding/classes/students/teachers, 2) attendance/subjects/assignments/exams/marks, 3) parent dashboard/PDF report cards/homework/announcements/analytics. SMS deferred — in-app notification records only (WhatsApp handled via click-to-chat above).
- Prior session work: role-guarded sidebar layouts; reusable "my children" module; DB client tolerant of build-time env; super admins have write access to platform settings.
- PWA implemented as installable PWA (manifest + meta + service worker in root layout); install options appear after next publish.
- Build passes cleanly; only a harmless third-party library warning remains.

## Open questions & assumptions

- No manual click-through of live screens yet; awaiting user hands-on test of full role workflow, WhatsApp flows, and PWA install post-publish.
- Cross-school isolation edge cases (e.g. teacher across sections) assumed handled by RLS, not user-tested.
- Specific palette values and typography identity not yet fixed beyond "blue accent, light backgrounds."
- Tier-feature mapping for pricing not defined — assumed all features available on all plans.
- Whether percentage removal should extend to admin/teacher views (currently only parent-facing views changed).
- Parent phone numbers assumed stored/reliable on student records; no validation/formatting strategy for international numbers yet.
- Whether user will later want WhatsApp Business API for automated bulk sending — deferred, revisit on request.