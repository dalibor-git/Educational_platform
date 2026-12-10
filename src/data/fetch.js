// Small helper for the data fetched while the site is built (papers.js, research.js).
// Never stops the build: on any problem it logs a warning and returns null.
const TIMEOUT_MS = 30000;

export async function fetchJson(url, timeoutMs = TIMEOUT_MS) {
  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json', 'User-Agent': 'educational-platform (static site build)' },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn(`[data] Could not load ${url}: ${err.message}`);
    return null;
  }
}
