# Smart To-Do List

**[Open the live planner](https://tharun-mytodolist.onrender.com/)**

A dependency-free, local-first personal planner with deadline ordering. Add and edit tasks, complete or reopen them, filter by status, and undo the most recent deletion. Due-soon and overdue messages are visible without relying on color alone.

## Quick start

Open `index.html` in a desktop browser, or serve the repository for a stable browser storage origin:

```sh
python3 -m http.server 8000
```

Go to http://localhost:8000. No account, network API, database, or installation is needed to run the app.

## Source structure

```text
src/
  domain/
    tasks.js              # Pure validation, ordering and deadline classification
    planner.js            # Task lifecycle, immutable snapshots and delete/undo state
  storage/
    local-storage.js      # Existing localStorage schema, migration and error handling
  ui/
    task-view.js          # Accessible DOM rendering, feedback and focus
  app.js                  # Controller: joins the domain, storage and view
assets/
  styles.css              # Responsive source stylesheet
scripts/
  build.mjs               # Dependency-free, deterministic bundle generator
tests/
  domain.test.js          # Validation, order, due-soon and state transitions
  storage.test.js         # Legacy migration, roundtrip and storage errors
  browser_smoke.py        # Optional desktop/mobile workflow test (Playwright)
index.html                # Static HTML entrypoint
app.js / task-store.js / styles.css  # Generated deploy artifacts
```

Edit the source modules and stylesheet, not the generated root JavaScript or CSS files. The build maintains the flat static artifact layout required by the existing Render service and permits classic script loading without a bundler.

## Build and test

Use Node.js 18+; there are no npm dependencies to install.

```sh
npm run build
npm test
npm run check-build
```

For optional UI automation, create a Python environment, install Playwright with `python -m pip install playwright` and `python -m playwright install chromium`, start the local server above, and run:

```sh
python tests/browser_smoke.py http://localhost:8000
```

A custom Chromium executable can be selected with `PLAYWRIGHT_CHROMIUM_EXECUTABLE`. The smoke test uses isolated browser contexts and fictional tasks; it exercises create, edit, complete/reopen, filters, delete/undo, reload persistence, migration, input validation and mobile overflow.

## Data and reminders

The original localStorage key `tasks` and saved record format are retained. The planner reads older records with `text` fields and repairs duplicate IDs without dropping valid tasks. Storage is scoped to the browser and site: tasks do not sync, and clearing site data removes them. Local-file storage varies by browser; prefer the local server.

Due-soon notices refresh while the page is open. They are not push notifications, background jobs, or cross-device deadline conversion. The app requires no external analytics or remote data. Never enter sensitive information in a public-demo environment.

## Deployment

The existing Render static site serves generated `index.html`, `styles.css`, `task-store.js`, and `app.js`. After source changes, regenerate them with `npm run build`, run the tests, and verify with `npm run check-build` before publishing.
