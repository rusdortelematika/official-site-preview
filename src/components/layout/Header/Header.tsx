import { useEffect, useRef, useState } from "preact/hooks";
import cardIcon from "../../../assets/icons/home/header-payment-card.svg?url";
import accountIcon from "../../../assets/components/desktop-header/account.svg?url";
import brandMark from "../../../assets/images/brand/rdt-header-mark.svg?url";
import styles from "./Header.module.css";
import { MobileHeader } from "./MobileHeader";

const navigation = [
  { key: "road", sectionId: "about-road", ru: "О дороге", en: "About the Road", mobile: { ru: "О дороге", en: "Road" } },
  { key: "company", sectionId: "about-company", ru: "О компании", en: "About Us", mobile: { ru: "Компания", en: "Company" } },
  { key: "tariffs", sectionId: "tariffs", ru: "Тарифы", en: "Tolls" },
  { key: "map", sectionId: "road-map", ru: "Карта", en: "Map" },
  { key: "contacts", sectionId: "contacts", ru: "Контакты", en: "Contacts" },
] as const;

const roadSections = [
  { id: "passage-recording", ru: "Фиксация проезда", en: "Passage recording" },
  { id: "transponders", ru: "Транспондеры", en: "Transponders" },
  { id: "payment-methods", ru: "Способы оплаты", en: "Payment methods" },
  { id: "vehicle-classes", ru: "Классы авто", en: "Vehicle classes" },
  { id: "toll-fines", ru: "Штрафы", en: "Fines" },
  { id: "gibdd", ru: "ГИБДД", en: "Traffic police" },
] as const;

const companySections = [
  { id: "company-intro", ru: "Основная информация", en: "General information" },
  { id: "operator-documents", ru: "Документы операторской деятельности", en: "Road operations documents" },
  { id: "information-documents", ru: "Информационные документы", en: "Company information documents" },
] as const;

type DropdownKey = "road" | "company";

const languages = [
  { code: "ru", label: "Русский", key: "russian", href: import.meta.env.BASE_URL },
  { code: "en", label: "English", key: "english", href: `${import.meta.env.BASE_URL}en/` },
] as const;

export type HeaderLocale = (typeof languages)[number]["code"];

type HeaderDestination = (typeof navigation)[number]["key"] |
  (typeof languages)[number]["key"] | "payment" | "account";

const copy = {
  ru: {
    brand: ["РУСДОР", "ТЕЛЕМАТИКА"],
    navigation: "Основная навигация",
    openRoadSections: "Открыть разделы страницы о дороге",
    closeRoadSections: "Закрыть разделы страницы о дороге",
    openCompanySections: "Открыть разделы страницы о компании",
    closeCompanySections: "Закрыть разделы страницы о компании",
    languages: "Язык сайта",
    payment: "Оплатить",
    account: "Личный кабинет",
  },
  en: {
    brand: ["RUSDOR", "TELEMATIKA"],
    navigation: "Main navigation",
    openRoadSections: "Open motorway page sections",
    closeRoadSections: "Close motorway page sections",
    openCompanySections: "Open company page sections",
    closeCompanySections: "Close company page sections",
    languages: "Site language",
    payment: "Pay",
    account: "Personal account",
  },
} satisfies Record<HeaderLocale, {
  brand: [string, string];
  navigation: string;
  openRoadSections: string;
  closeRoadSections: string;
  openCompanySections: string;
  closeCompanySections: string;
  languages: string;
  payment: string;
  account: string;
}>;

interface HeaderProps {
  locale?: HeaderLocale;
  activePage?: "contacts";
  responsive?: boolean;
  variant?: "default" | "payment" | "account";
  links?: Partial<Record<HeaderDestination, string>>;
}

export function Header({ locale = "ru", links = {}, responsive = false, variant = "default", activePage }: HeaderProps) {
  const labels = copy[locale];
  const isPaymentHeader = variant === "payment";
  const paymentHref = links.payment ?? `${import.meta.env.BASE_URL}${locale === "en" ? "en/" : ""}pay/`;
  const homeHref = `${import.meta.env.BASE_URL}${locale === "en" ? "en/" : ""}`;
  const accountHref = links.account ?? `${homeHref}account/`;
  const roadHref = links.road ?? `${import.meta.env.BASE_URL}${locale === "en" ? "en/" : ""}road/`;
  const companyHref = links.company ?? `${import.meta.env.BASE_URL}${locale === "en" ? "en/" : ""}rdt/`;
  const [openMenu, setOpenMenu] = useState<DropdownKey | null>(null);
  const itemRefs = useRef<Partial<Record<DropdownKey, HTMLLIElement | null>>>({});
  const toggleRefs = useRef<Partial<Record<DropdownKey, HTMLButtonElement | null>>>({});

  useEffect(() => {
    if (!openMenu) return;

    const closeOutside = (event: Event) => {
      if (event.target instanceof Node && !itemRefs.current[openMenu]?.contains(event.target)) {
        setOpenMenu(null);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setOpenMenu(null);
      toggleRefs.current[openMenu]?.focus({ preventScroll: true });
    };

    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [openMenu]);

  return (
    <header class={[styles.header, responsive && styles.responsive, isPaymentHeader && styles.paymentHeader].filter(Boolean).join(" ")} lang={locale}>
      {responsive && !isPaymentHeader && <MobileHeader locale={locale} homeHref={homeHref} paymentHref={paymentHref} accountHref={accountHref}
        languages={languages.map(language => ({ code: language.code, label: language.label, href: links[language.key] ?? language.href }))}
        items={navigation.map(item => ({
          key: item.key,
          label: item[locale],
          href: item.key === "road" ? roadHref : item.key === "company" ? companyHref
            : links[item.key] ?? (item.key === "contacts" ? `${homeHref}contacts/` : `${homeHref}#${item.sectionId}`),
          sections: item.key === "road"
            ? [{ label: locale === "ru" ? "Описание дороги" : "About the motorway", href: roadHref },
              ...roadSections.map(section => ({ label: section[locale], href: `${roadHref}#${section.id}` }))]
            : item.key === "company" ? companySections.map(section => ({ label: section[locale], href: `${companyHref}#${section.id}` })) : undefined,
        }))} />}

      <a class={styles.brand} href={homeHref}>
        <img src={brandMark} alt="" width="48" height="48" />
        <span>
          {labels.brand[0]}
          <br />
          {labels.brand[1]}
        </span>
      </a>

      {!isPaymentHeader && <nav class={styles.navigation} aria-label={labels.navigation}>
        <ul class={styles.navigationList}>
          {navigation.map((item) => {
            if (item.key === "road" || item.key === "company") {
              const key = item.key;
              const isOpen = openMenu === key;
              const href = key === "road" ? roadHref : companyHref;
              const sections = key === "road" ? roadSections : companySections;
              const openLabel = key === "road" ? labels.openRoadSections : labels.openCompanySections;
              const closeLabel = key === "road" ? labels.closeRoadSections : labels.closeCompanySections;
              return (
                <li
                  key={item.key}
                  ref={(element) => { itemRefs.current[key] = element; }}
                  class={styles.sectionItem}
                  onPointerEnter={(event) => {
                    if (event.pointerType === "mouse") setOpenMenu(key);
                  }}
                  onPointerLeave={(event) => {
                    if (event.pointerType === "mouse") setOpenMenu(null);
                  }}
                >
                  <div class={styles.sectionTrigger}>
                    <a
                      class={styles.sectionLink}
                      href={href}
                      onFocus={() => setOpenMenu(key)}
                      onClick={() => setOpenMenu(null)}
                    >
                      {responsive ? (
                        <>
                          <span class={styles.fullLabel}>{item[locale]}</span>
                          <span class={styles.mobileLabel}>{item.mobile[locale]}</span>
                        </>
                      ) : item[locale]}
                    </a>
                    <button
                      ref={(element) => { toggleRefs.current[key] = element; }}
                      class={styles.sectionToggle}
                      type="button"
                      aria-label={isOpen ? closeLabel : openLabel}
                      aria-expanded={isOpen}
                      aria-controls={`header-${key}-sections`}
                      onClick={() => setOpenMenu((value) => value === key ? null : key)}
                    >
                      <svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true">
                        <path d="m5 7.5 5 5 5-5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
                      </svg>
                    </button>
                  </div>
                  <div
                    id={`header-${key}-sections`}
                    class={`${styles.sectionMenu}${isOpen ? ` ${styles.sectionMenuOpen}` : ""}`}
                    aria-hidden={!isOpen}
                  >
                    <ul class={styles.sectionLinks}>
                      {sections.map((section) => (
                        <li key={section.id}>
                          <a
                            href={`${href}#${section.id}`}
                            tabIndex={isOpen ? undefined : -1}
                            onClick={() => setOpenMenu(null)}
                          >
                            {section[locale]}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
              );
            }

            const href = links[item.key] ?? (item.key === "contacts"
              ? `${import.meta.env.BASE_URL}${locale === "en" ? "en/" : ""}contacts/`
              : `${homeHref}#${item.sectionId}`);

            return (
              <li key={item.key}>
                <a href={href} aria-current={activePage === item.key ? "page" : undefined}>
                  {responsive && "mobile" in item ? (
                    <>
                      <span class={styles.fullLabel}>{item[locale]}</span>
                      <span class={styles.mobileLabel}>{item.mobile[locale]}</span>
                    </>
                  ) : item[locale]}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>}

      <div class={styles.actions}>
        <div class={styles.languages} role="group" aria-label={labels.languages}>
          {languages.map(({ code, label, key, href }) => (
            <a
              key={code}
              class={styles.language}
              href={links[key] ?? href}
              hrefLang={code}
              lang={code}
              aria-label={label}
              aria-current={locale === code ? "page" : undefined}
            >
              {code.toUpperCase()}
            </a>
          ))}
        </div>

        {!isPaymentHeader && <a class={styles.payment} href={paymentHref}>
          <img src={cardIcon} alt="" />
          {labels.payment}
        </a>}

        {!isPaymentHeader && <a class={styles.account} href={accountHref} aria-label={labels.account} title={labels.account}>
          <img src={accountIcon} width="48" height="48" alt="" />
        </a>}
      </div>
    </header>
  );
}
