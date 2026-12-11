const ACCESS_TOKEN_KEY = 'etbs_access_token';

/**
 * Security trade-off note:
 * The backend uses stateless Bearer JWT access tokens without HttpOnly refresh cookies.
 * Storing the token in localStorage keeps sessions intact across page reloads,
 * which requires strict XSS hygiene (no dangerouslySetInnerHTML for untrusted input)
 * and immediate token clearance on logout or 401 responses.
 */
export function getStoredToken(): string | null {
  try {
    return window.localStorage.getItem(ACCESS_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string): void {
  try {
    window.localStorage.setItem(ACCESS_TOKEN_KEY, token);
  } catch {
    // Ignore storage quota or private-mode restrictions cleanly.
  }
}

export function clearStoredToken(): void {
  try {
    window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  } catch {
    // Ignore storage access errors cleanly.
  }
}
