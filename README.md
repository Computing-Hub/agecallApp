# AgeCall — One-Tap Family Phone

An accessibility-first Progressive Web App that turns a spare phone or tablet into a
simplified, extra-large WhatsApp and emergency call launcher for an elderly family member.

Tap a photo, confirm, and WhatsApp opens on the right person. A PIN-protected caregiver
portal handles setup so the person using the device never sees a settings screen.

- **A Sudoku game that teaches.** Six levels, each introducing one way of reasoning, with
  hints that give the argument before they give the number.
- **No backend.** Contacts and preferences live in the browser's own storage.
- **Installable and offline-capable.** Add to Home Screen and it behaves like a native app.
- **Deployable to any static host** — GitHub Pages, Cloudflare Pages, Netlify.

## Develop

Requires Node.js 20+.

```bash
npm install
npm run dev        # http://localhost:3000
npm run lint       # typecheck (strict); the project's only automated gate
npm run build      # production build into dist/
npm run preview    # serve dist/ — use this to exercise the service worker
npm run icons      # regenerate the PWA icon set into public/
```

The service worker is disabled in `npm run dev` on purpose; test install and offline behaviour
against `npm run preview`.

## Deploy

The one thing that varies between hosts is the base path, controlled by `VITE_BASE`.

### GitHub Pages

`.github/workflows/deploy.yml` builds and deploys on every push to `main`. It sets
`VITE_BASE=/<repo-name>/` automatically, so a project site works without edits.

One-time setup: in the repository, go to **Settings → Pages** and set **Source** to
**GitHub Actions**. The first push to `main` then publishes to
`https://<user>.github.io/<repo>/`.

### Cloudflare Pages

Connect the repository and use:

| Setting | Value |
| --- | --- |
| Build command | `npm run build` |
| Output directory | `dist` |
| Node version | `20` |

Leave `VITE_BASE` unset — Cloudflare serves from the root. `public/_headers` is picked up
automatically and keeps `index.html` and `sw.js` out of the edge cache so devices can't pin
themselves to a stale build.

Netlify works the same way, with the same build command and publish directory.

### Anywhere else

`npm run build` produces a fully static `dist/`. Serve it from a domain root and nothing else
is required. For a subpath, build with `VITE_BASE=/that/path/`.

## Setting up a device

1. Open the deployed URL on the device that will stay with your relative.
2. Tap **Family Setup** and add contacts. Local phone numbers are fine — pick the country
   under **App Preferences** and the international prefix WhatsApp requires is added for you.
3. Set a **Caregiver Lock PIN** so the setup menu can't be opened by accident.
4. Install to the home screen (the banner offers this; on iOS use Share → Add to Home Screen).
5. Use **Backup & Share** to export a JSON config, so a second device or a reinstall doesn't
   mean typing everything again.

Contact photos are downscaled before being saved, because browser storage is limited to a few
megabytes and full-resolution camera photos would exhaust it.

## Learn Sudoku

The home screen carries a second feature: a Sudoku game built for someone who has never
played one. It can be switched off in **Family Setup** if the device should show nothing but
the calling cards.

Six levels introduce one idea each, and a level only ever generates puzzles solvable with the
techniques taught so far — so the player is never stuck needing something nobody has shown
them. Levels 1 and 2 use 4x4 and 6x6 grids, which teach the rule in a minute where a full
9x9 does not; levels 5 and 6 additionally guarantee that their new technique is genuinely
*needed*, not merely allowed.

The hint button is the point of the thing. It works in three steps — where to look, then
which square, then why the number must be what it is — so the player can stop as soon as they
can see it themselves. When a step depends on an earlier deduction, that deduction is shown
first, so the explanation is a complete chain rather than an assertion. Separately, with
**What fits?** on, every button on the number pad reports whether that number can go in the
selected square, and if not, which row, column or box already contains it.

Progress, best times and any unfinished puzzle are saved in the browser alongside the
contacts.

## Notes

Emergency contacts (`999`, `112`, `911`, or anything flagged as emergency) always use the
normal phone dialler rather than WhatsApp.

The caregiver PIN keeps a confused user out of the settings screen. It is not security: it is
stored in plain text in the browser, and anyone with real access to the device can bypass it.
