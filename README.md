# Smart To-Do List

A dependency-free personal planner with local deadlines. Add or edit tasks, complete or reopen them, filter by status, and undo the most recent deletion. Open tasks are ordered by due date. Upcoming, due-soon, and overdue are visible without relying on color alone.

## Run

Open index.html in a browser, or serve the folder for a stable storage origin:

    python3 -m http.server 8000

Then use http://localhost:8000. No account, build step, or external service is required. Static hosts can publish the repository root.

## Data and reminders

Tasks are saved in browser local storage. Existing tasks saved by the earlier version are read from the same storage key. Storage is scoped to the browser and site, so tasks do not sync, and clearing site data removes them. Local-file storage varies by browser; prefer the local server. The due-soon banner refreshes while the page is open. It does not send notifications, run in the background, or convert deadlines between devices.

## Test

Run the store tests with Node.js 18+:

    node --test

For a browser smoke test, add a future task, edit its name, complete and reopen it, filter for completed items, delete and undo, then reload to confirm persistence. A blank title or invalid deadline should show a message and focus the affected field.
