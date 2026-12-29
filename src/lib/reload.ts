const KEY = 'reloaded';

/**
 * Loads the page again, once. A tab that was open before a new release asks for files that are
 * gone, and a fresh page knows the new names. False when that has just been tried.
 */
export function reloadOnce(): boolean {
  // Offline, a fresh page would be the browser's own error.
  if (navigator.onLine === false) return false;
  const here = window.location.pathname;
  try {
    const [path, time] = (sessionStorage.getItem(KEY) ?? '').split(' ');
    if (path === here && Date.now() - Number(time) < 60_000) return false;
    sessionStorage.setItem(KEY, `${here} ${Date.now()}`);
  } catch {
    // With nowhere to remember the first try, a second could go on for ever.
    return false;
  }
  window.location.reload();
  return true;
}
