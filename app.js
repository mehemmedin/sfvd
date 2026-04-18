/* =============================================================================
   PandaSave — Frontend App (vanilla JS)
   -----------------------------------------------------------------------------
   Talks to the Node.js backend at API_BASE. All screens render into #screen.
   ============================================================================= */

const API_BASE = 'http://localhost:4000/api';
const CHILD_ID = 'c_001';

/* ---------------------------  STATE  --------------------------------------- */
const state = {
  route: 'home',           // home | goals | tasks | rewards | games | parent | analytics
  view: 'kid',             // kid | parent
  child: null,
  goals: [],
  tasks: [],
  badges: [],
  weekly: [0, 0, 0, 0, 0, 0, 0],
  summary: null,
  quiz: null,              // null | { index, correctCount }
  addingGoal: false,
};

/* ---------------------------  API CLIENT  ---------------------------------- */
const api = {
  async get(path) {
    const r = await fetch(`${API_BASE}${path}`);
    if (!r.ok) throw new Error(`GET ${path} failed`);
    return r.json();
  },
  async post(path, body) {
    const r = await fetch(`${API_BASE}${path}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {}),
    });
    if (!r.ok) throw new Error(`POST ${path} failed`);
    return r.json();
  },
  child:     ()        => api.get(`/child/${CHILD_ID}`),
  goals:     ()        => api.get(`/goals/${CHILD_ID}`),
  tasks:     ()        => api.get(`/tasks/${CHILD_ID}`),
  badges:    ()        => api.get(`/badges/${CHILD_ID}`),
  weekly:    ()        => api.get(`/weekly/${CHILD_ID}`),
  summary:   ()        => api.get(`/parent/${CHILD_ID}/summary`),
  deposit:   (id, amt) => api.post(`/goals/${id}/deposit`, { amount: amt }),
  addGoal:   (g)       => api.post('/goals', { childId: CHILD_ID, ...g }),
  complete:  (id)      => api.post(`/tasks/${id}/complete`),
  addTask:   (t)       => api.post('/tasks', { childId: CHILD_ID, ...t }),
  allocate:  (bucket, amt) => api.post('/allocate', { childId: CHILD_ID, bucket, amount: amt }),
  allowance: (amt)     => api.post('/parent/allowance', { childId: CHILD_ID, amount: amt }),
  gameDone:  (score)   => api.post('/games/complete', { childId: CHILD_ID, score }),
};

/* ---------------------------  UTILITIES  ----------------------------------- */
const $ = (sel) => document.querySelector(sel);
const h = (tag, attrs = {}, ...children) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'style') el.style.cssText = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else el.setAttribute(k, v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.appendChild(c.nodeType ? c : document.createTextNode(c));
  }
  return el;
};

const shade = (hex, p) => {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + p));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + p));
  const b = Math.max(0, Math.min(255, (n & 255) + p));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
};

function toast(message, emoji = '🎉') {
  const t = $('#toast');
  t.innerHTML = `<span>${emoji}</span><span>${message}</span>`;
  t.classList.add('show');
  clearTimeout(toast._id);
  toast._id = setTimeout(() => t.classList.remove('show'), 2200);
}

function confetti() {
  const layer = $('#confetti');
  const colors = ['#5FBD6F', '#8ECAE6', '#FFD166', '#FF7A7A', '#B79CED', '#FFB84C'];
  for (let i = 0; i < 28; i++) {
    const p = document.createElement('div');
    p.className = 'confetti-piece';
    p.style.left = Math.random() * 100 + '%';
    p.style.background = colors[i % colors.length];
    p.style.animationDelay = (Math.random() * 0.3) + 's';
    p.style.animationDuration = (1.1 + Math.random() * 0.7) + 's';
    p.style.transform = `rotate(${Math.random() * 360}deg)`;
    layer.appendChild(p);
    setTimeout(() => p.remove(), 2000);
  }
}

/* ---------------------------  PANDA SVG  ----------------------------------- */
function pandaSVG(size = 140, level = 1) {
  const hat   = level >= 3;
  const cape  = level >= 5;
  const crown = level >= 8;
  return `
    <svg viewBox="0 0 200 200" width="${size}" height="${size}" style="display:block">
      ${level >= 2 ? `
        <g opacity=".4">
          <rect x="10"  y="40" width="8" height="130" rx="4" fill="#A8D5A0"/>
          <rect x="10"  y="75" width="8" height="4"  fill="#3E9B52" opacity=".3"/>
          <rect x="182" y="40" width="8" height="130" rx="4" fill="#A8D5A0"/>
        </g>` : ''}

      <!-- ears -->
      <ellipse cx="55"  cy="55" rx="22" ry="24" fill="#2B2B2B"/>
      <ellipse cx="145" cy="55" rx="22" ry="24" fill="#2B2B2B"/>
      <ellipse cx="55"  cy="58" rx="10" ry="12" fill="#5a4848"/>
      <ellipse cx="145" cy="58" rx="10" ry="12" fill="#5a4848"/>

      <!-- body -->
      <ellipse cx="100" cy="165" rx="55" ry="30" fill="url(#pgrad)" stroke="#e8eae4"/>

      <!-- head -->
      <circle cx="100" cy="105" r="62" fill="url(#pgrad)" stroke="#e8eae4" stroke-width="1.5"/>

      <!-- cheeks -->
      <circle cx="65"  cy="120" r="14" fill="url(#cheek)"/>
      <circle cx="135" cy="120" r="14" fill="url(#cheek)"/>

      <!-- eye patches -->
      <ellipse cx="75"  cy="98" rx="16" ry="20" fill="#2B2B2B" transform="rotate(-18 75 98)"/>
      <ellipse cx="125" cy="98" rx="16" ry="20" fill="#2B2B2B" transform="rotate(18 125 98)"/>

      <!-- eyes -->
      <circle cx="75"  cy="100" r="5" fill="#fff"/>
      <circle cx="125" cy="100" r="5" fill="#fff"/>
      <circle cx="77"  cy="99"  r="2.2" fill="#2B2B2B"/>
      <circle cx="127" cy="99"  r="2.2" fill="#2B2B2B"/>

      <!-- nose -->
      <ellipse cx="100" cy="120" rx="6" ry="4.5" fill="#2B2B2B"/>
      <!-- mouth -->
      <path d="M88 132 Q100 142 112 132" stroke="#2B2B2B" stroke-width="2.5" fill="none" stroke-linecap="round"/>

      <!-- accessories -->
      ${hat ? `
        <g>
          <path d="M65 48 Q100 20 135 48 L130 55 L70 55 Z" fill="#5FBD6F"/>
          <circle cx="100" cy="28" r="6" fill="#FFD166" stroke="#3E9B52" stroke-width="2"/>
        </g>` : ''}
      ${cape ? `<path d="M50 150 Q100 175 150 150 L145 195 Q100 205 55 195 Z" fill="#FF7A7A" opacity=".92"/>` : ''}
      ${crown ? `
        <g>
          <path d="M70 35 L82 50 L92 30 L100 50 L108 30 L118 50 L130 35 L130 55 L70 55 Z" fill="#FFD166" stroke="#FF9F45" stroke-width="2"/>
          <circle cx="100" cy="40" r="3" fill="#FF7A7A"/>
        </g>` : ''}
    </svg>`;
}

/* ---------------------------  SCREEN: HOME  -------------------------------- */
function renderHome() {
  const c = state.child;
  const activeGoal = state.goals[0] || { emoji: '🎁', name: 'Your first goal', saved: 0, target: 100, color: '#5FBD6F' };
  const pct = Math.round((activeGoal.saved / activeGoal.target) * 100);
  const xpPct = Math.round((c.xp / c.xpToNext) * 100);

  const screen = h('div', { class: 'screen' });

  // Header
  screen.appendChild(h('div', { class: 'page-head' },
    h('div', {},
      h('div', { class: 'page-head-sub' }, 'Hi there,'),
      h('div', { class: 'page-head-title' }, `${c.name} 🐼`),
    ),
    h('div', { class: 'streak-pill' },
      h('span', {}, '🔥'),
      h('span', {}, String(c.streak)),
    ),
  ));

  // Hero card
  const hero = h('div', { class: 'hero' },
    h('div', { class: 'hero-row' },
      h('div', {},
        h('div', { class: 'hero-label' }, 'YOUR BAMBOO STASH'),
        h('div', { class: 'hero-balance' }, `$${c.balance}`),
        h('div', { class: 'hero-delta' }, `+$${state.weekly.reduce((s, v) => s + v, 0)} this week 🌱`),
      ),
      h('div', { class: 'panda-wrap', html: pandaSVG(110, c.level) }),
    ),
    h('div', { class: 'xp-bar' },
      h('div', { class: 'xp-bar-top' },
        h('span', {}, `Level ${c.level}`),
        h('span', {}, `${c.xp} / ${c.xpToNext} XP`),
      ),
      h('div', { class: 'xp-bar-track' },
        h('div', { class: 'xp-bar-fill', style: `width:${xpPct}%` }),
      ),
    ),
  );
  screen.appendChild(hero);

  // Current goal section
  screen.appendChild(h('div', { class: 'section-head' },
    h('div', { class: 'section-title' }, 'Current Goal'),
    h('div', { class: 'section-link', onclick: () => navigate('goals') }, 'See all →'),
  ));

  if (state.goals.length) {
    screen.appendChild(
      h('div', { class: 'card card-clickable', onclick: () => navigate('goals') },
        h('div', { style: 'display:flex; align-items:center; gap:14px' },
          h('div', {
            style: `width:60px; height:60px; border-radius:16px; background:${activeGoal.color}22;
                    display:flex; align-items:center; justify-content:center; font-size:30px`,
          }, activeGoal.emoji),
          h('div', { style: 'flex:1; min-width:0' },
            h('div', { class: 'goal-name' }, activeGoal.name),
            h('div', { class: 'goal-meta' }, `$${activeGoal.saved} / $${activeGoal.target}`),
            h('div', { class: 'lprog' },
              h('div', {
                class: 'lprog-fill',
                style: `width:${pct}%; background:linear-gradient(90deg, ${activeGoal.color}, ${shade(activeGoal.color, -20)})`,
              }),
            ),
          ),
          h('div', { style: `font-weight:900; font-size:18px; color:${activeGoal.color}` }, `${pct}%`),
        ),
      ),
    );
  }

  // Quick actions
  screen.appendChild(h('div', { class: 'section-head' },
    h('div', { class: 'section-title' }, 'Quick Play'),
  ));
  screen.appendChild(
    h('div', { class: 'qa-grid' },
      h('button', {
        class: 'qa-btn',
        style: `background:#5FBD6F; box-shadow:0 4px 0 #3E9B52`,
        onclick: async () => {
          const r = await api.deposit(activeGoal.id, 5);
          state.goals = state.goals.map(g => g.id === r.goal.id ? r.goal : g);
          state.child = r.child;
          confetti();
          toast('Nice! +$5 saved', '🌱');
          if (r.leveledUp) setTimeout(() => toast(`Level ${r.child.level}! Panda grew!`, '🎉'), 800);
          render();
        },
      },
        h('div', { class: 'qa-emoji' }, '➕'),
        h('div', {}, 'Add $5'),
      ),
      h('button', {
        class: 'qa-btn',
        style: `background:#8ECAE6; box-shadow:0 4px 0 #5AA8C7`,
        onclick: () => navigate('tasks'),
      },
        h('div', { class: 'qa-emoji' }, '✅'),
        h('div', {}, 'Tasks'),
      ),
      h('button', {
        class: 'qa-btn',
        style: `background:#FF9F45; box-shadow:0 4px 0 #c47830`,
        onclick: () => navigate('games'),
      },
        h('div', { class: 'qa-emoji' }, '🎮'),
        h('div', {}, 'Games'),
      ),
    ),
  );

  // Tip
  screen.appendChild(
    h('div', { class: 'tip' },
      h('div', { class: 'tip-emoji' }, '🐼'),
      h('div', {},
        h('div', { class: 'tip-title' }, 'Panda Tip'),
        h('div', { class: 'tip-body' }, 'Saving just $3 a day gets you $90 a month. Tiny habits, big bamboo!'),
      ),
    ),
  );

  return screen;
}

/* ---------------------------  SCREEN: GOALS  ------------------------------- */
function renderGoals() {
  const screen = h('div', { class: 'screen' });

  screen.appendChild(h('div', { class: 'page-head' },
    h('div', {},
      h('div', { class: 'page-head-sub' }, 'My Dreams 🌟'),
      h('div', { class: 'page-head-title' }, 'Savings Goals'),
    ),
  ));

  state.goals.forEach(goal => {
    const pct = Math.round((goal.saved / goal.target) * 100);
    const card = h('div', { class: 'card goal-card' },
      h('div', {
        class: 'goal-card-inner',
        style: `background: linear-gradient(135deg, ${goal.color}15, ${goal.color}03)`,
      },
        // Bamboo progress
        h('div', { class: 'bamboo' },
          h('div', {
            class: 'bamboo-stalk',
            style: `height:${Math.max(12, pct)}%`,
          },
            pct > 30 ? h('div', { class: 'leaf-2' }, '🍃') : null,
            pct > 60 ? h('div', { class: 'leaf-1' }, '🌿') : null,
          ),
        ),
        h('div', { class: 'goal-info' },
          h('div', { class: 'goal-title-row' },
            h('span', { class: 'goal-emoji' }, goal.emoji),
            h('span', { class: 'goal-name' }, goal.name),
          ),
          h('div', { style: 'display:flex; gap:6px; margin-top:8px; flex-wrap:wrap' },
            h('span', { class: 'pill', style: `background:${goal.color}` }, `$${goal.saved} saved`),
            h('span', { class: 'pill', style: 'background:#f0f2ee; color:#6B7A6D' }, `of $${goal.target}`),
          ),
          h('div', { class: 'goal-meta' },
            pct < 100
              ? `$${goal.target - goal.saved} to go · ~${Math.ceil((goal.target - goal.saved) / 14)} wks`
              : '🎉 Goal smashed!'
          ),
          h('div', { class: 'goal-actions' },
            h('button', {
              class: 'btn btn-small',
              style: `background:${goal.color}; box-shadow:0 3px 0 ${shade(goal.color, -25)}`,
              onclick: async (e) => {
                e.stopPropagation();
                const r = await api.deposit(goal.id, 5);
                state.goals = state.goals.map(g => g.id === r.goal.id ? r.goal : g);
                state.child = r.child;
                confetti();
                toast('+$5 added', '🌱');
                render();
              },
            }, '+ $5'),
            h('button', {
              class: 'btn btn-small',
              style: `background:#fff; color:${goal.color}; border:2px solid ${goal.color}; box-shadow:none; padding:6px 12px`,
              onclick: async (e) => {
                e.stopPropagation();
                const r = await api.deposit(goal.id, 10);
                state.goals = state.goals.map(g => g.id === r.goal.id ? r.goal : g);
                state.child = r.child;
                confetti();
                toast('+$10 added', '🌿');
                render();
              },
            }, '+ $10'),
          ),
        ),
      ),
    );
    screen.appendChild(card);
  });

  // Add new goal
  if (!state.addingGoal) {
    screen.appendChild(
      h('div', {
        class: 'add-dream',
        onclick: () => { state.addingGoal = true; render(); },
      }, '+ Add New Dream'),
    );
  } else {
    screen.appendChild(renderNewGoalForm());
  }

  return screen;
}

function renderNewGoalForm() {
  const colors = ['#5FBD6F', '#8ECAE6', '#FF9F45', '#FF7A7A', '#B79CED'];
  const emojis = ['🎁', '🎮', '🚲', '✈️', '📱', '🎧', '⚽', '🎨'];
  let selected = { emoji: '🎁', name: '', target: 100, color: '#5FBD6F' };

  const card = h('div', { class: 'card', style: 'margin-bottom:20px' });
  card.appendChild(h('div', { style: 'font-weight:900; font-size:15px; margin-bottom:10px; color:#2B3A2E' }, 'Dream it up! ✨'));

  // emoji
  card.appendChild(h('div', { class: 'label' }, 'Pick an emoji'));
  const emojiRow = h('div', { class: 'emoji-picker' });
  emojis.forEach(e => {
    const btn = h('div', {
      class: 'emoji-pick' + (e === selected.emoji ? ' selected' : ''),
      onclick: () => {
        selected.emoji = e;
        emojiRow.querySelectorAll('.emoji-pick').forEach(x => x.classList.remove('selected'));
        btn.classList.add('selected');
      },
    }, e);
    emojiRow.appendChild(btn);
  });
  card.appendChild(emojiRow);

  // name
  card.appendChild(h('div', { class: 'label', style: 'margin-top:12px' }, 'Name'));
  const nameInput = h('input', { class: 'input', placeholder: 'My dream thing', oninput: (e) => selected.name = e.target.value });
  card.appendChild(nameInput);

  // target
  card.appendChild(h('div', { class: 'label', style: 'margin-top:12px' }, 'Target ($)'));
  const targetInput = h('input', { class: 'input', type: 'number', value: '100', oninput: (e) => selected.target = parseInt(e.target.value) || 0 });
  card.appendChild(targetInput);

  // color
  card.appendChild(h('div', { class: 'label', style: 'margin-top:12px' }, 'Color'));
  const colorRow = h('div', { class: 'color-picker' });
  colors.forEach(c => {
    const dot = h('div', {
      class: 'color-pick' + (c === selected.color ? ' selected' : ''),
      style: `background:${c}`,
      onclick: () => {
        selected.color = c;
        colorRow.querySelectorAll('.color-pick').forEach(x => x.classList.remove('selected'));
        dot.classList.add('selected');
      },
    });
    colorRow.appendChild(dot);
  });
  card.appendChild(colorRow);

  // actions
  card.appendChild(h('div', { style: 'display:flex; gap:10px; margin-top:18px' },
    h('button', {
      class: 'btn btn-ghost',
      style: 'flex:1',
      onclick: () => { state.addingGoal = false; render(); },
    }, 'Cancel'),
    h('button', {
      class: 'btn btn-primary',
      style: 'flex:2',
      onclick: async () => {
        if (!selected.name || !selected.target) {
          toast('Fill in the details', '✏️');
          return;
        }
        await api.addGoal(selected);
        state.goals = await api.goals();
        state.addingGoal = false;
        confetti();
        toast('New dream added!', '✨');
        render();
      },
    }, 'Create Goal'),
  ));

  return card;
}

/* ---------------------------  SCREEN: TASKS  ------------------------------- */
function renderTasks() {
  const screen = h('div', { class: 'screen' });

  screen.appendChild(h('div', { class: 'page-head' },
    h('div', {},
      h('div', { class: 'page-head-sub' }, 'Earn your coins 🪙'),
      h('div', { class: 'page-head-title' }, 'Chores & Tasks'),
    ),
  ));

  const pending = state.tasks.filter(t => !t.done);
  const completed = state.tasks.filter(t => t.done);
  const unalloc = Math.max(0, state.child.balance - state.child.save - state.child.spend - state.child.give);

  // Bank / allocate card
  const bank = h('div', { class: 'bank-card' },
    h('div', { class: 'bank-top' },
      h('div', {},
        h('div', { class: 'bank-label' }, 'COINS TO ALLOCATE'),
        h('div', { class: 'bank-amount' }, `${unalloc} 🪙`),
      ),
      h('div', { style: 'font-size:44px; filter:drop-shadow(0 3px 0 rgba(0,0,0,.15))' }, '🪙'),
    ),
    h('div', { class: 'bank-alloc' },
      h('button', {
        class: 'alloc-btn', disabled: unalloc < 1,
        onclick: async () => {
          if (unalloc < 1) return;
          const amt = Math.min(unalloc, 4);
          state.child = await api.allocate('save', amt);
          confetti();
          toast(`+${amt} to Save 🐼`, '🐼');
          render();
        },
      },
        h('span', { class: 'alloc-btn-emoji' }, '🐼'),
        h('span', {}, 'Save'),
      ),
      h('button', {
        class: 'alloc-btn', disabled: unalloc < 1,
        onclick: async () => {
          if (unalloc < 1) return;
          const amt = Math.min(unalloc, 4);
          state.child = await api.allocate('spend', amt);
          toast(`+${amt} to Spend`, '🛍️');
          render();
        },
      },
        h('span', { class: 'alloc-btn-emoji' }, '🛍️'),
        h('span', {}, 'Spend'),
      ),
      h('button', {
        class: 'alloc-btn', disabled: unalloc < 1,
        onclick: async () => {
          if (unalloc < 1) return;
          const amt = Math.min(unalloc, 4);
          state.child = await api.allocate('give', amt);
          toast(`+${amt} to Give ❤️`, '❤️');
          render();
        },
      },
        h('span', { class: 'alloc-btn-emoji' }, '❤️'),
        h('span', {}, 'Give'),
      ),
    ),
  );
  screen.appendChild(bank);

  // Pending
  screen.appendChild(h('div', { class: 'section-head' },
    h('div', { class: 'section-title' }, `To Do (${pending.length})`),
  ));
  if (pending.length === 0) {
    screen.appendChild(h('div', { class: 'card', style: 'text-align:center; color:#6B7A6D; font-weight:700; padding:24px' },
      '🎉 All done! Amazing work!'));
  } else {
    pending.forEach(t => screen.appendChild(renderTaskCard(t)));
  }

  // Completed
  if (completed.length) {
    screen.appendChild(h('div', { class: 'section-head' },
      h('div', { class: 'section-title' }, `Done ✨ (${completed.length})`),
    ));
    completed.forEach(t => screen.appendChild(renderTaskCard(t)));
  }

  return screen;
}

function renderTaskCard(t) {
  return h('div', { class: 'card ' + (t.done ? 'task-done' : ''), style: 'padding:0' },
    h('div', { class: 'task' },
      h('div', { class: 'task-icon' }, t.done ? '✓' : t.emoji),
      h('div', { class: 'task-body' },
        h('div', { class: 'task-title' }, t.title),
        h('div', { class: 'task-reward' }, `+${t.reward} 🪙`),
      ),
      !t.done && h('button', {
        class: 'btn btn-primary btn-small',
        onclick: async () => {
          const r = await api.complete(t.id);
          state.tasks = state.tasks.map(x => x.id === r.task.id ? r.task : x);
          state.child = r.child;
          confetti();
          toast(`+${t.reward} coins earned!`, '🪙');
          if (r.leveledUp) setTimeout(() => toast(`Level ${r.child.level}! Panda grew!`, '🎉'), 800);
          render();
        },
      }, 'Done!'),
    ),
  );
}

/* ---------------------------  SCREEN: REWARDS  ----------------------------- */
function renderRewards() {
  const screen = h('div', { class: 'screen' });

  screen.appendChild(h('div', { class: 'page-head' },
    h('div', {},
      h('div', { class: 'page-head-sub' }, 'Your Panda Powers 🔥'),
      h('div', { class: 'page-head-title' }, 'Rewards'),
    ),
  ));

  // Evolution
  const evo = h('div', { class: 'evo-card' },
    h('div', { class: 'evo-pandas' },
      h('div', { style: 'opacity:.3; transform:scale(.7)', html: pandaSVG(60, 1) }),
      h('div', { style: 'opacity:.5; transform:scale(.85)', html: pandaSVG(65, 2) }),
      h('div', { style: 'transform:scale(1.1)', html: pandaSVG(90, state.child.level) }),
      h('div', { style: 'opacity:.35; transform:scale(.8)', html: pandaSVG(65, 6) }),
      h('div', { style: 'opacity:.25; transform:scale(.7)', html: pandaSVG(55, 8) }),
    ),
    h('div', { class: 'evo-title' }, `Level ${state.child.level} Panda`),
    h('div', { class: 'evo-sub' }, `${state.child.xpToNext - state.child.xp} XP to next evolution 🌿`),
  );
  screen.appendChild(evo);

  // Streak
  screen.appendChild(h('div', { class: 'section-head' },
    h('div', { class: 'section-title' }, 'Saving Streak 🔥'),
  ));
  const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const streakCard = h('div', { class: 'card' },
    h('div', { class: 'streak-grid' },
      ...days.map((d, i) => {
        const active = i < state.child.streak;
        return h('div', { class: 'streak-day' },
          h('div', { class: 'streak-day-label' }, d),
          h('div', { class: 'streak-day-dot' + (active ? ' active' : '') }, active ? '🔥' : ''),
        );
      }),
    ),
  );
  screen.appendChild(streakCard);

  // Badges
  screen.appendChild(h('div', { class: 'section-head' },
    h('div', { class: 'section-title' }, `Badges (${state.badges.filter(b => b.earned).length}/${state.badges.length})`),
  ));
  const badgeCard = h('div', { class: 'card' },
    h('div', { class: 'badge-grid' },
      ...state.badges.map(b => h('div', { class: 'badge ' + (b.earned ? 'badge-earned' : 'badge-locked') },
        h('div', { class: 'badge-emoji' }, b.earned ? b.emoji : '🔒'),
        h('div', { class: 'badge-name' }, b.name),
      )),
    ),
  );
  screen.appendChild(badgeCard);

  return screen;
}

/* ---------------------------  SCREEN: GAMES  ------------------------------- */
const QUIZ = [
  { q: 'Which is a NEED?', opts: [
      { t: 'Healthy food 🥗', ok: true },
      { t: 'New video game 🎮' },
      { t: 'Candy bar 🍫' },
      { t: 'Stylish shoes 👟' },
  ]},
  { q: 'Your friend buys a toy. You want one too. Smart move?', opts: [
      { t: 'Buy it right now!' },
      { t: 'Wait a week, see if you still want it', ok: true },
      { t: 'Ask mom to buy it' },
      { t: 'Sell your old toys' },
  ]},
  { q: 'Which one grows your money?', opts: [
      { t: 'Spending it all 💸' },
      { t: 'Saving it 🐼', ok: true },
      { t: 'Losing it 🕳️' },
      { t: 'Hiding it under the bed 🛏️' },
  ]},
  { q: 'What\'s a BUDGET?', opts: [
      { t: 'A plan for your money', ok: true },
      { t: 'A type of candy' },
      { t: 'Something to spend' },
      { t: 'A game to play' },
  ]},
  { q: 'You got $10. Best split?', opts: [
      { t: 'Spend all $10' },
      { t: '$10 save, $0 fun' },
      { t: 'Save some, spend some, give some', ok: true },
      { t: 'Give it all away' },
  ]},
];

function renderGames() {
  const screen = h('div', { class: 'screen' });

  screen.appendChild(h('div', { class: 'page-head' },
    h('div', {},
      h('div', { class: 'page-head-sub' }, 'Play & learn 🎮'),
      h('div', { class: 'page-head-title' }, 'Mini Games'),
    ),
  ));

  const games = [
    {
      emoji: '🧠', title: 'Needs vs Wants', desc: '5 quick questions. Become a money pro!',
      bg: 'linear-gradient(135deg,#E3F1FB,#D1E9F7)', play: startQuiz,
    },
    {
      emoji: '💰', title: 'Budget Challenge', desc: 'Split $20 between save, spend, and give',
      bg: 'linear-gradient(135deg,#FFF7D9,#FFE8B5)', play: () => toast('Coming soon!', '🚧'),
    },
    {
      emoji: '🛑', title: 'Impulse Buy!', desc: 'Should you buy it? Beat the timer',
      bg: 'linear-gradient(135deg,#FFE3E3,#FFD0D0)', play: () => toast('Coming soon!', '🚧'),
    },
    {
      emoji: '🎯', title: 'Goal Crusher', desc: 'Can you reach your goal the fastest?',
      bg: 'linear-gradient(135deg,#E3F6D9,#D0EFC0)', play: () => toast('Coming soon!', '🚧'),
    },
  ];

  games.forEach(g => {
    screen.appendChild(
      h('div', { class: 'game-card', onclick: g.play },
        h('div', { class: 'game-icon', style: `background:${g.bg}` }, g.emoji),
        h('div', { style: 'flex:1; min-width:0' },
          h('div', { class: 'game-title' }, g.title),
          h('div', { class: 'game-desc' }, g.desc),
        ),
        h('div', { style: 'font-size:22px; color:#5FBD6F' }, '▶'),
      ),
    );
  });

  if (state.quiz) screen.appendChild(renderQuiz());

  return screen;
}

function startQuiz() {
  state.quiz = { index: 0, correctCount: 0, answered: false };
  render();
}

function renderQuiz() {
  const q = state.quiz;
  const total = QUIZ.length;

  if (q.index >= total) {
    // Done
    return h('div', { class: 'quiz-overlay' },
      h('div', { class: 'quiz-head' },
        h('button', { class: 'quiz-close', onclick: async () => {
          const r = await api.gameDone(q.correctCount);
          state.child = r.child;
          state.badges = await api.badges();
          state.quiz = null;
          confetti();
          toast(`+${r.coinsEarned} coins!`, '🪙');
          render();
        }}, '✓'),
      ),
      h('div', { class: 'quiz-done' },
        h('div', { style: 'font-size:72px; animation:wiggle 1s ease-in-out infinite' }, '🎉'),
        h('div', { class: 'quiz-done-big' }, `${q.correctCount} / ${total}`),
        h('div', { class: 'quiz-done-sub' }, q.correctCount >= 4 ? 'Quiz Master!' : 'Nice try, keep going!'),
        h('button', {
          class: 'btn btn-primary', style: 'margin-top:20px; padding:16px 40px; border-radius:999px',
          onclick: async () => {
            const r = await api.gameDone(q.correctCount);
            state.child = r.child;
            state.badges = await api.badges();
            state.quiz = null;
            confetti();
            toast(`+${r.coinsEarned} coins earned!`, '🪙');
            render();
          },
        }, `Collect ${q.correctCount} coins 🪙`),
      ),
    );
  }

  const current = QUIZ[q.index];
  const pct = (q.index / total) * 100;

  return h('div', { class: 'quiz-overlay' },
    h('div', { class: 'quiz-head' },
      h('button', { class: 'quiz-close', onclick: () => { state.quiz = null; render(); } }, '✕'),
      h('div', { class: 'quiz-progress' },
        h('div', { class: 'quiz-progress-fill', style: `width:${pct}%` }),
      ),
      h('div', { style: 'min-width:40px; text-align:right; font-weight:900; color:#2B3A2E' },
        `${q.index + 1}/${total}`),
    ),
    h('div', { class: 'quiz-body' },
      h('div', { class: 'quiz-question' }, current.q),
      h('div', { class: 'quiz-options' },
        ...current.opts.map((opt, i) => h('button', {
          class: 'quiz-option',
          onclick: (e) => {
            if (q.answered) return;
            q.answered = true;
            const btn = e.currentTarget;
            if (opt.ok) {
              btn.classList.add('correct');
              q.correctCount++;
              confetti();
            } else {
              btn.classList.add('wrong');
              btn.parentElement.querySelectorAll('.quiz-option').forEach(x => {
                const idx = Array.from(x.parentElement.children).indexOf(x);
                if (current.opts[idx].ok) x.classList.add('correct');
              });
            }
            setTimeout(() => {
              q.index++;
              q.answered = false;
              render();
            }, 1100);
          },
        },
          h('div', { class: 'quiz-option-emoji' }, String.fromCharCode(65 + i)),
          h('div', {}, opt.t),
        )),
      ),
    ),
  );
}

/* ---------------------------  SCREEN: PARENT  ------------------------------ */
function renderParent() {
  const screen = h('div', { class: 'screen' });
  const s = state.summary;

  screen.appendChild(h('div', { class: 'page-head' },
    h('div', {},
      h('div', { class: 'page-head-sub' }, 'Parent Dashboard 👨‍👩‍👧'),
      h('div', { class: 'page-head-title' }, `${s.child.name}'s progress`),
    ),
  ));

  // Stats grid
  screen.appendChild(
    h('div', { class: 'parent-grid' },
      h('div', { class: 'stat-card' },
        h('div', { class: 'stat-label' }, '💰 Balance'),
        h('div', { class: 'stat-value' }, `$${s.child.balance}`),
        h('div', { class: 'stat-meta' }, `Level ${s.child.level}`),
      ),
      h('div', { class: 'stat-card' },
        h('div', { class: 'stat-label' }, '🎯 Goal Progress'),
        h('div', { class: 'stat-value' }, `${s.goalProgress}%`),
        h('div', { class: 'stat-meta' }, `$${s.totalSaved} of $${s.totalTarget}`),
      ),
      h('div', { class: 'stat-card' },
        h('div', { class: 'stat-label' }, '✅ Tasks'),
        h('div', { class: 'stat-value' }, `${s.tasksCompleted}/${s.tasksTotal}`),
        h('div', { class: 'stat-meta' }, `${s.taskCompletion}% done`),
      ),
      h('div', { class: 'stat-card' },
        h('div', { class: 'stat-label' }, '🔥 Streak'),
        h('div', { class: 'stat-value' }, `${s.child.streak} days`),
        h('div', { class: 'stat-meta' }, 'Keep it going!'),
      ),
    ),
  );

  // Save / Spend / Give ratio
  const { save, spend, give } = s.saveSpendRatio;
  const total = save + spend + give || 1;
  const saveP = (save / total) * 100;
  const spendP = (spend / total) * 100;
  const giveP = (give / total) * 100;

  screen.appendChild(h('div', { class: 'section-head' },
    h('div', { class: 'section-title' }, 'Save · Spend · Give'),
  ));
  screen.appendChild(
    h('div', { class: 'card' },
      h('div', { class: 'ratio' },
        saveP > 0 && h('div', { class: 'ratio-seg ratio-save', style: `flex:${saveP}` }, save > 0 ? `🐼 $${save}` : ''),
        spendP > 0 && h('div', { class: 'ratio-seg ratio-spend', style: `flex:${spendP}` }, spend > 0 ? `🛍️ $${spend}` : ''),
        giveP > 0 && h('div', { class: 'ratio-seg ratio-give', style: `flex:${giveP}` }, give > 0 ? `❤️ $${give}` : ''),
      ),
      h('div', { style: 'display:flex; justify-content:space-around; margin-top:10px; font-size:11px; font-weight:800; color:#6B7A6D' },
        h('span', {}, `Save ${Math.round(saveP)}%`),
        h('span', {}, `Spend ${Math.round(spendP)}%`),
        h('span', {}, `Give ${Math.round(giveP)}%`),
      ),
    ),
  );

  // Weekly chart
  screen.appendChild(h('div', { class: 'section-head' },
    h('div', { class: 'section-title' }, 'This Week'),
  ));
  const maxW = Math.max(...state.weekly, 1);
  const dayLabels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const today = (new Date().getDay() + 6) % 7;
  screen.appendChild(
    h('div', { class: 'card' },
      h('div', { class: 'chart-bars' },
        ...state.weekly.map((v, i) => h('div', {
          class: 'chart-bar' + (i === today ? ' today' : ''),
          style: `height:${(v / maxW) * 100}%; animation-delay:${i * 0.08}s`,
        },
          v > 0 && h('div', { class: 'chart-bar-value' }, `$${v}`),
          h('div', { class: 'chart-bar-label' }, dayLabels[i]),
        )),
      ),
      h('div', { style: 'height:22px' }),
    ),
  );

  // Quick parent actions
  screen.appendChild(h('div', { class: 'section-head' },
    h('div', { class: 'section-title' }, 'Parent Actions'),
  ));
  screen.appendChild(
    h('div', { class: 'card' },
      h('div', { style: 'display:flex; flex-direction:column; gap:10px' },
        h('button', {
          class: 'btn btn-primary btn-block',
          onclick: async () => {
            state.child = await api.allowance(5);
            state.summary = await api.summary();
            confetti();
            toast('+$5 allowance sent', '💰');
            render();
          },
        }, '💰 Send $5 Allowance'),
        h('button', {
          class: 'btn btn-sky btn-block',
          onclick: async () => {
            const title = prompt('Task title?');
            if (!title) return;
            const reward = parseInt(prompt('Reward ($)?')) || 3;
            await api.addTask({ emoji: '✨', title, reward });
            state.tasks = await api.tasks();
            state.summary = await api.summary();
            toast('Task added!', '✅');
            render();
          },
        }, '✅ Create New Task'),
      ),
    ),
  );

  return screen;
}

/* ---------------------------  TAB BAR  ------------------------------------- */
function renderTabBar() {
  const tabbar = $('#tabbar');
  tabbar.innerHTML = '';

  const tabs = state.view === 'kid'
    ? [
        { id: 'home',    emoji: '🏠', label: 'Home' },
        { id: 'goals',   emoji: '🎯', label: 'Goals' },
        { id: 'tasks',   emoji: '✅', label: 'Tasks' },
        { id: 'games',   emoji: '🎮', label: 'Games' },
        { id: 'rewards', emoji: '🏆', label: 'Rewards' },
      ]
    : [
        { id: 'parent',  emoji: '📊', label: 'Overview' },
        { id: 'tasks',   emoji: '✅', label: 'Tasks' },
        { id: 'goals',   emoji: '🎯', label: 'Goals' },
        { id: 'rewards', emoji: '🏆', label: 'Progress' },
      ];

  tabs.forEach(t => {
    tabbar.appendChild(h('button', {
      class: 'tab' + (state.route === t.id ? ' active' : ''),
      onclick: () => navigate(t.id),
    },
      h('div', { class: 'tab-emoji' }, t.emoji),
      h('div', {}, t.label),
    ));
  });
}

/* ---------------------------  NAVIGATION  ---------------------------------- */
function navigate(route) {
  state.route = route;
  state.addingGoal = false;
  render();
}

/* ---------------------------  MASTER RENDER  ------------------------------- */
async function render() {
  const screen = $('#screen');
  screen.innerHTML = '';

  try {
    // View switch (desktop parent/kid toggle)
    if (state.view === 'parent' && state.route === 'parent' && !state.summary) {
      state.summary = await api.summary();
    }

    let content;
    switch (state.route) {
      case 'home':    content = renderHome();    break;
      case 'goals':   content = renderGoals();   break;
      case 'tasks':   content = renderTasks();   break;
      case 'rewards': content = renderRewards(); break;
      case 'games':   content = renderGames();   break;
      case 'parent':  content = renderParent();  break;
      default:        content = renderHome();
    }

    // Prepend view switcher (small pill at top)
    const switcher = h('div', { class: 'view-switch' },
      h('button', {
        class: 'view-switch-btn' + (state.view === 'kid' ? ' active' : ''),
        onclick: () => { state.view = 'kid'; state.route = 'home'; render(); },
      }, '🐼 Kid'),
      h('button', {
        class: 'view-switch-btn' + (state.view === 'parent' ? ' active' : ''),
        onclick: async () => {
          state.view = 'parent';
          state.route = 'parent';
          state.summary = await api.summary();
          render();
        },
      }, '👨‍👩‍👧 Parent'),
    );
    screen.appendChild(switcher);
    screen.appendChild(content);

    renderTabBar();
  } catch (err) {
    console.error(err);
    screen.innerHTML = `
      <div class="err">
        Can't reach the server. Make sure the backend is running:
        <br><br><code>cd backend && npm start</code>
        <br><br>Then refresh the page.
      </div>`;
  }
}

/* ---------------------------  BOOT  ---------------------------------------- */
async function boot() {
  // Status bar live time
  const setTime = () => {
    const d = new Date();
    $('#statusbar-time').textContent =
      `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`;
  };
  setTime();
  setInterval(setTime, 30000);

  // Load initial data in parallel
  try {
    const [child, goals, tasks, badges, weekly] = await Promise.all([
      api.child(), api.goals(), api.tasks(), api.badges(), api.weekly(),
    ]);
    state.child = child;
    state.goals = goals;
    state.tasks = tasks;
    state.badges = badges;
    state.weekly = weekly;
  } catch (err) {
    console.error('Boot failed:', err);
    $('#screen').innerHTML = `
      <div class="err" style="padding:40px 24px">
        <div style="font-size:48px">🐼</div>
        <div style="font-size:18px; margin-top:12px">Oops!</div>
        <div style="font-size:13px; color:#6B7A6D; font-weight:600; margin-top:8px">
          Can't reach the server.<br><br>
          Make sure the backend is running:<br>
          <code style="display:inline-block; background:#fff; padding:6px 10px; border-radius:8px; margin-top:8px">
            cd backend && npm install && npm start
          </code>
          <br><br>Then refresh.
        </div>
      </div>`;
    return;
  }

  // Onboarding (first visit)
  if (!localStorage.getItem('pandasave_onboarded')) {
    showOnboarding();
  } else {
    render();
  }
}

function showOnboarding() {
  const phone = $('.phone-screen');
  const onb = h('div', { class: 'onboard' },
    h('div', { style: 'animation:pandaBounce 2s infinite', html: pandaSVG(140, 4) }),
    h('div', { class: 'onboard-title' }, `Let's grow your savings with Panda!`),
    h('div', { class: 'onboard-sub' }, `Save smart. Grow happy. Your bamboo adventure starts now.`),
    h('button', {
      class: 'onboard-btn',
      onclick: () => {
        localStorage.setItem('pandasave_onboarded', '1');
        onb.style.animation = 'fadeIn .3s reverse';
        setTimeout(() => { onb.remove(); render(); }, 300);
      },
    }, `Let's go! 🐼`),
  );
  phone.appendChild(onb);
}

// Kick off
boot();
