// ============================================================
// main.js — Client-side interactivity:
// star rating input, delete confirmation, favorite toggling,
// live search filtering, word/character counters, form
// validation, animated stat counters, and scroll-to-top.
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  initStarInput();
  initDeleteButtons();
  initFavoriteButtons();
  initLiveSearch();
  initNotesCounter();
  initFormValidation();
  initStatCounters();
  initScrollTop();
  flashQueryToasts();
});

// ---------------- Interactive star rating input ----------------
function initStarInput() {
  const wrap = document.getElementById('star-input');
  if (!wrap) return;

  const buttons = wrap.querySelectorAll('.star-btn');
  const hiddenInput = document.getElementById('rating-value');
  let current = parseInt(wrap.dataset.value, 10) || 0;

  function paint(value) {
    buttons.forEach((btn) => {
      const v = parseInt(btn.dataset.value, 10);
      btn.classList.toggle('is-filled', v <= value);
    });
  }

  paint(current);

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      current = parseInt(btn.dataset.value, 10);
      hiddenInput.value = current;
      paint(current);
    });
    btn.addEventListener('mouseenter', () => paint(parseInt(btn.dataset.value, 10)));
    btn.addEventListener('mouseleave', () => paint(current));
  });
}

// ---------------- Delete with confirmation ----------------
function initDeleteButtons() {
  document.body.addEventListener('click', async (e) => {
    const btn = e.target.closest('.delete-btn');
    if (!btn) return;

    const id = btn.dataset.id;
    const title = btn.dataset.title || 'this book';
    const confirmed = window.confirm(`Delete "${title}"? This can't be undone.`);
    if (!confirmed) return;

    btn.disabled = true;
    const original = btn.textContent;
    btn.textContent = 'Deleting…';

    try {
      const res = await fetch(`/books/${id}`, { method: 'DELETE' });
      const data = await res.json();

      if (data.success) {
        showToast('Book deleted.', 'success');
        const redirect = btn.dataset.redirect;
        if (redirect) {
          window.location.href = redirect;
        } else {
          const card = btn.closest('.book-card');
          if (card) {
            card.style.transition = 'opacity 200ms ease, transform 200ms ease';
            card.style.opacity = '0';
            card.style.transform = 'scale(0.96)';
            setTimeout(() => card.remove(), 200);
          }
        }
      } else {
        throw new Error(data.message || 'Delete failed.');
      }
    } catch (err) {
      showToast('Could not delete the book. Please try again.', 'error');
      btn.disabled = false;
      btn.textContent = original;
    }
  });
}

// ---------------- Favorite toggle ----------------
function initFavoriteButtons() {
  document.body.addEventListener('click', async (e) => {
    const btn = e.target.closest('.favorite-btn');
    if (!btn) return;

    const id = btn.dataset.id;
    try {
      const res = await fetch(`/books/${id}/favorite`, { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        btn.classList.toggle('is-active', data.is_favorite);
        const svgPath = btn.querySelector('path');
        if (svgPath) svgPath.setAttribute('fill', data.is_favorite ? 'currentColor' : 'none');
        showToast(data.is_favorite ? 'Added to favorites.' : 'Removed from favorites.', 'success');
      }
    } catch (err) {
      showToast('Could not update favorite.', 'error');
    }
  });
}

// ---------------- Live client-side search filter ----------------
// Filters the already-rendered grid instantly while typing, then
// falls back to a full server search on Enter (for pagination-aware
// results). This gives a snappy feel without extra requests.
function initLiveSearch() {
  const input = document.getElementById('live-search');
  const grid = document.getElementById('book-grid');
  if (!input || !grid) return;

  const cards = Array.from(grid.querySelectorAll('.book-card'));

  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    cards.forEach((card) => {
      const matches = !q ||
        card.dataset.title.includes(q) ||
        card.dataset.author.includes(q) ||
        card.dataset.isbn.includes(q);
      card.style.display = matches ? '' : 'none';
    });
  });
}

// ---------------- Word / character counter for notes ----------------
function initNotesCounter() {
  const textarea = document.getElementById('notes');
  const wordCountEl = document.getElementById('word-count');
  const readTimeEl = document.getElementById('read-time');
  if (!textarea || !wordCountEl) return;

  function update() {
    const words = textarea.value.trim().split(/\s+/).filter(Boolean);
    const count = words.length;
    wordCountEl.textContent = count;
    if (readTimeEl) readTimeEl.textContent = Math.max(1, Math.round(count / 200));
  }

  textarea.addEventListener('input', update);
  update();
}

// ---------------- Client-side form validation ----------------
function initFormValidation() {
  const form = document.getElementById('book-form');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    let valid = true;
    const requiredFields = form.querySelectorAll('[required]');

    requiredFields.forEach((field) => {
      const wrapper = field.closest('.field');
      if (!field.value || !field.value.trim()) {
        valid = false;
        if (wrapper) wrapper.classList.add('field-invalid');
      } else if (wrapper) {
        wrapper.classList.remove('field-invalid');
      }
    });

    const ratingInput = document.getElementById('rating-value');
    if (ratingInput && (!ratingInput.value || ratingInput.value === '0')) {
      valid = false;
      showToast('Please choose a star rating.', 'error');
    }

    if (!valid) {
      e.preventDefault();
      showToast('Please fill in all required fields.', 'error');
    }
  });
}

// ---------------- Animated statistic counters ----------------
function initStatCounters() {
  const numbers = document.querySelectorAll('.stat-number[data-count]');
  numbers.forEach((el) => {
    const target = parseFloat(el.dataset.count);
    const isDecimal = el.dataset.decimal === 'true';
    if (Number.isNaN(target)) return;

    const duration = 700;
    const start = performance.now();

    function tick(now) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = target * eased;
      el.textContent = isDecimal ? value.toFixed(2) : Math.round(value);
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });
}

// ---------------- Scroll to top button ----------------
function initScrollTop() {
  const btn = document.getElementById('scroll-top');
  if (!btn) return;

  window.addEventListener('scroll', () => {
    btn.classList.toggle('is-visible', window.scrollY > 400);
  });

  btn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

// ---------------- Toasts triggered by redirect query params ----------------
function flashQueryToasts() {
  const params = new URLSearchParams(window.location.search);
  if (params.has('added')) showToast('Book added to your library.', 'success');
  if (params.has('updated')) showToast('Changes saved.', 'success');
}
