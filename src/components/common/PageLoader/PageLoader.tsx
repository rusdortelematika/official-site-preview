import { useLayoutEffect, useState } from "preact/hooks";
import type { TransitionBeforePreparationEvent } from "astro:transitions/client";
import { readConsent } from "../../../lib/privacy/consent";
import { pageCanReveal, pageImages, readPageReadiness } from "../../../lib/loading/readiness";
import RoadLoader from "../RoadLoader/RoadLoader";
import styles from "./PageLoader.module.css";

type Phase = "loading" | "leaving" | "hidden";

export default function PageLoader({ locale: initialLocale = "ru" }: { locale?: "ru" | "en" }) {
  // The overlay is part of SSR, so there is no exposed first frame before hydration.
  const [phase, setPhase] = useState<Phase>("loading");
  const [locale, setLocale] = useState(initialLocale);

  useLayoutEffect(() => {
    let navigation: TransitionBeforePreparationEvent | undefined;
    let generation = 0;
    let frame = 0;
    let deadline: number | undefined;
    let fade: number | undefined;
    let removeAbortListener: (() => void) | undefined;
    const inertStates = new Map<HTMLElement, boolean>();
    const updateLocale = () => setLocale(document.documentElement.lang === "en" ? "en" : "ru");
    const unlock = () => {
      for (const [element, inert] of inertStates) element.inert = inert;
      inertStates.clear();
    };
    const lock = () => {
      const content = document.querySelector<HTMLElement>("[data-page-content]");
      if (content && !inertStates.has(content)) {
        inertStates.set(content, content.inert);
        content.inert = true;
      }
    };
    const cancel = () => {
      generation++;
      cancelAnimationFrame(frame);
      window.clearTimeout(deadline);
      window.clearTimeout(fade);
      removeAbortListener?.();
      removeAbortListener = undefined;
    };
    const show = () => {
      updateLocale();
      document.documentElement.dataset.pageState = "loading";
      delete document.documentElement.dataset.pageLoadResult;
      lock();
      setPhase("loading");
    };
    const reveal = (token: number, timeout = false) => {
      if (token !== generation) return;
      const revealToken = ++generation;
      window.clearTimeout(deadline);
      cancelAnimationFrame(frame);
      const root = document.documentElement;
      root.dataset.pageLoadResult = timeout ? "timeout" : "ready";
      if (timeout) document.dispatchEvent(new Event("rdt:page-load-timeout"));
      // Settle layout and anchors beneath the opaque overlay before fading it out.
      frame = requestAnimationFrame(() => {
        if (revealToken !== generation) return;
        root.dataset.pageState = "ready";
        unlock();
        if (window.location.hash && navigation?.navigationType !== "traverse") {
          try {
            document.getElementById(decodeURIComponent(window.location.hash.slice(1)))?.scrollIntoView({ behavior: "instant", block: "start" });
          } catch { /* A malformed fragment must not prevent the page from opening. */ }
        }
        frame = requestAnimationFrame(() => {
          if (revealToken !== generation) return;
          navigation = undefined;
          setPhase("leaving");
          fade = window.setTimeout(() => {
            if (revealToken !== generation) return;
            setPhase("hidden");
          }, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 220);
        });
      });
    };
    const waitForPage = () => {
      cancel();
      show();
      const token = generation;
      deadline = window.setTimeout(() => reveal(token, true), 14000);
      let decoding = false;
      const check = () => {
        if (token !== generation) return;
        if (!decoding && pageCanReveal(readPageReadiness(document, readConsent()))) {
          decoding = true;
          void Promise.allSettled(pageImages(document).map(image => image.decode())).then(() => {
            if (token !== generation) return;
            if (pageCanReveal(readPageReadiness(document, readConsent()))) reveal(token);
            else { decoding = false; frame = requestAnimationFrame(check); }
          });
        } else if (!decoding) frame = requestAnimationFrame(check);
      };
      frame = requestAnimationFrame(check);
    };
    const onPreparation = (event: TransitionBeforePreparationEvent) => {
      if (event.signal.aborted || event.defaultPrevented) return;
      cancel();
      navigation = event;
      show();
      const abort = () => { if (navigation === event) waitForPage(); };
      event.signal.addEventListener("abort", abort, { once: true });
      removeAbortListener = () => event.signal.removeEventListener("abort", abort);
      const load = event.loader;
      event.loader = async () => {
        try { await load(); }
        catch (error) { abort(); throw error; }
      };
    };
    const afterSwap = () => {
      unlock();
      show();
    };
    const pageLoad = () => {
      if (!navigation || navigation.to.href === window.location.href) waitForPage();
    };
    const pageShow = (event: PageTransitionEvent) => {
      if (event.persisted) waitForPage();
    };
    document.addEventListener("astro:before-preparation", onPreparation);
    document.addEventListener("astro:after-swap", afterSwap);
    document.addEventListener("astro:page-load", pageLoad);
    window.addEventListener("pageshow", pageShow);
    waitForPage();
    return () => {
      cancel();
      unlock();
      document.removeEventListener("astro:before-preparation", onPreparation);
      document.removeEventListener("astro:after-swap", afterSwap);
      document.removeEventListener("astro:page-load", pageLoad);
      window.removeEventListener("pageshow", pageShow);
    };
  }, []);

  return (
    <div class={styles.overlay} data-page-loader="" data-phase={phase} aria-hidden={phase === "hidden" ? "true" : undefined} onWheel={event => event.preventDefault()}>
      {phase !== "hidden" && <RoadLoader size={192} locale={locale} />}
    </div>
  );
}
