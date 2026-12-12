# Study Studio — Personal Study, Gym & AI Assistant OS

Personal all-in-one productivity workspace built for **Laptop (Desktop PWA)** & **Android (Mobile PWA)** with 24/7 Cloud sync via **Cloudflare Workers + D1 (SQLite)**.

## Features
- **Hôm nay**: eHUST monthly calendar & class schedule, exam countdown, daily study tasks, and auto-scheduled Gym To-Do checklist.
- **Edward AI**: Powered by Gemini Flash Lite with Personal Memory — chat naturally, plan study/gym schedules, log workouts, create notes/reminders, and save diary entries automatically.
- **Tài liệu**: Compact subject-filtered library with built-in PDF/DOCX/Markdown reader + persistent per-file Gemini Q&A history.
- **Học**: Fullscreen animated Crimson Glass Pomodoro timer (auto-saves elapsed time & Edward auto-classifies subjects from your free-text description) + Progress Donut/Bar charts & 6-subject checklists.
- **SoundCloud**: Dedicated music tab + persistent floating right-edge mini player (zero reload across tabs).
- **Note & Diary**: Rich-text notes with long-press quick actions (Pin, Favorite, Reminder, Folder, Trash), native reminders, and embedded Diary Studio with streak tracking & mood tags.
- **Gym**: 5-day PPL + Upper/Lower split with anatomical Body Muscle SVG maps, live workout tracker, monthly Gym Track Calendar, and automatic logging from Edward AI.

## Deploy to Cloudflare Workers + D1 (Free 24/7)
1. Run `DEPLOY-CLOUD-24-7.bat` (first-time setup: creates D1 database, pushes schema, sets `GEMINI_API_KEY` & `APP_PASSCODE` secrets).
2. For future UI/feature updates without touching Cloud data, run `UPDATE-CLOUD.bat`.

## Run Locally
```bash
python server.py
# Open http://localhost:8765
```
