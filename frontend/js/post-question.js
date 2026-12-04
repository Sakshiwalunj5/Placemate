// Post Question Page
document.addEventListener('DOMContentLoaded', () => {
  const guestBanner = document.getElementById('guest-banner');
  const postForm = document.getElementById('post-question-form');

  if (!Auth.isLoggedIn()) {
    guestBanner.classList.remove('hidden');
    const inputs = postForm.querySelectorAll('input, select, textarea, button[type="submit"]');
    inputs.forEach((input) => {
      input.disabled = true;
    });
  }

  postForm.addEventListener('submit', handlePostQuestion);
});

async function handlePostQuestion(e) {
  e.preventDefault();
  hideAlert();

  if (!Auth.isLoggedIn()) {
    showAlert('error', 'You must be logged in to post a question.');
    return;
  }

  const title = document.getElementById('q-title').value.trim();
  const company = document.getElementById('q-company').value.trim();
  const role = document.getElementById('q-role').value.trim();
  const topic = document.getElementById('q-topic').value.trim();
  const difficulty = document.getElementById('q-difficulty').value;
  const year = document.getElementById('q-year').value;
  const description = document.getElementById('q-description').value.trim();
  const submitBtn = document.getElementById('submit-btn');

  if (!title || !company || !role || !topic || !difficulty || !year || !description) {
    showAlert('error', 'Please fill in all required question details.');
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'Posting Question...';

  try {
    await apiRequest(
      '/questions',
      'POST',
      { title, company, role, topic, difficulty, year, description },
      true
    );

    showAlert('success', 'Question posted successfully!');
    document.getElementById('post-question-form').reset();

    setTimeout(() => {
      window.location.href = 'index.html';
    }, 1200);
  } catch (error) {
    console.error('Post Error:', error);
    const existingId = error.data && error.data.existingQuestionId;
    showAlert('error', error.message || 'Failed to post question. Please try again.', existingId);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Post Question \u2192';
  }
}

// Helper alert functions
function showAlert(type, message, existingQuestionId = null) {
  const alertBox = document.getElementById('alert-box');
  const alertMessage = document.getElementById('alert-message');
  const existingLink = document.getElementById('alert-existing-link');

  alertBox.className = `alert alert-${type}`;
  alertMessage.textContent = message;

  if (existingQuestionId) {
    existingLink.href = `question.html?id=${existingQuestionId}`;
    existingLink.classList.remove('hidden');
  } else {
    existingLink.classList.add('hidden');
  }

  alertBox.classList.remove('hidden');
}

function hideAlert() {
  const alertBox = document.getElementById('alert-box');
  const alertMessage = document.getElementById('alert-message');
  const existingLink = document.getElementById('alert-existing-link');

  alertBox.className = 'alert hidden';
  alertMessage.textContent = '';
  existingLink.classList.add('hidden');
}
