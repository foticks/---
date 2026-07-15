const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static(__dirname));

const db = new sqlite3.Database('database.sqlite');

db.serialize(() => {
  // Создаём таблицы
  db.run(`CREATE TABLE IF NOT EXISTS azs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    address TEXT NOT NULL,
    lat REAL NOT NULL,
    lng REAL NOT NULL
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    azs_id INTEGER NOT NULL,
    has_ai92 INTEGER DEFAULT 0,
    has_ai95 INTEGER DEFAULT 0,
    has_diesel INTEGER DEFAULT 0,
    queue TEXT DEFAULT 'нет',
    limit_text TEXT DEFAULT '',
    comment TEXT DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (azs_id) REFERENCES azs (id)
  )`);

  // ОЧИЩАЕМ СТАРЫЕ ДАННЫЕ
  db.run('DELETE FROM azs', (err) => {
    if (err) console.error('❌ Ошибка очистки:', err);
    else console.log('🧹 Старые данные удалены');
  });

  // ТОЧНЫЕ КООРДИНАТЫ (из твоего сообщения)
  const azsList = [
    ['Татнефть (Космовского)', 'ул. Космовского, 111А', 54.988483, 48.311640],
    ['НАИКОМ', 'ул. Энергетиков, 46', 54.983587, 48.324188],
    ['ТАИФ-НК (Объездная)', 'Объездная ул., 1Б', 54.976400, 48.314299],
    ['ТАИФ-НК (Казанский тракт)', 'ул. Казанский Тракт, 12', 54.973005, 48.286994],
    ['ТАИФ-НК (Мещеряково)', 'д. Мещеряково, ул. Мусы Джалиля, 5А', 54.945469, 48.285319],
    ['Татнефть (Вахитова)', 'ул. Вахитова, 203', 54.971407, 48.258086]
  ];

  azsList.forEach(([name, address, lat, lng]) => {
    db.run(
      `INSERT INTO azs (name, address, lat, lng) VALUES (?, ?, ?, ?)`,
      [name, address, lat, lng],
      function(err) {
        if (err) console.error('❌ Ошибка вставки:', err);
        else console.log(`✅ Добавлено: ${name}`);
      }
    );
  });

  console.log(`📝 Добавляется ${azsList.length} заправок...`);
});

// API: получить все АЗС
app.get('/api/azs', (req, res) => {
  db.all(`
    SELECT 
      a.*,
      r.has_ai92,
      r.has_ai95,
      r.has_diesel,
      r.queue,
      r.limit_text,
      r.comment,
      r.created_at as last_update
    FROM azs a
    LEFT JOIN reports r ON r.id = (
      SELECT id FROM reports WHERE azs_id = a.id ORDER BY created_at DESC LIMIT 1
    )
  `, (err, rows) => {
    if (err) {
      console.error('❌ Ошибка запроса:', err);
      return res.status(500).json({ error: err.message });
    }
    console.log(`📤 Отправлено АЗС: ${rows.length}`);
    res.json(rows);
  });
});

// API: добавить отчёт
app.post('/api/report', (req, res) => {
  const { azs_id, has_ai92, has_ai95, has_diesel, queue, limit_text, comment } = req.body;
  
  if (!azs_id) {
    return res.status(400).json({ error: 'azs_id обязателен' });
  }

  db.run(`
    INSERT INTO reports (azs_id, has_ai92, has_ai95, has_diesel, queue, limit_text, comment)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `, [azs_id, has_ai92 || 0, has_ai95 || 0, has_diesel || 0, queue || 'нет', limit_text || '', comment || ''],
  function(err) {
    if (err) {
      console.error('❌ Ошибка сохранения:', err);
      return res.status(500).json({ error: err.message });
    }
    console.log(`✅ Добавлен отчёт для АЗС ID: ${azs_id}`);
    res.json({ id: this.lastID, message: 'Отчёт добавлен!' });
  });
});

app.listen(PORT, () => {
  console.log(`\n🚀 Сервер запущен: http://localhost:${PORT}`);
  console.log('📍 Буинск, Татарстан');
  console.log('📋 Всего заправок: 6\n');
});