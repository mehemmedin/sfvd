# 🐼 PandaSave — Save smart. Grow happy.

A gamified financial literacy web app for kids (ages 6–14) with a dedicated parent dashboard. Kids save money toward real goals, earn coins by completing chores, unlock badges, level up their panda mascot, and play mini-games that teach money habits.

---

## 📦 Project Structure

```
pandasave/
├─ backend/            Node.js + Express + SQLite REST API
│  ├─ server.js
│  ├─ package.json
│  └─ README.md        (endpoint reference)
└─ frontend/           Vanilla HTML/CSS/JS web app (no build step)
   ├─ index.html
   ├─ styles.css
   └─ app.js
```

---

## 🚀 Run it

### 1. Start the backend

```bash
cd backend
npm install
npm start
```

Server is live on **http://localhost:4000** and auto-creates `pandasave.db` on first launch.

### 2. Open the frontend

Just open `frontend/index.html` in a browser. It's a single-page app that fetches from the API — no build tools, no bundler.

If the browser blocks `fetch` to `localhost:4000` when opened as `file://`, serve the frontend over HTTP instead:

```bash
cd frontend
python3 -m http.server 8080
```

Then visit **http://localhost:8080**.

---

## ✨ What's inside

### Kid View
- **Home** — Animated panda mascot, balance, XP bar, active goal, quick actions
- **Goals** — Bamboo progress that grows as savings grow, create custom dreams
- **Tasks** — Chores with coin rewards; Save / Spend / Give allocation
- **Games** — Playable *Needs vs Wants* quiz that awards real coins + XP
- **Rewards** — Panda evolution preview, daily streak, badge collection

### Parent View (toggle at top of phone)
- Balance, level, goal progress, task completion at a glance
- Save/Spend/Give ratio visualization
- Weekly savings chart
- Send allowance & create tasks

### Key mechanics (wired to backend)
- Every deposit updates the DB, awards XP, triggers auto level-up, logs into the weekly stats table
- Completing a task deducts from pending list, updates balance and XP atomically (DB transaction)
- Quiz completion awards coins equal to correct answers and unlocks the "Quiz Master" badge at 5/5
- Goal hitting 100% unlocks "Goal Crusher" badge automatically

---

## 🎨 Design notes

- **Fonts**: Fredoka (playful display) + Nunito (warm body)
- **Palette**: Soft green primary, sky blue secondary, warm cream background, yellow/orange/coral/purple accents
- **Motion**: Bouncy cubic-bezier curves, panda idle-bounce, bamboo growing, confetti on wins, shimmering XP bar
- **Corners**: 20–24px radii everywhere, kid-friendly
- **Feedback**: Toast messages, haptic-style button press (translateY + dropped shadow), confetti on achievements

Tagline displayed prominently on the desktop splash: **"Save smart. Grow happy."**
