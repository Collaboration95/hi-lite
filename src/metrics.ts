const COPIES_KEY = 'hilite.copies';
const CONSENT_KEY = 'hilite.copyConsent';
const MAX_COPIES = 50;

let memoryConsent = false;

function getStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function copyConsent(): boolean {
  const s = getStorage();
  if (!s) return memoryConsent;
  try {
    return s.getItem(CONSENT_KEY) === '1';
  } catch {
    return memoryConsent;
  }
}

export function setCopyConsent(v: boolean): void {
  memoryConsent = Boolean(v);
  const s = getStorage();
  if (!s) return;
  try {
    if (v) s.setItem(CONSENT_KEY, '1');
    else s.removeItem(CONSENT_KEY);
  } catch {
    // ignore storage failures (private mode / quota)
  }
}

export function getCopies(): string[] {
  const s = getStorage();
  if (!s) return [];
  try {
    const raw = s.getItem(COPIES_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string').slice(-MAX_COPIES);
  } catch {
    return [];
  }
}

export function logCopy(): void {
  if (!copyConsent()) return;
  const s = getStorage();
  if (!s) return;
  try {
    const next = [...getCopies(), new Date().toISOString()].slice(-MAX_COPIES);
    s.setItem(COPIES_KEY, JSON.stringify(next));
  } catch {
    // ignore storage failures
  }
}

export function clearLocalData(): void {
  memoryConsent = false;
  const s = getStorage();
  if (!s) return;
  try {
    s.removeItem(COPIES_KEY);
    s.removeItem(CONSENT_KEY);
  } catch {
    // ignore storage failures (private mode / quota)
  }
}
