# UIU EEE QBank

Question bank and timed exam practice for the EEE Department, United International University.

## Features
- Browse by year, semester and category; search by course code, title or topic; top repeated topics.
- Course page: papers grouped by year, filter by type and trimester, sort by newest or importance, preview and download as PDF.
- Importance bar on every question (Low, Medium, High, Very High).
- Timed exam: setup, focus mode with countdown, pause, flags, scratchpad, review with model answers, self-grading, weak topics, history and retake.
- Admin (`/admin`): passcode gate, add and remove courses, create, edit and delete papers with images and answer sheets.

## Run locally
```bash
npm install
npm run dev
```
Optional `.env.local`:
```
NEXT_PUBLIC_ADMIN_CODE=yourcode
```

## Deploy on GitHub Pages
1. Push this project to the `main` branch of your repository.
2. Repository Settings, Pages, Source: GitHub Actions.
3. Optional: Settings, Secrets and variables, Actions, add a secret named `ADMIN_CODE` with your passcode.
4. The workflow in `.github/workflows/deploy.yml` builds and publishes the site. It appears at `https://YOUR-USERNAME.github.io/REPO-NAME/`.

## Important limits
- Data is stored in each visitor's browser (localStorage, about 5 MB). Admin changes are NOT shared with other students until the data layer moves to Supabase.
- The passcode is visible to anyone who inspects the page. It is a convenience gate, not security. Supabase is the upgrade path.
- Seed courses and papers are samples. Check them against the real syllabus and the university's policy before adding real papers.
