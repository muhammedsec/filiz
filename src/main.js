import './styles.css';
import { supabase, isSupabaseConfigured } from './supabase.js';

/* ------------------------------------------------------------------ */
/*  Constants & state                                                  */
/* ------------------------------------------------------------------ */

const ALLOWED_IMAGES = new Set(['image_2', 'image_3', 'image_4', 'image_5', 'image_6', 'image_7']);

const LIGHT_LABELS = { az: 'Az ışık', orta: 'Orta ışık', bol: 'Bol ışık' };
const WATER_LABELS = { az: 'Az su', orta: 'Haftada bir', duzenli: 'Düzenli nem' };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const QUIZ = [
  {
    key: 'light',
    title: 'Evin ne kadar ışık alıyor?',
    hint: 'En çok vakit geçirdiğin odayı düşün.',
    options: [
      { value: 'az', label: 'Az ışık', desc: 'Pencereye uzak, gölgeli bir oda' },
      { value: 'orta', label: 'Orta ışık', desc: 'Gün içinde yumuşak ışık alan bir oda' },
      { value: 'bol', label: 'Bol ışık', desc: 'Güneş alan, aydınlık bir pencere önü' },
    ],
  },
  {
    key: 'water',
    title: 'Sulama konusunda nasılsın?',
    hint: 'Dürüst ol; bitkiler unutulmayı affeder.',
    options: [
      { value: 'az', label: 'Sık sık unuturum', desc: 'Bana az su isteyen bir dost lazım' },
      { value: 'orta', label: 'Haftada bir tamam', desc: 'Düzenli ama telaşsız bir rutin' },
      { value: 'duzenli', label: 'Düzenli ilgilenirim', desc: 'Toprağı hep nemli tutabilirim' },
    ],
  },
  {
    key: 'pets',
    title: 'Evde patili bir dost var mı?',
    hint: 'Kedi veya köpeğin varsa güvenli bitkiler önerelim.',
    options: [
      { value: 'yes', label: 'Evet, var', desc: 'Meraklı patiler her yaprağı kontrol eder' },
      { value: 'no', label: 'Hayır, yok', desc: 'Evde sadece ben varım' },
    ],
  },
];

const state = {
  plants: [],
  plantsError: null,
  reviews: [],
  reviewsError: null,
  filter: 'all',
  reviewRating: 5,
  quiz: { step: 0, answers: {}, resultId: null },
};

/* ------------------------------------------------------------------ */
/*  Small helpers                                                      */
/* ------------------------------------------------------------------ */

const ESCAPE_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ESCAPE_MAP[ch]);
}

function imgFor(key) {
  return `./images/${ALLOWED_IMAGES.has(key) ? key : 'image_2'}.webp`;
}

function formatPrice(value) {
  return `₺${Number(value || 0).toLocaleString('tr-TR')}`;
}

function formatCount(value) {
  return Number(value || 0).toLocaleString('tr-TR');
}

function formatRating(value) {
  return Number(value || 0).toLocaleString('tr-TR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

function badgeClasses(plant) {
  return plant.care_level === 'kolay'
    ? 'bg-soft-sage text-on-soft-sage'
    : 'bg-terracotta-soft text-on-terracotta-soft';
}

function closeButton(label = 'Kapat') {
  return `<button type="button" data-close-dialog aria-label="${esc(label)}" class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-outline-variant bg-surface-container text-on-surface-variant transition-colors hover:bg-surface-container-low hover:text-primary">
    <span class="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
  </button>`;
}

function skeletonCards(count, extra = '') {
  return Array.from({ length: count }, () => `<div class="skeleton-card ${extra}" aria-hidden="true"></div>`).join('');
}

function errorPanel(title, message, retryKey) {
  return `<div class="col-span-full flex flex-col items-center rounded-lg border border-outline-variant bg-surface-container px-6 py-12 text-center shadow-sm">
    <span class="material-symbols-outlined text-[36px] text-terracotta" aria-hidden="true">wifi_off</span>
    <h3 class="mt-3 font-headline text-headline-sm text-primary">${esc(title)}</h3>
    <p class="mt-1 max-w-md font-body text-body-md text-on-surface-variant">${esc(message)}</p>
    <button type="button" data-retry="${esc(retryKey)}" class="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 font-label text-label-md text-on-primary transition-colors hover:bg-primary-hover">
      <span class="material-symbols-outlined text-[18px]" aria-hidden="true">refresh</span>
      Tekrar dene
    </button>
  </div>`;
}

/* ------------------------------------------------------------------ */
/*  Toast                                                              */
/* ------------------------------------------------------------------ */

function showToast(message, tone = 'success') {
  const region = document.getElementById('toast-region');
  if (!region) return;

  const toast = document.createElement('div');
  toast.className = `pointer-events-auto flex items-start gap-2 rounded-md border px-4 py-3 font-body text-body-sm shadow-md transition-all duration-300 ${
    tone === 'error'
      ? 'border-terracotta/40 bg-terracotta-soft text-on-terracotta-soft'
      : 'border-primary/20 bg-primary text-on-primary'
  }`;
  toast.setAttribute('role', tone === 'error' ? 'alert' : 'status');
  toast.innerHTML = `<span class="material-symbols-outlined text-[18px]" aria-hidden="true">${
    tone === 'error' ? 'error' : 'check_circle'
  }</span><span>${esc(message)}</span>`;
  region.appendChild(toast);

  window.setTimeout(() => {
    toast.classList.add('translate-y-2', 'opacity-0');
    window.setTimeout(() => toast.remove(), 320);
  }, 4200);
}

/* ------------------------------------------------------------------ */
/*  Dialogs                                                            */
/* ------------------------------------------------------------------ */

function openDialog(dialog) {
  if (!dialog || dialog.open) return;
  if (typeof dialog.showModal === 'function') {
    dialog.showModal();
  } else {
    dialog.setAttribute('open', '');
  }
  document.documentElement.classList.add('overflow-hidden');
}

function closeDialog(dialog) {
  if (!dialog) return;
  if (dialog.open && typeof dialog.close === 'function') {
    dialog.close();
  } else {
    dialog.removeAttribute('open');
    syncScrollLock();
  }
}

function syncScrollLock() {
  if (!document.querySelector('dialog[open]')) {
    document.documentElement.classList.remove('overflow-hidden');
  }
}

function setupDialogs() {
  document.querySelectorAll('dialog').forEach((dialog) => {
    dialog.addEventListener('close', syncScrollLock);
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) closeDialog(dialog);
    });
  });

  document.addEventListener('click', (event) => {
    const closer = event.target.closest('[data-close-dialog]');
    if (closer) closeDialog(closer.closest('dialog'));
  });
}

/* ------------------------------------------------------------------ */
/*  Loading: plants, reviews, stats                                    */
/* ------------------------------------------------------------------ */

async function loadPlants() {
  const grid = document.getElementById('plant-grid');
  if (grid) grid.innerHTML = skeletonCards(6);
  state.plantsError = null;

  if (!supabase) {
    state.plantsError = 'Supabase bağlantısı yapılandırılmamış.';
    renderPlants();
    return;
  }

  const { data, error } = await supabase
    .from('plants')
    .select('id, slug, name, latin_name, short_description, care_label, care_level, price_try, light, water, pet_safe, tags, image_key, care_tip, stock, sort_order')
    .order('sort_order', { ascending: true });

  if (error) {
    console.error('[Filiz] plants:', error.message);
    state.plants = [];
    state.plantsError = 'Veritabanına şu an ulaşamıyoruz. İnternet bağlantını kontrol edip tekrar dene.';
    renderPlants();
    populatePlantSelects();
    return;
  }

  state.plants = Array.isArray(data) ? data : [];
  renderPlants();
  populatePlantSelects();
}

function renderPlants() {
  const grid = document.getElementById('plant-grid');
  if (!grid) return;

  if (state.plantsError) {
    grid.innerHTML = errorPanel('Bitkileri getiremedik', state.plantsError, 'plants');
    return;
  }

  if (!state.plants.length) {
    grid.innerHTML = `<div class="col-span-full rounded-lg border border-outline-variant bg-surface-container px-6 py-12 text-center">
      <span class="material-symbols-outlined text-[36px] text-outline" aria-hidden="true">local_florist</span>
      <p class="mt-3 font-body text-body-md text-on-surface-variant">Koleksiyon şu an boş görünüyor. Birazdan tekrar dene.</p>
    </div>`;
    return;
  }

  const list =
    state.filter === 'all'
      ? state.plants
      : state.plants.filter((plant) => Array.isArray(plant.tags) && plant.tags.includes(state.filter));

  if (!list.length) {
    grid.innerHTML = `<div class="col-span-full rounded-lg border border-outline-variant bg-surface-container px-6 py-12 text-center">
      <span class="material-symbols-outlined text-[36px] text-outline" aria-hidden="true">search_off</span>
      <p class="mt-3 font-body text-body-md text-on-surface-variant">Bu filtreye uygun bir dost bulamadık.</p>
      <button type="button" data-filter="all" class="mt-4 inline-flex items-center justify-center rounded-full border border-primary/25 bg-surface px-5 py-2.5 font-label text-label-md text-primary transition-colors hover:border-primary hover:bg-soft-sage/50">Tüm bitkileri göster</button>
    </div>`;
    return;
  }

  grid.innerHTML = list.map(plantCard).join('');
}

function plantCard(plant) {
  const tags = Array.isArray(plant.tags) ? plant.tags.join(' ') : '';
  return `<article data-plant-card data-tags="${esc(tags)}" data-plant-id="${esc(plant.id)}" class="group flex h-full flex-col rounded-lg border border-outline-variant bg-surface-container p-gutter-md shadow-sm transition-transform duration-card-hover ease-card-hover hover:-translate-y-0.5 hover:shadow-md">
    <div class="aspect-square w-full overflow-hidden rounded bg-surface-container-low mb-gutter-md">
      <img src="${imgFor(plant.image_key)}" width="800" height="800" loading="lazy" decoding="async" alt="${esc(plant.name)} bitkisi" class="h-full w-full object-cover transition-transform duration-card-hover group-hover:scale-[1.03]">
    </div>
    <header class="flex items-start justify-between gap-2 mb-2">
      <div>
        <h3 class="font-title text-title-lg text-primary">${esc(plant.name)}</h3>
        <p class="font-body text-body-sm text-on-surface-variant italic">${esc(plant.latin_name)}</p>
      </div>
      <span role="status" class="inline-flex shrink-0 items-center rounded-full ${badgeClasses(plant)} px-3 py-1">
        <span class="font-label text-label-sm">${esc(plant.care_label)}</span>
      </span>
    </header>
    <p class="mb-4 font-body text-body-sm text-on-surface-variant text-pretty">${esc(plant.short_description)}</p>
    <footer class="mt-auto pt-3 flex items-center justify-between border-t border-outline-variant/60">
      <span class="font-title text-title-md text-primary tabular-nums">${formatPrice(plant.price_try)}</span>
      <button type="button" data-open-plant="${esc(plant.id)}" class="inline-flex items-center gap-1 rounded-sm text-primary transition-colors duration-state-change hover:text-terracotta focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
        <span class="font-label text-label-md">İncele</span>
        <span class="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_forward</span>
      </button>
    </footer>
  </article>`;
}

function populatePlantSelects() {
  const adoptionSelect = document.getElementById('plant-select');
  const reviewSelect = document.getElementById('review-plant-select');

  if (adoptionSelect) {
    const current = adoptionSelect.value;
    if (!state.plants.length) {
      adoptionSelect.innerHTML = '<option value="">Bitkiler yüklenemedi — sayfayı yenile</option>';
    } else {
      adoptionSelect.innerHTML =
        '<option value="">Bir bitki seç</option>' +
        state.plants
          .map(
            (plant) =>
              `<option value="${esc(plant.id)}">${esc(plant.name)} (${formatPrice(plant.price_try)})</option>`
          )
          .join('');
      if (current && state.plants.some((plant) => plant.id === current)) {
        adoptionSelect.value = current;
      }
    }
  }

  if (reviewSelect) {
    const current = reviewSelect.value;
    reviewSelect.innerHTML =
      '<option value="">Belirtmek istemiyorum</option>' +
      state.plants
        .map((plant) => `<option value="${esc(plant.id)}">${esc(plant.name)}</option>`)
        .join('');
    if (current && state.plants.some((plant) => plant.id === current)) {
      reviewSelect.value = current;
    }
  }
}

async function loadReviews() {
  const grid = document.getElementById('review-grid');
  if (grid) grid.innerHTML = skeletonCards(3, 'h-56');
  state.reviewsError = null;

  if (!supabase) {
    state.reviewsError = 'Supabase bağlantısı yapılandırılmamış.';
    renderReviews();
    return;
  }

  const { data, error } = await supabase
    .from('reviews')
    .select('id, author_name, city, rating, body, created_at, plant_id, plants(name)')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[Filiz] reviews:', error.message);
    state.reviews = [];
    state.reviewsError = 'Yorumları şu an getiremiyoruz. Birazdan tekrar dene.';
    renderReviews();
    return;
  }

  state.reviews = Array.isArray(data) ? data : [];
  renderReviews();
}

function renderReviews() {
  const grid = document.getElementById('review-grid');
  if (!grid) return;

  if (state.reviewsError) {
    grid.innerHTML = errorPanel('Yorumları getiremedik', state.reviewsError, 'reviews');
    return;
  }

  if (!state.reviews.length) {
    grid.innerHTML = `<div class="col-span-full rounded-lg border border-outline-variant bg-surface-container px-6 py-12 text-center">
      <span class="material-symbols-outlined text-[36px] text-outline" aria-hidden="true">chat_bubble</span>
      <p class="mt-3 font-body text-body-md text-on-surface-variant">Henüz yorum yok. İlk deneyimini sen paylaş!</p>
    </div>`;
    return;
  }

  grid.innerHTML = state.reviews.map(reviewCard).join('');
}

function starIcons(rating) {
  const safeRating = Math.max(0, Math.min(5, Number(rating) || 0));
  let stars = '';
  for (let i = 1; i <= 5; i += 1) {
    stars += `<span class="material-symbols-outlined text-[18px] ${
      i <= safeRating ? 'is-filled text-terracotta' : 'text-outline-variant'
    }" aria-hidden="true">star</span>`;
  }
  return `<div class="mb-4 flex items-center gap-0.5" aria-label="${safeRating} üzerinden 5 yıldız">${stars}</div>`;
}

function reviewCard(review) {
  const plantName = review.plants && review.plants.name ? review.plants.name : '';
  return `<article class="flex h-full flex-col justify-between rounded-lg border border-outline-variant bg-surface-container p-gutter-lg shadow-sm">
    <div>
      ${starIcons(review.rating)}
      <p class="font-body text-body-md text-on-surface text-pretty mb-6">“${esc(review.body)}”</p>
    </div>
    <footer class="flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant/60 pt-3">
      <span class="font-label text-label-md text-primary">${esc(review.author_name)} / ${esc(review.city)}</span>
      ${plantName ? `<span class="font-body text-body-sm text-on-surface-variant">${esc(plantName)}</span>` : ''}
    </footer>
  </article>`;
}

async function loadStats() {
  if (!supabase) return;

  const { data, error } = await supabase.rpc('filiz_stats');
  if (error) {
    console.warn('[Filiz] stats:', error.message);
    return;
  }

  const stats = Array.isArray(data) ? data[0] : data;
  if (!stats) return;

  const plantsEl = document.getElementById('stat-plants');
  const ratingEl = document.getElementById('stat-rating');
  const adoptionsEl = document.getElementById('stat-adoptions');
  const summaryEl = document.getElementById('review-summary');

  if (plantsEl) plantsEl.textContent = formatCount(stats.plant_count);
  if (ratingEl) ratingEl.textContent = `${formatRating(stats.avg_rating)}/5`;
  if (adoptionsEl) adoptionsEl.textContent = formatCount(stats.adoption_count);
  if (summaryEl) {
    summaryEl.textContent =
      Number(stats.review_count) > 0
        ? `${formatCount(stats.review_count)} yorum · ortalama ${formatRating(stats.avg_rating)}/5`
        : 'İlk yorumu sen bırak.';
  }
}

/* ------------------------------------------------------------------ */
/*  Filters                                                            */
/* ------------------------------------------------------------------ */

function setFilter(filter) {
  state.filter = filter;

  document.querySelectorAll('.filter-chip').forEach((chip) => {
    const active = chip.dataset.filter === filter;
    chip.setAttribute('aria-pressed', active ? 'true' : 'false');

    if (active) {
      chip.classList.remove(
        'border',
        'border-outline-variant',
        'bg-surface-container',
        'text-on-surface-variant',
        'hover:border-primary',
        'hover:text-primary'
      );
      chip.classList.add('bg-primary', 'text-on-primary');
    } else {
      chip.classList.remove('bg-primary', 'text-on-primary');
      chip.classList.add(
        'border',
        'border-outline-variant',
        'bg-surface-container',
        'text-on-surface-variant',
        'hover:border-primary',
        'hover:text-primary'
      );
    }
  });

  renderPlants();
}

function setupFilters() {
  document.getElementById('catalog-filters')?.addEventListener('click', (event) => {
    const chip = event.target.closest('[data-filter]');
    if (chip) setFilter(chip.dataset.filter);
  });
}

/* ------------------------------------------------------------------ */
/*  Plant detail modal                                                 */
/* ------------------------------------------------------------------ */

function openPlantModal(plantId) {
  const plant = state.plants.find((item) => item.id === plantId);
  if (!plant) return;

  const body = document.getElementById('plant-modal-body');
  if (!body) return;

  body.innerHTML = `<div class="grid grid-cols-1 sm:grid-cols-2">
    <div class="relative bg-surface-container-low">
      <img src="${imgFor(plant.image_key)}" width="800" height="800" alt="${esc(plant.name)} bitkisi" class="h-64 w-full object-cover sm:h-full sm:min-h-[460px]">
      <div class="absolute right-3 top-3 sm:hidden">${closeButton()}</div>
    </div>
    <div class="flex flex-col gap-4 p-gutter-lg md:p-gutter-xl">
      <div class="flex items-start justify-between gap-4">
        <div>
          <span class="inline-flex items-center rounded-full ${badgeClasses(plant)} px-3 py-1 font-label text-label-sm">${esc(plant.care_label)}</span>
          <h2 id="plant-modal-title" class="mt-3 font-headline text-headline-md text-primary">${esc(plant.name)}</h2>
          <p class="font-body text-body-sm italic text-on-surface-variant">${esc(plant.latin_name)}</p>
        </div>
        <div class="hidden sm:block">${closeButton()}</div>
      </div>
      <p class="font-body text-body-md text-on-surface-variant text-pretty">${esc(plant.short_description)}</p>
      <dl class="grid grid-cols-3 gap-2 rounded-md bg-surface-container-low p-3 text-center">
        <div>
          <dt class="font-label text-label-sm text-on-surface-variant">Işık</dt>
          <dd class="mt-1 font-label text-label-md text-primary">${esc(LIGHT_LABELS[plant.light] || '—')}</dd>
        </div>
        <div>
          <dt class="font-label text-label-sm text-on-surface-variant">Sulama</dt>
          <dd class="mt-1 font-label text-label-md text-primary">${esc(WATER_LABELS[plant.water] || '—')}</dd>
        </div>
        <div>
          <dt class="font-label text-label-sm text-on-surface-variant">Evcil dostu</dt>
          <dd class="mt-1 font-label text-label-md text-primary">${plant.pet_safe ? 'Evet' : 'Hayır'}</dd>
        </div>
      </dl>
      <div class="rounded-md bg-soft-sage/60 p-4">
        <p class="flex items-center gap-1.5 font-label text-label-md text-primary">
          <span class="material-symbols-outlined text-[18px]" aria-hidden="true">lightbulb</span>
          Bakım ipucu
        </p>
        <p class="mt-1 font-body text-body-sm text-on-soft-sage text-pretty">${esc(plant.care_tip)}</p>
      </div>
      <div class="mt-auto flex flex-wrap items-center justify-between gap-3 pt-2">
        <span class="font-headline text-headline-sm text-primary tabular-nums">${formatPrice(plant.price_try)}</span>
        <button type="button" data-adopt-plant="${esc(plant.id)}" class="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 font-label text-label-md text-on-primary shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
          Bu bitkiyi sahiplen
          <span class="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
        </button>
      </div>
    </div>
  </div>`;

  openDialog(document.getElementById('plant-modal'));
}

function selectPlantForAdoption(plantId) {
  closeDialog(document.getElementById('plant-modal'));
  closeDialog(document.getElementById('quiz-modal'));

  const select = document.getElementById('plant-select');
  if (select) {
    select.value = plantId;
    if (select.value !== plantId) {
      // Select options may not be populated yet; populate and retry.
      populatePlantSelects();
      select.value = plantId;
    }
  }

  document.getElementById('sahiplen')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  window.setTimeout(() => select?.focus({ preventScroll: true }), 500);
  showToast('Bitki seçildi; formu doldurman yeterli.');
}

/* ------------------------------------------------------------------ */
/*  Quiz                                                               */
/* ------------------------------------------------------------------ */

function recommendPlant(answers) {
  const pets = answers.pets === 'yes';

  const scored = state.plants
    .map((plant) => {
      let score = 0;

      if (pets) {
        if (!plant.pet_safe) score -= 100;
        else score += 6;
      }

      if (plant.light === answers.light) score += 4;
      else if (answers.light === 'orta' && plant.light === 'az') score += 1;
      else if (answers.light === 'bol' && plant.light === 'orta') score += 1;

      if (plant.water === answers.water) score += 4;
      else if (answers.water === 'orta' && plant.water === 'az') score += 1;

      if (plant.care_level === 'kolay') score += 1;

      return { plant, score };
    })
    .sort((a, b) => b.score - a.score || a.plant.sort_order - b.plant.sort_order);

  return scored.length ? scored[0].plant : null;
}

function quizReason(plant, answers) {
  const parts = [];

  if (answers.pets === 'yes') {
    parts.push(
      plant.pet_safe
        ? 'Patili dostların için güvenli bir seçim.'
        : 'Evde patili dostun olduğu için daha güvenli alternatiflere de göz atabilirsin.'
    );
  }

  parts.push(`Işık ihtiyacı: ${(LIGHT_LABELS[plant.light] || '').toLowerCase()}.`);
  parts.push(`Sulama: ${(WATER_LABELS[plant.water] || '').toLowerCase()}.`);

  if (plant.care_level === 'kolay') {
    parts.push('Bakımı kolay olduğu için yeni başlayanlar için ideal.');
  }

  return parts.join(' ');
}

function openQuizModal() {
  if (!state.plants.length) {
    showToast('Bitkiler yüklenemedi; lütfen sayfayı yenileyip tekrar dene.', 'error');
    return;
  }

  state.quiz = { step: 0, answers: {}, resultId: null };
  renderQuiz();
  openDialog(document.getElementById('quiz-modal'));
}

function renderQuiz() {
  const body = document.getElementById('quiz-modal-body');
  if (!body) return;

  const total = QUIZ.length;

  if (state.quiz.step >= total) {
    const plant =
      state.plants.find((item) => item.id === state.quiz.resultId) || recommendPlant(state.quiz.answers);

    if (!plant) {
      body.innerHTML = `<div class="p-gutter-lg md:p-gutter-xl">
        <p class="font-body text-body-md text-on-surface-variant">Şu an uygun bir öneri bulamadık. Lütfen daha sonra tekrar dene.</p>
      </div>`;
      return;
    }

    state.quiz.resultId = plant.id;

    const feedback = document.getElementById('quiz-feedback');
    if (feedback) {
      feedback.hidden = false;
      feedback.textContent = `Önerimiz: ${plant.name} — ${plant.care_tip}`;
    }

    body.innerHTML = `<div class="flex flex-col gap-gutter-lg p-gutter-lg md:p-gutter-xl">
      <div class="flex items-start justify-between gap-4">
        <div>
          <p class="font-label text-label-sm uppercase tracking-wider text-terracotta">Senin için önerimiz</p>
          <h2 id="quiz-modal-title" class="mt-1 font-headline text-headline-md text-primary">${esc(plant.name)}</h2>
        </div>
        ${closeButton('Test penceresini kapat')}
      </div>
      <div class="flex flex-col gap-gutter-md rounded-md bg-surface-container-low p-4 sm:flex-row">
        <img src="${imgFor(plant.image_key)}" width="800" height="800" alt="${esc(plant.name)} bitkisi" class="h-40 w-full rounded object-cover sm:h-36 sm:w-36 sm:shrink-0">
        <div class="flex flex-col items-start gap-1.5">
          <span class="inline-flex items-center rounded-full ${badgeClasses(plant)} px-3 py-1 font-label text-label-sm">${esc(plant.care_label)}</span>
          <p class="font-body text-body-sm italic text-on-surface-variant">${esc(plant.latin_name)}</p>
          <p class="font-body text-body-sm text-on-surface-variant text-pretty">${esc(plant.short_description)}</p>
          <p class="mt-1 font-title text-title-md text-primary tabular-nums">${formatPrice(plant.price_try)}</p>
        </div>
      </div>
      <p class="rounded-md bg-soft-sage/60 px-4 py-3 font-body text-body-sm text-on-soft-sage text-pretty">${esc(
        quizReason(plant, state.quiz.answers)
      )}</p>
      <div class="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button type="button" data-quiz-restart class="inline-flex items-center justify-center gap-1.5 rounded-full border border-outline-variant bg-surface-container px-5 py-3 font-label text-label-md text-primary transition-colors hover:bg-surface-container-low">
          <span class="material-symbols-outlined text-[18px]" aria-hidden="true">restart_alt</span>
          Testi tekrar çöz
        </button>
        <button type="button" data-quiz-adopt="${esc(plant.id)}" class="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 font-label text-label-md text-on-primary shadow-sm transition-colors hover:bg-primary-hover">
          Bu bitkiyi sahiplen
          <span class="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
        </button>
      </div>
    </div>`;
    return;
  }

  const question = QUIZ[state.quiz.step];
  const progress = Math.round((state.quiz.step / total) * 100);

  body.innerHTML = `<div class="flex flex-col gap-gutter-lg p-gutter-lg md:p-gutter-xl">
    <div class="flex items-start justify-between gap-4">
      <div>
        <p class="font-label text-label-sm uppercase tracking-wider text-terracotta">Bitki eşleştirme · ${state.quiz.step + 1}/${total}</p>
        <h2 id="quiz-modal-title" class="mt-1 font-headline text-headline-md text-primary">${esc(question.title)}</h2>
        <p class="mt-1 font-body text-body-sm text-on-surface-variant">${esc(question.hint)}</p>
      </div>
      ${closeButton('Test penceresini kapat')}
    </div>
    <div class="h-1.5 w-full overflow-hidden rounded-full bg-surface-container-high" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}" aria-label="Test ilerlemesi">
      <div class="h-full rounded-full bg-primary transition-all duration-300" style="width: ${progress}%"></div>
    </div>
    <div class="flex flex-col gap-3">
      ${question.options
        .map(
          (option) => `<button type="button" data-quiz-answer="${esc(option.value)}" class="group flex w-full items-center justify-between gap-4 rounded-md border border-outline-variant bg-surface px-4 py-4 text-left transition-all hover:border-primary hover:bg-soft-sage/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
            <span>
              <span class="block font-title text-title-md text-primary">${esc(option.label)}</span>
              <span class="mt-0.5 block font-body text-body-sm text-on-surface-variant">${esc(option.desc)}</span>
            </span>
            <span class="material-symbols-outlined text-[20px] text-outline transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden="true">arrow_forward</span>
          </button>`
        )
        .join('')}
    </div>
    ${
      state.quiz.step > 0
        ? `<button type="button" data-quiz-back class="inline-flex w-fit items-center gap-1 rounded-sm font-label text-label-md text-on-surface-variant transition-colors hover:text-primary">
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_back</span>
            Önceki soru
          </button>`
        : ''
    }
  </div>`;
}

function setupQuiz() {
  document.getElementById('start-quiz-btn')?.addEventListener('click', openQuizModal);

  document.getElementById('quiz-modal-body')?.addEventListener('click', (event) => {
    const answerBtn = event.target.closest('[data-quiz-answer]');
    if (answerBtn) {
      const question = QUIZ[state.quiz.step];
      if (!question) return;
      state.quiz.answers[question.key] = answerBtn.dataset.quizAnswer;
      state.quiz.step += 1;
      if (state.quiz.step === QUIZ.length) {
        const plant = recommendPlant(state.quiz.answers);
        state.quiz.resultId = plant ? plant.id : null;
      }
      renderQuiz();
      return;
    }

    if (event.target.closest('[data-quiz-back]')) {
      state.quiz.step = Math.max(0, state.quiz.step - 1);
      renderQuiz();
      return;
    }

    if (event.target.closest('[data-quiz-restart]')) {
      state.quiz = { step: 0, answers: {}, resultId: null };
      renderQuiz();
      return;
    }

    const adoptBtn = event.target.closest('[data-quiz-adopt]');
    if (adoptBtn) selectPlantForAdoption(adoptBtn.dataset.quizAdopt);
  });
}

/* ------------------------------------------------------------------ */
/*  Adoption form                                                      */
/* ------------------------------------------------------------------ */

function setButtonLoading(button, loading, loadingLabel) {
  if (!button) return;
  const spinner = button.querySelector('.btn-spinner');
  const label = button.querySelector('.btn-label');

  if (label && !button.dataset.originalLabel) {
    button.dataset.originalLabel = label.textContent;
  }

  button.disabled = loading;
  spinner?.classList.toggle('hidden', !loading);
  if (label) label.textContent = loading ? loadingLabel : button.dataset.originalLabel || label.textContent;
}

function showFormMessage(element, message) {
  if (!element) return;
  if (message) {
    element.textContent = message;
    element.hidden = false;
  } else {
    element.textContent = '';
    element.hidden = true;
  }
}

function setupAdoptionForm() {
  const form = document.getElementById('adoption-form');
  if (!form) return;

  const errorEl = document.getElementById('form-error');
  const successEl = document.getElementById('form-success');
  const submitBtn = document.getElementById('adoption-submit');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    showFormMessage(errorEl, '');
    showFormMessage(successEl, '');

    const formData = new FormData(form);
    const fullName = String(formData.get('fullName') || '').trim();
    const email = String(formData.get('email') || '').trim().toLowerCase();
    const city = String(formData.get('city') || '').trim();
    const plantId = String(formData.get('plant') || '');
    const note = String(formData.get('note') || '').trim();
    const honeypot = String(formData.get('website') || '').trim();

    // Bots fill the hidden field; pretend success without touching the database.
    if (honeypot) {
      form.reset();
      populatePlantSelects();
      showFormMessage(successEl, 'Talebin bize ulaştı! En kısa sürede seninle iletişime geçeceğiz.');
      return;
    }

    const fail = (message, fieldName) => {
      showFormMessage(errorEl, message);
      const field = fieldName ? form.querySelector(`[name="${fieldName}"]`) : null;
      field?.focus();
    };

    if (fullName.length < 2) return fail('Lütfen adını ve soyadını yaz.', 'fullName');
    if (!EMAIL_RE.test(email)) return fail('Geçerli bir e-posta adresi yaz.', 'email');
    if (city.length < 2) return fail('Lütfen şehrini yaz.', 'city');
    if (note.length > 1000) return fail('Notun 1000 karakterden uzun olamaz.', 'note');

    const plant = state.plants.find((item) => item.id === plantId);
    if (!plant) return fail('Lütfen sahiplenmek istediğin bitkiyi seç.', 'plant');

    if (!supabase) {
      return fail('Veritabanı bağlantısı yapılandırılmamış. Lütfen daha sonra tekrar dene.');
    }

    setButtonLoading(submitBtn, true, 'Gönderiliyor…');

    const { error } = await supabase.from('adoption_requests').insert({
      full_name: fullName,
      email,
      city,
      plant_id: plant.id,
      plant_name: plant.name,
      note: note || null,
    });

    setButtonLoading(submitBtn, false);

    if (error) {
      console.error('[Filiz] adoption_requests:', error.message);
      showFormMessage(
        errorEl,
        'Talebin şu an gönderilemedi. Lütfen biraz sonra tekrar dene veya merhaba@filiz.co adresine yaz.'
      );
      return;
    }

    form.reset();
    populatePlantSelects();
    showFormMessage(successEl, 'Talebin bize ulaştı! En kısa sürede e-posta adresin üzerinden seninle iletişime geçeceğiz.');
    showToast('Talebin bize ulaştı!');
    successEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    loadStats();
  });
}

/* ------------------------------------------------------------------ */
/*  Review form                                                        */
/* ------------------------------------------------------------------ */

function setReviewRating(value) {
  state.reviewRating = Math.max(1, Math.min(5, Number(value) || 5));

  const form = document.getElementById('review-form');
  const hidden = form?.querySelector('input[name="rating"]');
  if (hidden) hidden.value = String(state.reviewRating);

  document.querySelectorAll('.rating-star').forEach((star) => {
    const starValue = Number(star.dataset.rating);
    const active = starValue <= state.reviewRating;
    star.setAttribute('aria-checked', starValue === state.reviewRating ? 'true' : 'false');
    star.classList.toggle('text-terracotta', active);
    star.classList.toggle('text-outline', !active);
    star.querySelector('.material-symbols-outlined')?.classList.toggle('is-filled', active);
  });
}

function resetReviewForm() {
  const form = document.getElementById('review-form');
  form?.reset();
  const errorEl = document.getElementById('review-error');
  if (errorEl) errorEl.hidden = true;
  setReviewRating(5);
}

function setupReviewForm() {
  const modal = document.getElementById('review-modal');
  const form = document.getElementById('review-form');
  const errorEl = document.getElementById('review-error');
  const submitBtn = document.getElementById('review-submit');

  document.getElementById('open-review-btn')?.addEventListener('click', () => {
    resetReviewForm();
    openDialog(modal);
    window.setTimeout(() => form?.querySelector('input[name="author_name"]')?.focus(), 60);
  });

  document.getElementById('rating-stars')?.addEventListener('click', (event) => {
    const star = event.target.closest('.rating-star');
    if (star) setReviewRating(star.dataset.rating);
  });

  form?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (errorEl) errorEl.hidden = true;

    const formData = new FormData(form);
    const authorName = String(formData.get('author_name') || '').trim();
    const city = String(formData.get('city') || '').trim();
    const body = String(formData.get('body') || '').trim();
    const plantId = String(formData.get('plant_id') || '');
    const rating = Number(formData.get('rating') || state.reviewRating);

    const fail = (message, fieldName) => {
      if (errorEl) {
        errorEl.textContent = message;
        errorEl.hidden = false;
      }
      const field = fieldName ? form.querySelector(`[name="${fieldName}"]`) : null;
      field?.focus();
    };

    if (authorName.length < 2) return fail('Lütfen adını yaz.', 'author_name');
    if (city.length < 2) return fail('Lütfen şehrini yaz.', 'city');
    if (body.length < 10) return fail('Yorumun en az 10 karakter olmalı.', 'body');
    if (rating < 1 || rating > 5) return fail('Lütfen bir puan seç.');

    if (!supabase) return fail('Veritabanı bağlantısı yapılandırılmamış.');

    setButtonLoading(submitBtn, true, 'Gönderiliyor…');

    const { error } = await supabase.from('reviews').insert({
      author_name: authorName,
      city,
      rating,
      body,
      plant_id: plantId || null,
    });

    setButtonLoading(submitBtn, false);

    if (error) {
      console.error('[Filiz] reviews insert:', error.message);
      if (errorEl) {
        errorEl.textContent = 'Yorumun şu an eklenemedi. Lütfen biraz sonra tekrar dene.';
        errorEl.hidden = false;
      }
      return;
    }

    closeDialog(modal);
    resetReviewForm();
    showToast('Yorumun eklendi, teşekkürler!');
    await Promise.allSettled([loadReviews(), loadStats()]);
  });
}

/* ------------------------------------------------------------------ */
/*  Static interactions                                                */
/* ------------------------------------------------------------------ */

function setupMobileMenu() {
  const menuBtn = document.getElementById('mobile-menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');
  if (!menuBtn || !mobileMenu) return;

  const closeMenu = () => {
    mobileMenu.setAttribute('hidden', '');
    menuBtn.setAttribute('aria-expanded', 'false');
  };

  menuBtn.addEventListener('click', () => {
    const isHidden = mobileMenu.hasAttribute('hidden');
    if (isHidden) {
      mobileMenu.removeAttribute('hidden');
      menuBtn.setAttribute('aria-expanded', 'true');
    } else {
      closeMenu();
    }
  });

  mobileMenu.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
}

function setupGlobalDelegation() {
  document.addEventListener('click', (event) => {
    const openPlantBtn = event.target.closest('[data-open-plant]');
    if (openPlantBtn) {
      openPlantModal(openPlantBtn.dataset.openPlant);
      return;
    }

    const adoptBtn = event.target.closest('[data-adopt-plant]');
    if (adoptBtn) {
      selectPlantForAdoption(adoptBtn.dataset.adoptPlant);
      return;
    }

    const retryBtn = event.target.closest('[data-retry]');
    if (retryBtn) {
      if (retryBtn.dataset.retry === 'plants') loadPlants();
      if (retryBtn.dataset.retry === 'reviews') loadReviews();
      return;
    }

    const filterBtn = event.target.closest('#plant-grid [data-filter]');
    if (filterBtn) setFilter(filterBtn.dataset.filter);
  });
}

/* ------------------------------------------------------------------ */
/*  Boot                                                               */
/* ------------------------------------------------------------------ */

async function init() {
  setupDialogs();
  setupMobileMenu();
  setupFilters();
  setupQuiz();
  setupAdoptionForm();
  setupReviewForm();
  setupGlobalDelegation();
  setReviewRating(5);

  if (!isSupabaseConfigured) {
    state.plantsError = 'Supabase ortam değişkenleri eksik. .env.local dosyasını kontrol et.';
    state.reviewsError = state.plantsError;
    renderPlants();
    renderReviews();
    return;
  }

  await Promise.allSettled([loadPlants(), loadReviews(), loadStats()]);
}

init();
