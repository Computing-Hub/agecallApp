# Security & safeguarding notes

The platform serves **children**. That single fact drives most decisions below. Where a
normal SaaS would optimise for convenience, this app optimises for "what is the worst thing
that could happen to a child here, and have we removed the mechanism entirely?"

## Threat model, in priority order

| # | Risk | Control |
| --- | --- | --- |
| 1 | An adult grooming a child through the platform | **There is no private messaging feature.** Not "restricted" — absent. Communication routes are parent email and the scheduled lesson itself. Nothing to abuse. |
| 2 | A student's sensitive learning information leaking to another family | Ownership checks on every read. `LearningPreference` is a separate table, readable only by the assigned tutor and admins, and every read is audit-logged. |
| 3 | Account takeover of a parent account (holds billing + child data) | scrypt password hashing, rate-limited login, httpOnly session cookie, no session data in localStorage. |
| 4 | A child's account being used to reach other children's data | The `STUDENT` role can read only rows scoped to its own `studentId`; it has no listing endpoints at all. |
| 5 | Arbitrary code execution from the coding workspace | Student Python never touches the server. It is interpreted client-side with a step budget; the Phase 2 upgrade path is a Web Worker, still client-side. |
| 6 | Over-collection of data we then have to protect | The questionnaire asks educational questions only. No diagnoses, no medical fields, no EHCP uploads. The safest data is the data you never collected. |

## Implemented in Phase 1

- **Authentication** — `lib/auth/password.ts` (scrypt, per-password random salt,
  `timingSafeEqual` comparison), `lib/auth/session.ts` (JWT via `jose`, HS256, httpOnly +
  sameSite=lax + secure-in-production cookie, 7-day expiry).
- **Authorisation** — `lib/auth/guards.ts` exposes `requireUser`, `requireRole`,
  `requireStudentAccess`, `requireParentAccessToStudent`. Guards run **server-side** in
  route layouts and again inside every Server Action. Client-side role checks only ever
  hide UI.
- **Input validation** — Zod schemas in `lib/validation.ts`; a Server Action that receives
  a `FormData` parses it before anything else and returns field errors on failure.
- **CSRF** — Server Actions are same-origin POSTs with Next's built-in origin check, plus
  `sameSite=lax` cookies. No first-party JSON API exists to be forged against.
- **XSS** — no user-supplied or database-supplied value is ever rendered as markup. All
  such text goes through React's escaping. There is exactly one `dangerouslySetInnerHTML`
  in the codebase (`components/a11y/display-mode.tsx`), and it renders a hardcoded string
  constant — the no-flash script that re-applies the visitor's chosen display mode before
  paint. It interpolates nothing. A CSP `script-src` without `'unsafe-inline'` would be
  stricter still and is a Phase 2 nonce change.
- **Rate limiting** — `lib/rate-limit.ts`, a fixed-window counter keyed by route + identity
  hint, applied to login and public form submissions. In-process, therefore per-instance;
  a shared store (Redis/Postgres) is required before horizontal scaling. Documented, not
  pretended away.
- **Audit logging** — `lib/audit.ts` records `LOGIN`, `LOGIN_FAILED`, `BOOKING_CREATED`,
  `PREFERENCES_VIEWED`, `FEEDBACK_ADDED` with actor, subject, and time.
- **Secrets** — read only in server modules through `lib/env.ts`. Nothing sensitive is
  `NEXT_PUBLIC_`. `AUTH_SECRET` is mandatory in production; the app throws at boot without
  it rather than silently signing with a default.
- **Storage safety valve** — the in-memory repository refuses to start in production
  without `DATABASE_URL`.

## Verified in a browser

Not asserted from reading the code — driven with Playwright against a running server:

- All four protected routes redirect to `/login` when signed out.
- Each of the four roles lands on its own area and is bounced off the other three.
- A wrong password returns one generic message and never says which half was wrong.
- A tutor's admin page never fetches enquiries or the audit log.
- Stripping the client-side `required` attributes and posting an empty booking is rejected
  server-side with plain-language messages.
- axe-core reports zero WCAG 2.0/2.1/2.2 A and AA violations across all 20 pages.

## Known limitations (honest list)

- The in-memory repository is a prototype store: it resets on restart, and there is no
  encryption at rest because there is no rest. PostgreSQL + Prisma is the production target.
- Rate limiting is per-process.
- There is no email verification, no password reset, and no MFA yet. Phase 2.
- Demo accounts ship with published passwords for evaluation. `docs/` and the login page
  both say so. Do not deploy the seed to production — it is refused there anyway.
- The Prisma adapter is not written yet, so "the schema is the production target" is a
  design commitment, not running code.
- The CSP allows `'unsafe-inline'` for scripts and styles. A nonce-based policy is a Phase 2
  change; `'unsafe-eval'` is already development-only.

## Safeguarding decisions baked into the product

- A student record cannot exist without a guardian link (`Guardianship`).
- Consent is a timestamped field on `Guardianship`, not a checkbox that vanishes.
- Under-13 accounts are created by staff; there is no self-serve child signup.
- Recording policy, communication policy and online-lesson expectations are published
  pages, not buried PDFs.
- A parent can see their own child's data; the UI never lists other students to a parent.
