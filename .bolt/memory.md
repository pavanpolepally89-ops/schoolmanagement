# Project memory

## Product intent & audience

- Multi-tenant school management platform (Next.js + Supabase) for four roles: **Super Admin**, **School Admin**, **Teacher**, **Parent** — targeted at pilot-ready use with real schools.
- Full module scope: school onboarding (register → super admin approves → activate), student/class/subject/teacher management, attendance, FA1–FA4 + SA1/SA2 exams with marks entry, weighted report cards (PDF), parent portal (multi-child), homework, announcements, per-role dashboards.
- Explicitly out of scope for MVP: fee management, payroll, transport, mobile apps.
- Commercial model: SaaS subscription landing page with three monthly pricing tiers (in ₹) — Basic, Standard (marked "Most popular"), Premium; pricing shown on homepage.
- Demo data spans two schools (Sunrise, Green Valley) plus more; ~4 schools, 50 students, 6 teachers, 1100 attendance records, 72 exams, 780 marks. 10 demo accounts, password `Password123!` (e.g. platform-owner@demo.edu, admin@sunrise.edu, admin@greenvalley.edu, teacher.sunitha@sunrise.edu, teacher.deepa@greenvalley.edu, parent@sunrise.edu — parent has 2 linked children).

## Brand personality & voice

- Premium, professional commercial SaaS aesthetic — inspiration: Linear, Notion, modern education SaaS. Explicitly avoid childish school-themed graphics.

## Visual design & UX direction

- Stack: Tailwind CSS, shadcn/ui, lucide-react icons/logos, JSX (global tooling constraints live in `.bolt/prompt`).
- Palette: white/light-grey backgrounds with professional blue accent; clean sidebar; responsive layout.
- Patterns to use: modern tables with search + filters, dashboard stat cards, interactive charts, toasts, loading states, empty states, confirmation dialogs.
- Spreadsheet-style grid for marks entry; parent dashboard must be mobile-friendly with child-switcher for multiple children.

## Decisions, constraints & rationale

- **Pricing (user-set, on landing page)**: monthly plans — Basic ₹10,999; Standard ₹20,999 (highlighted as "Most popular"); Premium ₹27,999. Heading labeled "Simple monthly pricing."
- **Security is DB-enforced, not frontend-only**: Supabase RLS on all 20 tables (UUID PKs, `school_id` on every school-owned table) with helper functions `fn_current_school_id()`, `fn_current_role()`, `fn_is_super_admin()`, `fn_teacher_can_access()`. Isolation rules: school admins → own school; teachers → assigned classes/subjects; parents → linked children; super admin → platform-wide.
- Grading must use each school's configured weightages/scales — no hardcoded board scheme; never sum raw marks across different maxima.
- Attendance: statuses present/absent/late/half-day; no duplicates per student+date; bulk marking; absent ≠ zero marks in exams.
- Phase plan: 1) auth/onboarding/classes/students/teachers, 2) attendance/subjects/assignments/exams/marks, 3) parent dashboard/PDF report cards/homework/announcements/analytics. SMS/WhatsApp notifications deferred — show notification records in-app only.
- Prior session work: shared sidebar layout with role-guarded layouts; "my children" logic extracted to reusable module; TS target raised; DB client tolerant of build-time env; super admins given write access to platform settings.
- Build passes cleanly; only a harmless third-party library warning remains.

## Open questions & assumptions

- Verified via database inspection and build only — no manual click-through of live screens yet; awaiting user hands-on test of the full role workflow (registration → approval → admin config → teacher attendance/marks → parent portal → cross-school isolation test).
- Per-school data isolation assumed handled by RLS policies; real-world edge cases (e.g. teacher assigned across sections) not yet user-tested.
- Brand name, specific palette values, and typography identity not yet established beyond "blue accent, light backgrounds."
- Pricing rationale/breakdown per tier (feature gating per plan) not yet defined — assumed all features available; user hasn't specified tier-feature mapping.