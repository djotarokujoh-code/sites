// Логика админки La Gusto
const $ = (s) => document.querySelector(s);
let current = 'res'; // активная вкладка

// --- вход ---
async function checkAuth() {
  const r = await fetch('/api/admin/me').then(x => x.json());
  if (r.auth) showPanel(); else showLogin();
}
function showLogin() {
  $('#loginScreen').classList.remove('hidden');
  $('#panel').classList.add('hidden');
}
function showPanel() {
  $('#loginScreen').classList.add('hidden');
  $('#panel').classList.remove('hidden');
  load();
}

$('#loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('#loginErr').textContent = '';
  const body = { login: $('#login').value, password: $('#password').value };
  const r = await fetch('/admin/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  }).then(x => x.json());
  if (r.ok) showPanel();
  else $('#loginErr').textContent = r.error || 'Ошибка входа';
});

$('#logoutBtn').addEventListener('click', async () => {
  await fetch('/admin/logout', { method: 'POST' });
  showLogin();
});

// --- вкладки ---
document.querySelectorAll('.tab').forEach(t => {
  t.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(x => x.classList.remove('active'));
    t.classList.add('active');
    current = t.dataset.tab;
    render();
  });
});

let dataRes = [], dataApp = [];

async function load() {
  const a = await fetch('/api/admin/reservations').then(x => x.json());
  const b = await fetch('/api/admin/applications').then(x => x.json());
  dataRes = a.items || [];
  dataApp = b.items || [];
  $('#cntRes').textContent = dataRes.filter(x => x.status === 'new').length;
  $('#cntApp').textContent = dataApp.filter(x => x.status === 'new').length;
  render();
}

function fmtDate(iso) {
  const d = new Date(iso);
  return d.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function render() {
  const list = current === 'res' ? dataRes : dataApp;
  const box = $('#list');
  if (!list.length) {
    box.innerHTML = '<div class="empty">Пока пусто. Заявки появятся здесь.</div>';
    return;
  }
  box.innerHTML = list.map(item =>
    current === 'res' ? resCard(item) : appCard(item)
  ).join('');
}

function resCard(it) {
  return `
  <div class="card ${it.status === 'done' ? 'done' : ''}">
    <div class="card-head">
      <span class="card-name">${esc(it.name)}</span>
      <span class="badge ${it.status}">${it.status === 'done' ? 'обработано' : 'новая'}</span>
    </div>
    <div class="rows">
      <div class="r"><span class="k">Телефон:</span>${esc(it.phone)}</div>
      <div class="r"><span class="k">Гостей:</span>${esc(it.guests)}</div>
      <div class="r"><span class="k">Дата:</span>${esc(it.date)}</div>
      <div class="r"><span class="k">Время:</span>${esc(it.time)}</div>
    </div>
    ${it.note ? `<div class="note">${esc(it.note)}</div>` : ''}
    <div class="actions">
      ${it.status === 'new'
        ? `<button class="btn btn-sm" onclick="setStatus('res',${it.id},'done')">Отметить обработанным</button>`
        : `<button class="btn btn-ghost btn-sm" onclick="setStatus('res',${it.id},'new')">Вернуть в новые</button>`}
      <button class="btn btn-danger btn-sm" onclick="del('res',${it.id})">Удалить</button>
      <span class="time" style="margin-left:auto">${fmtDate(it.createdAt)}</span>
    </div>
  </div>`;
}

function appCard(it) {
  return `
  <div class="card ${it.status === 'done' ? 'done' : ''}">
    <div class="card-head">
      <span class="card-name">${esc(it.name)} · ${esc(it.position)}</span>
      <span class="badge ${it.status}">${it.status === 'done' ? 'обработано' : 'новый'}</span>
    </div>
    <div class="rows">
      <div class="r"><span class="k">Телефон:</span>${esc(it.phone)}</div>
      <div class="r"><span class="k">Email:</span>${esc(it.email)}</div>
      <div class="r"><span class="k">Возраст:</span>${esc(it.age)}</div>
    </div>
    ${it.about ? `<div class="note">${esc(it.about)}</div>` : ''}
    <div class="actions">
      ${it.status === 'new'
        ? `<button class="btn btn-sm" onclick="setStatus('app',${it.id},'done')">Отметить обработанным</button>`
        : `<button class="btn btn-ghost btn-sm" onclick="setStatus('app',${it.id},'new')">Вернуть в новые</button>`}
      <button class="btn btn-danger btn-sm" onclick="del('app',${it.id})">Удалить</button>
      <span class="time" style="margin-left:auto">${fmtDate(it.createdAt)}</span>
    </div>
  </div>`;
}

const ep = (t) => t === 'res' ? 'reservations' : 'applications';

async function setStatus(t, id, status) {
  await fetch(`/api/admin/${ep(t)}/${id}`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status })
  });
  load();
}
async function del(t, id) {
  if (!confirm('Удалить заявку?')) return;
  await fetch(`/api/admin/${ep(t)}/${id}`, { method: 'DELETE' });
  load();
}

checkAuth();
