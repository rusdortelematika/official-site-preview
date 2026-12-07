import composition from "../../../assets/pages/road/transponders/transponders-3d.png";
import backdrop from "../../../assets/pages/road/transponders/device-backdrop.svg?url";
import tPass from "../../../assets/pages/road/transponders/t-pass.svg?url";
import mainRoad from "../../../assets/pages/road/transponders/main-road.svg?url";
import m11 from "../../../assets/pages/road/transponders/m11.svg?url";
import zsd from "../../../assets/pages/road/transponders/zsd.svg?url";
import styles from "./Transponders.module.css";

type Locale = "ru" | "en";

const copy = {
  ru: {
    heading: "Транспондеры",
    compatibilityHeading: "Подойдёт ли мой транспондер?",
    compatibilityTerm: "«Интероперабельность»",
    interoperabilityTerm: "Интероперабельность",
    compatibility: "Для оплаты проезда транспондером необходима подключённая услуга «Интероперабельность». Проверить её наличие и возможность использования вашего устройства на Южно-Лыткаринской автодороге можно на сайте оператора, выпустившего транспондер.",
    interoperabilityHeading: "Что такое интероперабельность?",
    interoperability: "Интероперабельность — услуга, при которой пользователь с помощью одного транспондера может безостановочно проезжать по платным дорогам, эксплуатируемым различными операторами — участниками системы межоператорского взаимодействия. Для этого достаточно приобрести транспондер у одного из операторов.",
    operatorsHeading: "Какие транспондеры точно подойдут?",
    openSite: "Открыть сайт оператора в новой вкладке",
  },
  en: {
    heading: "Transponders",
    compatibilityHeading: "Will my transponder work?",
    compatibilityTerm: "interoperability",
    interoperabilityTerm: "Interoperability",
    compatibility: "To pay with a transponder, the interoperability service must be enabled. Visit your transponder issuer’s website to check whether the service is active and whether your device can be used on the Yuzhno-Lytkarinskaya motorway.",
    interoperabilityHeading: "What is interoperability?",
    interoperability: "Interoperability lets you use a single transponder to travel without stopping on toll roads run by different operators participating in the inter-operator system. You only need to obtain a transponder from one of these operators.",
    operatorsHeading: "Which transponders can I use?",
    openSite: "Open the operator’s website in a new tab",
  },
};

const operators = [
  {
    id: "t-pass",
    name: { ru: "T-pass", en: "T-pass" },
    company: { ru: "ООО «Автодор — Платные Дороги»", en: "Avtodor — Toll Roads LLC" },
    href: "https://avtodor-tr.ru/",
    image: tPass,
    width: 320,
    height: 160,
  },
  {
    id: "main-road",
    name: { ru: "Главная дорога", en: "Main Road" },
    company: { ru: "АО «Новое качество дорог»", en: "New Quality Roads JSC" },
    href: "https://m-road.ru/",
    image: mainRoad,
    width: 240,
    height: 120,
  },
  {
    id: "m11",
    name: { ru: "М11", en: "M11" },
    company: { ru: "ООО «Объединённые системы сбора платы»", en: "United Toll Systems LLC" },
    href: "https://unitoll.ru/",
    image: m11,
    width: 240,
    height: 120,
  },
  {
    id: "zsd",
    name: { ru: "ЗСД", en: "WHSD" },
    company: { ru: "ООО «Магистраль северной столицы»", en: "Northern Capital Highway LLC" },
    href: "https://nch-spb.com/",
    image: zsd,
    width: 240,
    height: 120,
  },
] as const;

function emphasizeTerm(content: string, term: string) {
  const start = content.indexOf(term);
  if (start < 0) return content;

  return <>{content.slice(0, start)}<strong>{term}</strong>{content.slice(start + term.length)}</>;
}

export default function Transponders({ locale = "ru" }: { locale?: Locale }) {
  const text = copy[locale];

  return (
    <section class={styles.section} id="transponders" aria-labelledby="transponders-title">
      <h2 class={styles.heading} id="transponders-title">{text.heading}</h2>

      <div class={styles.intro}>
        <div class={styles.copy}>
          <div class={styles.question}>
            <h3 class={styles.subheading}>{text.compatibilityHeading}</h3>
            <p class={styles.description}>{emphasizeTerm(text.compatibility, text.compatibilityTerm)}</p>
          </div>
          <div class={styles.question}>
            <h3 class={styles.subheading}>{text.interoperabilityHeading}</h3>
            <p class={styles.description}>{emphasizeTerm(text.interoperability, text.interoperabilityTerm)}</p>
          </div>
        </div>
        <img
          class={styles.illustration}
          src={composition.src}
          width={composition.width}
          height={composition.height}
          loading="lazy"
          decoding="async"
          alt=""
        />
      </div>

      <div class={styles.operators}>
        <h3 class={styles.subheading} id="transponder-operators-title">{text.operatorsHeading}</h3>
        <ul class={styles.operatorGrid} aria-labelledby="transponder-operators-title">
          {operators.map((operator) => (
            <li class={styles.operatorItem} key={operator.id}>
              <a
                class={styles.operator}
                href={operator.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${operator.name[locale]} — ${operator.company[locale]}. ${text.openSite}`}
                data-transponder-operator={operator.id}
              >
                <span class={styles.deviceStage}>
                  <img class={styles.backdrop} src={backdrop} width="228" height="130" loading="lazy" decoding="async" alt="" />
                  <img class={styles.device} src={operator.image} width={operator.width} height={operator.height} loading="lazy" decoding="async" alt="" />
                  <span class={styles.operatorName}>{operator.name[locale]}</span>
                </span>
                <span class={styles.company}>{operator.company[locale]}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
