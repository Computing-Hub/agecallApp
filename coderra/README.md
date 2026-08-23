# Coderra Neurodiverse Computing

> _Learn computing differently._

Specialist online Computer Science tuition for children and teenagers who find a
conventional classroom difficult. A new course/service line for the `coderra.je` tuition
business, built as a standalone Next.js app so it can run on its own or be lifted into the
main site later.

This is the **Phase 1 MVP**. It is a working application, not a prototype of one: the
public site, the booking flow, authentication, both dashboards and a real interactive
coding lesson all function end to end.

> **Note on this repository.** This directory is self-contained. The repository root holds
> AgeCall, an unrelated static PWA — the two share nothing but a git history.

---

## Running it

```bash
cd coderra
npm install
npm run dev          # http://localhost:3001
```

No database and no environment variables are needed to run the MVP in development. It boots
on a seeded in-memory store, which resets whenever the server restarts and **refuses to run
in production** — see [Data storage](#data-storage) below.

To demo the *production build* on that same store, opt in explicitly:

```bash
npm run build
AUTH_SECRET=$(openssl rand -base64 32) \
  ALLOW_MEMORY_STORE_IN_PRODUCTION=true npm run start
```

```bash
npm run build        # production build
npm run start        # serve the production build (see the note below)
npm run lint         # tsc --noEmit, strict
npm run check:python # checks for the teaching Python interpreter
```

### Demo accounts

Shown on the sign-in page too. Each role sees a different area.

| Role | Email | Password |
| --- | --- | --- |
| Student | `alex@example.com` | `student-demo` |
| Parent | `parent@example.com` | `parent-demo` |
| Tutor | `tutor@coderra.je` | `tutor-demo` |
| Admin | `admin@coderra.je` | `admin-demo` |

These are safe to publish because they only exist in the in-memory store, which cannot run
in production.

---

## How to test each feature

Everything below is checkable by hand in a few minutes.

### 1. The public site

Visit `/`, `/programmes`, `/explorer`, `/coder`, `/gcse`, `/how-we-teach`, `/pricing`,
`/about`, `/parents`, `/contact`, `/safeguarding`, `/privacy`, `/terms`.

Check that each has one `<h1>`, that pressing **Tab** on any page focuses "Skip to main
content" first, and that every focused element has a visible outline.

### 2. Display modes

Click **Display** in the header and choose **Low distraction**. The decorative code sample
on the homepage disappears and nothing animates. Choose **Larger text** — everything scales,
buttons included. Reload the page: your choice survives, with no flash of the wrong mode.

### 3. Responsive layout

Resize to 320px, 375px, 768px, 1280px and 1440px. Nothing should scroll sideways at any
width. The navigation collapses to a menu button below 1340px.

### 4. Booking

Go to `/book`.

- Submit with nothing filled in — the browser blocks it.
- Open devtools and remove the `required` attributes, then submit: the **server** rejects it
  with plain-language messages ("Please choose a session from the list above.").
- Choose an introductory session, fill the form, tick consent, submit. You get a
  confirmation with a reference, and the payment line reflects the configured provider
  (`manual` by default, so it says nothing is charged now).
- Go back to `/book`: a small-group session you booked shows one fewer space remaining.

### 5. Enquiry and onboarding

`/contact` submits and confirms. `/parents/onboarding` is the questionnaire — note that
every question except the child's first name is optional, and that there is no question
anywhere about a diagnosis, medication or an EHCP. Submitting logs the mail that would have
been sent to the server console (`MAILER=console`).

### 6. Authentication and roles

- Visit `/student/dashboard` signed out → redirected to `/login`. Same for `/parent/dashboard`
  and `/admin`.
- Sign in as each demo account: each lands on its own area, and visiting either of the other
  two areas bounces it back.
- Sign in with a wrong password → "Email or password not recognised." It never says which
  half was wrong.
- Sign in as the tutor: the admin page loads without the enquiries or audit-log sections,
  because those are admin-only and are not even fetched for a tutor.

### 7. Student dashboard

Sign in as Alex. The dashboard shows one **Today's Mission**, the five steps with the next
one marked, previous/current/next lesson, and effort-based achievements. There is no score
and no comparison with any other student anywhere on the page.

### 8. The interactive lesson — the one to actually try

From the dashboard, open the lesson.

- **Step 1 (Watch)** — press **Run**. It prints `It's warm today!`.
- **Step 3 (Modify)** — change `28` to `12` and Run. The other branch prints.
- **Step 4 (Debug)** — press **Run** without touching anything. It reports a `SyntaxError`
  on **line 3**, and line 3 is highlighted in the gutter. Add the missing `:` and Run again.
- Press **Hint**, then **"That did not help — say more"** repeatedly. The Code Coach
  escalates: where to look → a question → a hint → what the error means. **It never writes
  the answer**, which is the whole point of the feature.
- Try `print(6 / 2)` — prints `3.0`. Then `print(7 // 2)` — prints `3`. The interpreter
  distinguishes int from float because a learner can see the difference.
- Try `while True: pass` — it stops with a friendly message about the loop rather than
  freezing the tab.
- Press **"I have finished this step"**, return to the dashboard: progress has advanced and
  an achievement may have been awarded.

Keyboard check: focus the editor, press **Tab** — it indents four spaces. Press **Escape**
then **Tab** — focus moves out to the Run button. The hint line under the editor updates to
say so. It is not a keyboard trap.

### 9. Parent dashboard

Sign in as the parent. Upcoming sessions, current programme, attendance, tutor feedback,
achievements and payments — all for their own children only. There is nothing on the page
that lists, counts or hints at another family.

### 10. Admin

Sign in as admin: capacity per session, students, enquiries and the audit log. Note that
learning preferences are **not** listed — they are opened one student at a time and every
opening is audited.

---

## Automated checks

```bash
npm run lint          # TypeScript, strict, zero errors
npm run check:python  # 26 interpreter checks
npm run build         # production build
```

The interpreter checks run the lesson's **own** starter code rather than a copy of it, so
editing a lesson and breaking it cannot pass silently. They assert, among other things, that
the Debug activity's deliberate missing colon is still reported on the line it is missing
from — the activity's instructions depend on that being true.

Accessibility was verified with axe-core (WCAG 2.0/2.1/2.2 A and AA rules) across all 20
pages, including the signed-in ones: **zero violations**. Re-run it against a dev server if
you change the UI.

---

## Architecture in one page

Full detail in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md); the threat model is in
[`docs/SECURITY.md`](docs/SECURITY.md).

```
app/            Next.js App Router — routing, layouts, Server Components and Actions
components/     presentational UI (no data access, no business rules)
lib/services/   business logic, framework-agnostic
lib/data/       Repository interface + adapters (memory now, Prisma next)
lib/auth/       sessions, password hashing, guards
lib/payments/   PaymentProvider interface + adapters
lib/email/      Mailer interface + adapters
lib/ai/         CodeCoach interface + heuristic implementation
lib/runtime/    PythonRunner interface + the teaching interpreter
lib/content/    programmes, pricing, FAQs, lesson content — data, not JSX
prisma/         the PostgreSQL schema this is heading for
```

A React component never imports a database client, and a service never imports React.

### Data storage

| Adapter | Used when | Status |
| --- | --- | --- |
| `MemoryRepository` | default — no `DATABASE_URL` | **built** |
| `PrismaRepository` | `DATABASE_URL` is set | schema authored, adapter is Phase 2 |

The memory adapter throws rather than serving if `NODE_ENV=production` and no `DATABASE_URL`
is set. Losing a family's bookings and a child's progress to a server restart is worse than
refusing to start.

### Two decisions worth knowing about

**Student Python never runs on the server.** `lib/runtime/python` is a small interpreter for
the teaching subset — variables, `if`/`elif`/`else`, loops, functions, lists, f-strings — that
runs in the browser with a step budget so a runaway loop cannot hang the tab. Full CPython via
Pyodide in a Web Worker is Phase 2 and slots in behind the same `PythonRunner` interface. The
interpreter exists because making a nine-year-old wait for a 10MB download before printing
"Hello" fails the product's own test.

**The Code Coach never gives the answer.** Asked about a broken condition it says *"Have a
look at the condition on line 6 — what value does `score` need before this message should
appear?"*, not *"the answer is `score >= 10`"*. The escalation ladder — orient, question,
hint, explain — is part of the interface contract, so an LLM provider added later must follow
it too. No paid AI API is called anywhere in Phase 1.

---

## Configuration

Copy `.env.example` to `.env` if you need to change anything. Every value is server-side;
nothing sensitive is `NEXT_PUBLIC_`.

| Variable | Default | Notes |
| --- | --- | --- |
| `AUTH_SECRET` | dev-only fallback | **Required in production** — the app throws without it |
| `DATABASE_URL` | unset | Selects the Prisma adapter (Phase 2) |
| `PAYMENT_PROVIDER` | `manual` | `manual` or `stripe`. Jersey availability is configuration, not a hardcoded vendor |
| `ALLOW_MEMORY_STORE_IN_PRODUCTION` | unset | Deliberate opt-in to demo a production build on the prototype store |
| `MAILER` | `console` | Logs instead of sending |
| `CODE_COACH` | `heuristic` | No paid AI API in the MVP |

---

## What is deliberately not built

**Phase 2** — live scheduling, real payments, tutor management UI, course authoring, the
Prisma adapter, Pyodide, an LLM-backed Code Coach, parent reports, transactional email,
password reset and email verification.

**Phase 3** — full LMS, GCSE curriculum mapping, adaptive pathways, micro:bit projects,
student portfolios, certificates, school accounts.

**Never** — private tutor-to-child messaging. Its absence is the strongest safeguarding
control in the product, and it is not a gap to be filled.

---

## Before this goes live

- [ ] Replace every placeholder on `/about` with the real tutor's biography, photograph,
      qualifications, training and background-check status.
- [ ] Replace the placeholder testimonials with real, consented quotes.
- [ ] Have the safeguarding, privacy and terms pages reviewed by a qualified adviser and,
      for safeguarding, by a safeguarding lead.
- [ ] Confirm the prices, and the registered trading details of the business.
- [ ] Implement the Prisma adapter and provision a database.
- [ ] Set `AUTH_SECRET`, and move rate limiting to a shared store.
