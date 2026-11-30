import { useEffect, useRef, useState } from "preact/hooks";
import { CONSENT_CHANGED, CONSENT_OPEN, saveConsent, type ConsentChoice } from "../../../lib/privacy/consent";
import { useCookieConsentState } from "../../../lib/privacy/useCookieConsent";
import styles from "./CookieConsent.module.css";

const copy = {
  ru: {
    title: "Cookie и конфиденциальность",
    description: "На сайте мы используем файлы cookie.",
    details: "Подробнее в соглашении", accept: "Принять", reject: "Отклонить",
    close: "Закрыть и отклонить необязательные ресурсы",
    settings: "Ваш выбор", accepted: "Загрузка сторонней карты разрешена.",
    rejected: "Сторонняя карта отключена.", pending: "Согласие ещё не получено. Сторонняя карта отключена.",
    allow: "Разрешить стороннюю карту", revoke: "Отозвать согласие",
    saved: "Выбор сохранён. Его можно изменить в любой момент.",
  },
  en: {
    title: "Cookies and privacy",
    description: "We use cookies on this website.",
    details: "Read the policy", accept: "Accept", reject: "Decline",
    close: "Close and decline optional resources",
    settings: "Your choice", accepted: "Loading the external map is allowed.",
    rejected: "The external map is disabled.", pending: "You have not given consent. The external map is disabled.",
    allow: "Allow the external map", revoke: "Withdraw consent",
    saved: "Your choice is saved. You can change it at any time.",
  },
};

export default function CookieConsent({ locale = "ru", variant = "banner" }: { locale?: "ru" | "en"; variant?: "banner" | "settings" }) {
  const text = copy[locale];
  const { choice, resolved } = useCookieConsentState();
  const [requested, setRequested] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [saved, setSaved] = useState(false);
  const acceptRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const policyHref = `${import.meta.env.BASE_URL}${locale === "en" ? "en/" : ""}cookie/`;

  useEffect(() => {
    if (variant !== "banner") return;
    const open = () => {
      openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setRequested(true);
    };
    const closeAfterChoice = () => {
      setRequested(false);
      setDismissed(true);
    };
    const showOnPageOpen = () => {
      setRequested(false);
      setDismissed(false);
    };
    window.addEventListener(CONSENT_OPEN, open);
    window.addEventListener(CONSENT_CHANGED, closeAfterChoice);
    window.addEventListener("pageshow", showOnPageOpen);
    document.addEventListener("astro:page-load", showOnPageOpen);
    return () => {
      window.removeEventListener(CONSENT_OPEN, open);
      window.removeEventListener(CONSENT_CHANGED, closeAfterChoice);
      window.removeEventListener("pageshow", showOnPageOpen);
      document.removeEventListener("astro:page-load", showOnPageOpen);
    };
  }, [variant]);

  useEffect(() => {
    if (requested) acceptRef.current?.focus({ preventScroll: true });
  }, [requested]);

  const choose = (next: ConsentChoice) => {
    saveConsent(next);
    setRequested(false);
    setSaved(true);
    openerRef.current?.focus({ preventScroll: true });
    openerRef.current = null;
  };

  if (variant === "settings") return (
    <section class={styles.settings} aria-labelledby="cookie-settings-title" id="cookie-settings">
      <h2 id="cookie-settings-title">{text.settings}</h2>
      <p role="status">{choice === "accepted" ? text.accepted : choice === "rejected" ? text.rejected : text.pending}</p>
      <div class={styles.buttons}>
        <button class={styles.accept} type="button" onClick={() => choose("accepted")} disabled={choice === "accepted"}>{text.allow}</button>
        <button class={styles.reject} type="button" onClick={() => choose("rejected")} disabled={choice === "rejected"}>{choice === "accepted" ? text.revoke : text.reject}</button>
      </div>
      {saved && <p class={styles.saved} role="status">{text.saved}</p>}
    </section>
  );

  const showBanner = resolved && (requested || (choice !== "accepted" && !dismissed));
  return (
    <div class={styles.root} data-cookie-consent-state={resolved ? choice ?? "unset" : "pending"}>
    {showBanner && <aside class={styles.banner} aria-label={text.title} data-cookie-banner>
      <button class={styles.close} type="button" aria-label={text.close} onClick={() => choose("rejected")}>
        <svg viewBox="0 0 20 20" width="20" height="20" fill="none" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" /></svg>
      </button>
      <p class={styles.title}>{text.title}</p>
      <p class={styles.description}>{text.description}<br /><a href={policyHref}>{text.details}</a>.</p>
      <div class={styles.buttons}>
        <button ref={acceptRef} class={styles.accept} type="button" onClick={() => choose("accepted")}>{text.accept}</button>
      </div>
    </aside>}
    </div>
  );
}
