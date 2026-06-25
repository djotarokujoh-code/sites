// Сайт кофейни La Gusto + простая админка
// Запуск: npm start  ->  http://localhost:3002
const express = require('express');
const session = require('express-session');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3002;

// Логин и пароль администратора
const ADMIN_LOGIN = 'admin';
const ADMIN_PASS = 'admin123';

// Папка с данными и файлы-«базы»
const DATA_DIR = path.join(__dirname, 'data');
const RES_FILE = path.join(DATA_DIR, 'reservations.json');
const APP_FILE = path.join(DATA_DIR, 'applications.json');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);
if (!fs.existsSync(RES_FILE)) fs.writeFileSync(RES_FILE, '[]');
if (!fs.existsSync(APP_FILE)) fs.writeFileSync(APP_FILE, '[]');

// Помощники чтения/записи
function read(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (e) { return []; }
}
function write(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: 'la-gusto-secret',
  resave: false,
  saveUninitialized: false
}));

// Проверка, что админ вошёл
function requireAuth(req, res, next) {
  if (req.session && req.session.admin) return next();
  res.status(401).json({ ok: false, error: 'Нужен вход' });
}

// ---------- Приём заявок с сайта ----------

// Бронь столика (форма на visit.html)
app.post('/api/reserve', (req, res) => {
  const { name, phone, date, time, guests, note } = req.body;
  if (!name || !phone) return res.status(400).json({ ok: false, error: 'Заполни имя и телефон' });
  const list = read(RES_FILE);
  list.unshift({
    id: Date.now(),
    name, phone,
    date: date || '', time: time || '',
    guests: guests || '', note: note || '',
    status: 'new',
    createdAt: new Date().toISOString()
  });
  write(RES_FILE, list);
  res.json({ ok: true });
});

// Отклик на вакансию (форма на careers.html)
app.post('/api/apply', (req, res) => {
  const { name, age, phone, email, position, about } = req.body;
  if (!name || !phone) return res.status(400).json({ ok: false, error: 'Заполни имя и телефон' });
  const list = read(APP_FILE);
  list.unshift({
    id: Date.now(),
    name, age: age || '', phone, email: email || '',
    position: position || '', about: about || '',
    status: 'new',
    createdAt: new Date().toISOString()
  });
  write(APP_FILE, list);
  res.json({ ok: true });
});

// ---------- Админка ----------

app.post('/admin/login', (req, res) => {
  const { login, password } = req.body;
  if (login === ADMIN_LOGIN && password === ADMIN_PASS) {
    req.session.admin = true;
    return res.json({ ok: true });
  }
  res.status(401).json({ ok: false, error: 'Неверный логин или пароль' });
});

app.post('/admin/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

app.get('/api/admin/me', (req, res) => {
  res.json({ ok: true, auth: !!(req.session && req.session.admin) });
});

// Списки заявок
app.get('/api/admin/reservations', requireAuth, (req, res) => {
  res.json({ ok: true, items: read(RES_FILE) });
});
app.get('/api/admin/applications', requireAuth, (req, res) => {
  res.json({ ok: true, items: read(APP_FILE) });
});

// Сменить статус (new / done) и удалить
function patchStatus(file) {
  return (req, res) => {
    const id = Number(req.params.id);
    const list = read(file);
    const item = list.find(x => x.id === id);
    if (!item) return res.status(404).json({ ok: false });
    item.status = req.body.status || 'done';
    write(file, list);
    res.json({ ok: true });
  };
}
function removeItem(file) {
  return (req, res) => {
    const id = Number(req.params.id);
    let list = read(file);
    list = list.filter(x => x.id !== id);
    write(file, list);
    res.json({ ok: true });
  };
}
app.patch('/api/admin/reservations/:id', requireAuth, patchStatus(RES_FILE));
app.delete('/api/admin/reservations/:id', requireAuth, removeItem(RES_FILE));
app.patch('/api/admin/applications/:id', requireAuth, patchStatus(APP_FILE));
app.delete('/api/admin/applications/:id', requireAuth, removeItem(APP_FILE));

// ---------- Статика сайта ----------
// Не отдаём служебные файлы
app.use((req, res, next) => {
  if (req.path.startsWith('/server.js') || req.path.startsWith('/package') ||
      req.path.startsWith('/node_modules') || req.path.startsWith('/data')) {
    return res.status(404).send('Not found');
  }
  next();
});
app.use(express.static(__dirname));

app.listen(PORT, () => {
  console.log(`La Gusto запущен: http://localhost:${PORT}`);
  console.log(`Админка:        http://localhost:${PORT}/admin/  (admin / admin123)`);
});
