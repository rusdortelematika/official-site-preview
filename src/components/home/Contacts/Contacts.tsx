import emailIcon from "../../../assets/icons/home/contact-email.svg?url";
import phoneIcon from "../../../assets/icons/home/contact-phone.svg?url";
import chatIcon from "../../../assets/icons/home/contact-chat.svg?url";
import mobileEmailIcon from "../../../assets/pages/home/contacts/mobile/email.svg?url";
import mobilePhoneIcon from "../../../assets/pages/home/contacts/mobile/phone.svg?url";
import mobileChatIcon from "../../../assets/pages/home/contacts/mobile/chat.svg?url";
import headset from "../../../assets/pages/home/contacts/headset.png";
import styles from "./Contacts.module.css";

interface ContactsProps {
  locale?: "ru" | "en";
  socialLinks?: {
    max?: string;
    vk?: string;
  };
}

const copy = {
  ru: {
    heading: "Контакты",
    email: "Электронная почта",
    assistance: "Номер телефона",
    social: "Социальные сети",
    vk: "ВКонтакте",
    feedback: "Обратная\nсвязь",
    openForm: "Открыть форму обратной связи",
  },
  en: {
    heading: "Contacts",
    email: "Email",
    assistance: "Phone number",
    social: "Social media",
    vk: "VKontakte",
    feedback: "Get in\ntouch",
    openForm: "Open the feedback form",
  },
};

export function Contacts({ locale = "ru", socialLinks = {} }: ContactsProps) {
  const text = copy[locale];
  const feedbackHref = `${import.meta.env.BASE_URL}${locale === "en" ? "en/" : ""}contacts/#feedback-form`;
  const contacts = [
    { id: "email", mobileIcon: mobileEmailIcon, mobileValue: undefined, label: text.email, value: "reception@rusdor-telematika.ru", href: "mailto:reception@rusdor-telematika.ru", icon: emailIcon },
    { id: "phone", mobileIcon: mobilePhoneIcon, mobileValue: "0-000-000-00-00", label: text.assistance, value: "Скоро", href: "", icon: phoneIcon },
  ];
  const socials = [
    { label: "MAX", href: socialLinks.max, className: styles.maxLogo },
    { label: text.vk, href: socialLinks.vk, className: styles.vkLogo },
  ];

  return (
    <section class={styles.section} id="contacts" aria-labelledby="contacts-title">
      <h2 id="contacts-title" class={styles.heading}>{text.heading}</h2>
      <div class={styles.grid}>
        <ul class={styles.list}>
          {contacts.map(({ id, label, value, mobileValue, href, icon, mobileIcon }) => (
            <li class={styles.card} key={id}>
              <span class={styles.icon} data-icon={id} aria-hidden="true">
                <picture><source media="(max-width: 767px)" srcSet={mobileIcon} /><img src={icon} width="24" height="24" alt="" /></picture>
              </span>
              <div class={styles.content}>
                <p class={styles.label}>{label}</p>
                {href ? <a class={styles.value} href={href}>{value}</a> : (
                  <span class={styles.value}>
                    <span class={styles.desktopValue}>{value}</span>
                    <span class={styles.mobileValue}>{mobileValue ?? value}</span>
                  </span>
                )}
              </div>
            </li>
          ))}
          <li class={styles.card}>
            <span class={styles.icon} data-icon="chat" aria-hidden="true">
              <picture><source media="(max-width: 767px)" srcSet={mobileChatIcon} /><img src={chatIcon} width="24" height="24" alt="" /></picture>
            </span>
            <div class={styles.content}>
              <p class={styles.label}>{text.social}</p>
              <div class={styles.socials}>
                {socials.map(({ label, href, className }) => href ? (
                  <a key={label} class={`${styles.social} ${className}`} href={href} aria-label={label} target="_blank" rel="noopener noreferrer" />
                ) : (
                  <span key={label} class={`${styles.social} ${className}`} role="img" aria-label={label} />
                ))}
              </div>
            </div>
          </li>
        </ul>
        <a class={styles.illustration} href={feedbackHref} aria-label={text.openForm}>
          <span class={styles.illustrationTitle}>{text.feedback}</span>
          <img src={headset.src} width={headset.width} height={headset.height} alt="" loading="lazy" decoding="async" />
        </a>
      </div>
    </section>
  );
}
