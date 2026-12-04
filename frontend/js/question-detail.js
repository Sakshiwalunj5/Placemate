// Question Detail & Solutions Controller
let currentQuestionId = null;

document.addEventListener('DOMContentLoaded', () => {
  // 1. Get question ID from URL query parameters (?id=...)
  const urlParams = new URLSearchParams(window.location.search);
  currentQuestionId = urlParams.get('id');

  if (!currentQuestionId) {
    document.getElementById('question-loading').classList.add('hidden');
    document.getElementById('question-error-msg').textContent = 'No question ID specified in URL.';
    document.getElementById('question-error').classList.remove('hidden');
    return;
  }

  // 2. Fetch and render question details
  loadQuestionDetails(currentQuestionId);

  // 3. Fetch and render solutions list
  loadSolutions(currentQuestionId);

  // 4. Handle guest notice on solution form
  const guestBanner = document.getElementById('sol-guest-banner');
  const solutionForm = document.getElementById('add-solution-form');

  if (!Auth.isLoggedIn()) {
    guestBanner.classList.remove('hidden');
    const inputs = solutionForm.querySelectorAll('input, select, textarea, button[type="submit"]');
    inputs.forEach((input) => {
      input.disabled = true;
    });
  }

  // 5. Solution form submission listener
  solutionForm.addEventListener('submit', handleAddSolution);
});

// Load Question Header Info into HTML card
async function loadQuestionDetails(id) {
  const loadingCard = document.getElementById('question-loading');
  const errorCard = document.getElementById('question-error');
  const errorMsg = document.getElementById('question-error-msg');
  const detailCard = document.getElementById('question-detail-card');

  try {
    const res = await apiRequest(`/questions/${id}`, 'GET');
    const q = res.question;

    const diffClass = (q.difficulty || 'Medium').toLowerCase();
    const formattedDate = new Date(q.createdAt).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

    document.getElementById('detail-company').textContent = `\uD83C\uDFE2 ${q.company}`;
    document.getElementById('detail-role').textContent = q.role;
    document.getElementById('detail-topic').textContent = q.topic;
    document.getElementById('detail-year').textContent = `\uD83D\uDCC5 ${q.year}`;

    const diffBadge = document.getElementById('detail-diff');
    diffBadge.textContent = q.difficulty;
    diffBadge.className = `badge-diff ${diffClass}`;

    document.getElementById('detail-title').textContent = q.title;
    document.getElementById('detail-description').textContent = q.description;
    document.getElementById('detail-author').textContent = q.authorName || 'Student';
    document.getElementById('detail-date').textContent = formattedDate;

    const addPrepBtn = document.getElementById('btn-detail-add-prep');
    addPrepBtn.addEventListener('click', () => handleAddToPrep(q._id, addPrepBtn));

    loadingCard.classList.add('hidden');
    detailCard.classList.remove('hidden');
  } catch (error) {
    console.error('Error loading question:', error);
    loadingCard.classList.add('hidden');
    errorMsg.textContent = `Failed to load question details: ${error.message}`;
    errorCard.classList.remove('hidden');
  }
}

// Load Solutions List using HTML <template>
async function loadSolutions(id) {
  const mount = document.getElementById('solutions-mount');
  const emptyBox = document.getElementById('solutions-empty');
  const errorBox = document.getElementById('solutions-error');
  const errorMsg = document.getElementById('solutions-error-msg');
  const countBadge = document.getElementById('solutions-count-badge');

  emptyBox.classList.add('hidden');
  errorBox.classList.add('hidden');
  mount.replaceChildren();

  try {
    const res = await apiRequest(`/questions/${id}/solutions`, 'GET');
    const solutions = res.solutions || [];
    countBadge.textContent = solutions.length;

    if (solutions.length === 0) {
      emptyBox.classList.remove('hidden');
      return;
    }

    const currentUserId = Auth.getUser() ? Auth.getUser().id : null;
    const fragment = document.createDocumentFragment();

    solutions.forEach((sol) => {
      fragment.appendChild(createSolutionCard(sol, currentUserId));
    });

    mount.replaceChildren(fragment);
  } catch (error) {
    console.error('Error loading solutions:', error);
    errorMsg.textContent = `Error retrieving solutions: ${error.message}`;
    errorBox.classList.remove('hidden');
  }
}

// Build individual solution card from HTML template
function createSolutionCard(sol, currentUserId) {
  const template = document.getElementById('solution-card-template');
  const clone = template.content.cloneNode(true);

  const card = clone.querySelector('.solution-card');
  card.id = `solution-${sol._id}`;

  const hasUpvoted = currentUserId && sol.upvotes && sol.upvotes.includes(currentUserId);
  const formattedDate = new Date(sol.createdAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  clone.querySelector('.approach-title').textContent = `\uD83D\uDCA1 ${sol.approachName}`;
  clone.querySelector('.pill-time').textContent = `\u23F1 ${sol.timeComplexity}`;
  clone.querySelector('.pill-space').textContent = `\uD83D\uDCBE ${sol.spaceComplexity}`;
  clone.querySelector('.pill-lang').textContent = sol.language || 'Java';

  const explanationElem = clone.querySelector('.solution-explanation');
  if (sol.explanation) {
    explanationElem.textContent = sol.explanation;
  } else {
    explanationElem.classList.add('hidden');
  }

  clone.querySelector('.code-lang-label').textContent = sol.language || 'Code';
  clone.querySelector('.code-content').textContent = sol.code;

  const copyBtn = clone.querySelector('.btn-copy-code');
  copyBtn.addEventListener('click', () => copyCode(copyBtn));

  clone.querySelector('.sol-author-name').textContent = sol.authorName || 'Student';
  clone.querySelector('.sol-date').textContent = formattedDate;

  const upvoteBtn = clone.querySelector('.btn-upvote');
  upvoteBtn.querySelector('.upvote-count').textContent = sol.upvotesCount || 0;
  if (hasUpvoted) {
    upvoteBtn.classList.add('upvoted');
  }
  upvoteBtn.addEventListener('click', () => handleUpvote(sol._id, upvoteBtn));

  return clone;
}

// Upvote handler
async function handleUpvote(solutionId, button) {
  if (!Auth.isLoggedIn()) {
    alert('Please log in to upvote solutions!');
    window.location.href = 'auth.html';
    return;
  }

  button.disabled = true;

  try {
    const res = await apiRequest(`/solutions/${solutionId}/upvote`, 'POST', null, true);

    const countSpan = button.querySelector('.upvote-count');
    countSpan.textContent = res.upvotesCount;

    if (res.hasUpvoted) {
      button.classList.add('upvoted');
    } else {
      button.classList.remove('upvoted');
    }
  } catch (error) {
    console.error('Upvote error:', error);
    alert(error.message || 'Could not register upvote.');
  } finally {
    button.disabled = false;
  }
}

// Handle Add Solution Form Submission
async function handleAddSolution(e) {
  e.preventDefault();
  hideSolAlert();

  if (!Auth.isLoggedIn()) {
    showSolAlert('error', 'You must be logged in to submit a solution.');
    return;
  }

  const approachName = document.getElementById('sol-approach').value.trim();
  const timeComplexity = document.getElementById('sol-time').value.trim();
  const spaceComplexity = document.getElementById('sol-space').value.trim();
  const language = document.getElementById('sol-lang').value;
  const explanation = document.getElementById('sol-explanation').value.trim();
  const code = document.getElementById('sol-code').value.trim();
  const submitBtn = document.getElementById('sol-submit-btn');

  if (!approachName || !timeComplexity || !spaceComplexity || !code) {
    showSolAlert('error', 'Please fill in all required fields (Approach, Time, Space, Code).');
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'Posting Solution...';

  try {
    await apiRequest(
      `/questions/${currentQuestionId}/solutions`,
      'POST',
      {
        approachName,
        timeComplexity,
        spaceComplexity,
        language,
        explanation,
        code,
      },
      true
    );

    showSolAlert('success', 'Solution added successfully!');
    document.getElementById('add-solution-form').reset();

    loadSolutions(currentQuestionId);

    setTimeout(() => {
      document.querySelector('.solutions-section-header').scrollIntoView({ behavior: 'smooth' });
    }, 400);
  } catch (error) {
    console.error('Submit solution error:', error);
    showSolAlert('error', error.message || 'Failed to submit solution.');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Submit Solution \u2192';
  }
}

// Copy Code Helper
function copyCode(button) {
  const codeBlock = button.closest('.code-container').querySelector('code');
  if (!codeBlock) return;

  navigator.clipboard.writeText(codeBlock.textContent).then(() => {
    button.textContent = 'Copied!';
    setTimeout(() => {
      button.textContent = 'Copy Code';
    }, 1500);
  });
}

// Alert UI helpers
function showSolAlert(type, message) {
  const alertBox = document.getElementById('sol-alert-box');
  alertBox.className = `alert alert-${type}`;
  alertBox.textContent = message;
  alertBox.classList.remove('hidden');
}

function hideSolAlert() {
  const alertBox = document.getElementById('sol-alert-box');
  alertBox.className = 'alert hidden';
  alertBox.textContent = '';
}

// 1-Click Add Question to Private Prep List from Detail Page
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
    button.textContent = '\u2713 In My Prep List';
    button.classList.add('added');
  } catch (error) {
    if (error.message && error.message.includes('already in your prep list')) {
      button.textContent = '\u2713 In My Prep List';
      button.classList.add('added');
    } else {
      alert(error.message || 'Could not add to prep list.');
      button.disabled = false;
      button.textContent = originalText;
    }
  }
}
