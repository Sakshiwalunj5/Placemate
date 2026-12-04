// Authentication Session Helper
const API_URL = '/api';

// Local storage keys
const TOKEN_KEY = 'placemate_token';
const USER_KEY = 'placemate_user';

const Auth = {
  // Save user session
  setSession(token, user) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },

  // Get token
  getToken() {
    return localStorage.getItem(TOKEN_KEY);
  },

  // Get logged-in user
  getUser() {
    const user = localStorage.getItem(USER_KEY);
    return user ? JSON.parse(user) : null;
  },

  // Check if logged in
  isLoggedIn() {
    return !!this.getToken();
  },

  // Logout user
  logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    window.location.href = 'auth.html';
  },
};

// Generic API caller function using fetch
async function apiRequest(endpoint, method = 'GET', data = null, needsAuth = false) {
  const headers = {
    'Content-Type': 'application/json',
  };

  if (needsAuth && Auth.isLoggedIn()) {
    headers['Authorization'] = `Bearer ${Auth.getToken()}`;
  }

  const options = {
    method,
    headers,
  };

  if (data && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
    options.body = JSON.stringify(data);
  }

  const response = await fetch(`${API_URL}${endpoint}`, options);
  const result = await response.json();

  if (!response.ok) {
    const err = new Error(result.message || 'Something went wrong.');
    err.data = result;
    throw err;
  }

  return result;
}
