import { useEffect, useRef, useState } from "preact/hooks";
import poster from "../../../assets/models/company/rdt-logo-poster.webp?url";
import styles from "./CompanyHero.module.css";

// The poster is rendered from this same assembled pose and camera framing.
const INITIAL_PHASE = .66;
const LOOP_SECONDS = 7;
const copy = {
  ru: {
    title: ["Русдор", "Телематика"],
    description: "Строительство и эксплуатация интеллектуальных транспортных систем для автомобильных дорог.",
    detail: "От проектирования и строительства до операторской деятельности.",
    directionsLabel: "Направления деятельности",
    directions: [
      { label: "СВП", description: "Система взимания платы" },
      { label: "ИТС", description: "Информационная транспортная система" },
      { label: "АСУДД", description: "Автоматизированная система управления дорожным движением" },
      { label: "ТБ", description: "Транспортная безопасность" },
    ],
    logo: "Объёмный логотип Русдор Телематика. Циклическая 3D-анимация сборки логотипа.",
  },
  en: {
    title: ["Rusdor", "Telematika"],
    description: "Construction and operation of intelligent transport systems for roads.",
    detail: "A comprehensive approach to road systems: from construction to day-to-day operation.",
    directionsLabel: "Areas of expertise",
    directions: [
      { label: "ETC", description: "Electronic toll collection system" },
      { label: "ITS", description: "Information transport system" },
      { label: "ATMS", description: "Automated traffic management system" },
      { label: "TS", description: "Transport security" },
    ],
    logo: "The three-dimensional Rusdor Telematika logo with a looping assembly animation.",
  },
};

export default function CompanyHero({ locale = "ru" }: { locale?: "ru" | "en" }) {
  const sectionRef = useRef<HTMLElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState("loading");
  const [dismissedDirection, setDismissedDirection] = useState<string | null>(null);
  const ready = status === "ready";
  const text = copy[locale];

  useEffect(() => {
    const section = sectionRef.current;
    const host = hostRef.current;
    if (!section || !host) return;
    let disposed = false;
    let engine: Awaited<ReturnType<typeof import("./logoScene").createLogoScene>> | undefined;
    let frame = 0;
    let previous: number | undefined;
    let elapsed = 0;
    let visible = true;
    const requestDraw = () => {
      if (!disposed && engine && visible && !document.hidden && !frame) frame = requestAnimationFrame(draw);
    };
    function draw(now: number) {
      frame = 0;
      if (previous !== undefined) elapsed += Math.min((now - previous) / 1000, .1);
      previous = now;
      const phase = (INITIAL_PHASE + elapsed / LOOP_SECONDS) % 1;
      engine?.render(phase);
      section.dataset.animationProgress = phase.toFixed(4);
      section.dataset.animationCycle = String(Math.floor(INITIAL_PHASE + elapsed / LOOP_SECONDS));
      requestDraw();
    }
    const sync = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      previous = undefined;
      requestDraw();
    };
    const resize = new ResizeObserver(() => { engine?.resize(); sync(); });
    resize.observe(host);
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    intersection.observe(host);
    document.addEventListener("visibilitychange", sync);
    void import("./logoScene").then(async ({ createLogoScene }) => {
      if (disposed) return;
      const created = await createLogoScene(host);
      if (disposed) { created.dispose(); return; }
      engine = created;
      // Draw before replacing the matching poster: no SVG or empty canvas is
      // exposed during hydration, navigation or initial shader compilation.
      engine.render(INITIAL_PHASE);
      setStatus("ready");
      sync();
    }).catch(() => { if (!disposed) setStatus("error"); });
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      intersection.disconnect();
      document.removeEventListener("visibilitychange", sync);
      engine?.dispose();
    };
  }, []);

  return (
    <section class={styles.section} ref={sectionRef} id="company-intro" data-page-ready={status} aria-labelledby="company-intro-title">
      <div class={styles.layout}>
        <div class={styles.content}>
          <h1 class={styles.title} id="company-intro-title">{text.title.join(" ")}</h1>
          <p class={styles.description}>{text.description}</p>
          <p class={styles.detail}>{text.detail}</p>
          <ul class={styles.directions} aria-label={text.directionsLabel}>
            {text.directions.map((direction, index) => (
              <li
                key={direction.label}
                data-tooltip-dismissed={dismissedDirection === direction.label ? "" : undefined}
                onMouseEnter={() => setDismissedDirection(null)}
                onClick={() => setDismissedDirection(direction.label)}
                onFocus={() => setDismissedDirection(null)}
                onKeyDown={(event) => { if (event.key === "Escape") setDismissedDirection(direction.label); }}
              >
                <abbr class={styles.directionLabel} tabIndex={0} aria-describedby={`company-direction-${index}`}>{direction.label}</abbr>
                <span class={styles.directionTooltip} id={`company-direction-${index}`} role="tooltip">{direction.description}</span>
              </li>
            ))}
          </ul>
        </div>
        <div class={styles.sceneFrame}>
          <div class={styles.scene} ref={hostRef} data-ready={ready ? "true" : undefined}>
            <div class={styles.visual} role="img" aria-label={text.logo}>
              <img class={styles.poster} src={poster} width="1600" height="1600" alt="" loading="eager" fetchpriority="high" decoding="sync" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
