import { useEffect, useRef, useState } from "preact/hooks";
import { FeedbackButton } from "../FeedbackButton/FeedbackButton";
import maxIcon from "../../../assets/images/brand/max-logo.svg?url";
import vkIcon from "../../../assets/images/brand/vk-logo.svg?url";
import mobileMaxIcon from "../../../assets/components/contact-topics/max.svg?url";
import mobileVkIcon from "../../../assets/components/contact-topics/vk.svg?url";
import formIcon from "../../../assets/components/feedback-button/chat.svg?url";
import emailIcon from "../../../assets/icons/home/contact-email.svg?url";
import styles from "./FloatingActions.module.css";

export default function FloatingActions({ locale = "ru" }: { locale?: "ru" | "en" }) {
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [open, setOpen] = useState(false);
  const feedbackHref = `${import.meta.env.BASE_URL}${locale === "en" ? "en/" : ""}contacts/#feedback-form`;
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeTimerRef = useRef<number | undefined>(undefined);
  const text = locale === "ru"
    ? { top: "Наверх", channels: "Способы связи", soon: "скоро", vk: "ВКонтакте", email: "Электронная почта", form: "Форма обратной связи" }
    : { top: "Back to top", channels: "Contact options", soon: "coming soon", vk: "VK", email: "Email", form: "Feedback form" };

  const cancelHoverClose = () => {
    window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = undefined;
  };
  const openOnHover = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    cancelHoverClose();
    setOpen(true);
  };
  const closeAfterHover = () => {
    cancelHoverClose();
    closeTimerRef.current = window.setTimeout(() => {
      const hasKeyboardFocus = rootRef.current?.contains(document.activeElement)
        && document.activeElement?.matches(":focus-visible");
      if (!rootRef.current?.matches(":hover") && !hasKeyboardFocus) setOpen(false);
    }, 180);
  };

  useEffect(() => () => cancelHoverClose(), []);

  useEffect(() => {
    const updateVisibility = () => {
      const footer = document.querySelector("footer")?.getBoundingClientRect();
      const footerVisible = Boolean(footer && footer.top < window.innerHeight && footer.bottom > 0);
      setShowScrollTop(window.scrollY > 0 && (footerVisible || window.scrollY > window.innerHeight * 1.5));
    };
    const pageLoaded = () => { setOpen(false); updateVisibility(); };
    updateVisibility();
    window.addEventListener("scroll", updateVisibility, { passive: true });
    window.addEventListener("resize", updateVisibility);
    window.addEventListener("pageshow", pageLoaded);
    document.addEventListener("astro:page-load", pageLoaded);
    return () => {
      window.removeEventListener("scroll", updateVisibility);
      window.removeEventListener("resize", updateVisibility);
      window.removeEventListener("pageshow", pageLoaded);
      document.removeEventListener("astro:page-load", pageLoaded);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const pointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const keyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      triggerRef.current?.focus({ preventScroll: true });
      setOpen(false);
    };
    document.addEventListener("pointerdown", pointerDown);
    document.addEventListener("keydown", keyDown);
    return () => {
      document.removeEventListener("pointerdown", pointerDown);
      document.removeEventListener("keydown", keyDown);
    };
  }, [open]);

  const scrollToTop = () => {
    setOpen(false);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  };

  const channels = [
    { id: "max", label: "Max", icon: maxIcon, mobileIcon: mobileMaxIcon, width: 100 },
    { id: "vk", label: text.vk, icon: vkIcon, mobileIcon: mobileVkIcon, width: 184 },
    { id: "email", label: text.email, icon: emailIcon, width: 32 },
    { id: "form", label: text.form, icon: formIcon, width: 36 },
  ];

  return (
    <div class={styles.actions} ref={rootRef} data-floating-actions data-open={open ? "true" : undefined} style={{ "--contact-channel-count": channels.length }}
      onPointerEnter={cancelHoverClose} onPointerLeave={closeAfterHover}
      onFocusIn={(event) => {
        if ((event.target as HTMLElement).matches(":focus-visible")) {
          cancelHoverClose();
          setOpen(true);
        }
      }}
      onFocusOut={(event) => {
        if (!rootRef.current?.contains(event.relatedTarget as Node | null)) closeAfterHover();
      }}>
      <button
        class={`${styles.scrollTop}${showScrollTop ? ` ${styles.visible}` : ""}`}
        type="button" aria-label={text.top} aria-hidden={!showScrollTop}
        tabIndex={showScrollTop ? 0 : -1} title={text.top}
        data-scroll-to-top onClick={scrollToTop}
      >
        <svg class={styles.arrow} viewBox="0 0 32 20" width="56" height="36" fill="none" aria-hidden="true">
          <path d="m3 16 13-12 13 12" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
      <FeedbackButton locale={locale} expanded={open} controls="floating-contact-options" buttonRef={triggerRef} onPointerEnter={openOnHover} onClick={() => setOpen((value) => !value)} />
      <div
        id="floating-contact-options" class={`${styles.channels}${open ? ` ${styles.channelsOpen}` : ""}`}
        role="group" aria-label={text.channels} aria-hidden={!open} inert={!open}
      >
        <ul class={styles.channelList}>
          {channels.map((channel, index) => (
            <li class={styles.channelItem} key={channel.id} style={{ "--channel-step": channels.length - index }}>
              {channel.id === "form" || channel.id === "email" ? (
                <a class={`${styles.channel} ${styles[channel.id]}`} href={channel.id === "email" ? "mailto:reception@rusdor-telematika.ru" : feedbackHref}
                  aria-label={channel.label} tabIndex={open ? 0 : -1}
                  onClick={() => setOpen(false)}>
                  <img class={channel.id === "email" ? styles.emailIcon : styles.formIcon} src={channel.icon}
                    width={channel.id === "email" ? 32 : 36} height={channel.id === "email" ? 32 : 36} alt="" />
                </a>
              ) : (
                <button
                  class={`${styles.channel} ${styles[channel.id]}`} type="button"
                  aria-label={`${channel.label} — ${text.soon}`}
                  aria-disabled="true" tabIndex={open ? 0 : -1}
                >
                  <span class={styles.brandCrop}>
                    <picture>
                      <source media="(max-width: 767px)" srcSet={channel.mobileIcon} />
                      <img src={channel.icon} width={channel.width} height="32" alt="" />
                    </picture>
                  </span>
                </button>
              )}
              <span class={styles.channelLabel} aria-hidden="true">{channel.label}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
