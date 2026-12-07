const API_BASE = '/api/destinations';

const gridEl = document.getElementById('destinations-grid');
const summaryEl = document.getElementById('collection-summary');
const bannerEl = document.getElementById('status-banner');
const filterButtons = Array.from(document.querySelectorAll('.compass-pill'));

const dialogEl = document.getElementById('destination-dialog');
const dialogTitleEl = document.getElementById('dialog-title');
const formEl = document.getElementById('destination-form');
const formErrorEl = document.getElementById('form-error');
const submitBtnEl = document.getElementById('submit-dialog-btn');

const fields = {
  id: document.getElementById('field-id'),
  name: document.getElementById('field-name'),
  state: document.getElementById('field-state'),
  category: document.getElementById('field-category'),
  title: document.getElementById('field-title'),
  inquiry: document.getElementById('field-inquiry'),
  archaeological_clue: document.getElementById('field-clue'),
  best_season: document.getElementById('field-season'),
  primary_source: document.getElementById('field-source')
};

let activeCategory = 'All';
let currentDestinations = [];

function resolveDestinationImage(name) {
  const normalized = String(name || '').toLowerCase();
  if (normalized.includes('dholavira')) return 'images/dholavira.jpg';
  if (normalized.includes('sivasagar')) return 'images/sivasagar.jpg';
  if (normalized.includes('bishnupur')) return 'images/bishnupur.jpg';
  if (normalized.includes('chitradurga')) return 'images/chitradurga.jpg';
  if (normalized.includes('majuli')) return 'images/majuli.jpg';
  if (normalized.includes('khasi') || normalized.includes('meghalaya')) {
    return 'images/meghalaya.jpg';
  }
  return 'images/hero-india.jpg';
}

function showBanner(message, type = 'success') {
  bannerEl.textContent = message;
  bannerEl.className = `status-banner is-${type}`;
  bannerEl.hidden = false;
}

function hideBanner() {
  bannerEl.hidden = true;
  bannerEl.textContent = '';
}

function showFormError(message) {
  formErrorEl.textContent = message;
  formErrorEl.hidden = false;
}

function clearFormError() {
  formErrorEl.hidden = true;
  formErrorEl.textContent = '';
}

function createClueRow(labelText, valueText) {
  const wrapper = document.createElement('div');
  wrapper.className = 'clue-item';
  const dt = document.createElement('dt');
  dt.textContent = labelText;
  const dd = document.createElement('dd');
  dd.textContent = valueText;
  wrapper.append(dt, dd);
  return wrapper;
}

function createCardElement(dest) {
  const card = document.createElement('article');
  card.className = 'story-card';
  card.dataset.id = String(dest.id);

  const media = document.createElement('div');
  media.className = 'card-media';
  const img = document.createElement('img');
  img.className = 'card-img';
  img.src = resolveDestinationImage(dest.name);
  img.alt = `${dest.name}, ${dest.state} — ${dest.title}`;
  img.width = 800;
  img.height = 500;
  img.loading = 'lazy';
  media.appendChild(img);

  const body = document.createElement('div');
  body.className = 'card-body';

  const meta = document.createElement('div');
  meta.className = 'card-meta';
  const badge = document.createElement('span');
  badge.className = 'card-badge';
  badge.textContent = dest.category;
  const state = document.createElement('span');
  state.className = 'card-state';
  state.textContent = dest.state;
  meta.append(badge, state);

  const title = document.createElement('h3');
  title.className = 'card-title';
  title.textContent = dest.title;

  const location = document.createElement('p');
  location.className = 'card-location';
  location.textContent = `${dest.name}, ${dest.state}`;

  const inquiry = document.createElement('p');
  inquiry.className = 'card-question';
  inquiry.textContent = dest.inquiry;

  const details = document.createElement('details');
  details.className = 'card-details';

  const summary = document.createElement('summary');
  summary.className = 'details-summary';
  const summaryLabel = document.createElement('span');
  summaryLabel.textContent = 'Inspect Archaeological Clue & Travel Note';
  const summaryIcon = document.createElement('span');
  summaryIcon.className = 'summary-icon';
  summaryIcon.setAttribute('aria-hidden', 'true');
  summary.append(summaryLabel, summaryIcon);

  const panel = document.createElement('div');
  panel.className = 'details-panel';
  const dl = document.createElement('dl');
  dl.className = 'clue-list';
  dl.append(
    createClueRow('Verified Fact', dest.archaeological_clue),
    createClueRow('Best Season to Visit', dest.best_season),
    createClueRow('Primary Source', dest.primary_source)
  );
  panel.appendChild(dl);
  details.append(summary, panel);

  const actions = document.createElement('div');
  actions.className = 'card-actions';

  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'btn-card';
  editBtn.textContent = 'Edit';
  editBtn.addEventListener('click', () => openEditModal(dest));

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'btn-card btn-card-delete';
  deleteBtn.textContent = 'Delete';
  deleteBtn.addEventListener('click', () => handleDelete(dest));

  actions.append(editBtn, deleteBtn);
  body.append(meta, title, location, inquiry, details, actions);
  card.append(media, body);
  return card;
}

function renderDestinations(items) {
  gridEl.replaceChildren();

  if (items.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent =
      activeCategory === 'All'
        ? 'No destinations are currently stored in the archive. Add one above!'
        : `No destinations found in "${activeCategory}".`;
    gridEl.appendChild(empty);
  } else {
    const fragment = document.createDocumentFragment();
    items.forEach((item) => fragment.appendChild(createCardElement(item)));
    gridEl.appendChild(fragment);
  }

  const label = activeCategory === 'All' ? 'all categories' : activeCategory;
  summaryEl.textContent = `Showing ${items.length} persisted ${items.length === 1 ? 'destination' : 'destinations'} (${label}).`;
}

async function fetchDestinations(category = activeCategory) {
  gridEl.setAttribute('aria-busy', 'true');
  try {
    const url =
      category && category !== 'All'
        ? `${API_BASE}?category=${encodeURIComponent(category)}`
        : API_BASE;

    const response = await fetch(url);
    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload.error || 'Failed to load destinations');
    }
    currentDestinations = payload;
    renderDestinations(currentDestinations);
  } catch (err) {
    showBanner(err.message || 'Could not reach the ELSEWHERE API.', 'error');
  } finally {
    gridEl.setAttribute('aria-busy', 'false');
  }
}

function openCreateModal() {
  clearFormError();
  formEl.reset();
  fields.id.value = '';
  dialogTitleEl.textContent = 'Add Destination';
  submitBtnEl.textContent = 'Save Destination';
  dialogEl.showModal();
  fields.name.focus();
}

function openEditModal(dest) {
  clearFormError();
  fields.id.value = String(dest.id);
  fields.name.value = dest.name;
  fields.state.value = dest.state;
  fields.category.value = dest.category;
  fields.title.value = dest.title;
  fields.inquiry.value = dest.inquiry;
  fields.archaeological_clue.value = dest.archaeological_clue;
  fields.best_season.value = dest.best_season;
  fields.primary_source.value = dest.primary_source;
  dialogTitleEl.textContent = `Edit ${dest.name}`;
  submitBtnEl.textContent = 'Update Destination';
  dialogEl.showModal();
  fields.name.focus();
}

function closeModal() {
  dialogEl.close();
}

function collectPayload() {
  return {
    name: fields.name.value.trim(),
    state: fields.state.value.trim(),
    category: fields.category.value.trim(),
    title: fields.title.value.trim(),
    inquiry: fields.inquiry.value.trim(),
    archaeological_clue: fields.archaeological_clue.value.trim(),
    best_season: fields.best_season.value.trim(),
    primary_source: fields.primary_source.value.trim()
  };
}

async function handleFormSubmit(event) {
  event.preventDefault();
  clearFormError();

  if (!formEl.checkValidity()) {
    formEl.reportValidity();
    showFormError('Please fill out all required fields within the allowed character lengths.');
    return;
  }

  const editId = fields.id.value.trim();
  const isEdit = editId !== '';
  const url = isEdit ? `${API_BASE}/${encodeURIComponent(editId)}` : API_BASE;
  const method = isEdit ? 'PUT' : 'POST';

  submitBtnEl.disabled = true;
  try {
    const response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(collectPayload())
    });
    const data = await response.json();

    if (!response.ok) {
      const detail = Array.isArray(data.details) ? data.details.join(' ') : data.error;
      showFormError(detail || 'Unable to save destination.');
      return;
    }

    closeModal();
    showBanner(
      isEdit
        ? `Updated "${data.name}" in SQLite.`
        : `Added "${data.name}" to the SQLite archive.`,
      'success'
    );
    await fetchDestinations(activeCategory);
  } catch (err) {
    showFormError('Network error while saving destination.');
  } finally {
    submitBtnEl.disabled = false;
  }
}

async function handleDelete(dest) {
  const confirmed = window.confirm(
    `Delete "${dest.name}" (${dest.state}) from the SQLite archive?`
  );
  if (!confirmed) return;

  hideBanner();
  try {
    const response = await fetch(`${API_BASE}/${encodeURIComponent(dest.id)}`, {
      method: 'DELETE'
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Failed to delete destination');
    }
    showBanner(`Deleted "${dest.name}" from SQLite.`, 'success');
    await fetchDestinations(activeCategory);
  } catch (err) {
    showBanner(err.message || 'Unable to delete destination.', 'error');
  }
}

filterButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    activeCategory = btn.dataset.category || 'All';
    filterButtons.forEach((other) => {
      const selected = other === btn;
      other.classList.toggle('is-active', selected);
      other.setAttribute('aria-pressed', String(selected));
    });
    hideBanner();
    fetchDestinations(activeCategory);
  });
});

document.getElementById('open-add-btn').addEventListener('click', openCreateModal);
document.getElementById('hero-add-btn').addEventListener('click', openCreateModal);
document.getElementById('close-dialog-btn').addEventListener('click', closeModal);
document.getElementById('cancel-dialog-btn').addEventListener('click', closeModal);
formEl.addEventListener('submit', handleFormSubmit);

dialogEl.addEventListener('click', (event) => {
  if (event.target === dialogEl) {
    closeModal();
  }
});

document.addEventListener('DOMContentLoaded', () => {
  fetchDestinations('All');
});

