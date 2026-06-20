const SESSION_STORAGE_KEY = 'hr-session';

function loadStoredSession() {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    return null;
  }
}

function setAppSession(session) {
  window.SESSION = session || null;
  if (session) localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  else localStorage.removeItem(SESSION_STORAGE_KEY);
}

if (!window.SESSION) {
  window.SESSION = loadStoredSession();
}

function authHeaders() {
  const s = window.SESSION;
  if (!s) return {};
  return {
    'Authorization': 'Bearer ' + s.token,
    'X-CSRF-Token': s.csrf || '',
  };
}

function handle(r) {
  if (r.status === 401) {
    setAppSession(null);
    window.location.reload();
    return Promise.reject(new Error('401'));
  }
  if (r.status === 204) return null;
  if (!r.ok) {
    return r.json().then(
      e => Promise.reject(e),
      () => Promise.reject({ error: r.statusText })
    );
  }
  return r.json();
}

function jsonHeaders() {
  return { 'Content-Type': 'application/json', ...authHeaders() };
}

const api = {
  get(path) {
    return fetch('/api/' + path, {
      headers: authHeaders(),
      credentials: 'include',
    }).then(handle);
  },
  post(path, body) {
    return fetch('/api/' + path, {
      method: 'POST',
      headers: jsonHeaders(),
      credentials: 'include',
      body: JSON.stringify(body || {}),
    }).then(handle);
  },
  put(path, body) {
    return fetch('/api/' + path, {
      method: 'PUT',
      headers: jsonHeaders(),
      credentials: 'include',
      body: JSON.stringify(body || {}),
    }).then(handle);
  },
  patch(path, body) {
    return fetch('/api/' + path, {
      method: 'PATCH',
      headers: jsonHeaders(),
      credentials: 'include',
      body: JSON.stringify(body || {}),
    }).then(handle);
  },
  del(path) {
    return fetch('/api/' + path, {
      method: 'DELETE',
      headers: authHeaders(),
      credentials: 'include',
    }).then(handle);
  },
};

function initials(name) {
  if (!name) return '?';
  const parts = name.trim().split(' ');
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

function avatarColor(id) {
  const palette = ['#e8b84a', '#5aa9ef', '#3fc17a', '#c58bd4', '#ef7c5a', '#5fc9c9', '#d4a374', '#b9c87a'];
  return palette[(id || 0) % palette.length];
}

function fmtDate(isoDate) {
  if (!isoDate) return '—';
  return new Date(isoDate).toLocaleDateString('ru-RU');
}

function hasRole(...rs) {
  const userRoles = (window.SESSION && window.SESSION.roles) || [];
  return rs.some(r => userRoles.includes(r));
}

window.api = api;
window.setAppSession = setAppSession;
window.initials = initials;
window.avatarColor = avatarColor;
window.fmtDate = fmtDate;
window.hasRole = hasRole;
