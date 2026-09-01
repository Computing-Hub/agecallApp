# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

AgeCall — an accessibility-first PWA that turns a phone/tablet into a one-tap WhatsApp and
emergency-call launcher for elderly users, plus a Sudoku game that teaches the puzzle from
scratch. React 19 + TypeScript + Vite + Tailwind v4.

**It must stay a backend-free static site.** The deployment targets are GitHub Pages and
Cloudflare Pages, and it is installed on a relative's device, so it has to work offline from a
dumb static host with nothing to maintain server-side. Don't introduce a required backend; if a
feature seems to need one, make it optional and keep the app fully functional without it.

## Commands

```bash
npm install        # node_modules is not checked in; required before anything else
npm run dev        # Vite dev server on 0.0.0.0:3000 (service worker deliberately disabled)
npm run lint       # tsc --noEmit under "strict" — the only automated gate
npm run build      # vite build -> dist/
npm run preview    # serve dist/ — the only way to exercise the service worker
npm run icons      # regenerate public/ PWA icons via scripts/generate-icons.mjs
```

There is no test suite and no ESLint config. `npm run lint` runs with `"strict": true` and the
codebase is strict-clean — **keep it that way**. Note `@types/react`/`@types/react-dom` are
load-bearing here: they were once missing, which silently made `React` resolve to `any` and
left every component's props and all JSX unchecked, so a green typecheck meant almost nothing.

`DISABLE_HMR=true` disables HMR *and* file watching (see `vite.config.ts`) — an AI Studio
concession to stop flicker during agent edits. Leave that logic alone.

## Deployment

One env var covers every host: **`VITE_BASE`**, read in `vite.config.ts`.

- Unset (default `/`) — Cloudflare Pages, Netlify, custom domain, user/org GitHub Pages site.
- `/<repo>/` — a GitHub Pages *project* site. `.github/workflows/deploy.yml` derives this from
  the repo name automatically; requires Settings → Pages → Source = GitHub Actions once.

Everything downstream must stay base-agnostic. The manifest uses **relative** `start_url`,
`scope`, and icon paths so it resolves correctly at a root or a subpath; workbox's precache
URLs are likewise relative to the service worker scope. If you hardcode a leading `/`
anywhere in the manifest, icon links, or SW registration, GitHub Pages breaks.

`public/_headers` (Cloudflare/Netlify) keeps `index.html`, `sw.js` and the manifest out of
the edge cache while letting hashed `/assets/*` cache forever — without it a device can pin
itself to a stale build. `public/.nojekyll` stops GitHub Pages discarding `_`-prefixed files.

Verify a subpath build before trusting it:
`VITE_BASE=/agecallApp/ npm run build && npm run preview`

## Repo/git note

This directory is **not** its own git repo — it sits untracked inside the parent
`~/Documents` repository, whose commit history belongs to unrelated projects. Do not assume
`git log` here describes AgeCall.

## Architecture

All *persistent* state lives in `src/App.tsx`; every other file is presentational, a pure
helper, or (only `SudokuGame`) owns transient in-play state of its own. `src/main.tsx` wraps
`<App/>` in `ErrorBoundary` and calls `registerSW`.

- **Three pieces of state, all localStorage-backed** via lazy `useState` initializers plus a
  `useEffect` writer: `contacts` (key `agecall_contacts`), `settings` (key
  `agecall_settings`) and `sudokuProgress` (key `agecall_sudoku`). Defaults come from `src/data/defaultContacts.ts`. Reads and writes go
  through `src/utils/storage.ts`: `readJsonMerged` spreads saved settings over
  `DEFAULT_SETTINGS` so config written by an older build picks up newly-added fields, and
  `writeJson` returns a typed success/failure result. There is no explicit schema version, so
  **add optional fields rather than renaming or removing** existing ones.
- **Write failures are surfaced, not swallowed.** localStorage is the only persistence and
  photos live inline in it, so a quota failure means a caregiver's whole setup is lost.
  `App.tsx` renders a loud red `role="alert"` banner from `saveError` when `writeJson` fails.
  Do not revert this to a bare `console.warn`.
- **Contact photos are downscaled before storage** by `src/utils/image.ts`
  (`compressImageFile`, 256px longest edge, JPEG q0.7, transparent PNGs flattened onto white).
  Never store a raw `FileReader.readAsDataURL` result — one phone photo exceeds the entire
  localStorage budget once base64-encoded.
- **Call dispatch is centralised in `src/utils/whatsapp.ts`.** `triggerCall(contact, countryCode)`
  picks `tel:` (same-tab `location.href`) for `callType === 'phone'` or any emergency contact,
  and `https://wa.me/<digits>?text=…` (new tab) otherwise. `isEmergencyContact()` is the single
  source of truth for the emergency branch (the `isEmergency` flag, or `999`/`112`/`911`) —
  use it rather than re-testing phone numbers inline.
- **Phone numbers are normalised to international digits-only form** by
  `normalizePhoneNumber(phone, countryCode)`, using `settings.defaultCountryCode` (digits, no
  `+`; defaults to `'44'`). Essential because `wa.me` rejects nationally-formatted numbers —
  `07797 123456` must become `447797123456` or the link is dead. Normalisation runs both on
  save in the caregiver modal and defensively at dial time, so contacts stored before this
  existed still work. Numbers of ≤5 digits are treated as service numbers and left untouched.
- **Multi-sensory feedback** (`speakText`, `playTapSound`, `vibrateDevice`) fires from
  `App.tsx#handleSelectContact`, gated on `settings.speechFeedback` / `soundEffects` /
  `vibrationFeedback`. All three swallow errors — these APIs are unavailable or gesture-gated
  on iOS Safari, and failure must never block a call. `playTapSound` reuses one lazily-created
  `AudioContext`; don't construct one per tap.
- **Flow:** `ContactCard` (or `EmergencyQuickBar`) → `App#handleSelectContact` → either the
  `CallConfirmationModal` (when `settings.confirmBeforeCalling`, the default) or a direct
  `triggerCall`. `markContactCalled` stamps `lastCalledAt`, which `ContactCard` renders as
  "Called 10m ago"; a 30s tick in `App.tsx` (`setClockTick`) exists solely to keep those
  relative labels from freezing.
- **`CaregiverSettingsModal.tsx`** (~860 lines, by far the largest file) is the admin surface:
  contact CRUD, Up/Down reordering, PIN gate, country-code selection, photo upload, and JSON
  config export/import of `{ contacts, settings }` (via a Blob URL, because inlined photos
  overflow what a `data:` href reliably accepts).
- **PWA is generated, not hand-written.** `vite-plugin-pwa` in `vite.config.ts` owns the
  manifest and service worker; `registerSW({immediate: true})` in `main.tsx` registers it with
  `registerType: 'autoUpdate'`, so updates apply silently — the person holding the device
  should never face a "reload?" prompt. **There is no `public/sw.js` or
  `public/manifest.webmanifest`; do not recreate them.** Bundled JPEGs are excluded from the
  precache (`globPatterns` omits `jpg`) and runtime-cached instead, keeping the install-time
  payload around 390KB. `InstallPwaBanner` and `Header` drive the `beforeinstallprompt` flow
  that `App.tsx` captures into `deferredPrompt`.
- **`ErrorBoundary`** renders a huge Restart button plus a direct `tel:` link, reading the
  emergency number straight out of localStorage rather than React state — state is precisely
  what has just failed.

`onUpdateSettings` has **one** contract everywhere: `(patch: Partial<AppSettings>) => void`,
merged into previous state by `App#handleUpdateSettings`. Both `Header` and
`CaregiverSettingsModal` use it. (These used to differ — the modal received raw `setSettings`,
so a partial passed to it wiped unrelated settings.) `onUpdateProgress` on `SudokuGame`
follows the same contract.

## The Sudoku teaching game

A second, self-contained feature reached from a button on the home screen, hidden when
`settings.brainGamesEnabled === false` (absent counts as on). It shares the app's storage
plumbing, feedback helpers and accessibility conventions and nothing else — no calling code
depends on it.

- **`src/utils/sudoku.ts` is the whole engine and has no React in it.** It is size-agnostic:
  a shape is a box height and box width, so 4x4, 6x6 and 9x9 run through one code path.
  Digits and candidate sets are bitmasks internally; everything public speaks in plain
  numbers.
- **Every solving step carries its own explanation.** `findNextStep` returns a `SudokuStep`
  with `title`, `lookHere`, a `because[]` reasoning chain and the cells that back it up —
  the hint UI renders that, it never composes its own wording. Add a technique by writing a
  finder that returns a fully-worded step, then listing it in `findPlacement` or
  `findElimination`. Techniques are ordered **easiest to explain first**, so a hint always
  teaches the simplest idea that works; keep new ones in that order rather than appending.
- **Eliminations travel with the placement that needed them** in `step.prerequisites`,
  because a hint that skipped them would be an assertion rather than an argument. This is
  also why `findNextStep` loops internally instead of returning an elimination on its own —
  the grid is unchanged by an elimination, so returning one would repeat forever.
- **Generated puzzles are guaranteed solvable by the techniques their level has taught**
  (`isSolvableWith` gates every removal during the dig). Uniqueness is not checked
  separately and must not be re-added: every step the solver takes is forced, so a position
  it can finish has exactly one solution. `options.requires` additionally digs and discards
  whole puzzles until it finds one that genuinely *needs* the level's new technique — a
  level advertising locked pairs where they never arise teaches nothing. That retry is
  bounded by attempt count *and* wall clock, which makes generation depend on the clock as
  well as the seed: **save the board to resume a game, never the seed.**
- **`analyseCell` is the other half of the teaching**, and it is not the hint button: for one
  square it reports every digit with a verdict and the peer responsible. The number pad
  renders it under each button ("fits" / "in row 3"), so the reasoning is present at the
  moment of choosing rather than only on request.
- **Levels are a teaching order, not a difficulty curve** (`src/data/sudokuLevels.ts`). Each
  adds exactly one idea. The 4x4 and 6x6 levels exist because the rule is learnable in a
  minute at that size; don't "upgrade" them to 9x9.
- `SudokuGame` owns the in-play state (grid, selection, hint stage) and reports only progress
  upward. Generation is deferred behind a `setTimeout` so the "Setting up your puzzle…" card
  paints first — on the two hardest levels it can run for a second or so.

## Styling conventions

Tailwind v4 via `@tailwindcss/vite`. `src/index.css` declares
`@custom-variant dark (&:where(.dark, .dark *))`, binding `dark:` to the `.dark` class that
`App.tsx` puts on the root element instead of the OS `prefers-color-scheme`. Both mechanisms
therefore now agree: the `isDark` boolean (`settings.colorTheme === 'high-contrast-dark'`,
recomputed per component and driving class-string ternaries) and the ~150 `dark:` utilities.
Either is fine; don't reintroduce OS-driven theming.

Sizing is driven by `settings.fontSize` (`'normal' | 'large' | 'extra-large'`) selecting
between hardcoded Tailwind size classes. Accessibility targets are deliberate: huge tap areas,
`font-black`, thick borders, `active:scale-` press feedback. Don't shrink them for polish, and
don't re-add `maximum-scale`/`user-scalable=no` to the viewport meta — pinch-zoom must work.

**`ContactCard` is a single `<button>`** wrapping only phrasing content (`<span>`s with
`block`/`flex` classes), with an `aria-label` describing the whole action. It previously had a
real `<button>` nested inside a `role="button"` div. Don't put a `<div>` or a nested
interactive element back inside it; the "CALL X" bar is `aria-hidden` decoration.

`AppSettings['colorTheme']` declares `'high-contrast-light'`, but nothing reads it — the
`Header` toggle only flips between `'standard'` and `'high-contrast-dark'`.

Build conditional classes as one exclusive choice, not by appending an "active" class to a
base string: two Tailwind background utilities of equal specificity are settled by stylesheet
order, not by which came last in the string. `SudokuGame#secondaryButton` shows the pattern —
appending `bg-emerald-600` to a base carrying `bg-slate-100` silently lost in light mode.

## Known rough edges

- `CaregiverSettingsModal` has `if (!isOpen) return null;` **before** its `useState`/`useRef`
  calls — a rules-of-hooks violation. It does not currently crash: the closed render calls
  zero hooks, so `current.memoizedState` is null and React takes the *mount* dispatcher each
  time the modal opens, remounting all hook state. The trap is that adding any hook **above**
  the guard makes the counts differ and React then throws "Rendered more hooks than during the
  previous render." Move the guard below the hooks before touching that region — but note that
  doing so makes hook state *persist* across close/open, which would stop the PIN gate
  re-locking (`isUnlocked` initialises to `!settings.pinCode`). Reset state on close if you do.
- The caregiver PIN is stored and compared in cleartext, is exported in cleartext by the JSON
  backup, and has no recovery path if forgotten. Adequate against a confused user, which is
  the real threat model — but don't describe it as security.
- `AGECALL_FULL_CODEBASE_AND_GUIDE.txt` in the repo root is a **hand-maintained snapshot** of
  the source plus an old roadmap, and is stale. Treat `src/` as truth; don't try to sync it.
  (The duplicate that used to sit in `public/` — and ship publicly — has been deleted.)
- `src/assets/images/*.jpg` are demo portraits, downscaled to 384px. They are only referenced
  by `INITIAL_CONTACTS`; real photos are data URLs in localStorage.

## Path alias

`@/*` resolves to the **repo root**, not `src/` (both `vite.config.ts` and `tsconfig.json`).
Existing code uses relative imports throughout; follow that.
