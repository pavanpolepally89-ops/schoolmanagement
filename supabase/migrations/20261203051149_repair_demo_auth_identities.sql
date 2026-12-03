/*
# Repair seeded demo email identities

1. Purpose
- Restore the email identity records required by Supabase Auth for seeded demo accounts.
- This fixes password sign-in for demo school admins, teachers, and parents.

2. Data changes
- Inserts one `email` identity for each auth user that does not already have one.
- Uses the existing auth user id and email address; no user accounts or passwords are changed.
- Existing identity rows are left untouched, so the migration is safe to re-run.

3. Security
- Identity records are created only for existing rows in `auth.users`.
- No public table access, RLS policy, role, or permission is changed.

4. Important notes
- Supabase Auth needs an email identity in addition to the password stored on `auth.users`.
- This migration repairs the seeded accounts without exposing credentials or creating additional accounts.
*/

insert into auth.identities (
  id,
  user_id,
  provider_id,
  identity_data,
  provider,
  last_sign_in_at,
  created_at,
  updated_at
)
select
  gen_random_uuid(),
  u.id,
  u.email,
  jsonb_build_object(
    'sub', u.id::text,
    'email', u.email,
    'email_verified', true
  ),
  'email',
  now(),
  now(),
  now()
from auth.users u
where u.email is not null
  and not exists (
    select 1
    from auth.identities i
    where i.user_id = u.id
      and i.provider = 'email'
  )
  and not exists (
    select 1
    from auth.identities i
    where i.provider = 'email'
      and i.provider_id = u.email
  );