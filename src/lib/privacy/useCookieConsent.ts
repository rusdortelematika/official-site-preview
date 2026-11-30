import { useLayoutEffect, useState } from "preact/hooks";
import { CONSENT_CHANGED, CONSENT_KEY, readConsent, type ConsentChoice } from "./consent";

export function useCookieConsentState() {
  // Keep SSR fail-closed; resolve the saved choice before the first hydrated paint.
  const [state, setState] = useState<{ choice: ConsentChoice | null; resolved: boolean }>({ choice: null, resolved: false });
  useLayoutEffect(() => {
    const sync = () => setState({ choice: readConsent(), resolved: true });
    const storage = (event: StorageEvent) => {
      if (event.key === CONSENT_KEY || event.key === null) sync();
    };
    sync();
    window.addEventListener(CONSENT_CHANGED, sync);
    window.addEventListener("storage", storage);
    window.addEventListener("pageshow", sync);
    document.addEventListener("astro:page-load", sync);
    return () => {
      window.removeEventListener(CONSENT_CHANGED, sync);
      window.removeEventListener("storage", storage);
      window.removeEventListener("pageshow", sync);
      document.removeEventListener("astro:page-load", sync);
    };
  }, []);
  return state;
}

export function useCookieConsent() {
  return useCookieConsentState().choice;
}
