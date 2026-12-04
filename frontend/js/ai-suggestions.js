// PlaceMate - AI Question Suggestions Controller
let generatedQuestionsCache = [];

document.addEventListener('DOMContentLoaded', () => {
  const companySelect = document.getElementById('ai-company-select');
  const customCompanyGroup = document.getElementById('custom-company-group');
  const customCompanyInput = document.getElementById('ai-custom-company');
  const generatorForm = document.getElementById('ai-generator-form');
  const retryBtn = document.getElementById('btn-ai-retry');

  // 1. Toggle custom company input when "Other" is selected
  companySelect.addEventListener('change', () => {
    if (companySelect.value === 'custom') {
      customCompanyGroup.classList.remove('hidden');
      customCompanyInput.focus();
    } else {
      customCompanyGroup.classList.add('hidden');
    }
  });

  // 2. Generator Form Submit & Retry Listeners
  generatorForm.addEventListener('submit', handleGenerateAIQuestions);
  if (retryBtn) {
    retryBtn.addEventListener('click', handleGenerateAIQuestions);
  }
});

// Handle AI Question Generation
async function handleGenerateAIQuestions(e) {
  if (e && e.preventDefault) e.preventDefault();

  const companySelect = document.getElementById('ai-company-select');
  const customCompanyInput = document.getElementById('ai-custom-company');
  const roleSelect = document.getElementById('ai-role-select');
  const diffSelect = document.getElementById('ai-diff-select');
  const generateBtn = document.getElementById('btn-generate-ai');

  const resultsMount = document.getElementById('ai-results-mount');
  const resultsHeader = document.getElementById('ai-results-header');
  const emptyState = document.getElementById('ai-empty-state');
  const loadingState = document.getElementById('ai-loading-state');
  const loadingTitle = document.getElementById('ai-loading-title');
  const errorState = document.getElementById('ai-error-state');
  const errorText = document.getElementById('ai-error-text');

  let company = companySelect.value;
  if (company === 'custom') {
    company = customCompanyInput.value.trim();
    if (!company) {
      alert('Please enter your custom company name.');
      customCompanyInput.focus();
      return;
    }
  }

  const role = roleSelect.value;
  const difficulty = diffSelect.value;

  // Set loading state
  generateBtn.disabled = true;
  generateBtn.textContent = '\u2728 AI is Generating 10 Questions...';
  resultsHeader.classList.add('hidden');
  emptyState.classList.add('hidden');
  errorState.classList.add('hidden');
  resultsMount.replaceChildren();

  loadingTitle.textContent = `Curating 10 Interview Questions for ${company}...`;
  loadingState.classList.remove('hidden');

  try {
    const res = await apiRequest('/ai/suggestions', 'POST', {
      company,
      role,
      difficulty,
    });

    if (!res.success || !res.questions || res.questions.length === 0) {
      throw new Error(res.message || 'No questions returned.');
    }

    generatedQuestionsCache = res.questions;
    loadingState.classList.add('hidden');

    document.getElementById('ai-results-company').textContent = company;
    document.getElementById('ai-results-role').textContent = role;
    resultsHeader.classList.remove('hidden');

    const fragment = document.createDocumentFragment();
    res.questions.forEach((q, idx) => {
      fragment.appendChild(createAIQuestionCard(q, idx));
    });
    resultsMount.replaceChildren(fragment);

    setTimeout(() => {
      resultsHeader.scrollIntoView({ behavior: 'smooth' });
    }, 200);
  } catch (error) {
    console.error('AI Generator Error:', error);
    loadingState.classList.add('hidden');
    errorText.textContent = `Could not generate questions: ${error.message || 'Server error'}`;
    errorState.classList.remove('hidden');
  } finally {
    generateBtn.disabled = false;
    generateBtn.textContent = '\u2728 Generate 10 AI Questions';
  }
}

// Build individual AI question card from HTML template
function createAIQuestionCard(q, idx) {
  const template = document.getElementById('ai-question-card-template');
  const clone = template.content.cloneNode(true);

  const card = clone.querySelector('.ai-question-card');
  card.id = `ai-card-${idx}`;

  const diffClass = (q.difficulty || 'Medium').toLowerCase();

  clone.querySelector('.badge-num').textContent = `#${idx + 1}`;
  clone.querySelector('.badge-company').textContent = `\uD83C\uDFE2 ${q.company}`;
  clone.querySelector('.badge-role').textContent = q.role;
  clone.querySelector('.badge-topic').textContent = q.topic;

  const diffBadge = clone.querySelector('.badge-diff');
  diffBadge.textContent = q.difficulty;
  diffBadge.classList.add(diffClass);

  clone.querySelector('.ai-q-title').textContent = q.title;
  clone.querySelector('.ai-q-desc').textContent = q.description;

  const focusBox = clone.querySelector('.ai-q-focus');
  if (q.keyFocus) {
    clone.querySelector('.ai-focus-text').textContent = q.keyFocus;
    focusBox.classList.remove('hidden');
  }

  const addBtn = clone.querySelector('.btn-add-ai-prep');
  addBtn.id = `btn-add-prep-${idx}`;
  addBtn.addEventListener('click', () => handleAddAIToPrep(idx));

  return clone;
}

// 1-Click Add AI Question to User's Private Prep List
async function handleAddAIToPrep(idx) {
  if (!Auth.isLoggedIn()) {
    alert('Please log in to add questions to your private prep list!');
    window.location.href = 'auth.html';
    return;
  }

  const q = generatedQuestionsCache[idx];
  if (!q) return;

  const btn = document.getElementById(`btn-add-prep-${idx}`);
  btn.disabled = true;
  btn.textContent = 'Adding...';

  try {
    await apiRequest(
      '/prep/custom',
      'POST',
      {
        title: q.title,
        company: q.company,
        role: q.role,
        difficulty: q.difficulty,
        topic: q.topic,
        notes: `AI Suggested Practice Note: ${q.keyFocus || q.description || ''}`,
      },
      true
    );

    btn.textContent = '\u2713 In My Prep List';
    btn.classList.add('added');
  } catch (error) {
    if (error.message && error.message.includes('already in your prep list')) {
      btn.textContent = '\u2713 In My Prep List';
      btn.classList.add('added');
    } else {
      console.error('Error adding AI question to prep list:', error);
      alert(error.message || 'Failed to add question to prep list.');
      btn.disabled = false;
      btn.textContent = '+ Add to My Prep List';
    }
  }
}
