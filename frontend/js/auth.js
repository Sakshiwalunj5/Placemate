// Client-side Authentication Handling
document.addEventListener('DOMContentLoaded', () => {
  // If already logged in, redirect to home page
  if (Auth.isLoggedIn()) {
    window.location.href = 'index.html';
    return;
  }

  // Setup tab switching
  const tabLogin = document.getElementById('tab-login');
  const tabRegister = document.getElementById('tab-register');

  tabLogin.addEventListener('click', () => switchTab('login'));
  tabRegister.addEventListener('click', () => switchTab('register'));

  // Form submit listeners
  document.getElementById('login-form').addEventListener('submit', handleLogin);
  document.getElementById('register-form').addEventListener('submit', handleRegister);
});

// Switch between Login and Register tabs
function switchTab(tab) {
  const card = document.getElementById('auth-card');
  const loginTab = document.getElementById('tab-login');
  const regTab = document.getElementById('tab-register');
  const loginForm = document.getElementById('login-form');
  const regForm = document.getElementById('register-form');
  const formTitle = document.getElementById('form-title');
  const formSubtitle = document.getElementById('form-subtitle');

  hideAlert();

  if (tab === 'register') {
    card.classList.add('register-mode');
    loginTab.classList.remove('active');
    regTab.classList.add('active');
    loginForm.classList.add('hidden');
    regForm.classList.remove('hidden');
    formTitle.textContent = 'Create account';
    formSubtitle.textContent = 'Sign up to start sharing and preparing questions';
  } else {
    card.classList.remove('register-mode');
    regTab.classList.remove('active');
    loginTab.classList.add('active');
    regForm.classList.add('hidden');
    loginForm.classList.remove('hidden');
    formTitle.textContent = 'Welcome back';
    formSubtitle.textContent = 'Enter your credentials to access your account';
  }
}

// Handle Login Submission
async function handleLogin(e) {
  e.preventDefault();
  hideAlert();

  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  const submitBtn = document.getElementById('login-btn');

  submitBtn.disabled = true;
  submitBtn.textContent = 'Logging in...';

  try {
    const res = await apiRequest('/auth/login', 'POST', { email, password });
    
    // Save session in localStorage
    Auth.setSession(res.token, res.user);

    showAlert('success', 'Login successful! Redirecting...');
    setTimeout(() => {
      window.location.href = 'index.html';
    }, 800);
  } catch (error) {
    showAlert('error', error.message || 'Login failed. Please check your credentials.');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Login \u2192';
  }
}

// Handle Register Submission
async function handleRegister(e) {
  e.preventDefault();
  hideAlert();

  const name = document.getElementById('reg-name').value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const role = document.getElementById('reg-role').value;
  const password = document.getElementById('reg-password').value;
  const confirmPassword = document.getElementById('reg-confirm-password').value;
  const submitBtn = document.getElementById('register-btn');

  // Simple validation
  if (password.length < 6) {
    showAlert('error', 'Password must be at least 6 characters long.');
    return;
  }

  if (password !== confirmPassword) {
    showAlert('error', 'Passwords do not match.');
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'Creating account...';

  try {
    const res = await apiRequest('/auth/register', 'POST', {
      name,
      email,
      role,
      password,
    });

    // Save session in localStorage
    Auth.setSession(res.token, res.user);

    showAlert('success', 'Account created successfully! Redirecting...');
    setTimeout(() => {
      window.location.href = 'index.html';
    }, 800);
  } catch (error) {
    showAlert('error', error.message || 'Registration failed.');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Create Account \u2192';
  }
}

// Alert UI helpers
function showAlert(type, message) {
  const alertBox = document.getElementById('alert-box');
  alertBox.className = `alert alert-${type}`;
  alertBox.textContent = message;
  alertBox.classList.remove('hidden');
}

function hideAlert() {
  const alertBox = document.getElementById('alert-box');
  alertBox.className = 'alert hidden';
  alertBox.textContent = '';
}
