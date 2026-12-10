import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import mobileBrand from "../../../assets/components/mobile-header/mobile-brand.svg?url";
import mobileBrandSmall from "../../../assets/components/mobile-header/mobile-brand-se.svg?url";
import accountIcon from "../../../assets/components/mobile-header/account.svg?url";
import accountIconSmall from "../../../assets/components/mobile-header/account-se.svg?url";
import chevronIcon from "../../../assets/components/mobile-header/chevron.svg?url";
import styles from "./MobileHeader.module.css";

type MenuItem = {
  key: string;
  label: string;
  href: string;
  sections?: { label: string; href: string }[];
};
interface MobileHeaderProps {
  locale: "ru" | "en";
  homeHref: string;
  paymentHref: string;
  items: MenuItem[];
  languages: { code: "ru" | "en"; label: string; href: string }[];
}

export function MobileHeader({ locale, homeHref, paymentHref, items, languages }: MobileHeaderProps) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const text = locale === "ru"
    ? { open: "Открыть меню", close: "Закрыть меню", navigation: "Основная навигация", language: "Язык сайта", home: "Русдор Телематика — главная", pay: "Оплатить", account: "Личный кабинет — в разработке", phones: "Телефоны" }
    : { open: "Open menu", close: "Close menu", navigation: "Main navigation", language: "Site language", home: "Rusdor Telematika — home", pay: "Pay", account: "Personal account — coming soon", phones: "Phone numbers" };

  const close = () => { setOpen(false); setExpanded(null); };

  useEffect(() => {
    const media = matchMedia("(max-width: 767px)");
    const changed = () => { if (!media.matches) close(); };
    media.addEventListener("change", changed);
    document.addEventListener("astro:before-swap", close);
    return () => {
      media.removeEventListener("change", changed);
      document.removeEventListener("astro:before-swap", close);
    };
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    const body = document.body;
    const root = document.documentElement;
    const scroll = { left: window.scrollX, top: window.scrollY };
    const previous = { position: body.style.position, top: body.style.top, left: body.style.left, right: body.style.right, width: body.style.width, overflow: body.style.overflow };
    const previousMenu = root.getAttribute("data-mobile-menu-open");
    const background = [...document.querySelectorAll<HTMLElement>("main, footer")].map(element => ({ element, inert: element.inert }));
    root.setAttribute("data-mobile-menu-open", "true");
    Object.assign(body.style, { position: "fixed", top: `${-scroll.top}px`, left: "0", right: "0", width: "100%", overflow: "hidden" });
    background.forEach(({ element }) => { element.inert = true; });

    const keydown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        requestAnimationFrame(() => toggleRef.current?.focus({ preventScroll: true }));
        return;
      }
      if (event.key !== "Tab") return;
      const auxiliary = document.querySelector("[data-floating-actions]");
      const selector = 'a[href], button:not(:disabled), [tabindex="0"]';
      const candidates = [...(surfaceRef.current?.querySelectorAll<HTMLElement>(selector) ?? []), ...(auxiliary?.querySelectorAll<HTMLElement>(selector) ?? [])];
      const focusable = candidates.filter(element => element.getClientRects().length && !element.closest("[inert]") && getComputedStyle(element).visibility !== "hidden");
      const first = focusable[0], last = focusable.at(-1);
      if (event.shiftKey && (document.activeElement === first || !focusable.includes(document.activeElement as HTMLElement))) {
        event.preventDefault(); last?.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !focusable.includes(document.activeElement as HTMLElement))) {
        event.preventDefault(); first?.focus();
      }
    };
    document.addEventListener("keydown", keydown);
    return () => {
      document.removeEventListener("keydown", keydown);
      Object.assign(body.style, previous);
      background.forEach(({ element, inert }) => { element.inert = inert; });
      if (previousMenu === null) root.removeAttribute("data-mobile-menu-open");
      else root.setAttribute("data-mobile-menu-open", previousMenu);
      const behavior = root.style.scrollBehavior;
      root.style.scrollBehavior = "auto";
      window.scrollTo({ ...scroll, behavior: "auto" });
      root.style.scrollBehavior = behavior;
    };
  }, [open]);

  return (
    <div class={styles.frame} data-mobile-header>
      <div ref={surfaceRef} class={styles.surface} data-open={open ? "true" : undefined}>
        <div class={styles.bar}>
          <div class={styles.start}>
            <button ref={toggleRef} class={styles.menuToggle} type="button" aria-label={open ? text.close : text.open}
              aria-expanded={open} aria-controls="mobile-header-navigation" onClick={() => open ? close() : setOpen(true)}>
              <span class={styles.burger} aria-hidden="true"><span /><span /><span /></span>
            </button>
            <div class={styles.languages} role="group" aria-label={text.language}>
              {languages.map(language => (
                <a key={language.code} class={styles.language} href={language.href} hrefLang={language.code} lang={language.code}
                  aria-label={language.label} aria-current={locale === language.code ? "page" : undefined} onClick={close}>
                  {language.code.toUpperCase()}
                </a>
              ))}
            </div>
          </div>
          <a class={styles.brand} href={homeHref} aria-label={text.home} onClick={close}>
            <picture><source media="(max-width: 375px)" srcSet={mobileBrandSmall} /><img src={mobileBrand} width="56" height="56" alt="" /></picture>
          </a>
          <div class={styles.end}>
            <a class={styles.payment} href={paymentHref} onClick={close}>{text.pay}</a>
            <button class={styles.account} type="button" disabled aria-label={text.account} title={text.account}>
              <picture><source media="(max-width: 375px)" srcSet={accountIconSmall} /><img src={accountIcon} width="32" height="32" alt="" /></picture>
            </button>
          </div>
        </div>
        <nav id="mobile-header-navigation" class={styles.menu} aria-label={text.navigation} hidden={!open}
          onClick={event => { if (event.target === event.currentTarget) close(); }}>
          <ul class={styles.items}>
            {items.map(item => (
              <li key={item.key}>
                {item.sections ? <>
                  <button class={styles.sectionToggle} type="button" aria-expanded={expanded === item.key}
                    aria-controls={`mobile-header-${item.key}-sections`} onClick={() => setExpanded(value => value === item.key ? null : item.key)}>
                    <span>{item.label}</span><span class={styles.chevron} aria-hidden="true"><img src={chevronIcon} width="11.5" height="6.5" alt="" /></span>
                  </button>
                  <ul id={`mobile-header-${item.key}-sections`} class={styles.sections} hidden={expanded !== item.key}>
                    {item.sections.map(section => <li key={section.href}><a href={section.href} onClick={close}>{section.label}</a></li>)}
                  </ul>
                </> : <a class={styles.link} href={item.href} onClick={close}>{item.label}</a>}
              </li>
            ))}
            <li class={styles.phone}><span>0-000-000-00-00</span></li>
            <li class={styles.phone}><span>*2323</span></li>
          </ul>
        </nav>
      </div>
    </div>
  );
}
