/*
  Клиентская логика сайта.
  Основные моменты:
  - При загрузке запрашиваем /api/news → получаем все новости из папки /news
  - Сортируем по дате (новые сверху)
  - Рендерим кнопки категорий и фильтруем без перезагрузки
  - По клику на карточку показываем модальное окно с полной новостью и галереей
  - По клику на фото в новости открываем лайтбокс
*/

const CATEGORY_ALL = 'Все';
const CATEGORIES = ['Кино', 'Музыка', 'Мода', 'Скандалы', 'Прочее'];
const PLACEHOLDER_IMG = '/images/news-placeholder.png';

const state = {
  articles: [],
  filteredArticles: [],
  activeCategory: CATEGORY_ALL,
};

const el = {
  categoryButtons: document.getElementById('category-buttons'),
  grid: document.getElementById('news-grid'),
  sortInfo: document.getElementById('sort-info'),
  year: document.getElementById('year'),
  modal: document.getElementById('article-modal'),
  modalContent: document.getElementById('modal-content'),
  lightbox: document.getElementById('lightbox'),
  lightboxImg: document.getElementById('lightbox-img'),
};

function setYear() {
  const year = new Date().getFullYear();
  if (el.year) el.year.textContent = year;
}

function formatDate(dateStr) {
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('ru-RU', { year: 'numeric', month: 'long', day: 'numeric' });
  } catch {
    return dateStr;
  }
}

function createCategoryButtons() {
  const categories = [CATEGORY_ALL, ...CATEGORIES];
  el.categoryButtons.innerHTML = '';
  categories.forEach((cat) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'category-button' + (cat === state.activeCategory ? ' active' : '');
    button.setAttribute('role', 'tab');
    button.textContent = cat;
    button.addEventListener('click', () => {
      state.activeCategory = cat;
      updateFilter();
      updateActiveCategoryButton();
    });
    el.categoryButtons.appendChild(button);
  });
}

function updateActiveCategoryButton() {
  Array.from(el.categoryButtons.querySelectorAll('.category-button')).forEach((btn) => {
    btn.classList.toggle('active', btn.textContent === state.activeCategory);
  });
}

function updateFilter() {
  if (state.activeCategory === CATEGORY_ALL) {
    state.filteredArticles = [...state.articles];
  } else {
    state.filteredArticles = state.articles.filter((a) => a.category === state.activeCategory);
  }
  renderGrid();
}

function buildCard(article, index) {
  const cover = Array.isArray(article.images) && article.images.length > 0 ? `/images/${article.images[0]}` : PLACEHOLDER_IMG;
  const card = document.createElement('article');
  card.className = 'card';
  card.innerHTML = `
    <a class="card-link" href="#" data-article-id="${article.id}">
      <div class="card-cover"><img src="${cover}" alt="${escapeHtml(article.title)}" onerror="this.src='${PLACEHOLDER_IMG}'"></div>
      <div class="card-body">
        <span class="card-category">${escapeHtml(article.category)}</span>
        <h3 class="card-title">${escapeHtml(article.title)}</h3>
        ${article.subtitle ? `<p class="card-subtitle">${escapeHtml(article.subtitle)}</p>` : ''}
        <div class="card-meta">${formatDate(article.date)}</div>
      </div>
    </a>
  `;

  card.querySelector('a').addEventListener('click', (e) => {
    e.preventDefault();
    openArticleModal(article);
  });

  return card;
}

function renderGrid() {
  el.grid.innerHTML = '';

  state.filteredArticles.forEach((article, idx) => {
    const card = buildCard(article, idx);
    el.grid.appendChild(card);

    // Вставляем небольшой рекламный баннер после 4-й новости
    if (idx === 3) {
      const ad = document.createElement('div');
      ad.className = 'card ad-inline';
      ad.innerHTML = `
        <a href="https://alfabank.ru" target="_blank" rel="noopener noreferrer" class="ad ad-inline">
          <img src="/images/banner-inline.png" alt="Реклама Альфа-Банк" />
        </a>
      `;
      el.grid.appendChild(ad);
    }
  });
}

function openArticleModal(article) {
  // Генерируем HTML новости (галерея + текст)
  const gallery = Array.isArray(article.images) ? article.images : [];
  const galleryHtml = gallery.length
    ? `<div class="modal-gallery">
        ${gallery.map((img) => `
          <img src="/images/${img}" alt="${escapeHtml(article.title)}" data-lightbox-src="/images/${img}" onerror="this.src='${PLACEHOLDER_IMG}'" />
        `).join('')}
      </div>`
    : '';

  const contentHtml = (article.content || [])
    .map((p) => `<p>${escapeHtml(p)}</p>`) 
    .join('');

  el.modalContent.innerHTML = `
    <h2 class="modal-title">${escapeHtml(article.title)}</h2>
    ${article.subtitle ? `<p class="modal-subtitle">${escapeHtml(article.subtitle)}</p>` : ''}
    <div class="modal-meta">Категория: ${escapeHtml(article.category)} • ${formatDate(article.date)}</div>
    ${galleryHtml}
    <div class="modal-body">${contentHtml}</div>
  `;

  // Навешиваем обработчики для лайтбокса на изображения в модалке
  el.modalContent.querySelectorAll('[data-lightbox-src]').forEach((img) => {
    img.addEventListener('click', () => openLightbox(img.getAttribute('data-lightbox-src')));
  });

  // Открываем модалку
  el.modal.setAttribute('aria-hidden', 'false');
}

function closeArticleModal() {
  el.modal.setAttribute('aria-hidden', 'true');
}

function openLightbox(src) {
  el.lightboxImg.src = src;
  el.lightbox.setAttribute('aria-hidden', 'false');
}

function closeLightbox() {
  el.lightbox.setAttribute('aria-hidden', 'true');
  el.lightboxImg.src = '';
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function attachGlobalHandlers() {
  document.querySelectorAll('[data-close-modal]').forEach((elClose) => {
    elClose.addEventListener('click', closeArticleModal);
  });
  document.querySelectorAll('[data-close-lightbox]').forEach((elClose) => {
    elClose.addEventListener('click', closeLightbox);
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeLightbox();
      closeArticleModal();
    }
  });
}

async function loadNews() {
  // Можно поменять URL, если разместите сайт по другому адресу
  const res = await fetch('/api/news');
  const data = await res.json();
  // На сервере уже отсортировано, но на всякий случай сортируем ещё раз
  const articles = (data.articles || []).sort((a, b) => new Date(b.date) - new Date(a.date));
  state.articles = articles;
  state.filteredArticles = articles;
  renderGrid();
}

function init() {
  setYear();
  attachGlobalHandlers();
  createCategoryButtons();
  loadNews().catch((e) => {
    el.grid.innerHTML = `<div style="color:#b91c1c">Не удалось загрузить новости: ${escapeHtml(e.message)}</div>`;
  });
}

// Запуск приложения после загрузки DOM
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}