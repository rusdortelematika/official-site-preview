import type { ConsentChoice } from "../privacy/consent";

export interface PageReadiness {
  consent: ConsentChoice | null;
  consentState: string | undefined;
  hydrating: boolean;
  fontsReady: boolean;
  imagesReady: boolean;
  tariffsBusy: boolean;
  pendingVisuals: boolean;
  mapStatus: string | undefined;
}

export function pageCanReveal(state: PageReadiness): boolean {
  if (state.consentState !== (state.consent ?? "unset")) return false;
  if (state.hydrating || !state.fontsReady || !state.imagesReady || state.tariffsBusy || state.pendingVisuals) return false;
  if (state.mapStatus === undefined) return true;
  return state.consent === "accepted"
    ? state.mapStatus === "ready" || state.mapStatus === "error"
    : state.mapStatus === "consent-required";
}

export function pageImages(doc: Document): HTMLImageElement[] {
  return Array.from(doc.querySelectorAll<HTMLImageElement>("[data-page-content] img")).filter(image => {
    if (!image.currentSrc && !image.getAttribute("src")) return false;
    const bounds = image.getBoundingClientRect();
    return image.hasAttribute("data-page-ready-image") || (bounds.bottom > 0 && bounds.top < window.innerHeight);
  });
}

export function readPageReadiness(doc: Document, consent: ConsentChoice | null): PageReadiness {
  return {
    consent,
    consentState: doc.querySelector<HTMLElement>("[data-cookie-consent-state]")?.dataset.cookieConsentState,
    hydrating: !!doc.querySelector('astro-island[client="load"][ssr]'),
    fontsReady: !doc.fonts || doc.fonts.status === "loaded",
    imagesReady: pageImages(doc).every(image => image.complete),
    tariffsBusy: doc.getElementById("tariffs")?.getAttribute("aria-busy") === "true",
    pendingVisuals: !!doc.querySelector('[data-page-content] [data-page-ready="loading"]'),
    mapStatus: doc.getElementById("road-map")?.dataset.mapStatus,
  };
}
