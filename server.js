/* =============================================================================
   PandaSave Backend — Node.js + Express + SQLite
   -----------------------------------------------------------------------------
   Run:
     cd backend && npm install && npm start
   Serves on http://localhost:4000
   ============================================================================= */

const express = require('express');
const cors = require('cors');
const path = require('path');
const Database = require('better-sqlite3');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// ---- DB bootstrap ----------------------------------------------------------
const db = new Database(path.join(__dirname, 'pandasave.db'));
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS children (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    avatar TEXT DEFAULT 'panda',
    balance INTEGER DEFAULT 0,
    level INTEGER DEFAULT 1,
    xp INTEGER DEFAULT 0,
    xp_to_next INTEGER DEFAULT 100,
    streak INTEGER DEFAULT 0,
    save_bucket INTEGER DEFAULT 0,
    spend_bucket INTEGER DEFAULT 0,
    give_bucket INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS goals (
    id TEXT PRIMARY KEY,
    child_id TEXT NOT NULL,
    emoji TEXT,
    name TEXT NOT NULL,
    target INTEGER NOT NULL,
    saved INTEGER DEFAULT 0,
    color TEXT DEFAULT '#5FBD6F',
    created_at INTEGER DEFAULT (strftime('%s','now')),
    FOREIGN KEY (child_id) REFERENCES children(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    child_id TEXT NOT NULL,
    emoji TEXT,
    title TEXT NOT NULL,
    reward INTEGER NOT NULL,
    done INTEGER DEFAULT 0,
    created_at INTEGER DEFAULT (strftime('%s','now')),
    FOREIGN KEY (child_id) REFERENCES children(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS badges (
    id TEXT PRIMARY KEY,
    child_id TEXT NOT NULL,
    emoji TEXT,
    name TEXT NOT NULL,
    earned INTEGER DEFAULT 0,
    FOREIGN KEY (child_id) REFERENCES children(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS weekly_stats (
    child_id TEXT NOT NULL,
    day_index INTEGER NOT NULL,
    amount INTEGER DEFAULT 0,
    PRIMARY KEY (child_id, day_index),
    FOREIGN KEY (child_id) REFERENCES children(id) ON DELETE CASCADE
  );
`);

// ---- Seed demo data (once) -------------------------------------------------
const seedIfEmpty = () => {
  const count = db.prepare('SELECT COUNT(*) AS c FROM children').get().c;
  if (count > 0) return;

  const childId = 'c_001';
  db.prepare(`INSERT INTO children (id, name, balance, level, xp, xp_to_next, streak, save_bucket, spend_bucket, give_bucket)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(childId, 'Mika', 127, 4, 340, 500, 7, 92, 25, 10);

  const goalStmt = db.prepare(`INSERT INTO goals (id, child_id, emoji, name, target, saved, color) VALUES (?, ?, ?, ?, ?, ?, ?)`);
  goalStmt.run('g1', childId, '🎮', 'Nintendo Switch', 300, 127, '#5FBD6F');
  goalStmt.run('g2', childId, '🚲', 'Mountain Bike',   450, 210, '#8ECAE6');
  goalStmt.run('g3', childId, '✈️', 'Trip to Japan',   800, 180, '#FFB84C');

  const taskStmt = db.prepare(`INSERT INTO tasks (id, child_id, emoji, title, reward, done) VALUES (?, ?, ?, ?, ?, ?)`);
  taskStmt.run('t1', childId, '🛏️', 'Make the bed',     2, 1);
  taskStmt.run('t2', childId, '📚', 'Finish homework',   5, 1);
  taskStmt.run('t3', childId, '🧹', 'Tidy up toys',      3, 0);
  taskStmt.run('t4', childId, '🐕', 'Walk the dog',      4, 0);
  taskStmt.run('t5', childId, '🌱', 'Water the plants',  2, 0);

  const badgeStmt = db.prepare(`INSERT INTO badges (id, child_id, emoji, name, earned) VALUES (?, ?, ?, ?, ?)`);
  badgeStmt.run('b1', childId, '🌱', 'First Save',   1);
  badgeStmt.run('b2', childId, '💯', '100 Saved',    1);
  badgeStmt.run('b3', childId, '🔥', '7-Day Streak', 1);
  badgeStmt.run('b4', childId, '🎯', 'Goal Crusher', 0);
  badgeStmt.run('b5', childId, '🧠', 'Quiz Master',  0);
  badgeStmt.run('b6', childId, '👑', 'Panda King',   0);

  const weeklyStmt = db.prepare(`INSERT INTO weekly_stats (child_id, day_index, amount) VALUES (?, ?, ?)`);
  [12, 8, 15, 22, 6, 18, 25].forEach((amt, i) => weeklyStmt.run(childId, i, amt));

  console.log('✓ Seeded demo child "Mika"');
};
seedIfEmpty();

// ---- Helpers ---------------------------------------------------------------
const uid = (prefix) => `${prefix}_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

const getChild = (id) => db.prepare('SELECT * FROM children WHERE id = ?').get(id);

const serializeChild = (c) => c && ({
  id: c.id, name: c.name, avatar: c.avatar,
  balance: c.balance, level: c.level, xp: c.xp, xpToNext: c.xp_to_next,
  streak: c.streak,
  save: c.save_bucket, spend: c.spend_bucket, give: c.give_bucket,
});

const checkLevelUp = (childId) => {
  const c = getChild(childId);
  if (c.xp >= c.xp_to_next) {
    db.prepare('UPDATE children SET level = level + 1, xp = xp - xp_to_next, xp_to_next = xp_to_next + 100 WHERE id = ?').run(childId);
    return true;
  }
  return false;
};

// ---- Routes ----------------------------------------------------------------

// GET /api/child/:id -> full profile
app.get('/api/child/:id', (req, res) => {
  const child = getChild(req.params.id);
  if (!child) return res.status(404).json({ error: 'Child not found' });
  res.json(serializeChild(child));
});

// GET /api/goals/:childId
app.get('/api/goals/:childId', (req, res) => {
  const goals = db.prepare('SELECT * FROM goals WHERE child_id = ? ORDER BY created_at').all(req.params.childId);
  res.json(goals);
});

// POST /api/goals -> create
app.post('/api/goals', (req, res) => {
  const { childId, emoji, name, target, color } = req.body;
  if (!childId || !name || !target) return res.status(400).json({ error: 'Missing fields' });
  const id = uid('g');
  db.prepare('INSERT INTO goals (id, child_id, emoji, name, target, saved, color) VALUES (?, ?, ?, ?, ?, 0, ?)')
    .run(id, childId, emoji || '🎁', name, Math.max(1, parseInt(target)), color || '#5FBD6F');
  res.json(db.prepare('SELECT * FROM goals WHERE id = ?').get(id));
});

// POST /api/goals/:id/deposit  { amount }
app.post('/api/goals/:id/deposit', (req, res) => {
  const { amount } = req.body;
  const amt = parseInt(amount);
  if (!amt || amt <= 0) return res.status(400).json({ error: 'Invalid amount' });

  const goal = db.prepare('SELECT * FROM goals WHERE id = ?').get(req.params.id);
  if (!goal) return res.status(404).json({ error: 'Goal not found' });

  const newSaved = Math.min(goal.target, goal.saved + amt);
  const actualAdded = newSaved - goal.saved;

  const tx = db.transaction(() => {
    db.prepare('UPDATE goals SET saved = ? WHERE id = ?').run(newSaved, goal.id);
    db.prepare(`UPDATE children
                SET balance = balance + ?, save_bucket = save_bucket + ?, xp = xp + ?
                WHERE id = ?`)
      .run(actualAdded, actualAdded, actualAdded * 2, goal.child_id);
    // update today's weekly stat (day 6 = Sunday here, keep simple)
    const today = new Date().getDay(); // 0-6
    const dayIdx = today === 0 ? 6 : today - 1; // Mon=0..Sun=6
    db.prepare(`INSERT INTO weekly_stats (child_id, day_index, amount) VALUES (?, ?, ?)
                ON CONFLICT(child_id, day_index) DO UPDATE SET amount = amount + ?`)
      .run(goal.child_id, dayIdx, actualAdded, actualAdded);
  });
  tx();

  const leveledUp = checkLevelUp(goal.child_id);

  // Auto-earn "Goal Crusher" if any goal hit 100%
  if (newSaved >= goal.target) {
    db.prepare('UPDATE badges SET earned = 1 WHERE child_id = ? AND name = ?').run(goal.child_id, 'Goal Crusher');
  }

  res.json({
    goal: db.prepare('SELECT * FROM goals WHERE id = ?').get(goal.id),
    child: serializeChild(getChild(goal.child_id)),
    leveledUp,
  });
});

// GET /api/tasks/:childId
app.get('/api/tasks/:childId', (req, res) => {
  const tasks = db.prepare('SELECT * FROM tasks WHERE child_id = ? ORDER BY done, created_at').all(req.params.childId);
  res.json(tasks.map(t => ({ ...t, done: !!t.done })));
});

// POST /api/tasks  (parent creates)
app.post('/api/tasks', (req, res) => {
  const { childId, emoji, title, reward } = req.body;
  if (!childId || !title || !reward) return res.status(400).json({ error: 'Missing fields' });
  const id = uid('t');
  db.prepare('INSERT INTO tasks (id, child_id, emoji, title, reward) VALUES (?, ?, ?, ?, ?)')
    .run(id, childId, emoji || '✨', title, Math.max(1, parseInt(reward)));
  const t = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
  res.json({ ...t, done: !!t.done });
});

// POST /api/tasks/:id/complete
app.post('/api/tasks/:id/complete', (req, res) => {
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  if (task.done) return res.status(400).json({ error: 'Already completed' });

  const tx = db.transaction(() => {
    db.prepare('UPDATE tasks SET done = 1 WHERE id = ?').run(task.id);
    db.prepare('UPDATE children SET balance = balance + ?, xp = xp + ? WHERE id = ?')
      .run(task.reward, task.reward * 3, task.child_id);
  });
  tx();

  const leveledUp = checkLevelUp(task.child_id);

  res.json({
    task: { ...db.prepare('SELECT * FROM tasks WHERE id = ?').get(task.id), done: true },
    child: serializeChild(getChild(task.child_id)),
    leveledUp,
  });
});

// POST /api/allocate  { childId, bucket: 'save'|'spend'|'give', amount }
app.post('/api/allocate', (req, res) => {
  const { childId, bucket, amount } = req.body;
  if (!['save', 'spend', 'give'].includes(bucket)) return res.status(400).json({ error: 'Invalid bucket' });
  const amt = parseInt(amount);
  if (!amt || amt <= 0) return res.status(400).json({ error: 'Invalid amount' });

  const col = bucket === 'save' ? 'save_bucket' : bucket === 'spend' ? 'spend_bucket' : 'give_bucket';
  db.prepare(`UPDATE children SET ${col} = ${col} + ? WHERE id = ?`).run(amt, childId);
  res.json(serializeChild(getChild(childId)));
});

// GET /api/badges/:childId
app.get('/api/badges/:childId', (req, res) => {
  const badges = db.prepare('SELECT * FROM badges WHERE child_id = ?').all(req.params.childId);
  res.json(badges.map(b => ({ ...b, earned: !!b.earned })));
});

// GET /api/weekly/:childId
app.get('/api/weekly/:childId', (req, res) => {
  const rows = db.prepare('SELECT day_index, amount FROM weekly_stats WHERE child_id = ? ORDER BY day_index').all(req.params.childId);
  const arr = [0, 0, 0, 0, 0, 0, 0];
  rows.forEach(r => { arr[r.day_index] = r.amount; });
  res.json(arr);
});

// GET /api/parent/:childId/summary  -> parent dashboard
app.get('/api/parent/:childId/summary', (req, res) => {
  const child = getChild(req.params.childId);
  if (!child) return res.status(404).json({ error: 'Child not found' });
  const goals = db.prepare('SELECT * FROM goals WHERE child_id = ?').all(child.id);
  const tasks = db.prepare('SELECT * FROM tasks WHERE child_id = ?').all(child.id);
  const completed = tasks.filter(t => t.done).length;

  const totalSaved = goals.reduce((s, g) => s + g.saved, 0);
  const totalTarget = goals.reduce((s, g) => s + g.target, 0);

  res.json({
    child: serializeChild(child),
    totalSaved,
    totalTarget,
    goalProgress: totalTarget ? Math.round((totalSaved / totalTarget) * 100) : 0,
    taskCompletion: tasks.length ? Math.round((completed / tasks.length) * 100) : 0,
    tasksCompleted: completed,
    tasksTotal: tasks.length,
    saveSpendRatio: {
      save: child.save_bucket,
      spend: child.spend_bucket,
      give: child.give_bucket,
    },
  });
});

// POST /api/parent/allowance  { childId, amount }
app.post('/api/parent/allowance', (req, res) => {
  const { childId, amount } = req.body;
  const amt = parseInt(amount);
  if (!amt || amt <= 0) return res.status(400).json({ error: 'Invalid amount' });
  db.prepare('UPDATE children SET balance = balance + ? WHERE id = ?').run(amt, childId);
  res.json(serializeChild(getChild(childId)));
});

// POST /api/games/complete  { childId, game, score }  -> award XP + coins
app.post('/api/games/complete', (req, res) => {
  const { childId, score } = req.body;
  const coins = Math.max(1, parseInt(score) || 3);
  db.prepare('UPDATE children SET balance = balance + ?, xp = xp + ? WHERE id = ?')
    .run(coins, coins * 5, childId);
  const leveledUp = checkLevelUp(childId);
  // unlock Quiz Master if score >= 5
  if (coins >= 5) {
    db.prepare('UPDATE badges SET earned = 1 WHERE child_id = ? AND name = ?').run(childId, 'Quiz Master');
  }
  res.json({ child: serializeChild(getChild(childId)), coinsEarned: coins, leveledUp });
});

// Healthcheck
app.get('/api/health', (_req, res) => res.json({ ok: true, time: Date.now() }));

app.listen(PORT, () => {
  console.log(`🐼 PandaSave API running → http://localhost:${PORT}`);
});
