import type { Ref } from "preact";
import chatIcon from "../../../assets/components/feedback-button/chat.svg?url";
import closeIcon from "../../../assets/pages/road/hero/navigation-close.svg?url";
import styles from "./FeedbackButton.module.css";

interface FeedbackButtonProps {
  locale?: "ru" | "en";
  expanded?: boolean;
  controls?: string;
  buttonRef?: Ref<HTMLButtonElement>;
  onClick?: () => void;
  onPointerEnter?: (event: PointerEvent) => void;
}

export function FeedbackButton({ locale = "ru", expanded = false, controls, buttonRef, onClick, onPointerEnter }: FeedbackButtonProps) {
  const label = locale === "ru"
    ? (expanded ? "Закрыть способы связи" : "Обратная связь")
    : (expanded ? "Close contact options" : "Feedback");

  return (
    <button class={styles.button} type="button" ref={buttonRef}
      aria-label={label} aria-expanded={expanded} aria-controls={controls}
      title={label} onClick={onClick} onPointerEnter={onPointerEnter}>
      <img class={`${styles.chatIcon}${expanded ? ` ${styles.iconHidden}` : ""}`} src={chatIcon} width="36" height="36" alt="" aria-hidden="true" />
      <img class={`${styles.closeIcon}${expanded ? "" : ` ${styles.iconHidden}`}`} src={closeIcon} width="29.6904" height="29" alt="" aria-hidden="true" />
    </button>
  );
}
