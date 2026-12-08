const navExploreBtn = document.getElementById('nav-explore-btn');
const navFieldbookBtn = document.getElementById('nav-fieldbook-btn');
const brandHomeLink = document.getElementById('brand-home-link');

const guestHeaderControls = document.getElementById('guest-header-controls');
const authHeaderControls = document.getElementById('auth-header-controls');
const userBadgeEl = document.getElementById('user-badge');

const exploreViewEl = document.getElementById('explore-view');
const fieldbookViewEl = document.getElementById('fieldbook-view');
const fieldbookGuestPromptEl = document.getElementById('fieldbook-guest-prompt');
const fieldbookDashboardEl = document.getElementById('fieldbook-dashboard');

const explorePills = Array.from(document.querySelectorAll('.explore-pill'));
const exploreSummaryEl = document.getElementById('explore-summary');
const exploreGridEl = document.getElementById('explore-grid');

const fieldbookPills = Array.from(document.querySelectorAll('.fieldbook-pill'));
const statusSelectEl = document.getElementById('status-filter');
const collectionSummaryEl = document.getElementById('collection-summary');
const dashboardBannerEl = document.getElementById('dashboard-banner');
const fieldbookGridEl = document.getElementById('fieldbook-grid');

const authDialogEl = document.getElementById('auth-dialog');
const tabLoginBtn = document.getElementById('tab-login');
const tabRegisterBtn = document.getElementById('tab-register');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const authErrorEl = document.getElementById('auth-error');
const loginEmailInput = document.getElementById('login-email');
const loginPasswordInput = document.getElementById('login-password');
const registerNameInput = document.getElementById('register-name');
const registerEmailInput = document.getElementById('register-email');
const registerPasswordInput = document.getElementById('register-password');

const entryDialogEl = document.getElementById('entry-dialog');
const entryFormEl = document.getElementById('entry-form');
const dialogTitleEl = document.getElementById('dialog-title');
const formErrorEl = document.getElementById('form-error');
const submitDialogBtn = document.getElementById('submit-dialog-btn');

const toastEl = document.getElementById('toast');

const entryFields = {
  id: document.getElementById('field-id'),
  destination_name: document.getElementById('field-name'),
  state: document.getElementById('field-state'),
  category: document.getElementById('field-category'),
  visit_status: document.getElementById('field-status'),
  inquiry: document.getElementById('field-inquiry'),
  personal_notes: document.getElementById('field-notes'),
  best_season: document.getElementById('field-season')
};

let currentUser = null;
let activeView = 'explore';
let exploreCategory = 'All';
let fieldbookCategory = 'All';
let fieldbookStatus = 'All';
let pendingSaveRecommendation = null;
let toastTimer = null;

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

function showToast(message) {
  toastEl.textContent = message;
  toastEl.hidden = false;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.hidden = true;
  }, 3600);
}

function showAlert(el, message, type = 'error') {
  el.textContent = message;
  el.className = `inline-alert is-${type}`;
  el.hidden = false;
}

function hideAlert(el) {
  el.hidden = true;
  el.textContent = '';
}

function setActiveView(viewName) {
  activeView = viewName;
  const isExplore = viewName === 'explore';

  exploreViewEl.hidden = !isExplore;
  fieldbookViewEl.hidden = isExplore;

  navExploreBtn.classList.toggle('is-active', isExplore);
  navExploreBtn.setAttribute('aria-current', isExplore ? 'page' : 'false');
  navFieldbookBtn.classList.toggle('is-active', !isExplore);
  navFieldbookBtn.setAttribute('aria-current', !isExplore ? 'page' : 'false');

  if (!isExplore) {
    renderFieldbookViewState();
  }
}

function renderFieldbookViewState() {
  if (!currentUser) {
    fieldbookGuestPromptEl.hidden = false;
    fieldbookDashboardEl.hidden = true;
    return;
  }
  fieldbookGuestPromptEl.hidden = true;
  fieldbookDashboardEl.hidden = false;
  fetchFieldbookEntries();
}

function updateHeaderAuthState() {
  if (currentUser) {
    userBadgeEl.textContent = currentUser.name;
    guestHeaderControls.hidden = true;
    authHeaderControls.hidden = false;
  } else {
    guestHeaderControls.hidden = false;
    authHeaderControls.hidden = true;
  }
  if (activeView === 'fieldbook') {
    renderFieldbookViewState();
  }
}

function openAuthModal(mode = 'login') {
  switchAuthTab(mode);
  authDialogEl.showModal();
  if (mode === 'login') {
    loginEmailInput.focus();
  } else {
    registerNameInput.focus();
  }
}

function switchAuthTab(mode) {
  hideAlert(authErrorEl);
  const isLogin = mode === 'login';
  tabLoginBtn.classList.toggle('is-active', isLogin);
  tabLoginBtn.setAttribute('aria-selected', String(isLogin));
  tabRegisterBtn.classList.toggle('is-active', !isLogin);
  tabRegisterBtn.setAttribute('aria-selected', String(!isLogin));
  loginForm.hidden = !isLogin;
  registerForm.hidden = isLogin;
}

function createClueRow(label, value) {
  const item = document.createElement('div');
  item.className = 'clue-item';
  const dt = document.createElement('dt');
  dt.textContent = label;
  const dd = document.createElement('dd');
  dd.textContent = value;
  item.append(dt, dd);
  return item;
}

/* ==================== PUBLIC EXPLORE RECOMMENDATIONS ==================== */

function createRecommendationCard(rec) {
  const card = document.createElement('article');
  card.className = 'story-card';

  const media = document.createElement('div');
  media.className = 'card-media';
  const img = document.createElement('img');
  img.className = 'card-img';
  img.src = rec.image || resolveDestinationImage(rec.destination_name);
  img.alt = `${rec.destination_name}, ${rec.state} — ${rec.title}`;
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
  badge.textContent = rec.category;
  const state = document.createElement('span');
  state.className = 'card-state';
  state.textContent = rec.state;
  meta.append(badge, state);

  const title = document.createElement('h3');
  title.className = 'card-title';
  title.textContent = rec.title;

  const location = document.createElement('p');
  location.className = 'card-location';
  location.textContent = `${rec.destination_name}, ${rec.state}`;

  const inquiry = document.createElement('p');
  inquiry.className = 'card-question';
  inquiry.textContent = rec.inquiry;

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
    createClueRow('Verified Fact', rec.archaeological_clue),
    createClueRow('Best Season to Visit', rec.best_season),
    createClueRow('Primary Source', rec.primary_source)
  );
  panel.appendChild(dl);
  details.append(summary, panel);

  const actions = document.createElement('div');
  actions.className = 'card-actions';
  const saveBtn = document.createElement('button');
  saveBtn.type = 'button';
  saveBtn.className = 'btn-save-fieldbook';
  saveBtn.textContent = '+ Save to My Fieldbook';
  saveBtn.addEventListener('click', () => handleSaveRecommendation(rec, saveBtn));
  actions.appendChild(saveBtn);

  body.append(meta, title, location, inquiry, details, actions);
  card.append(media, body);
  return card;
}

async function fetchRecommendations() {
  exploreGridEl.setAttribute('aria-busy', 'true');
  try {
    const url =
      exploreCategory !== 'All'
        ? `/api/recommendations?category=${encodeURIComponent(exploreCategory)}`
        : '/api/recommendations';
    const res = await fetch(url);
    const items = await res.json();
    if (!res.ok) throw new Error(items.error || 'Failed to load recommendations');

    exploreGridEl.replaceChildren();
    const frag = document.createDocumentFragment();
    items.forEach((rec) => frag.appendChild(createRecommendationCard(rec)));
    exploreGridEl.appendChild(frag);

    const label = exploreCategory === 'All' ? 'all categories' : exploreCategory;
    exploreSummaryEl.textContent = `Showing ${items.length} curated ${items.length === 1 ? 'recommendation' : 'recommendations'} (${label}).`;
  } catch (err) {
    exploreSummaryEl.textContent = 'Could not load curated recommendations.';
  } finally {
    exploreGridEl.setAttribute('aria-busy', 'false');
  }
}

async function saveRecommendationToFieldbook(rec, btnEl) {
  const payload = {
    destination_name: rec.destination_name,
    state: rec.state,
    category: rec.category,
    visit_status: 'Want to Visit',
    inquiry: rec.inquiry,
    personal_notes: `${rec.archaeological_clue} (Source: ${rec.primary_source})`,
    best_season: rec.best_season
  };

  if (btnEl) btnEl.disabled = true;
  try {
    const res = await fetch('/api/fieldbook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (res.status === 401) {
      pendingSaveRecommendation = rec;
      openAuthModal('login');
      return;
    }
    if (!res.ok) {
      throw new Error(data.error || 'Could not save to fieldbook');
    }
    if (btnEl) {
      btnEl.textContent = 'Saved to My Fieldbook';
      btnEl.classList.add('is-saved');
    }
    showToast(`Saved "${rec.destination_name}" to your private fieldbook.`);
    if (activeView === 'fieldbook') {
      fetchFieldbookEntries();
    }
  } catch (err) {
    showToast(err.message || 'Unable to save destination.');
  } finally {
    if (btnEl) btnEl.disabled = false;
  }
}

function handleSaveRecommendation(rec, btnEl) {
  if (!currentUser) {
    pendingSaveRecommendation = rec;
    openAuthModal('login');
    showAlert(
      authErrorEl,
      `Sign in or create an account to save "${rec.destination_name}" to your private fieldbook.`,
      'error'
    );
    return;
  }
  saveRecommendationToFieldbook(rec, btnEl);
}

/* ==================== USER-SCOPED MY FIELDBOOK ==================== */

function getStatusBadgeClass(status) {
  if (status === 'Visited') return 'visit-badge status-visited';
  if (status === 'Researched') return 'visit-badge status-researched';
  return 'visit-badge';
}

function createFieldbookCard(entry) {
  const card = document.createElement('article');
  card.className = 'story-card';
  card.dataset.id = String(entry.id);

  const media = document.createElement('div');
  media.className = 'card-media';
  const img = document.createElement('img');
  img.className = 'card-img';
  img.src = resolveDestinationImage(entry.destination_name);
  img.alt = `${entry.destination_name}, ${entry.state}`;
  img.width = 800;
  img.height = 500;
  img.loading = 'lazy';
  media.appendChild(img);

  const body = document.createElement('div');
  body.className = 'card-body';

  const meta = document.createElement('div');
  meta.className = 'card-meta';
  const catBadge = document.createElement('span');
  catBadge.className = 'card-badge';
  catBadge.textContent = entry.category;
  const visitBadge = document.createElement('span');
  visitBadge.className = getStatusBadgeClass(entry.visit_status);
  visitBadge.textContent = entry.visit_status;
  meta.append(catBadge, visitBadge);

  const title = document.createElement('h2');
  title.className = 'card-title';
  title.textContent = entry.destination_name;

  const location = document.createElement('p');
  location.className = 'card-location';
  location.textContent = entry.state;

  const inquiry = document.createElement('p');
  inquiry.className = 'card-question';
  inquiry.textContent = entry.inquiry;

  const details = document.createElement('details');
  details.className = 'card-details';

  const summary = document.createElement('summary');
  summary.className = 'details-summary';
  const summaryLabel = document.createElement('span');
  summaryLabel.textContent = 'Personal Field Notes & Season';
  const summaryIcon = document.createElement('span');
  summaryIcon.className = 'summary-icon';
  summaryIcon.setAttribute('aria-hidden', 'true');
  summary.append(summaryLabel, summaryIcon);

  const panel = document.createElement('div');
  panel.className = 'details-panel';
  const dl = document.createElement('dl');
  dl.className = 'clue-list';
  dl.append(
    createClueRow(
      'Personal Notes',
      entry.personal_notes && entry.personal_notes.trim() !== ''
        ? entry.personal_notes
        : 'No personal notes recorded yet. Click Edit to add field observations.'
    ),
    createClueRow(
      'Best Season to Visit',
      entry.best_season && entry.best_season.trim() !== ''
        ? entry.best_season
        : 'Not specified'
    )
  );
  panel.appendChild(dl);
  details.append(summary, panel);

  const actions = document.createElement('div');
  actions.className = 'card-actions';

  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'btn-card';
  editBtn.textContent = 'Edit';
  editBtn.addEventListener('click', () => openEditModal(entry));

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'btn-card btn-card-delete';
  deleteBtn.textContent = 'Delete';
  deleteBtn.addEventListener('click', () => handleDeleteEntry(entry));

  actions.append(editBtn, deleteBtn);
  body.append(meta, title, location, inquiry, details, actions);
  card.append(media, body);
  return card;
}

function renderFieldbookEntries(entries) {
  fieldbookGridEl.replaceChildren();

  if (entries.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent =
      'No fieldbook entries match the selected filters. Save a recommendation from Explore or click "+ Add Entry".';
    fieldbookGridEl.appendChild(empty);
  } else {
    const frag = document.createDocumentFragment();
    entries.forEach((entry) => frag.appendChild(createFieldbookCard(entry)));
    fieldbookGridEl.appendChild(frag);
  }

  const parts = [];
  if (fieldbookCategory !== 'All') parts.push(fieldbookCategory);
  if (fieldbookStatus !== 'All') parts.push(fieldbookStatus);
  const filterNote = parts.length > 0 ? ` (${parts.join(' · ')})` : '';
  collectionSummaryEl.textContent = `Showing ${entries.length} private ${entries.length === 1 ? 'entry' : 'entries'} for ${currentUser.name}${filterNote}.`;
}

async function fetchFieldbookEntries() {
  if (!currentUser) return;
  fieldbookGridEl.setAttribute('aria-busy', 'true');
  try {
    const params = new URLSearchParams();
    if (fieldbookCategory !== 'All') params.set('category', fieldbookCategory);
    if (fieldbookStatus !== 'All') params.set('visit_status', fieldbookStatus);
    const qs = params.toString();
    const url = qs ? `/api/fieldbook?${qs}` : '/api/fieldbook';

    const res = await fetch(url);
    if (res.status === 401) {
      currentUser = null;
      updateHeaderAuthState();
      return;
    }
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to load fieldbook');
    renderFieldbookEntries(data);
  } catch (err) {
    showAlert(dashboardBannerEl, err.message || 'Unable to fetch entries.', 'error');
  } finally {
    fieldbookGridEl.setAttribute('aria-busy', 'false');
  }
}

/* ==================== AUTH & ENTRY MODALS ==================== */

async function onAuthenticated(user) {
  currentUser = user;
  authDialogEl.close();
  hideAlert(authErrorEl);
  updateHeaderAuthState();

  if (pendingSaveRecommendation) {
    const rec = pendingSaveRecommendation;
    pendingSaveRecommendation = null;
    await saveRecommendationToFieldbook(rec);
  } else {
    showToast(`Signed in as ${user.name}.`);
  }
}

async function performLogin(email, password) {
  hideAlert(authErrorEl);
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();
  if (!res.ok) {
    const msg = Array.isArray(data.details) ? data.details.join(' ') : data.error;
    showAlert(authErrorEl, msg || 'Login failed.', 'error');
    return;
  }
  await onAuthenticated(data.user);
}

async function handleLoginSubmit(event) {
  event.preventDefault();
  if (!loginForm.checkValidity()) {
    loginForm.reportValidity();
    showAlert(authErrorEl, 'Please enter a valid email and password.', 'error');
    return;
  }
  await performLogin(loginEmailInput.value.trim(), loginPasswordInput.value);
}

async function handleRegisterSubmit(event) {
  event.preventDefault();
  hideAlert(authErrorEl);
  if (!registerForm.checkValidity()) {
    registerForm.reportValidity();
    showAlert(
      authErrorEl,
      'Please enter your name, a valid email, and an 8+ character password.',
      'error'
    );
    return;
  }

  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: registerNameInput.value.trim(),
      email: registerEmailInput.value.trim(),
      password: registerPasswordInput.value
    })
  });
  const data = await res.json();
  if (!res.ok) {
    const msg = Array.isArray(data.details) ? data.details.join(' ') : data.error;
    showAlert(authErrorEl, msg || 'Registration failed.', 'error');
    return;
  }
  await onAuthenticated(data.user);
}

async function handleLogout() {
  await fetch('/api/auth/logout', { method: 'POST' });
  currentUser = null;
  pendingSaveRecommendation = null;
  loginForm.reset();
  registerForm.reset();
  updateHeaderAuthState();
  showToast('Logged out of your private fieldbook.');
}

function openCreateModal() {
  hideAlert(formErrorEl);
  entryFormEl.reset();
  entryFields.id.value = '';
  entryFields.visit_status.value = 'Want to Visit';
  dialogTitleEl.textContent = 'Add Heritage Entry';
  submitDialogBtn.textContent = 'Save Entry';
  entryDialogEl.showModal();
  entryFields.destination_name.focus();
}

function openEditModal(entry) {
  hideAlert(formErrorEl);
  entryFields.id.value = String(entry.id);
  entryFields.destination_name.value = entry.destination_name;
  entryFields.state.value = entry.state;
  entryFields.category.value = entry.category;
  entryFields.visit_status.value = entry.visit_status;
  entryFields.inquiry.value = entry.inquiry;
  entryFields.personal_notes.value = entry.personal_notes || '';
  entryFields.best_season.value = entry.best_season || '';
  dialogTitleEl.textContent = `Edit ${entry.destination_name}`;
  submitDialogBtn.textContent = 'Update Entry';
  entryDialogEl.showModal();
  entryFields.destination_name.focus();
}

async function handleEntrySubmit(event) {
  event.preventDefault();
  hideAlert(formErrorEl);

  if (!entryFormEl.checkValidity()) {
    entryFormEl.reportValidity();
    showAlert(formErrorEl, 'Please fill in all required fields accurately.', 'error');
    return;
  }

  const editId = entryFields.id.value.trim();
  const isEdit = editId !== '';
  const url = isEdit
    ? `/api/fieldbook/${encodeURIComponent(editId)}`
    : '/api/fieldbook';
  const method = isEdit ? 'PUT' : 'POST';

  const payload = {
    destination_name: entryFields.destination_name.value.trim(),
    state: entryFields.state.value.trim(),
    category: entryFields.category.value.trim(),
    visit_status: entryFields.visit_status.value.trim(),
    inquiry: entryFields.inquiry.value.trim(),
    personal_notes: entryFields.personal_notes.value.trim(),
    best_season: entryFields.best_season.value.trim()
  };

  submitDialogBtn.disabled = true;
  try {
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) {
      const msg = Array.isArray(data.details) ? data.details.join(' ') : data.error;
      showAlert(formErrorEl, msg || 'Unable to save entry.', 'error');
      return;
    }

    entryDialogEl.close();
    showAlert(
      dashboardBannerEl,
      isEdit
        ? `Updated "${data.destination_name}" in your fieldbook.`
        : `Saved "${data.destination_name}" to your fieldbook.`,
      'success'
    );
    await fetchFieldbookEntries();
  } catch (err) {
    showAlert(formErrorEl, 'Network error while saving entry.', 'error');
  } finally {
    submitDialogBtn.disabled = false;
  }
}

async function handleDeleteEntry(entry) {
  const confirmed = window.confirm(
    `Remove "${entry.destination_name}" from your personal fieldbook?`
  );
  if (!confirmed) return;

  hideAlert(dashboardBannerEl);
  try {
    const res = await fetch(`/api/fieldbook/${encodeURIComponent(entry.id)}`, {
      method: 'DELETE'
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to delete entry');
    showAlert(
      dashboardBannerEl,
      `Deleted "${entry.destination_name}" from your fieldbook.`,
      'success'
    );
    await fetchFieldbookEntries();
  } catch (err) {
    showAlert(dashboardBannerEl, err.message || 'Unable to delete entry.', 'error');
  }
}

async function restoreSession() {
  try {
    const res = await fetch('/api/auth/me');
    if (res.ok) {
      const data = await res.json();
      currentUser = data.user;
    } else {
      currentUser = null;
    }
  } catch (err) {
    currentUser = null;
  }
  updateHeaderAuthState();
}

/* ==================== EVENT LISTENERS ==================== */

navExploreBtn.addEventListener('click', () => setActiveView('explore'));
navFieldbookBtn.addEventListener('click', () => setActiveView('fieldbook'));
brandHomeLink.addEventListener('click', () => setActiveView('explore'));
document.getElementById('hero-fieldbook-btn').addEventListener('click', () => {
  setActiveView('fieldbook');
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

document.getElementById('open-auth-btn').addEventListener('click', () => openAuthModal('login'));
document.getElementById('prompt-auth-btn').addEventListener('click', () => openAuthModal('login'));
document.getElementById('close-auth-dialog-btn').addEventListener('click', () => {
  pendingSaveRecommendation = null;
  authDialogEl.close();
});
authDialogEl.addEventListener('click', (e) => {
  if (e.target === authDialogEl) {
    pendingSaveRecommendation = null;
    authDialogEl.close();
  }
});

tabLoginBtn.addEventListener('click', () => switchAuthTab('login'));
tabRegisterBtn.addEventListener('click', () => switchAuthTab('register'));
loginForm.addEventListener('submit', handleLoginSubmit);
registerForm.addEventListener('submit', handleRegisterSubmit);

async function loadSampleExplorer() {
  switchAuthTab('login');
  loginEmailInput.value = 'explorer@elsewhere.in';
  loginPasswordInput.value = 'ExploreIndia2026!';
  await performLogin('explorer@elsewhere.in', 'ExploreIndia2026!');
}

document.getElementById('sample-account-btn').addEventListener('click', loadSampleExplorer);
document.getElementById('prompt-sample-btn').addEventListener('click', loadSampleExplorer);
document.getElementById('logout-btn').addEventListener('click', handleLogout);

explorePills.forEach((pill) => {
  pill.addEventListener('click', () => {
    exploreCategory = pill.dataset.category || 'All';
    explorePills.forEach((other) => {
      const selected = other === pill;
      other.classList.toggle('is-active', selected);
      other.setAttribute('aria-pressed', String(selected));
    });
    fetchRecommendations();
  });
});

fieldbookPills.forEach((pill) => {
  pill.addEventListener('click', () => {
    fieldbookCategory = pill.dataset.category || 'All';
    fieldbookPills.forEach((other) => {
      const selected = other === pill;
      other.classList.toggle('is-active', selected);
      other.setAttribute('aria-pressed', String(selected));
    });
    hideAlert(dashboardBannerEl);
    fetchFieldbookEntries();
  });
});

statusSelectEl.addEventListener('change', () => {
  fieldbookStatus = statusSelectEl.value;
  hideAlert(dashboardBannerEl);
  fetchFieldbookEntries();
});

document.getElementById('dashboard-add-btn').addEventListener('click', openCreateModal);
document.getElementById('close-dialog-btn').addEventListener('click', () => entryDialogEl.close());
document.getElementById('cancel-dialog-btn').addEventListener('click', () => entryDialogEl.close());
entryFormEl.addEventListener('submit', handleEntrySubmit);

entryDialogEl.addEventListener('click', (event) => {
  if (event.target === entryDialogEl) {
    entryDialogEl.close();
  }
});

document.addEventListener('DOMContentLoaded', () => {
  setActiveView('explore');
  fetchRecommendations();
  restoreSession();
});
