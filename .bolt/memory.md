# Project memory

## Product intent & audience

- Multi-tenant school management platform named **SchoolStack** (Next.js + Supabase) for four roles: **Super Admin**, **School Admin**, **Teacher**, **Parent** — targeted at pilot-ready use with real schools.
- Full module scope: school onboarding (register → super admin approves → activate), student/class/subject/teacher management, attendance, FA1–FA4 + SA1/SA2 exams with marks entry, weighted report cards (PDF), parent portal (multi-child), homework, announcements, per-role dashboards.
- Out of scope for MVP: fee management, payroll, transport, native mobile apps (PWA covers mobile install).
- Commercial model: SaaS landing page with three monthly pricing tiers (in ₹) — Basic, Standard ("Most popular"), Premium.
- Demo data: ~4 schools (Sunrise, Green Valley, etc.), 50 students, 6 teachers, 1100 attendance records, 72 exams, 780 marks; 10 demo accounts, password `Password123!` (platform-owner@demo.edu, admin@sunrise.edu, admin@greenvalley.edu, teacher.sunitha@sunrise.edu, teacher.deepa@greenvalley.edu, parent@sunrise.edu — parent has 2 linked children). All four roles verified able to log in.

## Brand personality & voice

- Premium, professional commercial SaaS aesthetic — inspiration: Linear, Notion, modern education SaaS. Avoid childish school-themed graphics.
- Brand name "SchoolStack" established; blue theme with graduation-cap mark (login screen branding).

## Visual design & UX direction

- Stack: Tailwind CSS, shadcn/ui, lucide-react icons/logos, JSX (global tooling constraints live in `.bolt/prompt`).
- Palette: white/light-grey backgrounds with professional blue accent; clean sidebar; responsive layout.
- Patterns: modern tables with search + filters, dashboard stat cards, interactive charts, toasts, loading/empty states, confirmation dialogs.
- Spreadsheet-style grid for marks entry; parent dashboard mobile-friendly with child-switcher.
- PWA layer: app manifest, blue graduation-cap icon with maskable variant, full-screen standalone display, theme-color matching blue, viewport meta for correct mobile rendering, lightweight offline service worker (caches visited pages + core assets) registered from a dedicated client component (root layout is a server component).

## Decisions, constraints & rationale

- **Pricing**: monthly — Basic ₹10,999; Standard ₹20,999 ("Most popular"); Premium ₹27,999; heading "Simple monthly pricing."
- **Security is DB-enforced**: Supabase RLS on all 20 tables (UUID PKs, `school_id` on school-owned tables) with helpers `fn_current_school_id()`, `fn_current_role()`, `fn_is_super_admin()`, `fn_teacher_can_access()`. Isolation: admins → own school; teachers → assigned classes/subjects; parents → linked children; super admin → platform-wide.
- Grading uses each school's configured weightages/scales — no hardcoded board scheme; never sum raw marks across different maxima.
- Attendance: present/absent/late/half-day; no duplicates per student+date; bulk marking; absent ≠ zero marks.
- Phase plan: 1) auth/onboarding/classes/students/teachers, 2) attendance/subjects/assignments/exams/marks, 3) parent dashboard/PDF report cards/homework/announcements/analytics. SMS/WhatsApp deferred — in-app notification records only.
- Prior session work: role-guarded sidebar layouts; reusable "my children" module; DB client tolerant of build-time env; super admins have write access to platform settings.
- **PWA requested by user ("make current school stack as app")**: implemented as installable PWA (no native apps in MVP scope); manifest + meta + service worker wired in root layout; no runtime behavior changes. PWA install options appear after next publish.
- Build passes cleanly; only a harmless third-party library warning remains.

## Open questions & assumptions

- No manual click-through of live screens yet; awaiting user hands-on test of full role workflow (registration → approval → admin config → teacher attendance/marks → parent portal → cross-school isolation) and PWA install flow post-publish.
- Cross-school isolation edge cases (e.g. teacher across sections) assumed handled by RLS, not user-tested.
- Specific palette values and typography identity not yet fixed beyond "blue accent, light backgrounds."
- Tier-feature mapping for pricing not defined — assumed all features available on all plans.