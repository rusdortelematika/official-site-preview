import type { ComponentChildren } from "preact";
import styles from "./FeatureCard.module.css";

interface FeatureCardProps {
  href: string;
  title: string;
  tone?: "light" | "burgundy" | "dark";
  icon?: string;
  mobileIcon?: string;
  number?: string;
  outlined?: boolean;
  className?: string;
  children?: ComponentChildren;
}

export function FeatureCard({
  href,
  title,
  tone = "light",
  icon,
  mobileIcon,
  number,
  outlined = false,
  className,
  children,
}: FeatureCardProps) {
  return (
    <a
      class={[styles.card, styles[tone], outlined && styles.outlined, className].filter(Boolean).join(" ")}
      href={href}
    >
      {children && <span class={styles.artwork} aria-hidden="true">{children}</span>}
      <span class={styles.content}>
        {(icon || number) && (
          <span class={styles.mark}>
            {icon && <span class={styles.icon}><picture>
              {mobileIcon && <source media="(max-width: 767px)" srcSet={mobileIcon} />}
              <img src={icon} alt="" />
            </picture></span>}
            {number && <span class={styles.number}>{number}</span>}
          </span>
        )}
        <span class={styles.title}>{title}</span>
      </span>
    </a>
  );
}
