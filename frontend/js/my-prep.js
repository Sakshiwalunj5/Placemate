// PlaceMate - My Prep List Controller
let prepFilters = {
  status: 'All',
  difficulty: 'All',
  search: '',
};

document.addEventListener('DOMContentLoaded', () => {
  const guestBanner = document.getElementById('guest-guard-banner');
  const mainContent = document.getElementById('prep-main-content');

  // 1. Authentication Guard
  if (!Auth.isLoggedIn()) {
    guestBanner.classList.remove('hidden');
    mainContent.classList.add('hidden');
    return;
  } else {
    guestBanner.classList.add('hidden');
    mainContent.classList.remove('hidden');
  }

  // 2. Initial load of prep items & metrics
  loadPrepList();

  // 3. Search input handler with debounce
  let searchTimer = null;
  const searchInput = document.getElementById('prep-search-input');
  searchInput.addEventListener('input', (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      prepFilters.search = e.target.value.trim();
      loadPrepList();
    }, 300);
  });

  // 4. Filter dropdowns
  document.getElementById('filter-prep-status').addEventListener('change', (e) => {
    prepFilters.status = e.target.value;
    loadPrepList();
  });

  document.getElementById('filter-prep-diff').addEventListener('change', (e) => {
    prepFilters.difficulty = e.target.value;
    loadPrepList();
  });

  // 5. Reset filters button
  document.getElementById('btn-reset-prep-filters').addEventListener('click', resetPrepFilters);

  // 6. Custom question collapsible toggle
  const toggleBtn = document.getElementById('btn-toggle-custom');
  const emptyAddBtn = document.getElementById('btn-empty-add-custom');
  const cancelBtn = document.getElementById('btn-cancel-custom');
  const dismissBtn = document.getElementById('btn-dismiss-custom');
  const customCard = document.getElementById('custom-question-card');

  const openCustomForm = () => {
    customCard.classList.toggle('hidden');
    if (!customCard.classList.contains('hidden')) {
      document.getElementById('custom-title').focus();
    }
  };

  toggleBtn.addEventListener('click', openCustomForm);
  if (emptyAddBtn) emptyAddBtn.addEventListener('click', openCustomForm);

  cancelBtn.addEventListener('click', () => customCard.classList.add('hidden'));
  dismissBtn.addEventListener('click', () => customCard.classList.add('hidden'));

  // 7. Custom question form submission
  document.getElementById('custom-question-form').addEventListener('submit', handleAddCustomQuestion);
});

// Fetch and render prep list & update progress metrics
async function loadPrepList() {
  const mount = document.getElementById('prep-items-mount');
  const loadingBox = document.getElementById('prep-loading');
  const errorBox = document.getElementById('prep-error');
  const errorMsg = document.getElementById('prep-error-msg');
  const emptyBox = document.getElementById('prep-empty');
  const emptyMsg = document.getElementById('prep-empty-msg');

  loadingBox.classList.remove('hidden');
  errorBox.classList.add('hidden');
  emptyBox.classList.add('hidden');
  mount.replaceChildren();

  const params = new URLSearchParams();
  if (prepFilters.status !== 'All') params.append('status', prepFilters.status);
  if (prepFilters.difficulty !== 'All') params.append('difficulty', prepFilters.difficulty);
  if (prepFilters.search) params.append('search', prepFilters.search);

  const endpoint = `/prep?${params.toString()}`;

  try {
    const res = await apiRequest(endpoint, 'GET', null, true);
    loadingBox.classList.add('hidden');

    if (!res.success) {
      errorMsg.textContent = `Failed to load prep list: ${res.message || 'Unknown error'}`;
      errorBox.classList.remove('hidden');
      return;
    }

    updateMetricsUI(res.metrics);

    const items = res.items || [];
    if (items.length === 0) {
      const hasActiveFilters =
        prepFilters.status !== 'All' || prepFilters.difficulty !== 'All' || prepFilters.search;

      emptyMsg.textContent = hasActiveFilters
        ? 'No items matched your current filters. Try resetting the filters.'
        : 'Your private prep list is empty. Add questions from the questions feed or create your own custom questions to track your progress.';
      emptyBox.classList.remove('hidden');
      return;
    }

    const fragment = document.createDocumentFragment();
    items.forEach((item) => {
      fragment.appendChild(createPrepCard(item));
    });
    mount.replaceChildren(fragment);
  } catch (error) {
    console.error('Error loading prep list:', error);
    loadingBox.classList.add('hidden');
    errorMsg.textContent = `Error retrieving prep list: ${error.message}`;
    errorBox.classList.remove('hidden');
  }
}

// Update Top Progress Metrics
function updateMetricsUI(m) {
  if (!m) return;
  document.getElementById('metric-progress-text').textContent = m.progressText || '0 of 0 solved';
  document.getElementById('metric-percentage-badge').textContent = `${m.percentage || 0}% Solved`;
  document.getElementById('progress-bar-fill').value = m.percentage || 0;

  document.getElementById('stat-total').textContent = m.total || 0;
  document.getElementById('stat-solved').textContent = m.solved || 0;
  document.getElementById('stat-attempted').textContent = m.attempted || 0;
  document.getElementById('stat-not-started').textContent = m.notStarted || 0;
}

// Build individual prep card from HTML template
function createPrepCard(item) {
  const template = document.getElementById('prep-card-template');
  const clone = template.content.cloneNode(true);

  const card = clone.querySelector('.prep-card');
  card.id = `prep-card-${item._id}`;

  const diffClass = (item.difficulty || 'Medium').toLowerCase();
  const statusValue = item.status || 'Not Started';
  const statusSlug = statusValue.toLowerCase().replace(' ', '-');
  const dateFormatted = new Date(item.updatedAt || item.createdAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  // Badges
  clone.querySelector('.badge-company').textContent = `\uD83C\uDFE2 ${item.company || 'General'}`;

  const originBadge = clone.querySelector('.badge-origin');
  if (item.isCustom) {
    originBadge.className = 'badge-custom-tag';
    originBadge.title = 'Question added manually by you';
    originBadge.textContent = '\u270E Self-Added';
  } else {
    originBadge.className = 'badge-portal-tag';
    originBadge.title = 'Saved from PlaceMate questions feed';
    originBadge.textContent = '\uD83C\uDF10 Portal Question';
  }

  clone.querySelector('.badge-role').textContent = item.role || 'Software Engineer';
  clone.querySelector('.badge-topic').textContent = item.topic || 'General';

  const diffBadge = clone.querySelector('.badge-diff');
  diffBadge.textContent = item.difficulty;
  diffBadge.classList.add(diffClass);

  // Status selector
  const statusSelect = clone.querySelector('.status-selector');
  statusSelect.value = statusValue;
  statusSelect.classList.add(`status-${statusSlug}`);
  statusSelect.addEventListener('change', () => handleStatusChange(item._id, statusSelect.value, statusSelect));

  // Title link or plain title
  const titleLink = clone.querySelector('.prep-title-link');
  const titleText = clone.querySelector('.prep-title-text');
  if (item.question) {
    titleLink.href = `question.html?id=${item.question}`;
    titleLink.textContent = item.title;
    titleLink.classList.remove('hidden');
  } else {
    titleText.textContent = item.title;
    titleText.classList.remove('hidden');
  }

  // Personal notes view & inline editor
  const notesView = clone.querySelector('.notes-view');
  const notesText = clone.querySelector('.prep-notes-text');
  const notesEmpty = clone.querySelector('.prep-notes-empty');
  const notesEditor = clone.querySelector('.inline-note-editor');
  const notesInput = clone.querySelector('.note-textarea');

  if (item.notes && item.notes.trim() !== '') {
    notesText.textContent = item.notes;
    notesText.classList.remove('hidden');
  } else {
    notesEmpty.classList.remove('hidden');
  }
  notesInput.value = item.notes || '';

  clone.querySelector('.btn-edit-note').addEventListener('click', () => {
    notesView.classList.add('hidden');
    notesEditor.classList.remove('hidden');
    notesInput.focus();
  });

  clone.querySelector('.btn-cancel-note-sm').addEventListener('click', () => {
    notesEditor.classList.add('hidden');
    notesView.classList.remove('hidden');
  });

  clone.querySelector('.btn-save-note-sm').addEventListener('click', async () => {
    const text = notesInput.value.trim();
    try {
      await apiRequest(`/prep/${item._id}/notes`, 'PATCH', { notes: text }, true);
      if (text) {
        notesText.textContent = text;
        notesText.classList.remove('hidden');
        notesEmpty.classList.add('hidden');
      } else {
        notesText.classList.add('hidden');
        notesEmpty.classList.remove('hidden');
      }
      notesEditor.classList.add('hidden');
      notesView.classList.remove('hidden');
    } catch (error) {
      console.error('Error saving note:', error);
      alert('Failed to save note: ' + (error.message || 'Server error'));
    }
  });

  // Footer info & actions
  clone.querySelector('.prep-date-info').textContent = `Last updated: ${dateFormatted}`;

  const viewPortalBtn = clone.querySelector('.btn-view-portal');
  const personalTag = clone.querySelector('.custom-note-tag');
  if (item.question) {
    viewPortalBtn.href = `question.html?id=${item.question}`;
    viewPortalBtn.classList.remove('hidden');
  } else {
    personalTag.classList.remove('hidden');
  }

  clone.querySelector('.btn-delete-prep').addEventListener('click', () => deletePrepQuestion(item._id));

  return clone;
}

// Handle Status Change via dropdown
async function handleStatusChange(id, newStatus, selectElement) {
  selectElement.disabled = true;

  try {
    await apiRequest(`/prep/${id}/status`, 'PATCH', { status: newStatus }, true);
    const statusSlug = newStatus.toLowerCase().replace(' ', '-');
    selectElement.className = `status-selector status-${statusSlug}`;
    loadPrepList();
  } catch (error) {
    console.error('Error updating status:', error);
    alert('Failed to update status: ' + (error.message || 'Server error'));
    selectElement.disabled = false;
  }
}

// Delete Prep Item
async function deletePrepQuestion(id) {
  const confirmed = confirm('Are you sure you want to remove this question from your prep list?');
  if (!confirmed) return;

  try {
    await apiRequest(`/prep/${id}`, 'DELETE', null, true);
    loadPrepList();
  } catch (error) {
    console.error('Error deleting prep item:', error);
    alert('Failed to remove question: ' + (error.message || 'Server error'));
  }
}

// Handle Add Custom Question
async function handleAddCustomQuestion(e) {
  e.preventDefault();
  const alertBox = document.getElementById('custom-alert');
  alertBox.classList.add('hidden');

  const title = document.getElementById('custom-title').value.trim();
  const company = document.getElementById('custom-company').value.trim();
  const difficulty = document.getElementById('custom-difficulty').value;
  const topic = document.getElementById('custom-topic').value.trim();
  const notes = document.getElementById('custom-notes').value.trim();
  const saveBtn = document.getElementById('btn-save-custom');

  if (!title) {
    alertBox.className = 'alert alert-error';
    alertBox.textContent = 'Question title is required.';
    alertBox.classList.remove('hidden');
    return;
  }

  saveBtn.disabled = true;
  saveBtn.textContent = 'Saving...';

  try {
    await apiRequest(
      '/prep/custom',
      'POST',
      { title, company, difficulty, topic, notes },
      true
    );

    document.getElementById('custom-question-form').reset();
    document.getElementById('custom-question-card').classList.add('hidden');
    loadPrepList();
  } catch (error) {
    console.error('Add custom question error:', error);
    alertBox.className = 'alert alert-error';
    alertBox.textContent = error.message || 'Failed to add custom question.';
    alertBox.classList.remove('hidden');
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = 'Save to Prep List \u2192';
  }
}

// Reset filters
function resetPrepFilters() {
  prepFilters = {
    status: 'All',
    difficulty: 'All',
    search: '',
  };

  document.getElementById('prep-search-input').value = '';
  document.getElementById('filter-prep-status').value = 'All';
  document.getElementById('filter-prep-diff').value = 'All';

  loadPrepList();
}
