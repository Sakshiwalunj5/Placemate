// Questions Feed Controller
let allFilters = {
  search: '',
  company: 'All',
  role: 'All',
  difficulty: 'All',
  topic: 'All',
};

document.addEventListener('DOMContentLoaded', () => {
  // 1. Load dynamic filter options (Companies, Roles, Topics)
  loadFilterOptions();

  // 2. Load questions
  loadQuestions();

  // 3. Search input event with small delay (debounce)
  let searchTimeout = null;
  const searchInput = document.getElementById('search-input');
  searchInput.addEventListener('input', (e) => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      allFilters.search = e.target.value.trim();
      loadQuestions();
    }, 300);
  });

  // 4. Dropdown filter changes
  document.getElementById('filter-company').addEventListener('change', (e) => {
    allFilters.company = e.target.value;
    loadQuestions();
  });

  document.getElementById('filter-role').addEventListener('change', (e) => {
    allFilters.role = e.target.value;
    loadQuestions();
  });

  document.getElementById('filter-difficulty').addEventListener('change', (e) => {
    allFilters.difficulty = e.target.value;
    loadQuestions();
  });

  document.getElementById('filter-topic').addEventListener('change', (e) => {
    allFilters.topic = e.target.value;
    loadQuestions();
  });

  // 5. Reset buttons
  document.getElementById('btn-reset').addEventListener('click', resetFilters);
  document.getElementById('btn-empty-reset').addEventListener('click', resetFilters);
});

// Load filter dropdown options from backend
async function loadFilterOptions() {
  try {
    const res = await apiRequest('/questions/filters', 'GET');
    if (!res.success) return;

    populateSelect('filter-company', res.companies);
    populateSelect('filter-role', res.roles);
    populateSelect('filter-topic', res.topics);
  } catch (error) {
    console.error('Error loading filter options:', error);
  }
}

function populateSelect(selectId, items) {
  const select = document.getElementById(selectId);
  if (!select || !items) return;

  items.forEach((item) => {
    const opt = document.createElement('option');
    opt.value = item;
    opt.textContent = item;
    select.appendChild(opt);
  });
}

// Fetch and render questions using HTML <template>
async function loadQuestions() {
  const container = document.getElementById('questions-container');
  const countSpan = document.getElementById('question-count');
  const loadingBox = document.getElementById('questions-loading');
  const emptyBox = document.getElementById('questions-empty');
  const errorBox = document.getElementById('questions-error');
  const errorMsg = document.getElementById('questions-error-msg');

  loadingBox.classList.remove('hidden');
  emptyBox.classList.add('hidden');
  errorBox.classList.add('hidden');
  container.replaceChildren();

  // Build query string
  const queryParams = new URLSearchParams();
  if (allFilters.search) queryParams.append('search', allFilters.search);
  if (allFilters.company !== 'All') queryParams.append('company', allFilters.company);
  if (allFilters.role !== 'All') queryParams.append('role', allFilters.role);
  if (allFilters.difficulty !== 'All') queryParams.append('difficulty', allFilters.difficulty);
  if (allFilters.topic !== 'All') queryParams.append('topic', allFilters.topic);

  const endpoint = `/questions?${queryParams.toString()}`;

  try {
    const res = await apiRequest(endpoint, 'GET');
    const questions = res.questions || [];
    countSpan.textContent = res.count || questions.length;
    loadingBox.classList.add('hidden');

    if (questions.length === 0) {
      emptyBox.classList.remove('hidden');
      return;
    }

    const fragment = document.createDocumentFragment();
    questions.forEach((q) => {
      fragment.appendChild(createQuestionCard(q));
    });
    container.replaceChildren(fragment);
  } catch (error) {
    console.error('Error loading questions:', error);
    loadingBox.classList.add('hidden');
    errorMsg.textContent = error.message || 'Server error occurred while retrieving questions.';
    errorBox.classList.remove('hidden');
  }
}

// Build individual question card from HTML template
function createQuestionCard(q) {
  const template = document.getElementById('question-card-template');
  const clone = template.content.cloneNode(true);

  const diffClass = (q.difficulty || 'Medium').toLowerCase();
  const dateFormatted = new Date(q.createdAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  clone.querySelector('.badge-company').textContent = `\uD83C\uDFE2 ${q.company}`;
  clone.querySelector('.badge-role').textContent = q.role;
  clone.querySelector('.badge-topic').textContent = q.topic;
  clone.querySelector('.badge-year').textContent = `\uD83D\uDCC5 ${q.year}`;

  const diffBadge = clone.querySelector('.badge-diff');
  diffBadge.textContent = q.difficulty;
  diffBadge.classList.add(diffClass);

  const titleLink = clone.querySelector('.question-title-link');
  titleLink.href = `question.html?id=${q._id}`;
  titleLink.textContent = q.title;

  clone.querySelector('.question-desc').textContent = q.description;
  clone.querySelector('.author-name').textContent = q.authorName || 'Student';
  clone.querySelector('.post-date').textContent = dateFormatted;

  const solCount = q.solutionsCount || 0;
  clone.querySelector('.card-solutions-count').textContent =
    `\uD83D\uDCAC ${solCount} ${solCount === 1 ? 'solution' : 'solutions'}`;

  const addPrepBtn = clone.querySelector('.btn-add-prep-feed');
  addPrepBtn.addEventListener('click', () => handleAddToPrep(q._id, addPrepBtn));

  const viewSolLink = clone.querySelector('.btn-view-sol');
  viewSolLink.href = `question.html?id=${q._id}`;

  return clone;
}

// Reset all filters to default
function resetFilters() {
  allFilters = {
    search: '',
    company: 'All',
    role: 'All',
    difficulty: 'All',
    topic: 'All',
  };

  document.getElementById('search-input').value = '';
  document.getElementById('filter-company').value = 'All';
  document.getElementById('filter-role').value = 'All';
  document.getElementById('filter-difficulty').value = 'All';
  document.getElementById('filter-topic').value = 'All';

  loadQuestions();
}

// 1-Click Add Question to Private Prep List
async function handleAddToPrep(questionId, button) {
  if (!Auth.isLoggedIn()) {
    alert('Please log in to add questions to your private prep list!');
    window.location.href = 'auth.html';
    return;
  }

  button.disabled = true;
  const originalText = button.textContent;
  button.textContent = 'Adding...';

  try {
    await apiRequest('/prep', 'POST', { questionId }, true);
    button.textContent = '\u2713 In Prep List';
    button.classList.add('added');
  } catch (error) {
    if (error.message && error.message.includes('already in your prep list')) {
      button.textContent = '\u2713 In Prep List';
      button.classList.add('added');
    } else {
      alert(error.message || 'Could not add to prep list.');
      button.disabled = false;
      button.textContent = originalText;
    }
  }
}
