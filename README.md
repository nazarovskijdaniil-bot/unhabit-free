# Bad Habit Break — PWA

A complete, offline-first PWA for quitting bad habits. It recreates the core experience of a sober/quit tracker: a live timer per habit, a goal ring, relapse logging with history, notes, achievements, statistics and portable encrypted backups.

No backend, no account, no tracking. All data lives on your device in IndexedDB.

## Features

- **Unlimited habits** with name, description, icon, colour, start date/time and custom goal.
- **Any emoji or text symbol via keyboard** for each habit (or pick a quick emoji); the chosen glyph is shown next to the habit name everywhere and falls back to the legacy icon set for old data.
- **Live timer** computed from the stored start timestamp (not accumulated by `setInterval`), so it stays correct after reloads, backgrounding and timezone changes.
- **Future start dates** show “Has not yet started”.
- **Relapses**: date/time (including backdating), reason, mood and comment. The previous streak duration is saved, records are detected, attempts increase and a new streak starts — history is never deleted.
- **History** with filters (relapses / notes / records / starts), per-habit filtering and sorting.
- **Notes** per habit with mood, date, edit and delete. Notes are also written to the event timeline.
- **Goals & achievements**: automatic milestones 1, 3, 7, 14, 30, 60, 90, 180, 365, 730 and 1825 days plus a custom goal. Achievements are awarded only once and announced with a toast.
- **Statistics**: current streak, best streak, average attempt, relapse count, total sober time, successful days, achieved goals and charts (streak duration per relapse, relapses per month).
- **Archive / restore / delete** habits, search and sort the list.
- **Themes**: system, light, dark.
- **Minimal neon-lime design system** built around the “neon tree in a broken circle” brand mark: custom green-tinted neutrals, near-black dark surface, lime accent, soft ambient gradients and glows. Typography uses the bundled **Manrope Variable** for UI and **Unbounded Variable** for brand/headings, so the fonts also work offline.
- **24 interface languages** with automatic browser-language detection, persistence and RTL support (Arabic, Persian, Hebrew). Every language lives in its own file under `src/i18n/translations/`.
- **PWA**: installable, standalone, offline after first load, auto-updating service worker that never touches IndexedDB data.
- **Transfer & backups** (see below).

## Languages

The interface is available in 24 languages. Language is chosen in **Settings → Language**, detected from the browser on first run, stored in localStorage and mirrored into IndexedDB settings. Arabic, Persian and Hebrew switch the whole layout to RTL.

English · Русский · Español · Português · Deutsch · Français · Italiano · Nederlands · Polski · Українська · Türkçe · العربية · हिन्दी · Bahasa Indonesia · Tiếng Việt · ไทย · 日本語 · 한국어 · 简体中文 · 繁體中文 · فارسی · עברית · Svenska · Română

Each language is a separate file in `src/i18n/translations/<code>.ts`. Missing keys fall back to English, so adding a new language only requires a new file and one line in `translations/index.ts` and `languages.ts`.

## Brand assets

The source artwork “Неоновое дерево в разорванном круге.png” is processed into:

- `public/pwa-192x192.png`, `public/pwa-512x512.png`
- `public/pwa-maskable-512x512.png` (20% safe padding for Android adaptive icons)
- `public/apple-touch-icon.png` (180×180)
- `public/favicon-32x32.png`, `public/favicon-16x16.png`
- `public/brand-icon.png` (in-app sidebar, splash and empty state)

## Deploying to GitHub Pages

The app is fully static, so GitHub Pages is enough. The repository includes `.github/workflows/deploy.yml`:

1. Push the project to GitHub (`main` branch).
2. Open **Settings → Pages → Build and deployment** and choose **Source: GitHub Actions**.
3. The workflow installs dependencies, builds with the correct base path and deploys `dist`.
4. Open `https://<user>.github.io/<repo>/`.

The workflow automatically uses `/` for `<user>.github.io` repositories and `/<repo>/` for project repositories. If you build manually:

```bash
# project site: https://user.github.io/my-repo/
VITE_BASE_PATH=/my-repo/ npm run build

# user site or custom domain: https://user.github.io/ or https://example.com/
VITE_BASE_PATH=/ npm run build
```

`postbuild` creates `dist/404.html` as an SPA fallback so deep links and page reloads work on GitHub Pages. `.nojekyll` is included as well.

**Important:** GitHub only hosts the static application. Your habits, events and notes are stored in the browser’s IndexedDB for the GitHub Pages origin. They are not uploaded to GitHub. To move data between devices or between a local build and GitHub Pages, use **Settings → Transfer Code (HB1)** or a `.hbt` backup file.

## Typography

- **Manrope Variable** — UI, body text, numbers and controls. Bundled locally with Latin, Latin-ext, Cyrillic, Greek and Vietnamese subsets.
- **Unbounded Variable** — brand wordmark and page titles. Bundled locally with Latin, Latin-ext and Cyrillic subsets.
- Non-Latin scripts (Arabic, Hebrew, Devanagari, Thai, Japanese, Korean, Chinese) fall back to the platform’s native Noto/system fonts. Everything is served from `dist` and works offline.

## Tech stack

React 19 · TypeScript · Vite · Tailwind CSS 4 · Zustand · Dexie (IndexedDB) · React Router · Lucide React · date-fns-style formatting (custom helpers) · Recharts · fflate · Web Crypto API · vite-plugin-pwa.

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173
```

Production build:

```bash
npm run build      # type-checks + builds to dist/
npm run preview    # serve the production build (http://localhost:4173)
```

Tests:

```bash
npm test
```

> PWA installation requires HTTPS (or `localhost`). After the first load the app works fully offline.

## Data transfer (HB1)

All exports are **snapshots**, not live sync.

1. The app collects habits, events, notes, achievements, records and settings from IndexedDB.
2. Data is serialised to JSON and compressed with **fflate** (gzip).
3. A **SHA-256** digest is calculated for integrity.
4. The payload is encoded with **Base64URL** and prefixed with `HB1-`.
5. Optional **AES-256-GCM** encryption with a user password (PBKDF2, 100 000 iterations). The password itself is never stored.

Two transports are available in **Settings**:

- **Transfer Code** — a text code usable in Telegram, Discord, etc. Generate, copy, share, paste, preview and import.
- **Backup File (.hbt)** — download/upload the same envelope as a file.

Import modes:

- **Merge** — skips records whose IDs already exist (no duplicates).
- **Replace** — automatically creates a local snapshot before overwriting current data.

A preview shows how many habits, events and notes will be imported.

## Project structure

```
src/
  app/            App shell + routes
  components/     Layout, ProgressRing, ErrorBoundary
  pages/          Home, HabitDetail, Create/Edit, AddNote, History, Archive, Stats, Settings
  features/       Feature-level UI (reserved)
  hooks/          useTheme, useDexieQuery, useInstallPrompt, useI18n
  i18n/           languages.ts, types.ts, translations/<language>.ts (24 files)
  store/          Zustand app store (theme, language)
  database/       Dexie schema + migrations + settings bootstrap
  repositories/   Low-level Dexie access (habits, events, notes, achievements)
  services/       HabitService, RelapseService, NoteService, StatisticsService,
                  GoalService, TransferService, BackupService
  utils/          colours, duration/date formatting
  types/          Shared domain types
  styles/         Tailwind entry point
  test/           Vitest setup + service tests
```

## Database schema

Dexie database `bhb`:

| Table | Purpose |
| --- | --- |
| `habits` | habits and their current streak start |
| `events` | starts, relapses, records and note-mirror events |
| `notes` | notes with mood/date |
| `achievements` | awarded goals (unique per habit + days) |
| `settings` | app settings |
| `backups` | local snapshots (codes) |

Migrations are versioned (`v1` → `v2`) and non-destructive.

## Testing

`npm test` runs 20 automated tests covering:

- habit create / edit / archive / restore / delete with history cleanup
- future start dates
- duration formatting and reload-safe timer computation
- relapse logging, backdating, record detection and attempt counting
- notes CRUD
- goals (no duplicate awards) and next-goal calculation
- real statistics aggregation
- transfer merge de-duplication, replace + automatic backup, corrupted code rejection, encrypted round-trip
- i18n coverage: a dictionary exists for every language, core keys are translated, non-English dictionaries are populated

The UI was also checked manually: create → reload → timer continues; relapse (including backdated); notes; archive/restore; history filters; stats; theme switching; export/import merge and replace; service-worker offline reload with data intact.

## Report

- **Implemented:** all requirement areas — habits, timer, relapses, history, notes, goals, achievements, statistics, archive, themes, 24 languages with RTL, HB1 transfer codes, `.hbt` files, AES-256-GCM encryption, merge/replace import with automatic backups, PWA manifest/service worker/offline mode.
- **Tests passed:** 20/20 automated tests + manual end-to-end checks listed above.
- **Fixed during development:** React hook ordering in `HabitDetail`; live-query reactivity (custom `useDexieQuery`); UTC/local datetime mismatch in date inputs; safe non-throwing statistics for missing habits; IndexedDB schema upgrade path; transaction wrapping for habit creation, notes and relapses.
- **Run:** `npm install && npm run dev`.
- **Production:** `npm run build && npm run preview` (serve `dist/` over HTTPS for installability).
