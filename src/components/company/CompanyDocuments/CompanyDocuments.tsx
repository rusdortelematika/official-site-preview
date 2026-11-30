import { useEffect, useState } from "preact/hooks";
import fileIcon from "../../../assets/components/company-documents/file.svg?url";
import styles from "./CompanyDocuments.module.css";

type Locale = "ru" | "en";
const site = "https://rusdor-telematika.ru";
const copy = {
  ru: {
    heading: "Документы компании",
    description: "Карточка предприятия и документы по операторской деятельности.",
    navigation: "Разделы документов", operator: "Операторская деятельность", information: "Информационные документы",
    document: "Документ", format: "Формат", action: "Действие", open: "Открыть PDF", newTab: "откроется в новой вкладке", pages: "стр.",
    company: "Карточка компании", companyDescription: "Реквизиты и контактная информация ООО «РДТ»",
  },
  en: {
    heading: "Company documents",
    description: "Company details and documents relating to road operations.",
    navigation: "Document categories", operator: "Road operations", information: "Company information",
    document: "Document", format: "Format", action: "Action", open: "Open PDF", newTab: "opens in a new tab", pages: "pp.",
    company: "Company details", companyDescription: "Registered details and contact information for RDT LLC",
  },
};

const documents = [
  {
    id: "appeals", path: "/static/docs/operator-activity/755d1e13bf15914369d730148c1d0eaa.pdf", pages: 10,
    ru: { title: "59-ФЗ · Обращения граждан", description: "Порядок рассмотрения обращений граждан Российской Федерации" },
    en: { title: "Federal Law No. 59-FZ · Public enquiries", description: "Procedure for considering enquiries from citizens of the Russian Federation" },
  },
  {
    id: "federal-roads", path: "/static/docs/operator-activity/1fd9e705b2516efda213222bf4c6a504.pdf", pages: 12,
    ru: { title: "Правила проезда по платным федеральным дорогам", description: "Правила оказания услуг по организации проезда" },
    en: { title: "Travel rules for federal toll roads", description: "Rules for the provision of road travel services" },
  },
  {
    id: "road-law", path: "/static/docs/operator-activity/09001a1ecc5ecabb5262f5c9775c9a9d.pdf", pages: 114,
    ru: { title: "257-ФЗ · Автомобильные дороги", description: "Об автомобильных дорогах и дорожной деятельности в РФ" },
    en: { title: "Federal Law No. 257-FZ · Roads", description: "Roads and road-related activities in the Russian Federation" },
  },
  {
    id: "personal-data", path: "/static/docs/operator-activity/%D0%A0%D0%94%D0%A2_%D1%81%D0%BE%D0%B3%D0%BB%D0%B0%D1%81%D0%B8%D0%B5.pdf",
    ru: { title: "Согласие на обработку персональных данных", description: "Документ для обращений и сервисов оператора" },
    en: { title: "Consent to personal data processing", description: "Document for enquiries and operator services" },
  },
  {
    id: "regional-roads", path: "/static/docs/operator-activity/d4930180_6d8f_41b8_b4b1_3320193dc8fa.pdf",
    ru: { title: "Порядок взимания платы в Московской области", description: "Региональные и межмуниципальные автомобильные дороги" },
    en: { title: "Toll collection procedure in the Moscow Region", description: "Regional and intermunicipal roads" },
  },
];
const companyPdf = `${site}/static/docs/%D0%9A%D0%B0%D1%80%D1%82%D0%BE%D1%87%D0%BA%D0%B0%20%D0%9F%D1%80%D0%B5%D0%B4%D0%BF%D1%80%D0%B8%D1%8F%D1%82%D0%B8%D1%8F%202026.pdf`;

export default function CompanyDocuments({ locale = "ru" }: { locale?: Locale }) {
  const text = copy[locale];
  type Category = "operator-documents" | "information-documents";
  const [category, setCategory] = useState<Category>("operator-documents");
  const categories: { id: Category; label: string; count: number }[] = [
    { id: "operator-documents", label: text.operator, count: documents.length },
    { id: "information-documents", label: text.information, count: 1 },
  ];
  useEffect(() => {
    let scrollFrame = 0;
    const selectFromHash = (hash: string) => {
      const target = hash.slice(1);
      if (target !== "operator-documents" && target !== "information-documents") return;
      setCategory(target);
      cancelAnimationFrame(scrollFrame);
      scrollFrame = requestAnimationFrame(() => {
        document.getElementById("company-documents")?.scrollIntoView({ block: "start" });
      });
    };
    const syncLocation = () => selectFromHash(window.location.hash);
    // Astro handles same-page links with pushState, without firing hashchange.
    // Capture the link before the router handles it, including repeated links.
    const selectLinkedCategory = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(link instanceof HTMLAnchorElement) || link.target === "_blank" || link.hasAttribute("download")) return;
      if (link.origin === window.location.origin && link.pathname === window.location.pathname && link.search === window.location.search) {
        selectFromHash(link.hash);
      }
    };
    syncLocation();
    window.addEventListener("hashchange", syncLocation);
    window.addEventListener("popstate", syncLocation);
    document.addEventListener("astro:page-load", syncLocation);
    document.addEventListener("click", selectLinkedCategory, true);
    return () => {
      cancelAnimationFrame(scrollFrame);
      window.removeEventListener("hashchange", syncLocation);
      window.removeEventListener("popstate", syncLocation);
      document.removeEventListener("astro:page-load", syncLocation);
      document.removeEventListener("click", selectLinkedCategory, true);
    };
  }, []);

  const handleCategoryKeyDown = (event: KeyboardEvent) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === "Home" ? categories[0].id
      : event.key === "End" ? categories[1].id
      : categories.find((item) => item.id !== category)!.id;
    setCategory(next);
    document.getElementById(`${next}-tab`)?.focus({ preventScroll: true });
  };

  const openLink = (href: string, title: string) => (
    <a class={styles.open} href={href} target="_blank" rel="noopener noreferrer" aria-label={`${text.open}: ${title} (${text.newTab})`}>{text.open}</a>
  );

  const documentRow = (href: string, title: string, description: string, meta: string) => (
    <li class={styles.document} key={href}>
      <img class={styles.icon} src={fileIcon} width="32" height="32" alt="" loading="lazy" />
      <div class={styles.documentContent}>
        <h3 class={styles.documentTitle}>{title}</h3>
        <p class={styles.documentDescription}>{description}</p>
      </div>
      <span class={styles.meta}>{meta}</span>
      {openLink(href, title)}
    </li>
  );

  return (
    <section class={styles.section} id="company-documents" aria-labelledby="company-documents-title">
      <header class={styles.intro}>
        <h2 class={styles.heading} id="company-documents-title">{text.heading}</h2>
        <p class={styles.description}>{text.description}</p>
      </header>
      <div class={styles.categories} role="tablist" aria-label={text.navigation}>
        {categories.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={`${item.id}-tab`}
            class={styles.category}
            aria-selected={category === item.id}
            aria-controls={item.id}
            tabIndex={category === item.id ? 0 : -1}
            onClick={() => setCategory(item.id)}
            onKeyDown={handleCategoryKeyDown}
          >{item.label} · {item.count}</button>
        ))}
      </div>
      <div class={styles.columns} aria-hidden="true"><span>{text.document}</span><span>{text.format}</span><span>{text.action}</span></div>
      <div class={styles.panels}>
        <div class={styles.panel} id="operator-documents" role="tabpanel" aria-labelledby="operator-documents-tab" tabIndex={0} hidden={category !== "operator-documents"}>
          <ul class={styles.documents}>
            {documents.map((document) => documentRow(
              `${site}${document.path}`,
              document[locale].title,
              document[locale].description,
              `PDF${"pages" in document ? ` · ${document.pages} ${text.pages}` : ""}`,
            ))}
          </ul>
        </div>
        <div class={styles.panel} id="information-documents" role="tabpanel" aria-labelledby="information-documents-tab" tabIndex={0} hidden={category !== "information-documents"}>
          <ul class={styles.documents}>
            {documentRow(companyPdf, text.company, text.companyDescription, "PDF")}
          </ul>
        </div>
      </div>
    </section>
  );
}
