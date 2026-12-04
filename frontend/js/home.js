// Home Dashboard User Welcome Banner Controller
document.addEventListener('DOMContentLoaded', () => {
  const user = Auth.getUser();
  const guestText = document.getElementById('user-welcome-guest');
  const memberText = document.getElementById('user-welcome-member');
  const nameSpan = document.getElementById('home-user-name');
  const roleSpan = document.getElementById('home-user-role');
  const loginBtn = document.getElementById('home-login-btn');
  const logoutBtn = document.getElementById('home-logout-btn');

  if (Auth.isLoggedIn() && user) {
    guestText.classList.add('hidden');
    memberText.classList.remove('hidden');
    nameSpan.textContent = user.name;
    roleSpan.textContent = user.role;

    loginBtn.classList.add('hidden');
    logoutBtn.classList.remove('hidden');
    logoutBtn.addEventListener('click', () => Auth.logout());
  } else {
    memberText.classList.add('hidden');
    guestText.classList.remove('hidden');
    logoutBtn.classList.add('hidden');
    loginBtn.classList.remove('hidden');
  }
});
