import { TOKEN_STORAGE_KEY } from './constants';

/**
 * Token storage abstraction for TaskFlow's stateless Bearer JWT flow.
 *
 * Security trade-off:
 * - Storing JWTs in localStorage persists sessions across tabs/reloads and is
 *   simple for a decoupled SPA, but exposes the token if an XSS vulnerability
 *   occurs. Keep React output escaping intact, avoid dangerouslySetInnerHTML,
 *   and clear tokens immediately on logout or 401 responses.
 * - For higher-security production deployments, prefer HttpOnly + Secure +
 *   SameSite cookies managed by the backend alongside CSRF protection.
 */
export const tokenStorage = {
  get() {
    try {
      return window.localStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  },

  set(token) {
    try {
      if (token) {
        window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
      }
    } catch {
      // Ignore storage quota or privacy-mode failures
    }
  },

  clear() {
    try {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  },
};
