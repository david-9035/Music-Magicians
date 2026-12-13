// Theme management — applies dark/light mode across the entire app.
// A user's explicit choice is persisted to localStorage and survives
// logout/login. When NO preference is stored, the theme follows the
// system prefers-color-scheme and updates live when that setting changes.

const STORAGE_KEY = 'tempopath-theme';

export function hasStoredTheme() {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v === 'dark' || v === 'light';
  } catch {
    return false;
  }
}

export function systemTheme() {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function getTheme() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'dark' || stored === 'light') return stored;
  } catch { /* ignore */ }
  return systemTheme();
}

export function applyTheme(theme) {
  if (typeof document === 'undefined') return;
  if (theme === 'dark') {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
}

let mediaQuery = null;
let mediaHandler = null;

function stopSystemListener() {
  if (mediaQuery && mediaHandler) {
    if (typeof mediaQuery.removeEventListener === 'function') mediaQuery.removeEventListener('change', mediaHandler);
    else if (typeof mediaQuery.removeListener === 'function') mediaQuery.removeListener(mediaHandler);
  }
  mediaQuery = null;
  mediaHandler = null;
}

function startSystemListener() {
  if (typeof window === 'undefined' || !window.matchMedia) return;
  mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  mediaHandler = () => {
    // Only react to system changes while the user has NOT chosen a preference.
    if (!hasStoredTheme()) applyTheme(systemTheme());
  };
  if (typeof mediaQuery.addEventListener === 'function') mediaQuery.addEventListener('change', mediaHandler);
  else if (typeof mediaQuery.addListener === 'function') mediaQuery.addListener(mediaHandler);
}

export function setTheme(theme) {
  try { localStorage.setItem(STORAGE_KEY, theme); } catch { /* ignore */ }
  stopSystemListener();
  applyTheme(theme);
}

export function initTheme() {
  if (hasStoredTheme()) {
    applyTheme(localStorage.getItem(STORAGE_KEY));
  } else {
    applyTheme(systemTheme());
    startSystemListener();
  }
}

// Auto-initialize on module load so dark mode is applied before first paint
if (typeof window !== 'undefined') {
  initTheme();
}