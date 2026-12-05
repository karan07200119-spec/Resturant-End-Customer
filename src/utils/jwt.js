export function tokenExpired(token) {
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const { exp } = JSON.parse(atob(part));
    return !exp || exp * 1000 < Date.now() + 10000;
  } catch {
    return true;
  }
}
