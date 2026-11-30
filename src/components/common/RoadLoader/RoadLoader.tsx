import { useEffect, useRef, useState } from "preact/hooks";
import carUrl from "../../../assets/components/road-loader/car-top.webp?inline";
import brandMark from "../../../assets/images/brand/rdt-header-mark.svg?inline";
import firstFrame from "../../../assets/components/road-loader/first-frame.webp?inline";
import styles from "./RoadLoader.module.css";
import { mountRoadLoader } from "./roadScene";

const copy = {
  ru: { loading: "Загрузка", pause: "Пауза", resume: "Продолжить" },
  en: { loading: "Loading", pause: "Pause", resume: "Resume" },
};

export interface RoadLoaderProps {
  size?: number | string;
  locale?: keyof typeof copy;
  label?: string;
  showControls?: boolean;
  className?: string;
}

export default function RoadLoader({
  size = 384,
  locale = "ru",
  label,
  showControls = false,
  className,
}: RoadLoaderProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const toggleRef = useRef<(() => void) | null>(null);
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);
  const text = copy[locale];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const playback = mountRoadLoader(canvas, carUrl, brandMark, setPaused, { onReady: () => setReady(true) });
    if (!playback) return;

    toggleRef.current = playback.toggle;
    return () => {
      toggleRef.current = null;
      playback.dispose();
    };
  }, []);

  return (
    <div
      class={className ? `${styles.loader} ${className}` : styles.loader}
      lang={locale}
      style={{
        "--road-loader-size": typeof size === "number" ? `${size}px` : size,
      }}
    >
      <div class={styles.stage} data-road-loader-stage data-ready={ready ? "true" : undefined}>
        <img class={styles.poster} src={firstFrame} width="768" height="768" alt="" loading="eager" decoding="sync" data-road-loader-poster />
        <canvas ref={canvasRef} width="768" height="768" aria-hidden="true" />
      </div>
      <span class={styles.status} role="status">{label ?? text.loading}</span>
      {showControls && (
        <button
          class={styles.button}
          type="button"
          data-paused={paused ? "true" : undefined}
          onClick={() => toggleRef.current?.()}
        >
          <span class={styles.buttonIcon} aria-hidden="true" />
          {paused ? text.resume : text.pause}
        </button>
      )}
    </div>
  );
}
