import { useLayoutEffect, useRef, useState } from "preact/hooks";
import type { TransitionBeforeSwapEvent } from "astro:transitions/client";
import routeStart from "../../../assets/pages/home/free-flow/route-start.svg?url";
import routeEnd from "../../../assets/pages/home/free-flow/route-end.svg?url";
import routeDots from "../../../assets/pages/home/free-flow/route-dots.svg?url";
import mobileRouteStart from "../../../assets/pages/home/free-flow/mobile/route-start.svg?url";
import mobileRouteEnd from "../../../assets/pages/home/free-flow/mobile/route-end.svg?url";
import mobileRouteDots from "../../../assets/pages/home/free-flow/mobile/route-dots.svg?url";
import holidayTree from "../../../assets/pages/home/free-flow/holiday-tree.png";
import holidaySnowman from "../../../assets/pages/home/free-flow/holiday-snowman.png";
import holidayGifts from "../../../assets/pages/home/free-flow/holiday-gifts.png";
import desktopScene from "../../../assets/pages/home/free-flow/scene-desktop.webp";
import wideScene from "../../../assets/pages/home/free-flow/scene-wide.webp";
import { createDepthRenderer } from "./depthRenderer";
import { drawScene, gantryLabel } from "./drawScene";
import { loadRoadModels, type RoadModels } from "./roadModels";
import styles from "./FreeFlow.module.css";
import { mountTitleSnow } from "./titleSnow";

const copy = {
  ru: {
    description: "Масштабный инфраструктурный проект Московской области, в рамках которого построена современная скоростная магистраль протяжённостью 45 км, соединяющая Варшавское шоссе с федеральной трассой М-12 «Восток».",
    benefitsLabel: "Преимущества Южно-Лыткаринской автодороги",
    benefits: [
      { title: "45 км", description: "Новая магистраль" },
      { title: "Безопасность", description: "Наличие информационных табло" },
      { title: "Свободный поток", description: "Высокая пропускная способность без остановок" },
      { title: "Удобный способ оплаты", description: "Оплата транспондером во время поездки и по госномеру после" },
    ],
    routeLabel: "Маршрут Южно-Лыткаринской автодороги",
    stops: ["Бутово", "Видное", "Каширское шоссе", "Молоково", "Лыткарино", "Томилино", "Красково", "Железнодорожный"],
    scene: `Машины проезжают под дорожной рамкой «${gantryLabel}»`,
  },
  en: {
    description: "A major infrastructure project in the Moscow Region: a modern 45 km motorway connecting Varshavskoye Highway with the M-12 Vostok federal motorway.",
    benefitsLabel: "South Lytkarino Motorway benefits",
    benefits: [
      { title: "45 km", description: "A new motorway" },
      { title: "Safety", description: "Road information signs" },
      { title: "Free flow", description: "High traffic capacity without stopping" },
      { title: "Convenient payment", description: "Pay by transponder during your trip or by number plate afterwards" },
    ],
    routeLabel: "South Lytkarino Motorway route",
    stops: ["Butovo", "Vidnoye", "Kashirskoye Highway", "Molokovo", "Lytkarino", "Tomilino", "Kraskovo", "Zheleznodorozhny"],
    scene: "A car and a truck pass under a RusDor Telematika gantry",
  },
};

// These transparent model renders use the road's orthographic camera and lighting.
const decorations = [
  { key: "tree", asset: holidayTree, x: 282.39645, y: 417, width: 75.20708, height: 96.93671 },
  { key: "snowman", asset: holidaySnowman, x: 260.67633, y: 462, width: 55.64735, height: 76.93038 },
  { key: "gifts", asset: holidayGifts, x: 326.20636, y: 486, width: 40.58725, height: 43.49789 },
  { key: "gantry-gifts", asset: holidayGifts, x: 916, y: 556, width: 43, height: 46.08366 },
];

export default function FreeFlow({ locale: initialLocale }: { locale: "ru" | "en" }) {
  const [locale, setLocale] = useState(initialLocale);
  const titleLineRef = useRef<HTMLSpanElement>(null);
  const titleSnowRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const decorationsRef = useRef<HTMLDivElement>(null);
  const text = copy[locale];

  useLayoutEffect(() => {
    const title = titleLineRef.current, canvas = titleSnowRef.current;
    if (!title || !canvas) return;
    const desktop = window.matchMedia("(min-width: 768px)");
    let disposeSnow: (() => void) | undefined;
    const syncSnow = () => {
      if (desktop.matches) disposeSnow ??= mountTitleSnow(title, canvas);
      else { disposeSnow?.(); disposeSnow = undefined; }
    };
    syncSnow();
    desktop.addEventListener("change", syncSnow);
    return () => { desktop.removeEventListener("change", syncSnow); disposeSnow?.(); };
  }, [locale]);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!stage || !canvas || !context) return;

    let loadController = new AbortController();
    const desktopLayout = window.matchMedia("(min-width: 768px)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let renderer: ReturnType<typeof createDepthRenderer>;
    let visible = true;
    let disposed = false;
    let pendingFrame = 0;
    let models: RoadModels | undefined;
    let modelsLoadedAt = 0;
    let languageScroll: { left: number; top: number } | undefined;

    const disableModels = () => {
      loadController.abort();
      models = undefined;
      renderer?.canvas.removeEventListener("webglcontextlost", onContextLost);
      renderer?.dispose();
      renderer = undefined;
    };

    const paint = (time: number) => {
      pendingFrame = 0;
      if (disposed) return;
      if (!desktopLayout.matches) { stage.dataset.pageReady = "ready"; return; }

      const { clientWidth: width, clientHeight: height } = stage;
      if (!width || !height) return;
      const density = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(3_000_000 / (width * height)));
      const bitmapWidth = Math.max(1, Math.round(width * density));
      const bitmapHeight = Math.max(1, Math.round(height * density));
      if (canvas.width !== bitmapWidth) canvas.width = bitmapWidth;
      if (canvas.height !== bitmapHeight) canvas.height = bitmapHeight;

      const bounds = stage.getBoundingClientRect();
      const { top } = bounds;
      const tariffs = document.getElementById("tariffs")?.getBoundingClientRect();
      const layout = tariffs && tariffs.top > top && tariffs.top < bounds.bottom
        ? { left: tariffs.left - bounds.left, top: tariffs.top - top, width: tariffs.width }
        : undefined;
      // Keep the decorations in the road's coordinate space, including wide-screen crops.
      const decorationsLayer = decorationsRef.current;
      if (decorationsLayer && layout) {
        decorationsLayer.style.setProperty("--scene-left", `${layout.left}px`);
        decorationsLayer.style.setProperty("--scene-bottom", `${layout.top}px`);
        decorationsLayer.style.setProperty("--scene-unit", `${layout.width / 1360}px`);
      }
      const viewportHeight = window.innerHeight;
      const start = Math.min(top + window.scrollY, viewportHeight);
      const distance = Math.min(height, viewportHeight * 0.7);
      // Continue both vehicles beyond the initial pass until they leave the visible road.
      const progress = reducedMotion.matches ? 0.26 : Math.min(2, Math.max(0, (start - top) / distance));
      const opacity = reducedMotion.matches ? 1 : Math.min(1, Math.max(0, (time - modelsLoadedAt) / 200));
      context.setTransform(bitmapWidth / width, 0, 0, bitmapHeight / height, 0, 0);

      const onGantryOffset = ([x, y]: readonly [number, number]) => {
        const gifts = decorationsLayer?.querySelector<HTMLImageElement>('[data-decoration="gantry-gifts"]');
        if (gifts) gifts.style.translate = `${x}px ${y}px`;
      };
      try {
        if (!drawScene(context, width, height, progress, { renderer, models, modelOpacity: opacity, layout, onGantryOffset })) {
          disableModels();
          drawScene(context, width, height, progress, { layout, onGantryOffset });
        }
      } catch {
        disableModels();
        drawScene(context, width, height, progress, { layout, onGantryOffset });
      }

      stage.dataset.ready = renderer && models ? "models" : "road";
      if (models && opacity >= 1) stage.dataset.pageReady = "ready";
      if (models && opacity < 1) schedule();
    };

    const schedule = () => {
      if (disposed || !visible || pendingFrame) return;
      pendingFrame = requestAnimationFrame(paint);
    };

    const onContextLost = () => {
      disableModels();
      stage.dataset.pageReady = "error";
      schedule();
    };
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) schedule();
    }, { rootMargin: "140px 0px" });
    const resize = new ResizeObserver(schedule);
    const observeLayout = () => {
      resize.disconnect();
      resize.observe(stage);
      const tariffs = document.getElementById("tariffs");
      if (tariffs) resize.observe(tariffs);
    };
    const onScroll = () => {
      if (!reducedMotion.matches) schedule();
    };
    const onBeforeSwap = (event: TransitionBeforeSwapEvent) => {
      const homePaths = [import.meta.env.BASE_URL, `${import.meta.env.BASE_URL}en/`];
      const changingLanguage = event.navigationType !== "traverse"
        && event.from.pathname !== event.to.pathname
        && homePaths.includes(event.from.pathname)
        && homePaths.includes(event.to.pathname);
      languageScroll = changingLanguage ? { left: window.scrollX, top: window.scrollY } : undefined;
    };
    const onAfterSwap = () => {
      setLocale(document.documentElement.lang === "en" ? "en" : "ru");
      observeLayout();
      if (languageScroll) {
        const root = document.documentElement;
        const scrollBehavior = root.style.scrollBehavior;
        root.style.scrollBehavior = "auto";
        window.scrollTo({ ...languageScroll, behavior: "auto" });
        root.style.scrollBehavior = scrollBehavior;
        languageScroll = undefined;
      }
      schedule();
    };

    intersection.observe(stage);
    observeLayout();
    window.addEventListener("scroll", onScroll, { passive: true });
    reducedMotion.addEventListener("change", schedule);
    document.addEventListener("astro:before-swap", onBeforeSwap);
    document.addEventListener("astro:after-swap", onAfterSwap);

    // Paint the road at its final scale before downloading or preparing the models.
    paint(performance.now());
    const enableModels = () => {
      if (!desktopLayout.matches || renderer || disposed) return;
      loadController = new AbortController();
      const { signal } = loadController;
      stage.dataset.pageReady = "loading";
      try {
        renderer = createDepthRenderer();
      } catch {
        // The 2D road remains available when WebGL cannot be initialized.
      }
      if (!renderer) stage.dataset.pageReady = "error";
      if (renderer) {
        renderer.canvas.addEventListener("webglcontextlost", onContextLost);
        void loadRoadModels(signal).then((data) => {
          if (signal.aborted || disposed) return;
          models = data;
          // Prepare the complete first frame while the page loader covers the scene.
          modelsLoadedAt = performance.now() - (document.documentElement.dataset.pageState === "loading" ? 200 : 0);
          paint(performance.now());
        }).catch(() => {
          if (!signal.aborted) { disableModels(); stage.dataset.pageReady = "error"; }
        });
      }
    };
    const onLayoutChange = () => {
      if (desktopLayout.matches) enableModels();
      else {
        disableModels();
        delete stage.dataset.ready;
        stage.dataset.pageReady = "ready";
      }
      schedule();
    };
    enableModels();
    desktopLayout.addEventListener("change", onLayoutChange);

    return () => {
      disposed = true;
      cancelAnimationFrame(pendingFrame);
      intersection.disconnect();
      resize.disconnect();
      window.removeEventListener("scroll", onScroll);
      reducedMotion.removeEventListener("change", schedule);
      desktopLayout.removeEventListener("change", onLayoutChange);
      document.removeEventListener("astro:before-swap", onBeforeSwap);
      document.removeEventListener("astro:after-swap", onAfterSwap);
      disableModels();
    };
  }, []);

  return (
    <section id="free-flow" class={styles.hero} aria-labelledby="free-flow-title">
      <div class={styles.intro}>
        <h1 id="free-flow-title" class={styles.heading}>
          <span ref={titleLineRef} class={styles.titleLine}>
            {locale === "ru" ? <><span class={styles.initial}>Ю</span>жно-<span class={styles.initial}>Л</span>ыткаринская</> : <><span class={styles.initial}>S</span>outh <span class={styles.initial}>L</span>ytkarino</>}
            <canvas ref={titleSnowRef} class={styles.titleSnow} aria-hidden="true" />
          </span><br />
          {locale === "ru" ? <><span class={styles.initial}>А</span>втодорога</> : <><span class={styles.initial}>M</span>otorway</>}
        </h1>
        <p class={[styles.description, locale === "en" && styles.descriptionEnglish].filter(Boolean).join(" ")}>{text.description}</p>
        <div class={styles.routeAndDecorations}>
          <ol class={styles.routeStops} aria-label={text.routeLabel}>
            {text.stops.map((stop, index) => (
              <li key={stop}>
                <span class={styles.routeMarker} aria-hidden="true">
                  <picture>
                    <source media="(max-width: 767px)" srcSet={index === 0 ? mobileRouteStart : index === text.stops.length - 1 ? mobileRouteEnd : mobileRouteDots} />
                    <img src={index === 0 ? routeStart : index === text.stops.length - 1 ? routeEnd : routeDots} alt="" />
                  </picture>
                </span>
                <span>{stop}</span>
              </li>
            ))}
          </ol>
          <div class={styles.compactDecorations} aria-hidden="true">
            {decorations.slice(0, 3).map(({ key, asset, x, y, width, height }) => (
              <img key={key} src={asset.src} width={asset.width} height={asset.height} alt="" decoding="async"
                style={{ left: `${(x - 260) / 106 * 100}%`, top: `${(y - 417) / 122 * 100}%`, width: `${width / 106 * 100}%`, height: `${height / 122 * 100}%` }} />
            ))}
          </div>
        </div>
      </div>

      <div class={styles.panel}>
        <div ref={stageRef} data-page-ready="loading" class={styles.stage} role="img" aria-label={text.scene}>
          <noscript>
            <picture class={styles.still}>
              <source media="(min-width: 1280px)" srcSet={wideScene.src} />
              <img src={desktopScene.src} width={desktopScene.width} height={desktopScene.height} alt="" decoding="async" />
            </picture>
          </noscript>
          <canvas ref={canvasRef} aria-hidden="true" />
          <div ref={decorationsRef} class={styles.decorations} aria-hidden="true">
            {decorations.map(({ key, asset, x, y, width, height }) => (
              <img key={key} data-decoration={key} src={asset.src} width={asset.width} height={asset.height} alt="" decoding="async"
                style={{ "--x": x, "--y": y, "--width": width, "--height": height }} />
            ))}
          </div>
        </div>
      </div>

      <dl class={styles.benefits} aria-label={text.benefitsLabel}>
        {text.benefits.map((benefit) => (
          <div key={benefit.title}>
            <dt>{benefit.title}</dt>
            <dd>{benefit.description}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
