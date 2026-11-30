import { useEffect, useState } from "preact/hooks";
import { CONSENT_CHANGED, CONSENT_KEY, readConsent, type ConsentChoice } from "./consent";

export function useCookieConsent() {
  // Server rendering and the first client render always block optional services.
  const [choice, setChoice] = useState<ConsentChoice | null>(null);
  useEffect(() => {
    const sync = () => setChoice(readConsent());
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
  return choice;
}
