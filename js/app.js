/* =========================================================
   Life To-Do Dashboard — Vanilla JS
   Storage: LocalStorage
   ========================================================= */

const STORAGE = {
  TASKS: 'ltd_tasks',
  LINKS: 'ltd_links',
  THEME: 'ltd_theme',
  NAME:  'ltd_name',
  SORT:  'ltd_sort',
};

const $ = (id) => document.getElementById(id);

/* ---------- State ---------- */
let tasks = JSON.parse(localStorage.getItem(STORAGE.TASKS) || '[]');
let links = JSON.parse(localStorage.getItem(STORAGE.LINKS) || '[]');
let userName = localStorage.getItem(STORAGE.NAME) || '';
let sortMode = localStorage.getItem(STORAGE.SORT) || 'newest';

/* ---------- Default quick links (first run) ---------- */
if (links.length === 0 && !localStorage.getItem(STORAGE.LINKS)) {
  links = [
    { id: Date.now() + 1, name: 'Google',   url: 'https://google.com' },
    { id: Date.now() + 2, name: 'Gmail',    url: 'https://gmail.com' },
    { id: Date.now() + 3, name: 'Calendar', url: 'https://calendar.google.com' },
  ];
  saveLinks();
}

/* =========================================================
   THEME (Light / Dark mode)
   ========================================================= */
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  $('themeToggle').textContent = theme === 'dark' ? '☀️' : '🌙';
}
applyTheme(localStorage.getItem(STORAGE.THEME) || 'light');

$('themeToggle').addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme') || 'light';
  const next = current === 'dark' ? 'light' : 'dark';
  localStorage.setItem(STORAGE.THEME, next);
  applyTheme(next);
});

/* =========================================================
   GREETING & CLOCK
   ========================================================= */
function updateClock() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  $('time').textContent = `${hh}:${mm}:${ss}`;

  $('date').textContent = now.toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

  const h = now.getHours();
  let salam = 'Good Evening';
  if (h < 12) salam = 'Good Morning';
  else if (h < 18) salam = 'Good Afternoon';
  else if (h < 21) salam = 'Good Evening';
  else salam = 'Good Night';

  $('greeting').textContent = userName ? `${salam}, ${userName}!` : salam;
}
setInterval(updateClock, 1000);
updateClock();

/* Custom name */
$('nameInput').value = userName;
$('nameInput').addEventListener('input', (e) => {
  userName = e.target.value.trim();
  localStorage.setItem(STORAGE.NAME, userName);
  updateClock();
});

/* =========================================================
   FOCUS TIMER (25 minutes)
   ========================================================= */
const FOCUS_SECONDS = 25 * 60;
let timerSeconds = FOCUS_SECONDS;
let timerInterval = null;

function renderTimer() {
  const m = String(Math.floor(timerSeconds / 60)).padStart(2, '0');
  const s = String(timerSeconds % 60).padStart(2, '0');
  $('timerDisplay').textContent = `${m}:${s}`;
}
renderTimer();

$('startBtn').addEventListener('click', () => {
  if (timerInterval) return;
  timerInterval = setInterval(() => {
    if (timerSeconds <= 0) {
      clearInterval(timerInterval);
      timerInterval = null;
      alert('⏰ Time is up! Take a break.');
      return;
    }
    timerSeconds--;
    renderTimer();
  }, 1000);
});

$('stopBtn').addEventListener('click', () => {
  clearInterval(timerInterval);
  timerInterval = null;
});

$('resetBtn').addEventListener('click', () => {
  clearInterval(timerInterval);
  timerInterval = null;
  timerSeconds = FOCUS_SECONDS;
  renderTimer();
});

/* =========================================================
   TASKS (CRUD + Sort)
   ========================================================= */
function saveTasks() {
  localStorage.setItem(STORAGE.TASKS, JSON.stringify(tasks));
}

function sortedTasks() {
  const copy = [...tasks];
  switch (sortMode) {
    case 'oldest':    return copy.sort((a, b) => a.id - b.id);
    case 'completed': return copy.sort((a, b) => Number(b.done) - Number(a.done));
    case 'active':    return copy.sort((a, b) => Number(a.done) - Number(b.done));
    case 'alpha':     return copy.sort((a, b) => a.text.localeCompare(b.text));
    case 'newest':
    default:          return copy.sort((a, b) => b.id - a.id);
  }
}

function renderTasks() {
  const list = $('taskList');
  list.innerHTML = '';

  if (tasks.length === 0) {
    list.innerHTML = '<li class="empty">No tasks yet. Add one above!</li>';
    return;
  }

  sortedTasks().forEach((task) => {
    const li = document.createElement('li');
    li.className = 'task-item';

    // checkbox
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = task.done;
    cb.addEventListener('change', () => {
      task.done = cb.checked;
      saveTasks();
      renderTasks();
    });

    // text
    const span = document.createElement('span');
    span.className = 'task-text' + (task.done ? ' done' : '');
    span.textContent = task.text;
    span.addEventListener('dblclick', () => startEdit(task, li, span));

    // edit button
    const editBtn = document.createElement('button');
    editBtn.className = 'icon-btn';
    editBtn.title = 'Edit';
    editBtn.textContent = '✏️';
    editBtn.addEventListener('click', () => startEdit(task, li, span));

    // delete button
    const delBtn = document.createElement('button');
    delBtn.className = 'btn btn-danger';
    delBtn.textContent = 'Delete';
    delBtn.addEventListener('click', () => {
      tasks = tasks.filter((t) => t.id !== task.id);
      saveTasks();
      renderTasks();
    });

    li.append(cb, span, editBtn, delBtn);
    list.appendChild(li);
  });
}

function startEdit(task, li, span) {
  const input = document.createElement('input');
  input.type = 'text';
  input.value = task.text;
  input.className = 'task-text-input';
  li.replaceChild(input, span);
  input.focus();
  input.select();

  const finish = (save) => {
    if (save) {
      const v = input.value.trim();
      if (v) task.text = v;
      saveTasks();
    }
    renderTasks();
  };

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') finish(true);
    if (e.key === 'Escape') finish(false);
  });
  input.addEventListener('blur', () => finish(true));
}

$('taskForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const text = $('taskInput').value.trim();
  if (!text) return;
  tasks.push({ id: Date.now(), text, done: false });
  saveTasks();
  $('taskInput').value = '';
  renderTasks();
});

$('sortTasks').value = sortMode;
$('sortTasks').addEventListener('change', (e) => {
  sortMode = e.target.value;
  localStorage.setItem(STORAGE.SORT, sortMode);
  renderTasks();
});

renderTasks();

/* =========================================================
   QUICK LINKS
   ========================================================= */
function saveLinks() {
  localStorage.setItem(STORAGE.LINKS, JSON.stringify(links));
}

function normalizeUrl(url) {
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

function renderLinks() {
  const list = $('linkList');
  list.innerHTML = '';

  if (links.length === 0) {
    list.innerHTML = '<div class="empty">No quick links yet.</div>';
    return;
  }

  links.forEach((link) => {
    const wrap = document.createElement('div');
    wrap.style.position = 'relative';

    const a = document.createElement('a');
    a.className = 'link-chip';
    a.href = link.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = link.name;

    const rm = document.createElement('button');
    rm.className = 'link-remove';
    rm.title = 'Remove';
    rm.textContent = '×';
    rm.addEventListener('click', (e) => {
      e.preventDefault();
      links = links.filter((l) => l.id !== link.id);
      saveLinks();
      renderLinks();
    });

    a.appendChild(rm);
    wrap.appendChild(a);
    list.appendChild(wrap);
  });
}

$('linkForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = $('linkName').value.trim();
  const url = $('linkUrl').value.trim();
  if (!name || !url) return;
  links.push({ id: Date.now(), name, url: normalizeUrl(url) });
  saveLinks();
  $('linkName').value = '';
  $('linkUrl').value = '';
  renderLinks();
});

renderLinks();
