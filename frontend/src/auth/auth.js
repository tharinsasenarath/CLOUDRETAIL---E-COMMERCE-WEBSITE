const KEY = "cloudretail_auth";

export function saveAuth({ token, userId }) {
  localStorage.setItem(KEY, JSON.stringify({ token, userId }));
}

export function getAuth() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "null");
  } catch {
    return null;
  }
}

export function logout() {
  localStorage.removeItem(KEY);
}

export function isLoggedIn() {
  const a = getAuth();
  return !!(a && a.userId && a.token);
}
