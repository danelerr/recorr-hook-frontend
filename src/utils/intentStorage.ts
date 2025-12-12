// Helper functions for managing intent IDs and metadata in localStorage

const IDS_KEY = 'userIntentIds';

/**
 * Get all stored intent IDs for the current user
 */
export function getStoredIntentIds(): bigint[] {
  try {
    const raw = localStorage.getItem(IDS_KEY);
    if (!raw) return [];
    return (JSON.parse(raw) as string[]).map((x) => BigInt(x));
  } catch {
    return [];
  }
}

/**
 * Add a new intent ID to localStorage (if not already present)
 */
export function addStoredIntentId(id: bigint) {
  const ids = getStoredIntentIds();
  if (ids.some((x) => x === id)) return;
  ids.push(id);
  localStorage.setItem(IDS_KEY, JSON.stringify(ids.map(String)));
}

/**
 * Store metadata for a specific intent
 */
export function setIntentMeta(intentId: bigint, meta: Record<string, unknown>) {
  localStorage.setItem(`intent_${intentId.toString()}`, JSON.stringify(meta));
}

/**
 * Retrieve metadata for a specific intent
 */
export function getIntentMeta(intentId: bigint) {
  const raw = localStorage.getItem(`intent_${intentId.toString()}`);
  return raw ? JSON.parse(raw) : null;
}

/**
 * Clear all stored intent data (useful for testing)
 */
export function clearAllIntents() {
  localStorage.removeItem(IDS_KEY);
  const keys = Object.keys(localStorage);
  keys.forEach((key) => {
    if (key.startsWith('intent_')) {
      localStorage.removeItem(key);
    }
  });
}
