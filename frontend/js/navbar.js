// Shared Navbar Controller (Updates active tab and user session state)
document.addEventListener('DOMContentLoaded', () => {
  initNavbar();
});

function initNavbar() {
  const user = Auth.getUser();
  const loggedIn = Auth.isLoggedIn() && user;
  const path = window.location.pathname;

  // 1. Highlight active navigation link
  const navLinks = document.querySelectorAll('.nav-links a[data-nav]');
  navLinks.forEach((link) => {
    const key = link.getAttribute('data-nav');
    let isActive = false;

    if (key === 'home' && (path.endsWith('index.html') || path === '/')) {
      isActive = true;
    } else if (key === 'questions' && (path.includes('questions.html') || path.includes('question.html'))) {
      isActive = true;
    } else if (key === 'post-question' && path.includes('post-question.html')) {
      isActive = true;
    } else if (key === 'my-prep' && path.includes('my-prep.html')) {
      isActive = true;
    } else if (key === 'ai-suggestions' && path.includes('ai-suggestions.html')) {
      isActive = true;
    }

    if (isActive) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });

  // 2. Show Admin link only for admins
  const adminItem = document.getElementById('nav-admin-item');
  if (adminItem) {
    if (loggedIn && user.role === 'admin') {
      adminItem.classList.remove('hidden');
    } else {
      adminItem.classList.add('hidden');
    }
  }

  // 3. Toggle user info vs login button
  const nameElem = document.getElementById('nav-user-name');
  const roleElem = document.getElementById('nav-user-role');
  const logoutBtn = document.getElementById('nav-logout-btn');
  const loginLink = document.getElementById('nav-login-link');

  if (loggedIn) {
    if (nameElem) {
      nameElem.textContent = user.name;
      nameElem.classList.remove('hidden');
    }
    if (roleElem) {
      roleElem.textContent = user.role;
      roleElem.className = `role-badge ${user.role}`;
    }
    if (logoutBtn) {
      logoutBtn.classList.remove('hidden');
      logoutBtn.addEventListener('click', () => Auth.logout());
    }
    if (loginLink) {
      loginLink.classList.add('hidden');
    }
  } else {
    if (nameElem) nameElem.classList.add('hidden');
    if (roleElem) roleElem.classList.add('hidden');
    if (logoutBtn) logoutBtn.classList.add('hidden');
    if (loginLink) loginLink.classList.remove('hidden');
  }
}
