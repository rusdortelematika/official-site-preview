import envelopeIcon from "../../../assets/icons/home/footer-envelope.svg?url";
import type { HeaderLocale } from "../Header/Header";
import divider from "../../../assets/components/footer/divider.svg?url";
import mobileDivider from "../../../assets/components/footer/mobile-divider.svg?url";
import mobileBrandMark from "../../../assets/components/footer/mobile-brand-mark.svg?url";
import styles from "./Footer.module.css";

const navigationItems = {
  cookies: { ru: "Настройки cookie", en: "Cookie settings" },
  road: { ru: "О дороге", en: "About the Road" },
  map: { ru: "Карта", en: "Map" },
  tariffs: { ru: "Тарифы", en: "Tolls" },
  passageRecording: { ru: "Фиксация проезда", en: "Passage Recording" },
  contacts: { ru: "Контакты", en: "Contacts" },
  company: { ru: "О компании", en: "About Us" },
  security: { ru: "Транспортная безопасность", en: "Transport Security" },
  documents: { ru: "Документы компании", en: "Company Documents" },
  trafficPolice: { ru: "ГИБДД", en: "Traffic Police" },
  mobileApp: { ru: "Мобильное приложение", en: "Mobile App" },
  feedback: { ru: "Форма обратной связи", en: "Feedback form" },
  transponders: { ru: "Транспондеры", en: "Transponders" },
  vehicleClasses: { ru: "Классы авто", en: "Vehicle classes" },
  fines: { ru: "Штрафы", en: "Fines" },
} as const;

type FooterItem = keyof typeof navigationItems;
type FooterDestination = FooterItem | "max" | "vk";

const navigation = [
  ["cookies", "road", "map"],
  ["tariffs", "passageRecording", "contacts"],
  ["company", "security", "documents"],
  ["trafficPolice", "mobileApp", "feedback"],
] as const;

const mobileNavigation = [
  ["cookies", "road", "company", "tariffs", "map", "contacts"],
  ["mobileApp", "feedback", "documents", "transponders", "vehicleClasses", "fines"],
] as const;

const copy = {
  ru: {
    brand: "РУСДОР ТЕЛЕМАТИКА",
    copyright: "© 2026 ООО «РДТ». Все права защищены.",
    navigation: "Навигация в подвале",
    vk: "ВКонтакте",
  },
  en: {
    brand: "RUSDOR TELEMATIKA",
    copyright: "© 2026 RusDor Telematika LLC. All rights reserved.",
    navigation: "Footer navigation",
    vk: "VK",
  },
};

const email = "reception@rusdor-telematika.ru";

interface FooterProps {
  locale?: HeaderLocale;
  compact?: boolean;
  links?: Partial<Record<FooterDestination, string>>;
}

export function Footer({ locale = "ru", links, compact = false }: FooterProps) {
  const labels = copy[locale];
  const homeHref = `${import.meta.env.BASE_URL}${locale === "en" ? "en/" : ""}`;
  const roadHref = `${homeHref}road/`;
  const companyHref = `${homeHref}rdt/`;
  const destinations: Partial<Record<FooterDestination, string>> = {
    cookies: `${homeHref}cookie/#top`,
    road: roadHref,
    map: `${homeHref}#road-map`,
    tariffs: `${homeHref}#tariffs`,
    passageRecording: `${roadHref}#passage-recording`,
    contacts: `${homeHref}contacts/`,
    mobileApp: `${homeHref}app/`,
    feedback: `${homeHref}contacts/#feedback-form`,
    company: companyHref,
    documents: `${companyHref}#company-documents`,
    trafficPolice: `${roadHref}#gibdd`,
    transponders: `${roadHref}#transponders`,
    vehicleClasses: `${roadHref}#vehicle-classes`,
    fines: `${roadHref}#toll-fines`,
    ...links,
  };

  const renderColumns = (columns: readonly (readonly FooterItem[])[]) => columns.map(column => (
    <ul class={styles.column} key={column[0]}>
      {column.map(key => {
        const href = destinations[key];
        return <li key={key}>
          <a href={href} role={href ? undefined : "link"} aria-disabled={href ? undefined : true}>
            {navigationItems[key][locale]}
          </a>
        </li>;
      })}
    </ul>
  ));

  return (
    <footer class={`${styles.footer}${compact ? ` ${styles.compact}` : ""}`} lang={locale}>
      <img class={styles.divider} src={divider} alt="" width="1360" height="2" />
      <img class={styles.mobileDivider} src={mobileDivider} alt="" width="335" height="1" />

      <div class={styles.identity}>
        <a class={styles.brand} href={homeHref}>
          <img class={styles.desktopBrandMark} src={`${import.meta.env.BASE_URL}logo.svg`} alt="" width="80" height="80" />
          <img class={styles.mobileBrandMark} src={mobileBrandMark} alt="" width="43" height="43" />
          <span>{labels.brand}</span>
        </a>
        <p class={styles.copyright}>{labels.copyright}</p>
      </div>

      <nav class={styles.navigation} aria-label={labels.navigation}>
        {renderColumns(navigation)}
      </nav>
      <nav class={styles.mobileNavigation} aria-label={labels.navigation}>
        {renderColumns(mobileNavigation)}
      </nav>

      <div class={styles.contacts}>
        <a
          class={styles.social}
          href={destinations.max}
          role={destinations.max ? undefined : "link"}
          aria-disabled={destinations.max ? undefined : true}
          aria-label="MAX"
        >
          <span class={styles.maxLogo} aria-hidden="true" />
        </a>
        <a
          class={styles.social}
          href={destinations.vk}
          role={destinations.vk ? undefined : "link"}
          aria-disabled={destinations.vk ? undefined : true}
          aria-label={labels.vk}
        >
          <span class={styles.vkLogo} aria-hidden="true" />
        </a>
        <a class={styles.email} href={`mailto:${email}`}>
          <span class={styles.emailIcon}>
            <img src={envelopeIcon} alt="" width="20" height="16" />
          </span>
          {email}
        </a>
      </div>
    </footer>
  );
}
