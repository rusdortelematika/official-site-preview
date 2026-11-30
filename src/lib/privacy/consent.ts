export type ConsentChoice = "accepted" | "rejected";
export const CONSENT_KEY = "rdt:cookie-consent:v1";
export const CONSENT_CHANGED = "rdt:consent-changed";
export const CONSENT_OPEN = "rdt:consent-open";
export const CONSENT_LIFETIME = 180 * 24 * 60 * 60 * 1000;
let memoryChoice: ConsentChoice | null = null;

export function readConsent(): ConsentChoice | null {
  if (typeof window === "undefined") return null;
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(CONSENT_KEY);
  } catch {
    return memoryChoice;
  }
  if (!raw) return null;
  try {
    const value = JSON.parse(raw);
    if (value?.version !== 1 || !["accepted", "rejected"].includes(value.choice)
      || !Number.isFinite(value.expiresAt) || value.expiresAt <= Date.now()
      || value.expiresAt > Date.now() + CONSENT_LIFETIME) return null;
    return value.choice;
  } catch {
    return null;
  }
}

export function saveConsent(choice: ConsentChoice) {
  memoryChoice = choice;
  try {
    window.localStorage.setItem(CONSENT_KEY, JSON.stringify({
      version: 1, choice, expiresAt: Date.now() + CONSENT_LIFETIME,
    }));
  } catch { /* Keep the choice in memory when browser storage is blocked. */ }
  window.dispatchEvent(new Event(CONSENT_CHANGED));
}

export function openConsentSettings() {
  window.dispatchEvent(new Event(CONSENT_OPEN));
}
