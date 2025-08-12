/*
  Простой сервер на Express:
  - Раздаёт статику (HTML, CSS, JS, изображения)
  - Отдаёт /api/news: читает все .json из папки /news, сортирует по дате (свежие сверху)
  - Это нужно, чтобы браузер мог "увидеть" список файлов в папке news
*/

const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const NEWS_DIR = path.join(ROOT, 'news');

// Раздача статики из корня проекта
app.use(express.static(ROOT, { extensions: ['html'] }));

// Утилита: безопасно парсит JSON и валидирует основные поля
function parseNewsJson(filePath) {
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    const data = JSON.parse(raw);
    // Минимальная валидация; сайт ожидает эти поля
    if (!data.title || !data.date || !data.category || !Array.isArray(data.content)) {
      return null;
    }
    return data;
  } catch (e) {
    console.error('Ошибка чтения/парсинга', filePath, e.message);
    return null;
  }
}

// API: список всех новостей
app.get('/api/news', (req, res) => {
  fs.readdir(NEWS_DIR, (err, files) => {
    if (err) {
      console.error('Не удалось прочитать папку news:', err.message);
      return res.status(500).json({ error: 'NEWS_DIR_READ_ERROR' });
    }

    const articles = files
      .filter((name) => name.toLowerCase().endsWith('.json'))
      .map((name) => {
        const fullPath = path.join(NEWS_DIR, name);
        const data = parseNewsJson(fullPath);
        if (!data) return null;
        // Добавим внутренний id из имени файла (без .json)
        return { id: name.replace(/\.json$/i, ''), ...data };
      })
      .filter(Boolean)
      // Сортируем по дате убыв.
      .sort((a, b) => new Date(b.date) - new Date(a.date));

    res.json({ articles });
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});