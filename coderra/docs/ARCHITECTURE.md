# Coderra Neurodiverse Computing — Architecture

> _Learn computing differently._

This document is the plan that the Phase 1 MVP in this directory implements. It is written
before the code so that the build is incremental and reviewable rather than a code dump.

Every decision here is measured against one product principle:

> **Does this make learning easier or harder for the student?**

---

## 1. Context

Coderra Neurodiverse Computing is a new **course/service line** for the existing
`coderra.je` tuition business (Jersey, Channel Islands), which already sells other courses
and processes payments. This app is therefore built so it can either:

- run standalone at `coderra.je/neurodiverse` (or a subdomain), or
- be lifted into the main `coderra.je` codebase — all of its business logic sits behind
  interfaces (`data`, `auth`, `payments`, `email`, `ai`) rather than being welded to a
  framework page.

It lives in `coderra/` inside this repository and is completely independent of the AgeCall
PWA at the repository root. It does not share a build, dependencies, or deployment.

---

## 2. Proposed architecture

### 2.1 Layers

```
┌───────────────────────────────────────────────────────────────┐
│  app/  — Next.js App Router: routing, layouts, RSC pages      │
│         Server Components read; Server Actions write.         │
├───────────────────────────────────────────────────────────────┤
│  components/ — presentational UI + design system              │
│                (no data access, no business rules)            │
├───────────────────────────────────────────────────────────────┤
│  lib/services/ — business logic (booking, enrolment,          │
│                  progress, onboarding, enquiry)               │
│                  This layer is framework-agnostic.            │
├───────────────────────────────────────────────────────────────┤
│  lib/data/     — repository interfaces + adapters             │
│  lib/auth/     — sessions, password hashing, RBAC             │
│  lib/payments/ — PaymentProvider interface + adapters         │
│  lib/email/    — Mailer interface + adapters                  │
│  lib/ai/       — CodeCoach interface + adapters               │
│  lib/runtime/  — PythonRunner interface + adapters            │
├───────────────────────────────────────────────────────────────┤
│  prisma/schema.prisma — the production PostgreSQL schema      │
└───────────────────────────────────────────────────────────────┘
```

**The rule that keeps this maintainable:** a React component never imports Prisma, and a
service never imports React. Pages call services; services call repositories; repositories
are the only thing that knows where data physically lives.

### 2.2 Why a repository interface instead of calling Prisma directly

The MVP has to be runnable by anyone who clones it — a tutor, a designer, a future
developer — with `npm install && npm run dev` and **no database to provision**. So:

| Adapter | When it is used | Status |
| --- | --- | --- |
| `MemoryRepository` | default; seeded demo dataset, in-process | **built (Phase 1)** |
| `PrismaRepository` | when `DATABASE_URL` is set | schema authored, adapter is Phase 2 |

`lib/data/index.ts` picks the adapter on first use, behind a proxy, rather than at import
time — a production build must not require a database, but a running server must not
silently get the wrong store either. Because every service depends on the `Repository`
interface and not on either implementation, swapping in PostgreSQL later is a config
change, not a rewrite.

The memory adapter is explicitly a **prototype store**: it resets on server restart, and it
is refused in production (`NODE_ENV=production` without `DATABASE_URL` throws on the first
request) so nobody accidentally ships children's data to a store that forgets it. The same
lazy pattern applies to `AUTH_SECRET`, for the same reason.

### 2.3 Rendering strategy

- Public marketing pages: **static** React Server Components. No client JavaScript beyond
  the small interactive islands (nav disclosure, accessibility menu, FAQ accordions).
- Authenticated dashboards: **dynamic** Server Components that read the session cookie.
- Mutations: **Server Actions** with Zod validation. No hand-rolled `fetch` + JSON API for
  first-party forms, so there is no unauthenticated API surface to forget about.
- The interactive lesson workspace is the one genuinely client-heavy screen; the code
  editor and the Python runner are client components loaded only on that route.

---

## 3. Folder structure

```
coderra/
├─ docs/
│  ├─ ARCHITECTURE.md        ← this file
│  └─ SECURITY.md            ← threat model + safeguarding decisions
├─ prisma/
│  └─ schema.prisma          ← PostgreSQL schema (production target)
├─ public/
├─ src/
│  ├─ app/
│  │  ├─ (marketing)/        ← public site, shared marketing shell
│  │  │  ├─ page.tsx                       "/"
│  │  │  ├─ programmes/page.tsx
│  │  │  ├─ explorer/page.tsx
│  │  │  ├─ coder/page.tsx
│  │  │  ├─ gcse/page.tsx
│  │  │  ├─ how-we-teach/page.tsx
│  │  │  ├─ pricing/page.tsx
│  │  │  ├─ about/page.tsx
│  │  │  ├─ parents/page.tsx
│  │  │  ├─ book/page.tsx
│  │  │  ├─ contact/page.tsx
│  │  │  ├─ safeguarding/page.tsx
│  │  │  ├─ privacy/page.tsx
│  │  │  └─ terms/page.tsx
│  │  ├─ login/page.tsx
│  │  ├─ student/
│  │  │  ├─ dashboard/page.tsx
│  │  │  └─ lesson/[id]/page.tsx
│  │  ├─ parent/dashboard/page.tsx
│  │  ├─ admin/page.tsx
│  │  ├─ layout.tsx
│  │  └─ globals.css
│  ├─ components/
│  │  ├─ ui/                 ← Button, Card, Field, Callout, Badge…
│  │  ├─ marketing/          ← Hero, ProgrammeCard, TeachingCycle…
│  │  ├─ learn/              ← LessonPlayer, CodeEditor, OutputPane…
│  │  └─ a11y/               ← AccessibilityMenu, SkipLink
│  ├─ lib/
│  │  ├─ auth/               ← session.ts, password.ts, rbac.ts, guards.ts
│  │  ├─ data/               ← types.ts, repository.ts, memory.ts, seed/
│  │  ├─ services/           ← booking.ts, onboarding.ts, progress.ts…
│  │  ├─ payments/           ← provider.ts, manual.ts, stripe.ts (stub)
│  │  ├─ email/              ← mailer.ts, console.ts
│  │  ├─ ai/                 ← code-coach.ts, heuristic.ts
│  │  ├─ runtime/            ← python/ (runner interface + adapters)
│  │  ├─ content/            ← programmes, pricing, FAQs, lesson content
│  │  └─ audit.ts, env.ts, validation.ts
│  └─ middleware-free auth: guards live in layouts + actions
└─ package.json
```

---

## 4. Database schema

Full DDL lives in `prisma/schema.prisma`. The shape and, more importantly, the
**data-minimisation decisions**:

### Identity
- **User** — one row per person who can sign in. `email`, `passwordHash`, `role`,
  `displayName`. Roles: `ADMIN | TUTOR | PARENT | STUDENT`.
- **ParentProfile** — billing contact details, phone, address country. Attached to a User.
- **StudentProfile** — `firstName`, `yearGroup`, `approxAge`, optional `dateOfBirth`.
  **No surname is required** for a student, and no medical data is stored anywhere.
- **TutorProfile** — bio, qualifications, DBS status/date, training.
- **Guardianship** — the parent↔student link, with `isPrimary` and `consentGivenAt`.
  A student record cannot exist without at least one guardian.

### Learning
- **Programme** (Explorer / Coder / GCSE) → **Course** → **Lesson** → **Activity**.
  `Course` carries an optional `examBoard` (`OCR | AQA | NONE`) so GCSE pathways can
  diverge later without a schema change.
- **Enrolment** — student ↔ course, with format (`ONE_TO_ONE | SMALL_GROUP`) and status.
- **Session** (a scheduled class) — course, tutor, start, duration, capacity, format.
- **Booking** — parent books a Session for a Student; `INTRO | SMALL_GROUP | ONE_TO_ONE`.
- **Attendance** — booking outcome, recorded by a tutor.
- **ProgressRecord** — per student, per activity: `status`, `attempts`, `completedAt`.
  Deliberately **not** a score. Progress is personal, never comparative.
- **TutorFeedback** — free text, visible to the parent and the student.
- **Achievement** — small, non-competitive, effort-based.

### Commerce
- **Payment** — amount in minor units, currency `GBP`, `provider` string,
  `providerRef`, `status`. No card data ever touches this schema.

### Sensitive
- **LearningPreference** — the onboarding questionnaire answers. Held in its **own table**,
  not on `StudentProfile`, so that access can be restricted to the assigned tutor + admin
  and so it can be deleted independently on request. Fields are *educational*
  (what helps concentration, preferred instruction format, reasonable adjustments), never
  diagnostic. There is no "diagnosis" or "condition" column, by design.
- **Enquiry** — pre-account parent enquiries.
- **AuditLog** — actor, action, subject, timestamp for consequential actions.

### Deliberately NOT stored
Diagnoses, EHCP contents, medical notes, therapy history, school SEND records,
free-text about a child's difficulties beyond what the tutor needs to plan a lesson.
The questionnaire is worded to collect teaching-relevant information only.

---

## 5. User journeys

**Parent — discover to booked (the money path)**
`/` → "Find the right programme" → `/programmes` → `/coder` → `/pricing` →
`/book` (choose Introductory Session → date/time → child details) → confirmation →
optional account creation → `/parent/dashboard`.

**Parent — onboarding**
After booking, `/parents/onboarding` asks the learning-preferences questionnaire. Every
question is skippable. The answers go to the assigned tutor before the first session.

**Student — a lesson**
`/login` → `/student/dashboard` (one "Today's Mission", previous/next lesson, progress
"Step 2 of 5") → `/student/lesson/[id]` → the five-step player
(Watch → Try → Modify → Debug → Create) with the coding workspace → step complete →
back to the dashboard with progress advanced.

**Tutor/Admin**
`/admin` → students, parents, sessions, bookings, attendance, capacity, feedback.

**Anonymous → account**
No self-serve student sign-up. Student accounts are created by staff, always attached to a
guardian.

---

## 6. Authentication strategy

- **Credentials only** in Phase 1 — email + password, hashed with `scrypt` (Node built-in,
  no native dependency), 16-byte random salt, stored as `scrypt$N$r$p$salt$hash`, compared
  with `timingSafeEqual`.
- **Session** = a signed **JWT in an httpOnly cookie** (`jose`, HS256), containing only
  `sub`, `role`, `name`, `sid`. `httpOnly`, `sameSite=lax`, `secure` in production, 7-day
  expiry, path `/`. Nothing sensitive is in the token; it is an identifier, not a data store.
- **`AUTH_SECRET`** is required in production and the app refuses to boot without it. In
  development a fixed dev-only secret is used and a warning is logged.
- **No middleware-only protection.** Next.js middleware is a routing convenience, not a
  security boundary. Every protected route re-reads the session **server-side** in its
  layout, and every Server Action re-checks the role before it does anything. A client-side
  role check exists only to hide UI, never to permit an operation.
- **Student sign-in is deliberately low-friction** (short password, no email verification
  loop) because the account holder may be 9 years old — the compensating control is that a
  student account can read only its own lessons and can write only its own progress.

**Route → required role**

| Route | Role |
| --- | --- |
| `/`, `/programmes`, `/book`, … | public |
| `/student/**` | `STUDENT` (or `ADMIN` previewing) |
| `/parent/**` | `PARENT` |
| `/admin/**` | `ADMIN`, `TUTOR` (tutor sees a reduced view) |

---

## 7. Security considerations

Detailed in `docs/SECURITY.md`. Summary of what Phase 1 actually implements:

- Server-side authorisation on every protected page **and** every mutation.
- Ownership checks, not just role checks: a parent may read a student only through a
  `Guardianship` row; a student may read only their own progress.
- Zod validation on every Server Action input; no unvalidated object ever reaches a service.
- Passwords via scrypt + `timingSafeEqual`; no password ever logged or returned.
- httpOnly/sameSite/secure cookies; CSRF is covered by SameSite + Next's Server Action
  origin check.
- XSS: no `dangerouslySetInnerHTML` anywhere; user text renders as text.
- Rate limiting on login and on public form submissions (in-memory token bucket in Phase 1,
  documented as needing a shared store when multi-instance).
- Audit logging for login, booking, feedback, and any access to learning preferences.
- **No unmoderated tutor↔child messaging exists in the product.** There is no direct-message
  feature to secure, which is the strongest possible control.
- Secrets only ever read server-side via `lib/env.ts`; nothing sensitive is prefixed
  `NEXT_PUBLIC_`.

---

## 8. MVP feature list (Phase 1 — what is built here)

1. **Public website** — all 18 routes from the brief, responsive and accessible.
2. **Programme pages** — Explorer, Coder, GCSE, plus the programmes index and pricing.
3. **Accessible responsive design** — WCAG 2.2 AA intent: semantic landmarks, visible
   focus, skip link, 44px+ targets, reduced-motion support, and a user-controlled display
   mode (Standard / Low distraction / Larger text) persisted locally.
4. **Parent enquiry + onboarding questionnaire** — validated Server Actions.
5. **Booking prototype** — intro / small group / one-to-one, real availability from the
   data layer, spaces remaining, price, behind a `PaymentProvider` abstraction.
6. **Authentication foundation** — credentials, sessions, RBAC, guards, audit log.
7. **Student dashboard** — today's mission, previous/current/next, progress, achievements.
8. **Parent dashboard** — upcoming sessions, programme, progress, feedback, payments.
9. **Interactive coding lesson** — the five-step player plus a three-pane workspace with a
   real, sandboxed Python runner (see §9) and a non-answer-giving Code Coach.
10. **Database architecture** — the Prisma schema above, plus the repository seam.

**Phase 2** (not built): live scheduling, real payments, tutor management UI, richer
progress analytics, course authoring, Pyodide, an LLM-backed Code Coach, parent reports,
transactional email.
**Phase 3**: full LMS, GCSE curriculum mapping, adaptive pathways, micro:bit projects,
portfolios, certificates, school accounts.

---

## 9. Two abstractions worth explaining

### `PythonRunner` — how code runs safely

Untrusted student code is **never** executed on the server. `lib/runtime/python` defines:

```ts
interface PythonRunner {
  readonly id: string
  run(source: string, opts?: { timeoutMs?: number }): Promise<RunResult>
}
```

- **`localPythonRunner`** (built) — a small, self-contained interpreter for the teaching
  subset of Python (variables, numbers/strings/booleans, `input`-free `print`, f-strings,
  arithmetic, comparisons, `if/elif/else`, `while`, `for … in range`, lists, functions).
  It runs in the browser, has a step budget so a runaway loop cannot hang the tab, and has
  no access to the network, the DOM, or the filesystem. It gives real error messages
  because *debugging is part of the lesson*.
- **`pyodideRunner`** (Phase 2) — full CPython via WebAssembly in a **Web Worker**, so it
  is memory-isolated and terminable. Same interface, so the lesson code does not change.

The interpreter exists because the alternative — shipping a 10MB CDN download before a
9-year-old can print "Hello" — fails the product principle.

### `CodeCoach` — scaffolding, not answers

```ts
interface CodeCoach {
  readonly id: string
  respond(ctx: CoachContext): Promise<CoachReply>   // { message, kind, followUp? }
}
```

The MVP ships `heuristicCoach`: it inspects the activity's expected concepts, the student's
source, and the last runtime error, and returns a **question or a hint**, escalating only
after repeated attempts — never the completed line. An `LlmCoach` can be added later behind
the same interface with a system prompt that enforces the same escalation ladder. No paid
AI API is called in Phase 1.


---

## 10. What was built, against this plan

Every Phase 1 item in §8 is implemented and verified in a browser. Points where the build
taught us something the plan did not anticipate:

- **Lazy environment and adapter resolution.** Both guards originally ran at module load,
  which meant `next build` demanded production secrets. They now resolve on first use:
  the build needs nothing, and a misconfigured server still fails on its first request.
- **scrypt needed an explicit `maxmem`.** At N=2^15, r=8 it wants exactly Node's default
  32MB limit and fails. Stated explicitly rather than quietly lowering the cost factor.
- **The dashboard could pick an empty lesson.** A lesson that exists in the plan but has no
  activities authored yet showed "step 0 of 0" and led to a dead end. Lesson selection now
  skips lessons without content and flags them so the dashboard does not link to them.
- **The code editor was a keyboard trap.** Tab has to indent in a Python editor, but a Tab
  that never moves focus fails WCAG 2.1.2. Escape now arms an escape hatch that the next
  Tab uses, and the hint line under the editor says so as it changes.
- **A custom `wide` breakpoint (1340px) was needed.** Six plain-language navigation links do
  not fit beside the logo and the booking button at Tailwind's `xl` (1280px). Plain-language
  navigation was the requirement, so the breakpoint moved rather than the wording.
- **Validation messages leaked validator internals** when the client-side `required`
  attributes were stripped and an empty form posted. Every schema now normalises a missing
  field before validating.

Verification performed: TypeScript strict with zero errors; 26 interpreter checks; a
production build; axe-core across all 20 pages including signed-in ones with zero WCAG
2.0/2.1/2.2 A and AA violations; horizontal-overflow checks at 320, 375, 768, 1280, 1320,
1366 and 1440px; and a full browser walk of every route, all four roles, cross-role access,
and every form.
